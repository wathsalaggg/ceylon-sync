import { useState, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import type { ReconciliationReport } from '../types'
import { formatRupees } from '../utils/money'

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
        throw new Error('Failed to load demo factory reconciliation')
      }
      const data: ReconciliationReport = await response.json()
      setReport(data)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error loading demo data'
      setErrorMessage(msg)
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
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.detail || 'Factory slip reconciliation failed')
      }

      const data: ReconciliationReport = await response.json()
      setReport(data)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error checking factory slip'
      setErrorMessage(msg)
    } finally {
      setIsLoading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full flex-1 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-emerald-900/40">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-2xl" role="img" aria-label="Factory">
              🏭
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {t('factory.title')}
            </h1>
          </div>
          <p className="text-sm text-slate-300 max-w-2xl">
            {t('factory.subtitle')}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={loadDemoFactoryCheck}
            disabled={isLoading}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs sm:text-sm shadow-md transition-all duration-150 cursor-pointer flex items-center gap-2"
          >
            <span>📊</span>
            <span>{isLoading ? t('factory.checking') : t('factory.loadDemo')}</span>
          </button>

          <label className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold text-xs sm:text-sm border border-emerald-700/50 shadow-md transition-all duration-150 cursor-pointer flex items-center gap-2">
            <span>📷</span>
            <span>{t('factory.uploadSlip')}</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileUpload}
              disabled={isLoading}
            />
          </label>
        </div>
      </div>

      {/* Error Message */}
      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-sm flex items-center gap-3">
          <span className="text-xl">⚠️</span>
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-emerald-400">
          <div className="w-8 h-8 border-4 border-emerald-400 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium">{t('factory.checking')}</p>
        </div>
      )}

      {/* Main Content when report is loaded */}
      {!isLoading && report && (
        <div className="flex flex-col gap-6">
          {/* Discrepancy Alert Banner */}
          {report.discrepancy_count > 0 ? (
            <div className="p-5 rounded-2xl bg-amber-950/60 border border-amber-500/50 text-amber-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
              <div className="flex items-start sm:items-center gap-3">
                <span className="text-2xl sm:text-3xl">⚠️</span>
                <div>
                  <h2 className="font-bold text-base sm:text-lg text-amber-200">
                    {t('factory.shortageAlert', {
                      count: report.discrepancy_count,
                      missing: report.total_missing_kg.toFixed(1),
                    })}
                  </h2>
                  <p className="text-xs sm:text-sm text-amber-300/80 mt-0.5">
                    {t('factory.toleranceNote')}
                  </p>
                </div>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <div className="text-xs uppercase tracking-wider text-amber-300/90 font-medium">
                  {t('factory.estimatedLoss')}
                </div>
                <div className="text-xl sm:text-2xl font-black text-rose-400">
                  {report.total_estimated_underpayment_display}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-sm flex items-center gap-3">
              <span className="text-xl">✅</span>
              <span>{t('factory.noDiscrepancy')}</span>
            </div>
          )}

          {/* Audit Summary Stat Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-emerald-900/40 backdrop-blur-sm">
              <span className="text-xs text-slate-300 uppercase tracking-wide block mb-1">
                {t('factory.factoryName')}
              </span>
              <span className="text-sm font-bold text-white block truncate" title={report.factory_name}>
                {report.factory_name}
              </span>
              <span className="text-xs text-emerald-400 mt-1 block">
                {report.month}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/60 border border-emerald-900/40 backdrop-blur-sm">
              <span className="text-xs text-slate-300 uppercase tracking-wide block mb-1">
                {t('factory.totalEstateKg')}
              </span>
              <span className="text-lg sm:text-2xl font-bold text-emerald-300 block">
                {report.total_estate_kg.toFixed(1)} <span className="text-xs font-normal">kg</span>
              </span>
              <span className="text-xs text-slate-300 mt-1 block">
                {report.total_delivery_days} days
              </span>
            </div>

            <div className="p-4 rounded-xl bg-slate-900/60 border border-emerald-900/40 backdrop-blur-sm">
              <span className="text-xs text-slate-300 uppercase tracking-wide block mb-1">
                {t('factory.totalFactoryKg')}
              </span>
              <span className="text-lg sm:text-2xl font-bold text-teal-300 block">
                {report.total_factory_kg.toFixed(1)} <span className="text-xs font-normal">kg</span>
              </span>
              <span className="text-xs text-slate-300 mt-1 block">
                Accepted weight
              </span>
            </div>

            <div className={`p-4 rounded-xl bg-slate-900/60 border backdrop-blur-sm ${
              report.total_missing_kg > 0 ? 'border-rose-500/40 bg-rose-950/20' : 'border-emerald-900/40'
            }`}>
              <span className="text-xs text-slate-300 uppercase tracking-wide block mb-1">
                {t('factory.missingKg')}
              </span>
              <span className={`text-lg sm:text-2xl font-bold block ${
                report.total_missing_kg > 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}>
                {report.total_missing_kg.toFixed(1)} <span className="text-xs font-normal">kg</span>
              </span>
              <span className="text-xs text-slate-300 mt-1 block">
                {report.discrepancy_count} shortage days
              </span>
            </div>

            <div className={`p-4 rounded-xl bg-slate-900/60 border backdrop-blur-sm col-span-2 lg:col-span-1 ${
              report.total_estimated_underpayment_cents > 0 ? 'border-rose-500/40 bg-rose-950/20' : 'border-emerald-900/40'
            }`}>
              <span className="text-xs text-slate-300 uppercase tracking-wide block mb-1">
                {t('factory.estimatedLoss')}
              </span>
              <span className={`text-lg sm:text-2xl font-black block ${
                report.total_estimated_underpayment_cents > 0 ? 'text-rose-400' : 'text-emerald-400'
              }`}>
                {report.total_estimated_underpayment_display}
              </span>
              <span className="text-xs text-slate-300 mt-1 block">
                At Rs 180.00/kg
              </span>
            </div>
          </div>

          {/* Detailed Daily Breakdown Table */}
          <div className="rounded-2xl border border-emerald-900/50 bg-slate-900/60 backdrop-blur-md overflow-hidden shadow-xl">
            <div className="p-4 sm:p-5 border-b border-emerald-900/40 flex items-center justify-between">
              <h2 className="font-bold text-white text-base sm:text-lg flex items-center gap-2">
                <span>📋</span>
                <span>{t('factory.summaryTitle')}</span>
              </h2>
              <span className="text-xs text-slate-300">
                {report.records.length} delivery records
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-950/80 text-slate-300 border-b border-emerald-900/40 uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">{t('factory.table.date')}</th>
                    <th className="py-3 px-4 text-right">{t('factory.table.estateKg')}</th>
                    <th className="py-3 px-4 text-right">{t('factory.table.factoryKg')}</th>
                    <th className="py-3 px-4 text-right">{t('factory.table.diffKg')}</th>
                    <th className="py-3 px-4 text-right">{t('factory.table.missingKg')}</th>
                    <th className="py-3 px-4 text-right">{t('factory.table.rate')}</th>
                    <th className="py-3 px-4 text-right">{t('factory.table.loss')}</th>
                    <th className="py-3 px-4 text-center">{t('factory.table.status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {report.records.map((row) => {
                    const isShortage = row.status === 'shortage'
                    const isExcess = row.status === 'excess'
                    return (
                      <tr
                        key={row.date}
                        className={`transition-colors ${
                          isShortage
                            ? 'bg-rose-950/20 hover:bg-rose-950/30'
                            : 'hover:bg-slate-800/40'
                        }`}
                      >
                        <td className="py-3 px-4 font-mono font-medium text-slate-200">
                          {row.date}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-emerald-300">
                          {row.estate_kg.toFixed(1)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-teal-300">
                          {row.factory_kg.toFixed(1)}
                        </td>
                        <td className={`py-3 px-4 text-right font-mono font-medium ${
                          isShortage ? 'text-rose-400' : isExcess ? 'text-sky-400' : 'text-slate-300'
                        }`}>
                          {row.difference_kg > 0 ? `+${row.difference_kg.toFixed(1)}` : row.difference_kg.toFixed(1)}
                        </td>
                        <td className={`py-3 px-4 text-right font-mono font-bold ${
                          isShortage ? 'text-rose-400' : 'text-slate-300'
                        }`}>
                          {row.missing_kg > 0 ? row.missing_kg.toFixed(1) : '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-300">
                          {formatRupees(row.rate_cents)}
                        </td>
                        <td className={`py-3 px-4 text-right font-mono font-bold ${
                          row.estimated_loss_cents > 0 ? 'text-rose-400' : 'text-slate-300'
                        }`}>
                          {row.estimated_loss_cents > 0 ? formatRupees(row.estimated_loss_cents) : '—'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                              isShortage
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                : isExcess
                                ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            }`}
                          >
                            {isShortage
                              ? t('factory.table.shortage')
                              : isExcess
                              ? t('factory.table.excess')
                              : t('factory.table.matched')}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Empty State Prompt */}
      {!isLoading && !report && (
        <div className="my-auto py-16 flex flex-col items-center justify-center text-center gap-6 p-8 rounded-3xl bg-slate-900/40 border border-emerald-900/30">
          <div className="w-20 h-20 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-4xl">
            🏭
          </div>
          <div className="max-w-md">
            <h2 className="text-xl font-bold text-white mb-2">
              {t('factory.title')}
            </h2>
            <p className="text-sm text-slate-300">
              {t('factory.subtitle')}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={loadDemoFactoryCheck}
              className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow-lg shadow-emerald-500/20 transition-all cursor-pointer flex items-center gap-2 text-sm"
            >
              <span>📊</span>
              <span>{t('factory.loadDemo')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
