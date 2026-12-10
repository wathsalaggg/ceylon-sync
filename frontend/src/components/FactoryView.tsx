import { useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { ReconciliationReport } from '../types'
import { formatRupees } from '../utils/money'
import { Icon } from './kit/icons'
import { ActionButton, IconPlate, Page, PhotoBanner, RupeeReadout, Tag, UnitReadout } from './kit/parts'
import { PHOTOS } from './kit/photos'

export function FactoryView() {
  const { t } = useTranslation()

  const [report, setReport] = useState<ReconciliationReport | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Reason codes come from the backend review rules; translate them, falling back to the English reason.
  const reviewReasons = (codes: string[] = [], reasons: string[] = []) =>
    codes.map((code, i) => t(`factory.slipReview.codes.${code}`, { defaultValue: reasons[i] ?? code }))

  const loadDemoFactoryCheck = async () => {
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const response = await fetch('/api/demo/factory/check')
      if (!response.ok) {
        throw new Error('demo factory check failed')
      }
      const data: ReconciliationReport = await response.json()
      setReport(data)
    } catch {
      setErrorMessage(t('factory.errorLoad'))
    } finally {
      setIsLoading(false)
    }
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsLoading(true)
    setErrorMessage(null)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const response = await fetch('/api/factory/check', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error('factory check failed')
      }

      const data: ReconciliationReport = await response.json()
      setReport(data)
    } catch {
      setErrorMessage(t('factory.errorCheck'))
    } finally {
      setIsLoading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  // Flagged slip rows that do not sit on a reconciled day (e.g. unreadable date) are listed under the notice.
  const recordDates = new Set(report?.records.map((r) => r.date) ?? [])
  const unplacedReviews = (report?.slip_reviews ?? []).filter((r) => !r.date || !recordDates.has(r.date.trim()))

  return (
    <Page>
      <PhotoBanner
        photo="factoryMachine"
        eyebrow={t('nav.factory')}
        title={t('factory.title')}
        subtitle={t('factory.subtitle')}
      />

      {/* Controls: drop zone for a slip photo, or the demo slips. */}
      <section className="bg-card border border-rule rounded-3xl shadow-[var(--shadow-hard-sm)] p-4 sm:p-5 grid gap-4 md:grid-cols-[1fr_auto] items-center">
        <label
          className={`relative block overflow-hidden rounded-2xl border-2 border-dashed border-tea/35 bg-tea-2/40 p-4 sm:p-5 transition-colors focus-within:outline-3 focus-within:outline-tea focus-within:outline-offset-2 ${
            isLoading ? 'cursor-wait opacity-80' : 'cursor-pointer hover:bg-tea-2/70 hover:border-tea/60'
          }`}
        >
          {isLoading && (
            <div
              aria-hidden="true"
              className="scan-line absolute left-0 right-0 h-0.5 bg-signal shadow-[0_0_16px_4px_rgba(201,239,106,0.55)]"
            />
          )}
          <span className="relative flex items-center gap-4">
            <span className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 grid place-items-center rounded-2xl bg-tea text-white shadow-[var(--shadow-hard-sm)]">
              <Icon name="upload" size={30} strokeWidth={2} />
            </span>
            <span className="min-w-0">
              <span className="block font-bold tracking-tight text-xl sm:text-2xl text-ink">{t('factory.uploadSlip')}</span>
              <span className="block text-ink-2 mt-0.5">{t('factory.dragDrop')}</span>
            </span>
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={handleFileUpload}
            disabled={isLoading}
          />
        </label>

        <ActionButton
          onClick={loadDemoFactoryCheck}
          disabled={isLoading}
          icon="factory"
          tone="signal"
          className="w-full md:w-auto md:min-h-14 md:px-6"
        >
          {isLoading ? t('factory.checking') : t('factory.loadDemo')}
        </ActionButton>
      </section>

      {/* Error Message */}
      {errorMessage && (
        <div role="alert" className="rounded-2xl bg-alert-2 text-alert font-semibold px-4 py-3 flex items-center gap-2">
          <Icon name="warning" size={20} strokeWidth={2.2} className="shrink-0" />
          {errorMessage}
        </div>
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <p className="py-6 flex items-center justify-center" aria-live="polite">
          <span className="inline-flex items-center gap-2 rounded-full bg-tea-2 text-tea px-4 py-2 font-semibold animate-pulse">
            <Icon name="scale" size={20} />
            {t('factory.checking')}
          </span>
        </p>
      )}

      {/* Reconciliation report */}
      {!isLoading && report && (
        <div className="space-y-6">
          {/* Discrepancy banner */}
          {report.discrepancy_count > 0 ? (
            <div
              role="status"
              className="rounded-3xl bg-alert-2 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <IconPlate name="warning" tone="alert" solid size="md" />
                <div>
                  <h2 className="font-bold tracking-tight text-lg sm:text-xl leading-snug text-alert">
                    {t('factory.shortageAlert', {
                      count: report.discrepancy_count,
                      missing: report.total_missing_kg.toFixed(1),
                    })}
                  </h2>
                  <p className="text-ink-2 mt-1">{t('factory.toleranceNote')}</p>
                </div>
              </div>
              <div className="sm:text-right shrink-0">
                <span className="text-sm font-medium text-ink-2 block">{t('factory.estimatedLoss')}</span>
                <span className="tabular font-bold text-2xl text-alert whitespace-nowrap">
                  {report.total_estimated_underpayment_display}
                </span>
              </div>
            </div>
          ) : (
            <div
              role="status"
              className="rounded-3xl bg-tea-2 px-4 py-3.5 flex items-center gap-3 text-tea font-semibold text-lg"
            >
              <Icon name="check" size={22} strokeWidth={2.6} className="shrink-0" />
              <span>{t('factory.noDiscrepancy')}</span>
            </div>
          )}

          {/* Slip rows the AI was unsure about: the loss figure stays provisional until a person checks them */}
          {report.provisional && (report.needs_review_count ?? 0) > 0 && (
            <div role="status" className="rounded-2xl bg-amber-2 text-amber px-4 py-3 flex items-start gap-3">
              <Icon name="warning" size={22} strokeWidth={2.2} className="shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-semibold">{t('factory.provisionalNotice', { count: report.needs_review_count })}</p>
                <p className="text-ink-2 text-sm mt-0.5">{t('factory.provisionalHint')}</p>
                {unplacedReviews.length > 0 && (
                  <div className="mt-2">
                    <p className="text-sm font-semibold">{t('factory.unplacedTitle')}</p>
                    <ul className="mt-1 space-y-1 text-sm text-ink-2">
                      {unplacedReviews.map((r, i) => (
                        <li key={i} className="tabular">
                          <span className="font-semibold text-ink">{r.date || t('factory.slipReview.unknownDate')}</span>
                          {r.kg !== null && <> · {r.kg.toFixed(1)} kg</>}
                          {' · '}
                          {reviewReasons(r.review_codes, r.review_reasons).join('; ')}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Summary stat cards */}
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1.1fr] items-stretch">
            <div className="bg-card border border-rule rounded-3xl shadow-[var(--shadow-hard-sm)] overflow-hidden flex">
              <img src={PHOTOS.factoryFloor} alt="" className="hidden sm:block w-28 object-cover" />
              <div className="p-5 flex items-center gap-4 min-w-0">
                <IconPlate name="factory" tone="tea" />
                <div className="min-w-0">
                  <span className="text-sm font-medium text-ink-3 block">{t('factory.factoryName')}</span>
                  <p className="font-bold tracking-tight text-xl leading-tight text-ink truncate" title={report.factory_name}>
                    {report.factory_name}
                  </p>
                  <p className="tabular text-ink-2 mt-0.5">
                    <span className="sr-only">{t('factory.reportingMonth')}: </span>
                    {report.month}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <UnitReadout value={report.total_estate_kg.toFixed(1)} unit="kg" label={t('factory.totalEstateKg')} />
              <UnitReadout value={report.total_factory_kg.toFixed(1)} unit="kg" label={t('factory.totalFactoryKg')} />
              <UnitReadout value={report.total_missing_kg.toFixed(1)} unit="kg" label={t('factory.missingKg')} />
              <UnitReadout
                value={String(report.discrepancy_count)}
                unit={`/ ${report.total_delivery_days}`}
                label={t('factory.discrepancies')}
              />
            </div>

            <RupeeReadout
              size="md"
              tone={report.total_estimated_underpayment_cents > 0 ? 'alert' : 'tea'}
              cents={report.total_estimated_underpayment_cents}
              label={t('factory.estimatedLoss')}
            />
          </div>

          {/* Daily comparison table */}
          <section className="bg-card border border-rule rounded-3xl shadow-[var(--shadow-hard-sm)] overflow-hidden">
            <div className="px-5 py-4 border-b border-rule flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold tracking-tight text-xl text-ink flex items-center gap-3">
                <IconPlate name="ledger" tone="tea" size="md" />
                {t('factory.summaryTitle')}
              </h2>
              <span className="tabular text-sm font-medium text-ink-2 rounded-full bg-paper-2 px-3 py-1">
                {report.month} · {report.records.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-rule text-ink-3 text-sm font-medium">
                    <th aria-hidden="true" className="w-11 pl-4" />
                    {(
                      [
                        ['date', 'text-left'],
                        ['estateKg', 'text-right'],
                        ['factoryKg', 'text-right'],
                        ['diffKg', 'text-right'],
                        ['missingKg', 'text-right'],
                        ['rate', 'text-right'],
                        ['loss', 'text-right'],
                        ['status', 'text-center'],
                      ] as const
                    ).map(([key, align]) => (
                      <th key={key} scope="col" className={`py-3 px-3 font-medium whitespace-nowrap ${align}`}>
                        {t(`factory.table.${key}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="tabular divide-y divide-rule">
                  {report.records.map((row, i) => {
                    const isShortage = row.status === 'shortage'
                    const isExcess = row.status === 'excess'
                    const needsReview = row.needs_review === true
                    return (
                      <tr
                        key={row.date}
                        className={`transition-colors ${
                          needsReview
                            ? 'bg-amber-2/60 shadow-[inset_4px_0_0_var(--color-amber)]'
                            : isShortage
                              ? 'bg-amber-2/60'
                              : 'hover:bg-paper'
                        }`}
                      >
                        <td className="w-11 pl-4 text-center text-sm text-ink-3">{i + 1}</td>
                        <td className="py-3 px-3 font-semibold text-ink">
                          <span className="whitespace-nowrap">{row.date}</span>
                          {needsReview && (
                            <div className="mt-1.5 font-normal">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-2 text-amber font-semibold text-sm px-2.5 py-0.5 whitespace-nowrap">
                                <Icon name="warning" size={14} strokeWidth={2.4} />
                                {t('factory.slipReview.needsReview')}
                                {typeof row.confidence === 'number' && (
                                  <span className="tabular text-ink-2 font-medium">
                                    · {t('factory.slipReview.confidence', { pct: Math.round(row.confidence * 100) })}
                                  </span>
                                )}
                              </span>
                              <span className="sr-only">{t('factory.slipReview.reasons')}: </span>
                              <ul className="list-disc pl-4 mt-1 space-y-0.5 text-sm text-ink-2 min-w-48">
                                {reviewReasons(row.review_codes, row.review_reasons).map((reason, j) => (
                                  <li key={j}>{reason}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right text-ink">{row.estate_kg.toFixed(1)}</td>
                        <td className="py-3 px-3 text-right text-ink">{row.factory_kg.toFixed(1)}</td>
                        <td
                          className={`py-3 px-3 text-right font-semibold ${
                            isShortage ? 'text-alert' : isExcess ? 'text-sky' : 'text-ink-2'
                          }`}
                        >
                          {row.difference_kg > 0 ? `+${row.difference_kg.toFixed(1)}` : row.difference_kg.toFixed(1)}
                        </td>
                        <td className={`py-3 px-3 text-right font-bold ${isShortage ? 'text-alert' : 'text-ink-3'}`}>
                          {row.missing_kg > 0 ? row.missing_kg.toFixed(1) : '—'}
                        </td>
                        <td className="py-3 px-3 text-right text-ink-2 whitespace-nowrap">{formatRupees(row.rate_cents)}</td>
                        <td
                          className={`py-3 px-3 text-right font-bold whitespace-nowrap ${
                            row.estimated_loss_cents > 0 ? 'text-alert' : 'text-ink-3'
                          }`}
                        >
                          {row.estimated_loss_cents > 0 ? formatRupees(row.estimated_loss_cents) : '—'}
                        </td>
                        <td className="py-3 px-3 pr-4 text-center whitespace-nowrap">
                          {isShortage ? (
                            <Tag tone="alert" icon="warning">
                              {t('factory.table.shortage')}
                            </Tag>
                          ) : isExcess ? (
                            <Tag tone="sky" icon="trend">
                              {t('factory.table.excess')}
                            </Tag>
                          ) : (
                            <Tag tone="tea" icon="check">
                              {t('factory.table.matched')}
                            </Tag>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </Page>
  )
}
