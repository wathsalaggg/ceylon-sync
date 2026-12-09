import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON, postJSON } from '../api'
import type { ExtractedRow, ExtractionResponse, PayrollSummaryResponse } from '../types'
import type { CinnamonPayrollResponse } from '../types/business'
import { Icon } from './kit/icons'
import { ActionButton, Caption, CropSwitch, HazardBar, Machine, Stencil, Tag, UnitReadout } from './kit/parts'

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
        throw new Error('extract failed')
      }

      const data: ExtractionResponse = await response.json()
      // Initialize is_resolved based on needs_review
      const preparedRows = data.rows.map((r) => ({
        ...r,
        is_resolved: !r.needs_review,
      }))
      setRows(preparedRows)
    } catch {
      setErrorMessage(t('review.errorUpload'))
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

  const cropOptions = [
    { value: 'tea' as const, label: t('crop.tea'), icon: 'tea' as const, tone: 'tea' as const },
    { value: 'cinnamon' as const, label: t('crop.cinnamon'), icon: 'cinnamon' as const, tone: 'cinnamon' as const },
  ]

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <header>
        <Stencil className="text-ink-2">{t(`crop.${crop}`)}</Stencil>
        <h1 className="mt-2 font-display font-extrabold uppercase text-4xl sm:text-5xl leading-none text-ink flex items-center gap-3">
          <Icon name="camera" size={40} strokeWidth={2.2} />
          <span>{t('review.title')}</span>
        </h1>
        <p className="mt-2 text-ink-2 text-base sm:text-lg max-w-3xl">{t('review.subtitle')}</p>
      </header>

      {/* Scanner bed: crop switch, upload, sample */}
      <section className="border-2 border-ink rounded-md bg-[#fbf8f1] shadow-[var(--shadow-hard)] p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <Caption className="text-ink-2">{t('crop.choose')}</Caption>
          <div className="sm:w-96">
            <CropSwitch value={crop} options={cropOptions} onChange={setCrop} label={t('crop.choose')} />
          </div>
        </div>

        <label className="relative block cursor-pointer group">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic"
            onChange={handleFileUpload}
            disabled={isExtracting}
            className="peer sr-only"
          />
          <div className="relative ledger-sheet overflow-hidden rounded-md border-2 border-dashed border-ink pl-14 pr-4 py-6 sm:py-8 flex flex-col sm:flex-row items-center gap-4 sm:gap-6 group-hover:bg-paper-2 peer-focus-visible:outline-3 peer-focus-visible:outline-signal peer-focus-visible:outline-offset-2 peer-disabled:cursor-wait">
            {['left-2 top-2 border-l-4 border-t-4', 'right-2 top-2 border-r-4 border-t-4', 'left-2 bottom-2 border-l-4 border-b-4', 'right-2 bottom-2 border-r-4 border-b-4'].map((c) => (
              <span key={c} aria-hidden="true" className={`absolute w-6 h-6 border-ink ${c}`} />
            ))}
            <span className="relative w-16 h-16 shrink-0 grid place-items-center rounded-md border-2 border-ink bg-ink text-paper shadow-[var(--shadow-hard-sm)]">
              <Icon name={isExtracting ? 'wait' : 'camera'} size={34} strokeWidth={2.2} />
            </span>
            <span className="relative flex-1 text-center sm:text-left">
              <span className="flex items-center justify-center sm:justify-start gap-2 font-display font-bold uppercase tracking-[0.06em] text-xl sm:text-2xl text-ink">
                <Icon name="upload" size={22} strokeWidth={2.4} />
                {t('review.uploadPrompt')}
              </span>
              <span className="block mt-1 text-sm sm:text-base text-ink-2">{t('review.dragDrop')}</span>
            </span>
            {isExtracting && (
              <span
                aria-hidden="true"
                className="scan-line absolute left-0 right-0 h-1 bg-signal shadow-[0_0_18px_4px_rgba(244,180,0,0.6)]"
              />
            )}
          </div>
        </label>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div aria-live="polite" className="min-h-6">
            {isExtracting && (
              <span className="inline-flex items-center gap-2 font-display font-semibold uppercase tracking-[0.06em] text-ink animate-pulse">
                <Icon name="wait" size={20} strokeWidth={2.4} />
                {t('review.extracting')}
              </span>
            )}
          </div>
          <ActionButton tone="paper" icon="ledger" onClick={loadSampleData} disabled={isExtracting}>
            {t('review.loadSample')}
          </ActionButton>
        </div>

        {errorMessage && (
          <div role="alert" className="rounded-md border-2 border-ink overflow-hidden">
            <HazardBar />
            <div className="bg-alert-2 text-ink px-4 py-3 flex items-start gap-2">
              <Icon name="warning" size={22} strokeWidth={2.4} className="text-alert shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          </div>
        )}
      </section>

      {/* Review counters */}
      {rows.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-[auto_auto_1fr] gap-4 items-stretch">
          <UnitReadout value={String(rows.length)} unit="" label={t('review.totalExtracted')} />
          <UnitReadout value={String(pendingCount)} unit="" label={t('review.flaggedCount')} />
          {pendingCount > 0 ? (
            <div className="rounded-md border-2 border-ink overflow-hidden self-stretch flex flex-col">
              <HazardBar />
              <div className="flex-1 bg-alert-2 text-ink px-4 py-3 flex items-center gap-2 font-medium">
                <Icon name="warning" size={22} strokeWidth={2.4} className="text-alert shrink-0" />
                {t('review.pendingReviewNotice', { count: pendingCount })}
              </div>
            </div>
          ) : (
            <div className="rounded-md border-2 border-ink bg-tea-2 text-ink px-4 py-3 flex items-center gap-2 font-medium">
              <Icon name="check" size={22} strokeWidth={2.8} className="text-tea shrink-0" />
              {t('review.allReviewedNotice')}
            </div>
          )}
        </div>
      )}

      {/* Ledger review sheet */}
      {rows.length > 0 ? (
        <div className="overflow-x-auto rounded-md border-2 border-ink bg-[#f9f5ec] shadow-[var(--shadow-hard)]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b-2 border-ink bg-paper-2 text-ink">
                <th scope="col" className="w-11 px-2 py-2.5 border-r-[1.5px] border-margin text-center">
                  <Caption className="text-ink-3 text-[0.8rem]">#</Caption>
                </th>
                {[
                  ['workerNo', ''],
                  ['name', ''],
                  ['date', ''],
                  ['present', 'text-center'],
                  ['kg', ''],
                  ['confidence', ''],
                  ['rawText', ''],
                  ['status', ''],
                  ['actions', 'text-center'],
                ].map(([key, align]) => (
                  <th key={key} scope="col" className={`px-3 py-2.5 whitespace-nowrap ${align}`}>
                    <Caption className="text-[0.85rem]">{t(`review.table.${key}`)}</Caption>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const isPending = row.needs_review && !row.is_resolved
                const pct = Math.round(row.confidence * 100)
                const low = row.confidence < 0.85
                return (
                  <tr
                    key={`${row.worker_no}-${row.date}-${index}`}
                    className={`border-t border-rule ${isPending ? 'bg-signal/20' : 'hover:bg-paper-2/60'}`}
                  >
                    {/* Line number in the margin */}
                    <td className="px-2 py-2 border-r-[1.5px] border-margin text-center font-mono tabular text-ink-3">
                      {index + 1}
                    </td>

                    {/* Worker No */}
                    <td className="px-3 py-2 font-mono tabular font-semibold text-ink whitespace-nowrap">
                      {row.worker_no}
                    </td>

                    {/* Name (editable) */}
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={row.name}
                          aria-label={t('review.table.name')}
                          onChange={(e) => handleCellChange(index, 'name', e.target.value)}
                          className="min-h-11 w-40 rounded-sm border-[1.5px] border-ink-3 bg-[#fbf8f1] px-2 text-ink focus:border-ink"
                        />
                        {row.grade && (
                          <span title={t('review.gradeTitle', { grade: row.grade })}>
                            <Tag tone="cinnamon">{row.grade}</Tag>
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Date (editable) */}
                    <td className="px-3 py-2">
                      <input
                        type="text"
                        value={row.date}
                        aria-label={t('review.table.date')}
                        onChange={(e) => handleCellChange(index, 'date', e.target.value)}
                        className="min-h-11 w-32 rounded-sm border-[1.5px] border-ink-3 bg-[#fbf8f1] px-2 font-mono tabular text-ink focus:border-ink"
                      />
                    </td>

                    {/* Present (toggle) */}
                    <td className="px-3 py-2 text-center">
                      <label className="inline-grid place-items-center min-w-11 min-h-11 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={row.present}
                          aria-label={t('review.table.present')}
                          onChange={(e) => handleCellChange(index, 'present', e.target.checked)}
                          className="w-5 h-5 accent-tea cursor-pointer"
                        />
                      </label>
                    </td>

                    {/* Kg (flagged cells get a signal border) */}
                    <td className="px-3 py-2">
                      <div className="relative group/tip flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.1"
                          value={row.kg !== null && row.kg !== undefined ? row.kg : ''}
                          placeholder="—"
                          aria-label={t('review.table.kg')}
                          onChange={(e) =>
                            handleCellChange(
                              index,
                              'kg',
                              e.target.value === '' ? null : parseFloat(e.target.value)
                            )
                          }
                          className={`min-h-11 w-24 rounded-sm px-2 font-mono tabular font-semibold text-right text-ink ${
                            isPending
                              ? 'border-2 border-ink bg-signal/40'
                              : 'border-[1.5px] border-ink-3 bg-[#fbf8f1] focus:border-ink'
                          }`}
                        />
                        {row.has_correction && (
                          <span title={t('review.table.correction')}>
                            <Tag tone="alert" icon="note">
                              <span className="sr-only">{t('review.table.correction')}</span>
                            </Tag>
                          </span>
                        )}
                        {row.review_reasons.length > 0 && (
                          <div className="hidden group-hover/tip:block group-focus-within/tip:block absolute z-20 bottom-full left-0 mb-1.5 w-64 rounded-md border-2 border-ink bg-[#fbf8f1] shadow-[var(--shadow-hard-sm)] overflow-hidden text-sm text-ink">
                            <HazardBar className="h-1.5" />
                            <div className="p-2">
                              <Caption className="block text-alert text-[0.85rem] mb-0.5">
                                {t('review.table.reasons')}
                              </Caption>
                              <ul className="list-disc pl-4 space-y-0.5">
                                {row.review_reasons.map((r, i) => (
                                  <li key={i}>{r}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Confidence meter */}
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span
                          role="meter"
                          aria-label={t('review.table.confidence')}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={pct}
                          className="relative block w-16 h-3 rounded-[2px] border-[1.5px] border-ink bg-paper-2 overflow-hidden"
                        >
                          <span
                            className={`absolute inset-y-0 left-0 ${low ? 'bg-signal' : 'bg-tea'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </span>
                        <span className={`font-mono tabular text-sm ${low ? 'font-bold text-alert' : 'text-ink'}`}>
                          {pct}%
                        </span>
                      </div>
                    </td>

                    {/* Raw Text */}
                    <td className="px-3 py-2 font-mono text-xs text-ink-2 truncate max-w-[160px]" title={row.raw_text}>
                      {row.raw_text}
                    </td>

                    {/* Review Status */}
                    <td className="px-3 py-2 whitespace-nowrap">
                      {isPending ? (
                        <Tag tone="alert" icon="warning">
                          {t('review.table.needsReview')}
                        </Tag>
                      ) : (
                        <Tag tone="tea" icon="check">
                          {t('review.table.reviewed')}
                        </Tag>
                      )}
                    </td>

                    {/* Resolve toggle */}
                    <td className="px-3 py-2 text-center">
                      {row.needs_review && (
                        <button
                          type="button"
                          onClick={() => toggleResolved(index)}
                          aria-pressed={row.is_resolved}
                          className={`press inline-flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-sm border-2 border-ink shadow-[var(--shadow-hard-sm)] font-display font-bold uppercase tracking-[0.06em] whitespace-nowrap cursor-pointer ${
                            row.is_resolved ? 'bg-tea text-paper' : 'bg-signal text-ink'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`grid place-items-center w-5 h-5 rounded-[2px] border-2 ${
                              row.is_resolved ? 'border-paper' : 'border-ink bg-[#fbf8f1]'
                            }`}
                          >
                            {row.is_resolved && <Icon name="check" size={14} strokeWidth={3} />}
                          </span>
                          {t('review.table.reviewed')}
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
        <div className="ledger-sheet rounded-md border-2 border-dashed border-ink-3 pl-14 pr-6 py-12 text-center text-ink-2">
          <Icon name="ledger" size={40} strokeWidth={1.8} className="mx-auto mb-3 text-ink-3" />
          <p className="text-base sm:text-lg">{t('review.noData')}</p>
        </div>
      )}

      {/* Confirm panel */}
      {rows.length > 0 && (
        <Machine className="px-6 py-5">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm sm:text-base text-steel">
              {!canConfirm && (
                <span className="inline-flex items-center gap-2">
                  <Icon name="stop" size={18} className="text-signal" />
                  {t('review.confirmDisabled')}
                </span>
              )}
            </div>
            <ActionButton
              tone="signal"
              icon={isSending ? 'wait' : 'scale'}
              onClick={handleConfirmAndSend}
              disabled={!canConfirm}
              className="w-full sm:w-auto px-6 min-h-14 text-xl"
            >
              {isSending ? t('review.processing') : t('review.confirmButton')}
            </ActionButton>
          </div>
        </Machine>
      )}
    </div>
  )
}
