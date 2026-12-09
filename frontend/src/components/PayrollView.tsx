import { Fragment, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PayrollSummaryResponse, Payslip } from '../types'
import { formatRupees } from '../utils/money'
import { Icon } from './kit/icons'
import { ActionButton, Caption, HazardBar, RupeeReadout, Stencil, Tag, UnitReadout } from './kit/parts'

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
        throw new Error('demo payroll failed')
      }
      const data: PayrollSummaryResponse = await response.json()
      onUpdatePayroll(data)
    } catch {
      setErrorMessage(t('payroll.errorLoad'))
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
        throw new Error('payslip audio failed')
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
        setAudioError(t('payroll.errorAudio'))
        URL.revokeObjectURL(url)
      }

      await audio.play()
    } catch {
      setAudioError(t('payroll.errorAudio'))
      setIsPlaying(false)
      setAudioWorkerNo(null)
    }
  }

  const spinner = (
    <span aria-hidden="true" className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
  )

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
      {/* Header and Action */}
      <header className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div>
          <Stencil className="text-tea">{t('nav.payroll')}</Stencil>
          <h1 className="mt-2 font-display font-extrabold uppercase text-4xl sm:text-5xl leading-none text-ink">
            {t('payroll.title')}
          </h1>
          <p className="mt-2 text-ink-2 text-base sm:text-lg max-w-2xl">{t('payroll.subtitle')}</p>
        </div>

        <ActionButton
          onClick={loadDemoPayroll}
          disabled={isLoadingDemo}
          icon={isLoadingDemo ? undefined : 'ledger'}
          tone="ink"
          className="shrink-0"
        >
          {isLoadingDemo ? (
            <>
              {spinner}
              <span>{t('payroll.loadingDemo')}</span>
            </>
          ) : (
            <span>{t('payroll.loadDemo')}</span>
          )}
        </ActionButton>
      </header>

      {errorMessage && (
        <div role="alert" className="border-2 border-ink rounded-md overflow-hidden shadow-[var(--shadow-hard-sm)]">
          <HazardBar />
          <p className="bg-alert-2 text-alert px-4 py-3 font-semibold flex items-center gap-2">
            <Icon name="warning" size={20} strokeWidth={2.4} />
            {errorMessage}
          </p>
        </div>
      )}

      {audioError && (
        <div role="alert" className="border-2 border-ink rounded-md overflow-hidden shadow-[var(--shadow-hard-sm)]">
          <HazardBar />
          <p className="bg-alert-2 text-alert px-4 py-3 font-semibold flex items-center gap-2">
            <Icon name="speaker" size={20} strokeWidth={2.4} />
            {audioError}
          </p>
        </div>
      )}

      {/* Estate totals as machine readouts */}
      {payrollData && (
        <section aria-label={t('payroll.title')} className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5">
            <RupeeReadout
              size="xl"
              cents={payrollData.total_net_cents}
              label={t('payroll.summary.netPayable')}
              note={
                <span className="flex items-center gap-2">
                  <Icon name="users" size={20} />
                  <span className="font-mono tabular">{payrollData.worker_count}</span>
                  <span>{t('payroll.summary.workers')}</span>
                </span>
              }
            />
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <UnitReadout
                label={t('payroll.summary.workers')}
                value={String(payrollData.worker_count)}
                unit=""
              />
              <UnitReadout
                label={t('payroll.summary.daysWorked')}
                value={String(payrollData.total_days_present)}
                unit=""
              />
              <UnitReadout
                label={t('payroll.summary.leafPlucked')}
                value={payrollData.total_kg.toFixed(1)}
                unit="kg"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <RupeeReadout size="md" cents={payrollData.total_gross_cents} label={t('payroll.summary.gross')} />
              <RupeeReadout
                size="md"
                cents={payrollData.total_epf_employee_cents}
                label={t('payroll.summary.epfEmployee')}
              />
              <RupeeReadout size="md" cents={payrollData.total_etf_cents} label={t('payroll.summary.etf')} />
              <RupeeReadout
                size="md"
                tone="alert"
                cents={payrollData.total_advances_cents}
                label={t('payroll.summary.advances')}
              />
            </div>
          </div>
        </section>
      )}

      {/* Voice Language Selector for Audio Payslips */}
      {payrollData && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-2 border-ink rounded-md bg-[#fbf8f1] shadow-[var(--shadow-hard-sm)] px-4 py-3">
          <span className="flex items-center gap-2 text-ink">
            <span className="w-9 h-9 grid place-items-center rounded-sm border-2 border-ink bg-signal text-ink">
              <Icon name="speaker" size={20} strokeWidth={2.4} />
            </span>
            <Caption>{t('payroll.table.audioLanguage')}</Caption>
          </span>
          <div
            role="radiogroup"
            aria-label={t('payroll.table.audioLanguage')}
            className="grid grid-cols-2 border-2 border-ink rounded-md overflow-hidden"
          >
            {(['ta', 'si'] as const).map((lang, i) => {
              const on = selectedLang === lang
              return (
                <button
                  key={lang}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  lang={lang}
                  onClick={() => setSelectedLang(lang)}
                  className={`min-h-11 px-4 text-lg font-semibold cursor-pointer ${
                    i > 0 ? 'border-l-2 border-ink' : ''
                  } ${on ? 'bg-ink text-signal' : 'bg-[#fbf8f1] text-ink-2 hover:bg-paper-2'}`}
                >
                  {t(`languages.${lang}`)}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Payslip register */}
      {payrollData && payrollData.payslips.length > 0 ? (
        <div className="overflow-x-auto border-2 border-ink rounded-md bg-[#f9f5ec] shadow-[var(--shadow-hard)]">
          <table className="w-full text-left border-collapse text-sm sm:text-base">
            <thead>
              <tr className="bg-paper-2 border-b-2 border-ink text-ink">
                <th scope="col" className="w-11 min-w-11 px-2 border-r-[1.5px] border-margin" />
                <th scope="col" className="px-3 py-2.5">
                  <Caption>{t('payroll.table.worker')}</Caption>
                </th>
                <th scope="col" className="px-3 py-2.5 text-center">
                  <Caption>{t('payroll.table.days')}</Caption>
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  <Caption>{t('payroll.table.leaf')}</Caption>
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  <Caption>{t('payroll.table.basic')}</Caption>
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  <Caption>{t('payroll.table.overKilo')}</Caption>
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  <Caption>{t('payroll.table.allowance')}</Caption>
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  <Caption>{t('payroll.table.gross')}</Caption>
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  <Caption>{t('payroll.table.epf')}</Caption>
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  <Caption>{t('payroll.table.advances')}</Caption>
                </th>
                <th scope="col" className="px-3 py-2.5 text-right">
                  <Caption>{t('payroll.table.net')}</Caption>
                </th>
                <th scope="col" className="px-3 py-2.5 text-center">
                  <Caption>{t('payroll.table.actions')}</Caption>
                </th>
              </tr>
            </thead>
            <tbody>
              {payrollData.payslips.map((slip, idx) => {
                const isThisPlaying = isPlaying && audioWorkerNo === slip.worker_no
                const isOpen = activeModalPayslip === slip
                const rowKey = slip.worker_no || slip.worker_name || String(idx)
                const stubId = `payslip-stub-${idx}`
                return (
                  <Fragment key={rowKey}>
                    <tr className={`align-middle hover:bg-paper-2/60 ${idx > 0 ? 'border-t border-rule' : ''}`}>
                      {/* Line number in the margin */}
                      <td className="w-11 min-w-11 px-2 border-r-[1.5px] border-margin text-center font-mono text-ink-3 tabular">
                        {String(idx + 1).padStart(2, '0')}
                      </td>

                      {/* Worker Info */}
                      <td className="px-3 py-3">
                        <div className="font-semibold text-ink text-base sm:text-lg whitespace-nowrap">
                          {slip.worker_name}
                        </div>
                        <div className="font-mono text-sm text-ink-3">{slip.worker_no}</div>
                      </td>

                      <td className="px-3 py-3 text-center font-mono tabular text-ink-2">{slip.days_present}</td>
                      <td className="px-3 py-3 text-right font-mono tabular text-tea font-semibold">
                        {slip.total_kg.toFixed(1)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular text-ink-2 whitespace-nowrap">
                        {formatRupees(slip.basic_pay)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular text-ink-2 whitespace-nowrap">
                        {formatRupees(slip.over_kilo_pay)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular text-ink-2 whitespace-nowrap">
                        {formatRupees(slip.allowances)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular font-semibold text-ink whitespace-nowrap">
                        {formatRupees(slip.gross)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular text-sky whitespace-nowrap">
                        {formatRupees(slip.epf_employee)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular text-alert whitespace-nowrap">
                        {formatRupees(slip.advance_deducted)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular font-bold text-tea bg-tea-2/60 whitespace-nowrap">
                        {formatRupees(slip.net)}
                      </td>

                      {/* Actions: Play Audio + View Breakdown */}
                      <td className="px-3 py-2">
                        <div className="flex items-center justify-center gap-2">
                          {slip.worker_no && (
                            <button
                              type="button"
                              onClick={() => handlePlayAudio(slip.worker_no!)}
                              disabled={isPlaying}
                              title={t('payroll.table.playAudio')}
                              className={`press min-h-11 px-3 inline-flex items-center gap-2 rounded-md border-2 border-ink shadow-[var(--shadow-hard-sm)] font-display font-bold uppercase tracking-[0.06em] whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
                                isThisPlaying
                                  ? 'bg-ink text-signal animate-pulse'
                                  : 'bg-signal text-ink hover:brightness-105 disabled:opacity-45'
                              }`}
                            >
                              <Icon name={isThisPlaying ? 'speaker' : 'play'} size={18} strokeWidth={2.4} />
                              <span>
                                {isThisPlaying ? t('payroll.table.playingAudio') : t('payroll.table.playAudio')}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setActiveModalPayslip(isOpen ? null : slip)}
                            aria-expanded={isOpen}
                            aria-controls={isOpen ? stubId : undefined}
                            aria-label={t('payroll.table.breakdown')}
                            title={t('payroll.table.breakdown')}
                            className={`press min-h-11 min-w-11 grid place-items-center rounded-md border-2 border-ink shadow-[var(--shadow-hard-sm)] cursor-pointer ${
                              isOpen ? 'bg-ink text-paper' : 'bg-[#fbf8f1] text-ink hover:bg-paper-2'
                            }`}
                          >
                            <Icon name="payslip" size={20} strokeWidth={2.2} />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Payslip breakdown, printed as a tear-off stub */}
                    {isOpen && (
                      <tr className="border-t border-rule">
                        <td className="w-11 min-w-11 px-2 border-r-[1.5px] border-margin" />
                        <td colSpan={11} className="px-3 pb-4 pt-3">
                          <div
                            id={stubId}
                            className="max-w-2xl border-t-2 border-dashed border-ink-3 pt-3"
                          >
                            <div className="border-2 border-ink rounded-b-md bg-[#fbf8f1] shadow-[var(--shadow-hard-sm)]">
                              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-ink px-4 py-2.5">
                                <h3 className="font-display font-bold uppercase text-xl text-ink">
                                  {t('payroll.breakdownTitle')}
                                </h3>
                                <span className="font-mono text-sm text-ink-2">
                                  {slip.worker_name} ({slip.worker_no})
                                </span>
                              </div>
                              <ol className="font-mono text-sm sm:text-base text-ink-2">
                                {slip.breakdown.map((line, lineIdx) => (
                                  <li
                                    key={lineIdx}
                                    className={`px-4 py-2 ${lineIdx > 0 ? 'border-t border-dashed border-rule' : ''}`}
                                  >
                                    {line}
                                  </li>
                                ))}
                              </ol>
                              <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink px-4 py-3">
                                <span className="flex items-baseline gap-3">
                                  <Tag tone="tea">{t('payroll.table.net')}</Tag>
                                  <span className="font-mono tabular text-xl font-bold text-tea">
                                    {formatRupees(slip.net)}
                                  </span>
                                </span>
                                <ActionButton tone="paper" icon="cross" onClick={() => setActiveModalPayslip(null)}>
                                  {t('payroll.close')}
                                </ActionButton>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="border-2 border-dashed border-ink-3 rounded-md bg-[#fbf8f1] px-6 py-14 text-center">
          <Icon name="payslip" size={40} className="mx-auto text-ink-3" />
          <p className="mt-4 mb-6 text-lg text-ink-2 max-w-xl mx-auto">{t('payroll.emptyNotice')}</p>
          <ActionButton onClick={loadDemoPayroll} disabled={isLoadingDemo} icon="ledger" tone="signal">
            {t('payroll.loadDemo')}
          </ActionButton>
        </div>
      )}
    </div>
  )
}
