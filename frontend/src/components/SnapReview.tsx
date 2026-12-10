import { useState } from 'react'
import type { ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON, postJSON } from '../api'
import type { ExtractedRow, ExtractionResponse, PayrollSummaryResponse } from '../types'
import type { CinnamonPayrollResponse } from '../types/business'
import { Icon } from './kit/icons'
import { ActionButton, CropSwitch, IconPlate, Machine, Page, PhotoBanner, Tag, UnitReadout } from './kit/parts'
import { PHOTOS } from './kit/photos'
import type { PageRun } from '../utils/audit'

interface SnapReviewProps {
  onPayrollCalculated: (payroll: PayrollSummaryResponse, run: PageRun) => void
  onCinnamonPayrollCalculated: (payroll: CinnamonPayrollResponse, run: PageRun) => void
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

/** Wall-clock time in ms, for the photo-to-payroll timer (only called from event handlers). */
function nowMs(): number {
  return Date.now()
}

/** The team's three handwritten test pages, in the format of our family estate's checkroll. */
const GALLERY = [
  { name: 'tea_page1', src: '/samples/tea_page1.jpg', crop: 'tea' as const, label: 'review.gallery.teaSi' },
  { name: 'tea_page2', src: '/samples/tea_page2.jpg', crop: 'tea' as const, label: 'review.gallery.teaTa' },
  { name: 'cinnamon_page1', src: '/samples/cinnamon_page1.jpg', crop: 'cinnamon' as const, label: 'review.gallery.cinnamon' },
]

export function SnapReview({ onPayrollCalculated, onCinnamonPayrollCalculated }: SnapReviewProps) {
  const { t } = useTranslation()
  const [crop, setCrop] = useState<'tea' | 'cinnamon'>('tea')
  const [rows, setRows] = useState<ExtractedRow[]>([])
  const [isExtracting, setIsExtracting] = useState(false)
  const [savedNote, setSavedNote] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [nameCheckSkipped, setNameCheckSkipped] = useState(false)
  // Real timings and the AI's original reading, for the time-saved card and the audit trail.
  const [aiRows, setAiRows] = useState<ExtractedRow[]>([])
  const [runStart, setRunStart] = useState<{ at: number; readMs: number | null; fileName: string | null } | null>(null)

  // Read a photo with Gemini. For the gallery's handwritten test pages, fall back to the saved
  // reading from the 10 Dec live test (clearly labelled) if the free AI quota is busy.
  const extractFile = async (file: File, cropFor: 'tea' | 'cinnamon', sample?: string) => {
    setErrorMessage(null)
    setSavedNote(false)
    setIsExtracting(true)
    const startedAt = nowMs()

    const formData = new FormData()
    formData.append('file', file)

    try {
      // Gallery pages give the live reading 20 s; after that the saved reading is shown instead.
      const controller = new AbortController()
      const timer = sample ? window.setTimeout(() => controller.abort(), 20000) : 0
      let response = await fetch(`/api/extract?crop=${cropFor}`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      }).catch((err: unknown) => {
        if (sample) return new Response(null, { status: 504 })
        throw err
      })
      window.clearTimeout(timer)

      let saved = false
      if (!response.ok && sample) {
        response = await fetch(`/api/samples/${sample}/saved`)
        saved = response.ok
      }
      if (!response.ok) {
        throw new Error('extract failed')
      }

      const data: ExtractionResponse = await response.json()
      setSavedNote(saved)
      // Initialize is_resolved based on needs_review
      const preparedRows = data.rows.map((r) => ({
        ...r,
        is_resolved: !r.needs_review,
      }))
      setRows(preparedRows)
      setNameCheckSkipped(data.name_check === 'skipped')
      setAiRows(preparedRows.map((r) => ({ ...r })))
      setRunStart({ at: startedAt, readMs: saved ? null : nowMs() - startedAt, fileName: file.name })
    } catch {
      setErrorMessage(t('review.errorUpload'))
    } finally {
      setIsExtracting(false)
    }
  }

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    await extractFile(file, crop)
  }

  const readGalleryPage = async (page: (typeof GALLERY)[number]) => {
    setCrop(page.crop)
    const blob = await (await fetch(page.src)).blob()
    await extractFile(new File([blob], `${page.name}.jpg`, { type: 'image/jpeg' }), page.crop, page.name)
  }

  const loadSampleData = () => {
    setErrorMessage(null)
    setRows(SAMPLE_CHECKROLL_ROWS)
    setNameCheckSkipped(false)
    setAiRows(SAMPLE_CHECKROLL_ROWS.map((r) => ({ ...r })))
    setRunStart({ at: Date.now(), readMs: null, fileName: null })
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
    const run: PageRun = {
      crop,
      source: runStart?.fileName ? 'photo' : 'sample',
      fileName: runStart?.fileName ?? null,
      startedAt: runStart?.at ?? Date.now(),
      readMs: runStart?.readMs ?? null,
      confirmedAt: Date.now(),
      aiRows: aiRows.length === rows.length ? aiRows : rows,
      confirmedRows: rows.map((r) => ({ ...r })),
    }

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
        onCinnamonPayrollCalculated(cinnamon, run)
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
      onPayrollCalculated(summary, run)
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


  const inputClass =
    'h-11 rounded-xl border border-rule bg-white px-3 text-ink outline-none focus:border-tea focus:ring-4 focus:ring-tea/15'

  return (
    <Page>
      <PhotoBanner
        photo="teaLeaves"
        eyebrow={t(`crop.${crop}`)}
        title={t('review.title')}
        subtitle={t('review.subtitle')}
      />

      {/* Upload card: crop switch, drop zone, sample */}
      <section className="bg-card border border-rule rounded-3xl shadow-[var(--shadow-hard-sm)] p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="text-ink-2 font-medium">{t('crop.choose')}</span>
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
          <div className="relative overflow-hidden rounded-3xl border-2 border-dashed border-tea/35 bg-tea-2/40 px-5 py-8 sm:px-8 sm:py-10 flex flex-col sm:flex-row items-center gap-5 sm:gap-6 transition-colors group-hover:bg-tea-2/70 group-hover:border-tea/60 peer-focus-visible:outline-3 peer-focus-visible:outline-tea peer-focus-visible:outline-offset-2 peer-disabled:cursor-wait">
            <span className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 grid place-items-center rounded-2xl bg-tea text-white shadow-[var(--shadow-hard-sm)]">
              <Icon name={isExtracting ? 'wait' : 'camera'} size={34} strokeWidth={2} />
            </span>
            <span className="relative flex-1 text-center sm:text-left">
              <span className="flex items-center justify-center sm:justify-start gap-2 font-bold tracking-tight text-xl sm:text-2xl text-ink">
                <Icon name="upload" size={22} strokeWidth={2.2} className="text-tea" />
                {t('review.uploadPrompt')}
              </span>
              <span className="block mt-1 text-sm sm:text-base text-ink-2">{t('review.dragDrop')}</span>
            </span>
            <img
              src={crop === 'tea' ? PHOTOS.teaBuds : PHOTOS.cinnamonBundle}
              alt=""
              className="relative hidden md:block w-28 h-28 rounded-2xl object-cover shadow-[var(--shadow-hard-sm)] rotate-3"
            />
            {isExtracting && (
              <span
                aria-hidden="true"
                className="scan-line absolute left-0 right-0 h-0.5 bg-signal shadow-[0_0_16px_4px_rgba(201,239,106,0.55)]"
              />
            )}
          </div>
        </label>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div aria-live="polite" className="min-h-6">
            {isExtracting && (
              <span className="inline-flex items-center gap-2 rounded-full bg-tea-2 text-tea px-3 py-1.5 font-semibold animate-pulse">
                <Icon name="wait" size={18} strokeWidth={2.2} />
                {t('review.extracting')}
              </span>
            )}
          </div>
          <ActionButton tone="paper" icon="ledger" onClick={loadSampleData} disabled={isExtracting}>
            {t('review.loadSample')}
          </ActionButton>
        </div>

        {/* Handwritten test pages: tap one and Gemini reads it live */}
        <div className="pt-2">
          <p className="font-semibold text-ink">{t('review.gallery.title')}</p>
          <p className="text-sm text-ink-3 mt-0.5">{t('review.gallery.hint')}</p>
          <div className="mt-3 grid grid-cols-3 gap-3 sm:gap-4">
            {GALLERY.map((page) => (
              <button
                key={page.name}
                type="button"
                disabled={isExtracting}
                onClick={() => void readGalleryPage(page)}
                className="group text-left rounded-2xl overflow-hidden border border-rule bg-card hover:border-tea focus-visible:outline-3 focus-visible:outline-tea disabled:opacity-60 disabled:cursor-wait"
              >
                <img src={page.src} alt={t(page.label)} loading="lazy" className="w-full aspect-[3/4] object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]" />
                <span className="block px-3 py-2 text-sm font-medium text-ink">{t(page.label)}</span>
              </button>
            ))}
          </div>
        </div>

        {savedNote && (
          <div role="status" className="rounded-2xl bg-amber-2 text-amber px-4 py-3 flex items-start gap-2 font-medium">
            <Icon name="note" size={20} strokeWidth={2.2} className="shrink-0 mt-0.5" />
            <span>{t('review.gallery.saved')}</span>
          </div>
        )}

        {errorMessage && (
          <div role="alert" className="rounded-2xl bg-alert-2 text-alert px-4 py-3 flex items-start gap-2 font-medium">
            <Icon name="warning" size={20} strokeWidth={2.2} className="shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}
      </section>

      {/* Review counters */}
      {rows.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-[auto_auto_1fr] gap-4 items-stretch">
          <UnitReadout value={String(rows.length)} unit="" label={t('review.totalExtracted')} />
          <UnitReadout value={String(pendingCount)} unit="" label={t('review.flaggedCount')} />
          {pendingCount > 0 ? (
            <div className="col-span-2 md:col-span-1 rounded-2xl bg-amber-2 text-amber px-4 py-3 flex items-center gap-3 font-semibold">
              <Icon name="warning" size={22} strokeWidth={2.2} className="shrink-0" />
              {t('review.pendingReviewNotice', { count: pendingCount })}
            </div>
          ) : (
            <div className="col-span-2 md:col-span-1 rounded-2xl bg-tea-2 text-tea px-4 py-3 flex items-center gap-3 font-semibold">
              <Icon name="check" size={22} strokeWidth={2.6} className="shrink-0" />
              {t('review.allReviewedNotice')}
            </div>
          )}
          {nameCheckSkipped && (
            <p className="col-span-2 md:col-span-3 text-sm text-ink-2">{t('review.nameCheckSkipped')}</p>
          )}
        </div>
      )}

      {/* Extracted rows */}
      {rows.length > 0 ? (
        <div className="overflow-x-auto bg-card border border-rule rounded-3xl shadow-[var(--shadow-hard-sm)]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-rule text-ink-3 text-sm font-medium">
                <th scope="col" className="w-11 pl-4 pr-2 py-3 text-center font-medium">
                  #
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
                  <th key={key} scope="col" className={`px-3 py-3 font-medium whitespace-nowrap ${align}`}>
                    {t(`review.table.${key}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {rows.map((row, index) => {
                const isPending = row.needs_review && !row.is_resolved
                const pct = Math.round(row.confidence * 100)
                const low = row.confidence < 0.85
                return (
                  <tr
                    key={`${row.worker_no}-${row.date}-${index}`}
                    className={`transition-colors ${isPending ? 'bg-amber-2/60' : 'hover:bg-paper'}`}
                  >
                    <td className="pl-4 pr-2 py-2.5 text-center tabular text-ink-3">{index + 1}</td>

                    {/* Worker No */}
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="w-8 h-8 shrink-0 grid place-items-center rounded-full bg-tea-2 text-tea text-xs font-bold"
                        >
                          {row.name.trim().charAt(0) || '?'}
                        </span>
                        <span className="tabular font-semibold text-ink">{row.worker_no}</span>
                      </span>
                    </td>

                    {/* Name (editable) */}
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={row.name}
                          aria-label={t('review.table.name')}
                          onChange={(e) => handleCellChange(index, 'name', e.target.value)}
                          className={`${inputClass} w-44`}
                        />
                        {row.grade && (
                          <span title={t('review.gradeTitle', { grade: row.grade })}>
                            <Tag tone="cinnamon">{row.grade}</Tag>
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Date (editable) */}
                    <td className="px-3 py-2.5">
                      <input
                        type="text"
                        value={row.date}
                        aria-label={t('review.table.date')}
                        onChange={(e) => handleCellChange(index, 'date', e.target.value)}
                        className={`${inputClass} w-32 tabular`}
                      />
                    </td>

                    {/* Present (toggle) */}
                    <td className="px-3 py-2.5 text-center">
                      <label className="inline-grid place-items-center min-w-11 min-h-11 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={row.present}
                          aria-label={t('review.table.present')}
                          onChange={(e) => handleCellChange(index, 'present', e.target.checked)}
                          className="w-5 h-5 rounded accent-tea cursor-pointer"
                        />
                      </label>
                    </td>

                    {/* Kg (flagged cells get an amber ring) */}
                    <td className="px-3 py-2.5">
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
                          className={`h-11 w-24 rounded-xl px-3 tabular font-bold text-right text-ink outline-none focus:ring-4 ${
                            isPending
                              ? 'border border-amber bg-white ring-2 ring-amber/30 focus:ring-amber/30'
                              : 'border border-rule bg-white focus:border-tea focus:ring-tea/15'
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
                          <div className="hidden group-hover/tip:block group-focus-within/tip:block absolute z-20 bottom-full left-0 mb-2 w-64 rounded-2xl border border-rule bg-card shadow-[var(--shadow-lift)] p-3 text-sm text-ink">
                            <span className="flex items-center gap-1.5 text-amber font-semibold mb-1">
                              <Icon name="warning" size={14} strokeWidth={2.4} />
                              {t('review.table.reasons')}
                            </span>
                            <ul className="list-disc pl-4 space-y-0.5 text-ink-2">
                              {row.review_reasons.map((r, i) => (
                                <li key={i}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Confidence meter */}
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          role="meter"
                          aria-label={t('review.table.confidence')}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={pct}
                          className="relative block w-20 h-1.5 rounded-full bg-paper-3 overflow-hidden"
                        >
                          <span
                            className={`absolute inset-y-0 left-0 rounded-full ${low ? 'bg-amber' : 'bg-tea'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </span>
                        <span className={`tabular text-sm font-semibold ${low ? 'text-amber' : 'text-ink-2'}`}>
                          {pct}%
                        </span>
                      </div>
                    </td>

                    {/* Raw Text */}
                    <td className="px-3 py-2.5 max-w-[180px]">
                      <span
                        className="block truncate rounded-lg bg-paper-2 px-2 py-1 text-xs text-ink-2"
                        title={row.raw_text}
                      >
                        {row.raw_text}
                      </span>
                    </td>

                    {/* Review Status */}
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {isPending ? (
                        <Tag tone="signal" icon="warning">
                          {t('review.table.needsReview')}
                        </Tag>
                      ) : (
                        <Tag tone="tea" icon="check">
                          {t('review.table.reviewed')}
                        </Tag>
                      )}
                    </td>

                    {/* Resolve toggle */}
                    <td className="px-3 py-2.5 pr-4 text-center">
                      {row.needs_review && (
                        <button
                          type="button"
                          onClick={() => toggleResolved(index)}
                          aria-pressed={row.is_resolved}
                          className={`press inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-full font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                            row.is_resolved
                              ? 'bg-tea text-white shadow-[var(--shadow-hard-sm)]'
                              : 'bg-card text-ink border border-rule hover:bg-paper-2'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`grid place-items-center w-5 h-5 rounded-full ${
                              row.is_resolved ? 'bg-white/20' : 'border-2 border-ink-3'
                            }`}
                          >
                            {row.is_resolved && <Icon name="check" size={13} strokeWidth={3} />}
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
        <div className="bg-card border border-rule rounded-3xl shadow-[var(--shadow-hard-sm)] overflow-hidden grid sm:grid-cols-[1fr_14rem]">
          <div className="px-6 py-10 sm:py-12 flex flex-col items-center sm:items-start text-center sm:text-left gap-3 text-ink-2">
            <IconPlate name="ledger" tone="tea" />
            <p className="text-base sm:text-lg max-w-md">{t('review.noData')}</p>
          </div>
          <img src={PHOTOS.teaBuds} alt="" className="hidden sm:block w-full h-full object-cover" />
        </div>
      )}

      {/* Confirm bar */}
      {rows.length > 0 && (
        <div className="sticky bottom-4 z-30">
          <Machine className="px-5 sm:px-6 py-4 shadow-[var(--shadow-lift)]">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-sm sm:text-base text-steel">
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
                className="w-full sm:w-auto px-7 min-h-14 text-lg"
              >
                {isSending ? t('review.processing') : t('review.confirmButton')}
              </ActionButton>
            </div>
          </Machine>
        </div>
      )}
    </Page>
  )
}
