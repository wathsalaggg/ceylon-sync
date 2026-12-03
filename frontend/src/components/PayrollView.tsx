import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PayrollSummaryResponse, Payslip } from '../types'
import { formatRupees } from '../utils/money'

interface PayrollViewProps {
  payrollData: PayrollSummaryResponse | null
  onUpdatePayroll: (data: PayrollSummaryResponse) => void
}

export function PayrollView({ payrollData, onUpdatePayroll }: PayrollViewProps) {
  const { t, i18n } = useTranslation()
  const currentLang = (i18n.resolvedLanguage ?? i18n.language ?? 'ta').startsWith('si') ? 'si' : 'ta'

  const [isLoadingDemo, setIsLoadingDemo] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Audio player state
  const [audioWorkerNo, setAudioWorkerNo] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [selectedLang, setSelectedLang] = useState<'ta' | 'si'>(currentLang)
  const [audioError, setAudioError] = useState<string | null>(null)

  // Breakdown modal state
  const [activeModalPayslip, setActiveModalPayslip] = useState<Payslip | null>(null)

  const loadDemoPayroll = async () => {
    setIsLoadingDemo(true)
    setErrorMessage(null)
    try {
      const response = await fetch('/api/demo/payroll')
      if (!response.ok) {
        throw new Error('Failed to load demo estate payroll')
      }
      const data: PayrollSummaryResponse = await response.json()
      onUpdatePayroll(data)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error loading demo data'
      setErrorMessage(message)
    } finally {
      setIsLoadingDemo(false)
    }
  }

  const handlePlayAudio = async (workerNo: string) => {
    setAudioWorkerNo(workerNo)
    setIsPlaying(true)
    setAudioError(null)

    try {
      const response = await fetch(`/api/payslip/${workerNo}/audio?lang=${selectedLang}`, {
        method: 'POST',
      })

      if (!response.ok) {
        throw new Error(`Audio request failed with status ${response.status}`)
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const audio = new Audio(url)

      audio.onended = () => {
        setIsPlaying(false)
        setAudioWorkerNo(null)
        URL.revokeObjectURL(url)
      }

      audio.onerror = () => {
        setIsPlaying(false)
        setAudioWorkerNo(null)
        setAudioError('Playback failed. Please try again.')
        URL.revokeObjectURL(url)
      }

      await audio.play()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to play audio'
      setAudioError(message)
      setIsPlaying(false)
      setAudioWorkerNo(null)
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full">
      {/* Header and Action */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <span>🧮</span>
            <span>{t('payroll.title')}</span>
          </h1>
          <p className="text-slate-300 mt-1 text-sm sm:text-base">
            {t('payroll.subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={loadDemoPayroll}
          disabled={isLoadingDemo}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium shadow-md transition-colors flex items-center gap-2 cursor-pointer text-sm"
        >
          {isLoadingDemo ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>{t('payroll.loadingDemo')}</span>
            </>
          ) : (
            <>
              <span>📋</span>
              <span>{t('payroll.loadDemo')}</span>
            </>
          )}
        </button>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-sm">
          {errorMessage}
        </div>
      )}

      {audioError && (
        <div className="mb-6 p-4 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-200 text-sm">
          {audioError}
        </div>
      )}

      {/* Summary Cards */}
      {payrollData && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 mb-8">
          <div className="p-4 rounded-xl bg-slate-900/70 border border-emerald-900/40 backdrop-blur-sm">
            <span className="text-xs text-slate-400 block mb-1">
              {t('payroll.summary.workers')}
            </span>
            <span className="text-xl font-bold text-white">{payrollData.worker_count}</span>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/70 border border-emerald-900/40 backdrop-blur-sm">
            <span className="text-xs text-slate-400 block mb-1">
              {t('payroll.summary.daysWorked')}
            </span>
            <span className="text-xl font-bold text-white">
              {payrollData.total_days_present}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/70 border border-emerald-900/40 backdrop-blur-sm">
            <span className="text-xs text-slate-400 block mb-1">
              {t('payroll.summary.leafPlucked')}
            </span>
            <span className="text-xl font-bold text-teal-300">
              {payrollData.total_kg.toFixed(1)} kg
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/70 border border-emerald-900/40 backdrop-blur-sm">
            <span className="text-xs text-slate-400 block mb-1">
              {t('payroll.summary.gross')}
            </span>
            <span className="text-base font-bold text-white">
              {formatRupees(payrollData.total_gross_cents)}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/70 border border-emerald-900/40 backdrop-blur-sm">
            <span className="text-xs text-slate-400 block mb-1">
              {t('payroll.summary.epfEmployee')}
            </span>
            <span className="text-base font-bold text-amber-300">
              {formatRupees(payrollData.total_epf_employee_cents)}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/70 border border-emerald-900/40 backdrop-blur-sm">
            <span className="text-xs text-slate-400 block mb-1">
              {t('payroll.summary.advances')}
            </span>
            <span className="text-base font-bold text-rose-300">
              {formatRupees(payrollData.total_advances_cents)}
            </span>
          </div>

          <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/50 backdrop-blur-sm shadow-lg shadow-emerald-950/50">
            <span className="text-xs text-emerald-300 block mb-1">
              {t('payroll.summary.netPayable')}
            </span>
            <span className="text-base font-extrabold text-emerald-400">
              {formatRupees(payrollData.total_net_cents)}
            </span>
          </div>
        </div>
      )}

      {/* Voice Language Selector for Audio Payslips */}
      {payrollData && (
        <div className="flex items-center justify-between gap-4 bg-slate-900/40 border border-emerald-900/30 rounded-xl px-4 py-2.5 mb-6 text-xs sm:text-sm">
          <span className="text-slate-400 flex items-center gap-2">
            <span>🔊</span>
            <span>{t('payroll.table.audioLanguage')}:</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedLang('ta')}
              className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                selectedLang === 'ta'
                  ? 'bg-emerald-600 text-white font-semibold'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              தமிழ் (Tamil)
            </button>
            <button
              type="button"
              onClick={() => setSelectedLang('si')}
              className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                selectedLang === 'si'
                  ? 'bg-emerald-600 text-white font-semibold'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              සිංහල (Sinhala)
            </button>
          </div>
        </div>
      )}

      {/* Payslip Table */}
      {payrollData && payrollData.payslips.length > 0 ? (
        <div className="overflow-x-auto rounded-2xl border border-emerald-900/50 bg-slate-900/80 shadow-2xl mb-8">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-emerald-800/50 bg-slate-950/60 text-slate-300">
                <th className="p-3.5 font-semibold">{t('payroll.table.worker')}</th>
                <th className="p-3.5 font-semibold text-center">{t('payroll.table.days')}</th>
                <th className="p-3.5 font-semibold text-right">{t('payroll.table.leaf')}</th>
                <th className="p-3.5 font-semibold text-right">{t('payroll.table.basic')}</th>
                <th className="p-3.5 font-semibold text-right">{t('payroll.table.overKilo')}</th>
                <th className="p-3.5 font-semibold text-right">{t('payroll.table.allowance')}</th>
                <th className="p-3.5 font-semibold text-right">{t('payroll.table.gross')}</th>
                <th className="p-3.5 font-semibold text-right">{t('payroll.table.epf')}</th>
                <th className="p-3.5 font-semibold text-right">{t('payroll.table.advances')}</th>
                <th className="p-3.5 font-semibold text-right">{t('payroll.table.net')}</th>
                <th className="p-3.5 font-semibold text-center">{t('payroll.table.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {payrollData.payslips.map((slip) => {
                const isThisPlaying = isPlaying && audioWorkerNo === slip.worker_no
                return (
                  <tr
                    key={slip.worker_no || slip.worker_name}
                    className="hover:bg-slate-800/40 transition-colors"
                  >
                    {/* Worker Info */}
                    <td className="p-3.5">
                      <div className="font-semibold text-white">{slip.worker_name}</div>
                      <div className="font-mono text-xs text-emerald-400">{slip.worker_no}</div>
                    </td>

                    {/* Days */}
                    <td className="p-3.5 text-center font-mono text-slate-300">
                      {slip.days_present}
                    </td>

                    {/* Leaf kg */}
                    <td className="p-3.5 text-right font-mono text-teal-300">
                      {slip.total_kg.toFixed(1)}
                    </td>

                    {/* Basic */}
                    <td className="p-3.5 text-right font-mono text-slate-300">
                      {formatRupees(slip.basic_pay)}
                    </td>

                    {/* Over kilo */}
                    <td className="p-3.5 text-right font-mono text-slate-300">
                      {formatRupees(slip.over_kilo_pay)}
                    </td>

                    {/* Allowances */}
                    <td className="p-3.5 text-right font-mono text-slate-300">
                      {formatRupees(slip.allowances)}
                    </td>

                    {/* Gross */}
                    <td className="p-3.5 text-right font-mono font-semibold text-white">
                      {formatRupees(slip.gross)}
                    </td>

                    {/* EPF (8%) */}
                    <td className="p-3.5 text-right font-mono text-amber-300">
                      {formatRupees(slip.epf_employee)}
                    </td>

                    {/* Advance */}
                    <td className="p-3.5 text-right font-mono text-rose-300">
                      {formatRupees(slip.advance_deducted)}
                    </td>

                    {/* Net Pay */}
                    <td className="p-3.5 text-right font-mono font-bold text-emerald-400 bg-emerald-950/20">
                      {formatRupees(slip.net)}
                    </td>

                    {/* Actions: Play Audio + View Breakdown */}
                    <td className="p-3.5 text-center">
                      <div className="flex items-center justify-center gap-2">
                        {slip.worker_no && (
                          <button
                            type="button"
                            onClick={() => handlePlayAudio(slip.worker_no!)}
                            disabled={isPlaying}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-all flex items-center gap-1 ${
                              isThisPlaying
                                ? 'bg-amber-500 text-slate-950 font-bold animate-pulse'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow'
                            }`}
                            title={t('payroll.table.playAudio')}
                          >
                            <span>{isThisPlaying ? '🔊' : '▶️'}</span>
                            <span>
                              {isThisPlaying
                                ? t('payroll.table.playingAudio')
                                : t('payroll.table.playAudio')}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setActiveModalPayslip(slip)}
                          className="px-2 py-1 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer transition-colors"
                          title={t('payroll.table.breakdown')}
                        >
                          📄
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-16 text-center rounded-2xl border border-dashed border-emerald-800/40 bg-slate-900/30 text-slate-400">
          <p className="text-base mb-4">{t('payroll.emptyNotice')}</p>
          <button
            type="button"
            onClick={loadDemoPayroll}
            disabled={isLoadingDemo}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-medium shadow-md transition-colors inline-flex items-center gap-2 cursor-pointer text-sm"
          >
            📋 {t('payroll.loadDemo')}
          </button>
        </div>
      )}

      {/* Payslip Breakdown Modal */}
      {activeModalPayslip && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-emerald-700/60 rounded-2xl p-6 max-w-xl w-full shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <div>
                <h3 className="text-lg font-bold text-white">
                  {t('payroll.breakdownTitle')}
                </h3>
                <p className="text-xs text-emerald-400">
                  {activeModalPayslip.worker_name} ({activeModalPayslip.worker_no})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveModalPayslip(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2 mb-6 text-xs sm:text-sm text-slate-300">
              {activeModalPayslip.breakdown.map((line, idx) => (
                <div
                  key={idx}
                  className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/50 flex items-center justify-between"
                >
                  <span>{line}</span>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setActiveModalPayslip(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium cursor-pointer"
              >
                {t('payroll.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
