import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON, postJSON } from '../api'
import type { ExtractedRow, ExtractionResponse, PayrollSummaryResponse } from '../types'
import type { CinnamonPayrollResponse } from '../types/business'

interface SnapReviewProps {
  onPayrollCalculated: (payroll: PayrollSummaryResponse) => void
  onCinnamonPayrollCalculated: (payroll: CinnamonPayrollResponse) => void
}

const SAMPLE_CHECKROLL_ROWS: ExtractedRow[] = [
  {
    worker_no: 'W001',
    name: 'කුමාර බණ්ඩාර',
    date: '2026-03-01',
    kg: 22.5,
    present: true,
    confidence: 0.96,
    raw_text: '01 W001 K.Bandara 22.5',
    needs_review: false,
    review_reasons: [],
    is_resolved: true,
  },
  {
    worker_no: 'W002',
    name: 'සුනේත්‍රා රත්නායක',
    date: '2026-03-01',
    kg: 18.0,
    present: true,
    confidence: 0.74,
    raw_text: '02 W002 S.Rathnayake 18?',
    needs_review: true,
    review_reasons: ['Low AI confidence (0.74 < 0.85)'],
    is_resolved: false,
  },
  {
    worker_no: 'W007',
    name: 'செல்வகுமார் ராமசாமி',
    date: '2026-03-01',
    kg: null,
    present: true,
    confidence: 0.88,
    raw_text: '07 W007 R.Selvakumar -',
    needs_review: true,
    review_reasons: ['Worker marked present but plucked kg is missing or unreadable'],
    is_resolved: false,
  },
  {
    worker_no: 'W008',
    name: 'மீனாட்சி சுப்பிரமணியம்',
    date: '2026-03-01',
    kg: 24.0,
    present: true,
    confidence: 0.94,
    raw_text: '08 W008 M.Subramaniam 24.0',
    needs_review: false,
    review_reasons: [],
    is_resolved: true,
  },
]

