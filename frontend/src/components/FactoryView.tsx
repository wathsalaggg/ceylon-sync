import { useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { ReconciliationReport } from '../types'
import { formatRupees } from '../utils/money'
import { Icon } from './kit/icons'
import { ActionButton, Caption, HazardBar, RupeeReadout, Stencil, Tag, UnitReadout } from './kit/parts'

export function FactoryView() {
  const { t } = useTranslation()

  const [report, setReport] = useState<ReconciliationReport | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)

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

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <header>
        <Stencil className="text-cinnamon">{t('nav.factory')}</Stencil>
        <h1 className="mt-2 font-display font-extrabold uppercase leading-[0.95] text-4xl sm:text-5xl text-ink">
          {t('factory.title')}
        </h1>
        <p className="text-ink-2 text-lg mt-2 max-w-3xl">{t('factory.subtitle')}</p>
      </header>

      {/* Controls: the scanner bed for a slip photo, or the demo slips. */}
      <div className="grid gap-4 md:grid-cols-[1fr_auto] items-stretch">
        <label
          className={`relative block rounded-md border-[2.5px] border-dashed border-ink bg-paper-2 p-4 sm:p-5 overflow-hidden focus-within:outline-3 focus-within:outline-signal focus-within:outline-offset-2 ${
            isLoading ? 'cursor-wait opacity-80' : 'cursor-pointer hover:bg-paper-3'
          }`}
        >
          {isLoading && (
            <div
              aria-hidden="true"
              className="scan-line absolute left-0 right-0 h-1 bg-signal shadow-[0_0_18px_4px_rgba(244,180,0,0.6)]"
            />
          )}
          <span className="relative flex items-center gap-4">
            <span className="w-16 h-16 shrink-0 grid place-items-center rounded-md border-2 border-ink bg-ink text-signal shadow-[var(--shadow-hard-sm)]">
              <Icon name="upload" size={34} strokeWidth={2.2} />
            </span>
            <span className="min-w-0">
              <span className="block font-display font-bold uppercase tracking-[0.04em] text-2xl text-ink">
                {t('factory.uploadSlip')}
              </span>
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
          className="md:self-center md:min-h-16 md:px-6"
        >
          {isLoading ? t('factory.checking') : t('factory.loadDemo')}
        </ActionButton>
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div role="alert">
          <HazardBar className="rounded-t-md border-2 border-b-0 border-ink" />
          <p className="border-2 border-ink rounded-b-md bg-alert-2 text-alert font-semibold text-lg px-4 py-3 flex items-center gap-2">
            <Icon name="warning" size={22} strokeWidth={2.4} className="shrink-0" />
            {errorMessage}
          </p>
        </div>
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <p
          className="py-6 flex items-center justify-center gap-2 font-display font-semibold uppercase tracking-[0.08em] text-xl text-ink-2"
          aria-live="polite"
        >
          <Icon name="scale" size={26} className="animate-pulse" />
          {t('factory.checking')}
        </p>
      )}

      {/* Weighbridge report */}
      {!isLoading && report && (
        <div className="space-y-6">
          {/* Discrepancy banner */}
          {report.discrepancy_count > 0 ? (
            <div role="status">
              <HazardBar className="rounded-t-md border-2 border-b-0 border-ink" />
              <div className="border-2 border-ink rounded-b-md bg-alert-2 shadow-[var(--shadow-hard)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="w-12 h-12 shrink-0 grid place-items-center rounded-md border-2 border-ink bg-alert text-paper">
                    <Icon name="warning" size={26} strokeWidth={2.4} />
                  </span>
                  <div>
                    <h2 className="font-display font-bold uppercase tracking-[0.03em] text-xl sm:text-2xl leading-tight text-alert">
                      {t('factory.shortageAlert', {
                        count: report.discrepancy_count,
                        missing: report.total_missing_kg.toFixed(1),
                      })}
                    </h2>
                    <p className="text-ink-2 mt-1">{t('factory.toleranceNote')}</p>
                  </div>
                </div>
                <div className="sm:text-right shrink-0">
                  <Caption className="text-ink-2 block">{t('factory.estimatedLoss')}</Caption>
                  <span className="font-mono tabular font-bold text-2xl text-alert whitespace-nowrap">
                    {report.total_estimated_underpayment_display}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div
              role="status"
              className="border-2 border-ink rounded-md bg-tea-2 shadow-[var(--shadow-hard)] px-4 py-3 flex items-center gap-3 text-tea font-semibold text-lg"
            >
              <Icon name="check" size={24} strokeWidth={2.6} className="shrink-0" />
              <span>{t('factory.noDiscrepancy')}</span>
            </div>
          )}

          {/* Summary readouts */}
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1.2fr]">
            <div className="border-2 border-ink rounded-md bg-[#fbf8f1] shadow-[var(--shadow-hard)] p-4 flex items-center gap-4">
              <span className="w-14 h-14 shrink-0 grid place-items-center rounded-md border-2 border-ink bg-ink text-paper">
                <Icon name="factory" size={30} strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <Caption className="text-ink-3 block">{t('factory.factoryName')}</Caption>
                <p className="font-display font-bold uppercase text-2xl leading-tight text-ink truncate" title={report.factory_name}>
                  {report.factory_name}
                </p>
                <p className="font-mono tabular text-ink-2">
                  <span className="sr-only">{t('factory.reportingMonth')}: </span>
                  {report.month}
                </p>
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

          {/* Daily breakdown as a ledger sheet */}
          <section className="bg-[#f9f5ec] border-2 border-ink rounded-md shadow-[var(--shadow-hard)] overflow-hidden">
            <div className="px-4 py-2.5 border-b-2 border-ink bg-paper-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display font-bold uppercase text-2xl flex items-center gap-2">
                <Icon name="ledger" size={24} strokeWidth={2.2} />
                {t('factory.summaryTitle')}
              </h2>
              <span className="font-mono tabular text-ink-2">
                {report.month} · {report.records.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b-2 border-ink">
                    <th aria-hidden="true" className="w-11 border-r-[1.5px] border-margin" />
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
                      <th
                        key={key}
                        scope="col"
                        className={`py-2.5 px-3 font-display font-semibold uppercase tracking-[0.06em] text-ink-2 whitespace-nowrap ${align}`}
                      >
                        {t(`factory.table.${key}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="font-mono tabular">
                  {report.records.map((row, i) => {
                    const isShortage = row.status === 'shortage'
                    const isExcess = row.status === 'excess'
                    return (
                      <tr
                        key={row.date}
                        className={`border-t border-rule first:border-t-0 ${isShortage ? 'bg-signal/25' : ''}`}
                      >
                        <td className="w-11 text-center text-sm text-ink-3 border-r-[1.5px] border-margin">{i + 1}</td>
                        <td className="py-2.5 px-3 font-medium text-ink whitespace-nowrap">{row.date}</td>
                        <td className="py-2.5 px-3 text-right text-ink">{row.estate_kg.toFixed(1)}</td>
                        <td className="py-2.5 px-3 text-right text-ink">{row.factory_kg.toFixed(1)}</td>
                        <td
                          className={`py-2.5 px-3 text-right font-semibold ${
                            isShortage ? 'text-alert' : isExcess ? 'text-sky' : 'text-ink-2'
                          }`}
                        >
                          {row.difference_kg > 0 ? `+${row.difference_kg.toFixed(1)}` : row.difference_kg.toFixed(1)}
                        </td>
                        <td className={`py-2.5 px-3 text-right font-bold ${isShortage ? 'text-alert' : 'text-ink-3'}`}>
                          {row.missing_kg > 0 ? row.missing_kg.toFixed(1) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right text-ink-2 whitespace-nowrap">{formatRupees(row.rate_cents)}</td>
                        <td
                          className={`py-2.5 px-3 text-right font-bold whitespace-nowrap ${
                            row.estimated_loss_cents > 0 ? 'text-alert' : 'text-ink-3'
                          }`}
                        >
                          {row.estimated_loss_cents > 0 ? formatRupees(row.estimated_loss_cents) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap">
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
    </div>
  )
}