export function SnapReview({ onPayrollCalculated, onCinnamonPayrollCalculated }: SnapReviewProps) {
  const { t } = useTranslation()
  const [crop, setCrop] = useState<'tea' | 'cinnamon'>('tea')
  const [rows, setRows] = useState<ExtractedRow[]>([])
  const [isExtracting, setIsExtracting] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setErrorMessage(null)
    setIsExtracting(true)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await fetch(`/api/extract?crop=${crop}`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.detail || t('review.errorUpload'))
      }

      const data: ExtractionResponse = await response.json()
      // Initialize is_resolved based on needs_review
      const preparedRows = data.rows.map((r) => ({
        ...r,
        is_resolved: !r.needs_review,
      }))
      setRows(preparedRows)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t('review.errorUpload')
      setErrorMessage(message)
    } finally {
      setIsExtracting(false)
    }
  }

  const loadSampleData = () => {
    setErrorMessage(null)
    setRows(SAMPLE_CHECKROLL_ROWS)
  }

  const handleCellChange = <K extends keyof ExtractedRow>(
    index: number,
    field: K,
    value: ExtractedRow[K]
  ) => {
    setRows((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }

  const toggleResolved = (index: number) => {
    setRows((prev) => {
      const next = [...prev]
      next[index] = {
        ...next[index],
        is_resolved: !next[index].is_resolved,
      }
      return next
    })
  }

  // Count items still requiring human review
  const pendingCount = rows.filter((r) => r.needs_review && !r.is_resolved).length
  const canConfirm = rows.length > 0 && pendingCount === 0 && !isSending

  const handleConfirmAndSend = async () => {
    if (!canConfirm) return

    setIsSending(true)
    setErrorMessage(null)

    try {
      if (crop === 'cinnamon') {
        // Cinnamon peelers are paid by grade with the land's own rules, not the tea wage engine.
        const land = await getJSON<CinnamonPayrollResponse>('/api/demo/cinnamon/payroll')
        const peelers = new Map<string, { worker_no: string; name: string; entries: object[] }>()
        for (const r of rows) {
          const peeler = peelers.get(r.worker_no) ?? { worker_no: r.worker_no, name: r.name, entries: [] }
          peeler.entries.push({ date: r.date, present: r.present, grade: r.grade ?? null, kg: r.kg })
          peelers.set(r.worker_no, peeler)
        }
        const cinnamon = await postJSON<CinnamonPayrollResponse>('/api/cinnamon/payroll', {
          peelers: [...peelers.values()],
          rules: land.rules,
        })
        onCinnamonPayrollCalculated(cinnamon)
        return
      }

      const summary = await postJSON<PayrollSummaryResponse>('/api/payroll', {
        rows: rows.map((r) => ({
          worker_no: r.worker_no,
          name: r.name,
          date: r.date,
          kg: r.kg,
          present: r.present,
          confidence: r.confidence,
          raw_text: r.raw_text,
        })),
      })
      onPayrollCalculated(summary)
    } catch {
      setErrorMessage(t('review.errorPayroll'))
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
          <span>📸</span>
          <span>{t('review.title')}</span>
        </h1>
        <p className="text-slate-300 mt-1 text-sm sm:text-base">
          {t('review.subtitle')}
        </p>
      </div>

      {/* Upload & Action Bar */}
      <div className="bg-slate-900/70 border border-emerald-800/40 rounded-2xl p-6 mb-8 backdrop-blur-sm">
        <div role="radiogroup" aria-label={t('crop.choose')} className="flex items-center gap-2 mb-4">
          <span className="text-sm text-slate-300 mr-1">{t('crop.choose')}</span>
          {(['tea', 'cinnamon'] as const).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={crop === c}
              onClick={() => setCrop(c)}
              className={`px-4 py-2 rounded-xl text-sm font-medium ${
                crop === c ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {c === 'tea' ? '🍃' : '🌿'} {t(`crop.${c}`)}
            </button>
          ))}
        </div>
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <label className="flex flex-col sm:flex-row items-center gap-3 cursor-pointer group">
            <span className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium shadow-md transition-colors flex items-center gap-2">
              <span>📷</span>
              <span>{t('review.uploadPrompt')}</span>
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic"
              onChange={handleFileUpload}
              disabled={isExtracting}
              className="hidden"
            />
            <span className="text-xs sm:text-sm text-slate-400 group-hover:text-slate-300 transition-colors">
              {t('review.dragDrop')}
            </span>
          </label>

          <button
            type="button"
            onClick={loadSampleData}
            disabled={isExtracting}
            className="px-4 py-2 text-xs sm:text-sm rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-700/50 transition-colors cursor-pointer"
          >
            📋 {t('review.loadSample')}
          </button>
        </div>

        {isExtracting && (
          <div className="mt-4 flex items-center gap-3 text-emerald-400 text-sm font-medium animate-pulse">
            <div className="w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
            <span>{t('review.extracting')}</span>
          </div>
        )}

        {errorMessage && (
          <div className="mt-4 p-3 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-200 text-sm">
            {errorMessage}
          </div>
        )}
      </div>

      {/* Review Metrics Banner */}
      {rows.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900/50 border border-emerald-800/30 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-6">
            <div>
              <span className="text-xs text-slate-400 block">{t('review.totalExtracted')}</span>
              <span className="text-xl font-bold text-white">{rows.length}</span>
            </div>
            <div>
              <span className="text-xs text-slate-400 block">{t('review.flaggedCount')}</span>
              <span
                className={`text-xl font-bold ${
                  pendingCount > 0 ? 'text-amber-400' : 'text-emerald-400'
                }`}
              >
                {pendingCount}
              </span>
            </div>
          </div>

          <div>
            {pendingCount > 0 ? (
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs sm:text-sm font-medium">
                ⚠️ {t('review.pendingReviewNotice', { count: pendingCount })}
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm font-medium">
                ✅ {t('review.allReviewedNotice')}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Editable Table */}
      {rows.length > 0 ? (
        <div className="overflow-x-auto rounded-2xl border border-emerald-900/50 bg-slate-900/80 shadow-2xl mb-8">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-emerald-800/50 bg-slate-950/60 text-slate-300">
                <th className="p-3.5 font-semibold">{t('review.table.workerNo')}</th>
                <th className="p-3.5 font-semibold">{t('review.table.name')}</th>
                <th className="p-3.5 font-semibold">{t('review.table.date')}</th>
                <th className="p-3.5 font-semibold text-center">{t('review.table.present')}</th>
                <th className="p-3.5 font-semibold">{t('review.table.kg')}</th>
                <th className="p-3.5 font-semibold">{t('review.table.confidence')}</th>
                <th className="p-3.5 font-semibold">{t('review.table.rawText')}</th>
                <th className="p-3.5 font-semibold">{t('review.table.status')}</th>
                <th className="p-3.5 font-semibold text-center">{t('review.table.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {rows.map((row, index) => {
                const isPending = row.needs_review && !row.is_resolved
                return (
                  <tr
                    key={`${row.worker_no}-${row.date}-${index}`}
                    className={`transition-colors ${
                      isPending
                        ? 'bg-amber-950/25 hover:bg-amber-950/35'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    {/* Worker No */}
                    <td className="p-3.5 font-mono text-emerald-400 font-semibold">
                      {row.worker_no}
                    </td>

                    {/* Name (editable) */}
                    <td className="p-3.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={row.name}
                          onChange={(e) => handleCellChange(index, 'name', e.target.value)}
                          className="bg-slate-800/70 border border-slate-700 rounded px-2 py-1 text-white text-xs sm:text-sm w-36 focus:outline-none focus:border-emerald-500"
                        />
                        {row.grade && (
                          <span
                            className="text-[10px] px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/40 font-mono font-bold shrink-0"
                            title={`Quality Grade: ${row.grade}`}
                          >
                            {row.grade}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Date (editable) */}
                    <td className="p-3.5 font-mono text-slate-300">
                      <input
                        type="text"
                        value={row.date}
                        onChange={(e) => handleCellChange(index, 'date', e.target.value)}
                        className="bg-slate-800/70 border border-slate-700 rounded px-2 py-1 text-white text-xs font-mono w-28 focus:outline-none focus:border-emerald-500"
                      />
                    </td>

                    {/* Present (toggle) */}
                    <td className="p-3.5 text-center">
                      <input
                        type="checkbox"
                        checked={row.present}
                        onChange={(e) => handleCellChange(index, 'present', e.target.checked)}
                        className="w-4 h-4 rounded text-emerald-500 accent-emerald-500 cursor-pointer"
                      />
                    </td>

                    {/* Plucked Kg (highlighted yellow if flagged) */}
                    <td className="p-3.5">
                      <div className="relative group/tip flex items-center gap-1">
                        <input
                          type="number"
                          step="0.1"
                          value={row.kg !== null && row.kg !== undefined ? row.kg : ''}
                          placeholder="—"
                          onChange={(e) =>
                            handleCellChange(
                              index,
                              'kg',
                              e.target.value === '' ? null : parseFloat(e.target.value)
                            )
                          }
                          className={`rounded px-2.5 py-1 text-xs sm:text-sm font-semibold w-24 focus:outline-none ${
                            isPending
                              ? 'bg-amber-500/25 text-amber-200 border border-amber-400 font-bold shadow-sm'
                              : 'bg-slate-800/70 text-slate-200 border border-slate-700 focus:border-emerald-500'
                          }`}
                        />
                        {row.has_correction && (
                          <span
                            className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 font-bold shrink-0"
                            title={t('review.table.correction')}
                          >
                            ✏️
                          </span>
                        )}
                        {row.review_reasons.length > 0 && (
                          <div className="hidden group-hover/tip:block absolute z-20 bottom-full left-0 mb-1.5 w-60 p-2 rounded-lg bg-slate-900 border border-amber-500/60 shadow-xl text-xs text-amber-200 backdrop-blur-md">
                            <span className="font-semibold block mb-0.5 text-amber-400">
                              ⚠️ {t('review.table.reasons')}:
                            </span>
                            <ul className="list-disc pl-4 space-y-0.5">
                              {row.review_reasons.map((r, i) => (
                                <li key={i}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Confidence (badge) */}
                    <td className="p-3.5">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-mono ${
                          row.confidence < 0.85
                            ? 'bg-amber-500/20 text-amber-300 font-semibold'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {(row.confidence * 100).toFixed(0)}%
                      </span>
                    </td>

                    {/* Raw Text */}
                    <td className="p-3.5 font-mono text-xs text-slate-400 truncate max-w-[140px]">
                      {row.raw_text}
                    </td>

                    {/* Review Status */}
                    <td className="p-3.5">
                      {isPending ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-medium border border-amber-500/30">
                          ⚠️ {t('review.table.needsReview')}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-medium border border-emerald-500/30">
                          ✓ {t('review.table.reviewed')}
                        </span>
                      )}
                    </td>

                    {/* Action checkbox / button */}
                    <td className="p-3.5 text-center">
                      {row.needs_review && (
                        <button
                          type="button"
                          onClick={() => toggleResolved(index)}
                          className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                            row.is_resolved
                              ? 'bg-emerald-600/30 text-emerald-300 hover:bg-emerald-600/50'
                              : 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold shadow'
                          }`}
                        >
                          {row.is_resolved ? '✓ Checked' : 'Confirm'}
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-12 text-center rounded-2xl border border-dashed border-emerald-800/40 bg-slate-900/30 text-slate-400">
          <p className="text-base">{t('review.noData')}</p>
        </div>
      )}

      {/* Footer Confirm & Send Button */}
      {rows.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 border border-emerald-800/40 rounded-2xl p-6 backdrop-blur-sm">
          <div className="text-xs sm:text-sm text-slate-400">
            {!canConfirm && t('review.confirmDisabled')}
          </div>

          <button
            type="button"
            onClick={handleConfirmAndSend}
            disabled={!canConfirm}
            className={`px-8 py-3.5 rounded-xl font-bold text-sm sm:text-base transition-all duration-150 flex items-center gap-2 ${
              canConfirm
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/30 cursor-pointer'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50'
            }`}
          >
            {isSending ? (
              <>
                <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                <span>🧮</span>
                <span>{t('review.confirmButton')}</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
