import { Fragment, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { PayrollSummaryResponse, Payslip } from '../types'
import { formatRupees } from '../utils/money'
import { Icon } from './kit/icons'
import { ActionButton, Page, PhotoBanner, RupeeReadout, UnitReadout } from './kit/parts'
import { PHOTOS } from './kit/photos'
import { PageRunCard } from './PageRunCard'
import type { PageRun } from '../utils/audit'
import { trackAudio } from '../hooks/useSpeak'

interface PayrollViewProps {
  payrollData: PayrollSummaryResponse | null
  onUpdatePayroll: (data: PayrollSummaryResponse) => void
  /** The checkroll page this payroll came from (photo or sample), if any. */
  pageRun?: PageRun | null
}

/** First letters of a worker's name for the round avatar. */
function initials(name: string | null, fallback: string | null): string {
  const source = (name ?? '').trim()
  if (!source) return (fallback ?? '?').slice(0, 2).toUpperCase()
  const parts = source.split(/[\s.]+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)
  return letters.toUpperCase()
}

/** Split a breakdown line "Label: value" into its two halves for the receipt. */
function splitLine(line: string): { label: string; value: string | null } {
  const at = line.indexOf(': ')
  if (at < 0) return { label: line, value: null }
  return { label: line.slice(0, at), value: line.slice(at + 2) }
}

/** White stat card for a rupee total. */
function MoneyStat({ cents, label, tone = 'ink' }: { cents: number; label: string; tone?: 'ink' | 'alert' }) {
  return (
    <div className="rounded-2xl bg-card border border-rule px-4 py-3 shadow-[var(--shadow-hard-sm)]">
      <span className="block text-[0.82rem] font-medium text-ink-3">{label}</span>
      <p className={`scale-digits text-xl sm:text-2xl leading-tight whitespace-nowrap mt-0.5 ${tone === 'alert' ? 'text-alert' : 'text-ink'}`}>
        {formatRupees(cents)}
      </p>
    </div>
  )
}

export function PayrollView({ payrollData, onUpdatePayroll, pageRun = null }: PayrollViewProps) {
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

  // Speak exactly the payslip on screen (photo-based or demo), so voice and screen always match.
  const handlePlayAudio = async (slip: Payslip) => {
    setAudioWorkerNo(slip.worker_no)
    setIsPlaying(true)
    setAudioError(null)

    try {
      const response = await fetch('/api/payslip/audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payslip: slip, lang: selectedLang }),
      })

      if (!response.ok) {
        throw new Error('payslip audio failed')
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const audio = trackAudio(new Audio(url))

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

  const th = 'px-4 py-3 text-sm font-medium text-ink-3 whitespace-nowrap'

  return (
    <Page>
      <PhotoBanner photo="pluckersField" eyebrow={t('nav.payroll')} title={t('payroll.title')} subtitle={t('payroll.subtitle')}>
        <ActionButton
          onClick={loadDemoPayroll}
          disabled={isLoadingDemo}
          icon={isLoadingDemo ? undefined : 'ledger'}
          tone="signal"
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
      </PhotoBanner>

      {errorMessage && (
        <p role="alert" className="rounded-2xl bg-alert-2 text-alert px-4 py-3 font-semibold flex items-center gap-2">
          <Icon name="warning" size={20} strokeWidth={2.4} />
          {errorMessage}
        </p>
      )}

      {audioError && (
        <p role="alert" className="rounded-2xl bg-alert-2 text-alert px-4 py-3 font-semibold flex items-center gap-2">
          <Icon name="speaker" size={20} strokeWidth={2.4} />
          {audioError}
        </p>
      )}

      {/* Time from photo to payroll, and what the person changed */}
      {payrollData && pageRun && <PageRunCard run={pageRun} />}

      {/* Estate totals */}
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
                  <span className="tabular font-bold">{payrollData.worker_count}</span>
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
              <MoneyStat cents={payrollData.total_gross_cents} label={t('payroll.summary.gross')} />
              <MoneyStat cents={payrollData.total_epf_employee_cents} label={t('payroll.summary.epfEmployee')} />
              <MoneyStat cents={payrollData.total_etf_cents} label={t('payroll.summary.etf')} />
              <MoneyStat
                tone="alert"
                cents={payrollData.total_advances_cents}
                label={t('payroll.summary.advances')}
              />
            </div>
          </div>
        </section>
      )}

      {/* Voice language for audio payslips */}
      {payrollData && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-3xl bg-card border border-rule shadow-[var(--shadow-hard-sm)] px-4 sm:px-5 py-3">
          <span className="flex items-center gap-3 text-ink">
            <span className="w-10 h-10 grid place-items-center rounded-full bg-tea-2 text-tea">
              <Icon name="speaker" size={20} strokeWidth={2.2} />
            </span>
            <span className="font-semibold">{t('payroll.table.audioLanguage')}</span>
          </span>
          <div
            role="radiogroup"
            aria-label={t('payroll.table.audioLanguage')}
            className="grid grid-cols-2 gap-1 p-1 rounded-full bg-paper-2 border border-rule"
          >
            {(['ta', 'si'] as const).map((lang) => {
              const on = selectedLang === lang
              return (
                <button
                  key={lang}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  lang={lang}
                  onClick={() => setSelectedLang(lang)}
                  className={`min-h-10 px-5 rounded-full text-base font-semibold cursor-pointer transition-colors ${
                    on ? 'bg-tea text-white shadow-[var(--shadow-hard-sm)]' : 'text-ink-2 hover:bg-white'
                  }`}
                >
                  {t(`languages.${lang}`)}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Worker register */}
      {payrollData && payrollData.payslips.length > 0 ? (
        <div className="overflow-x-auto rounded-3xl bg-card border border-rule shadow-[var(--shadow-hard-sm)]">
          <table className="w-full text-left border-collapse text-sm sm:text-base">
            <thead>
              <tr className="border-b border-rule">
                <th scope="col" className={th}>
                  {t('payroll.table.worker')}
                </th>
                <th scope="col" className={`${th} text-right`}>
                  {t('payroll.table.days')}
                </th>
                <th scope="col" className={`${th} text-right`}>
                  {t('payroll.table.leaf')}
                </th>
                <th scope="col" className={`${th} text-right hidden lg:table-cell`}>
                  {t('payroll.table.gross')}
                </th>
                <th scope="col" className={`${th} text-right hidden lg:table-cell`}>
                  {t('payroll.table.epf')}
                </th>
                <th scope="col" className={`${th} text-right hidden lg:table-cell`}>
                  {t('payroll.table.advances')}
                </th>
                <th scope="col" className={`${th} text-right`}>
                  {t('payroll.table.net')}
                </th>
                <th scope="col" className={`${th} text-right`}>
                  {t('payroll.table.actions')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-rule">
              {payrollData.payslips.map((slip, idx) => {
                const isThisPlaying = isPlaying && audioWorkerNo === slip.worker_no
                const isOpen = activeModalPayslip === slip
                const rowKey = slip.worker_no || slip.worker_name || String(idx)
                const stubId = `payslip-stub-${idx}`
                const money = 'px-4 py-3 text-right tabular text-ink-2 whitespace-nowrap'
                return (
                  <Fragment key={rowKey}>
                    <tr className={`align-middle transition-colors ${isOpen ? 'bg-paper' : 'hover:bg-paper'}`}>
                      {/* Worker */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span
                            aria-hidden="true"
                            className="w-10 h-10 shrink-0 grid place-items-center rounded-full bg-tea-2 text-tea font-bold text-sm"
                          >
                            {initials(slip.worker_name, slip.worker_no)}
                          </span>
                          <div className="min-w-0">
                            <div className="font-semibold text-ink whitespace-nowrap">{slip.worker_name}</div>
                            <div className="text-sm text-ink-3 tabular">{slip.worker_no}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right tabular text-ink-2">{slip.days_present}</td>
                      <td className="px-4 py-3 text-right tabular font-semibold text-tea whitespace-nowrap">
                        {slip.total_kg.toFixed(1)}
                      </td>
                      <td className={`${money} hidden lg:table-cell font-semibold text-ink`}>{formatRupees(slip.gross)}</td>
                      <td className={`${money} hidden lg:table-cell`}>{formatRupees(slip.epf_employee)}</td>
                      <td className={`${money} hidden lg:table-cell text-alert`}>
                        {formatRupees(slip.advance_deducted)}
                      </td>
                      <td className="px-4 py-3 text-right tabular font-bold text-ink text-base sm:text-lg whitespace-nowrap">
                        {formatRupees(slip.net)}
                      </td>

                      {/* Actions: play audio + view breakdown */}
                      <td className="px-4 py-2">
                        <div className="flex items-center justify-end gap-2">
                          {slip.worker_no && (
                            <button
                              type="button"
                              onClick={() => handlePlayAudio(slip)}
                              disabled={isPlaying}
                              title={t('payroll.table.playAudio')}
                              className={`press min-h-11 pl-2 pr-2 sm:pr-4 inline-flex items-center gap-2 rounded-full font-semibold whitespace-nowrap cursor-pointer disabled:cursor-not-allowed transition-colors ${
                                isThisPlaying
                                  ? 'bg-machine text-signal animate-pulse'
                                  : 'bg-signal text-machine hover:brightness-105 disabled:opacity-45'
                              }`}
                            >
                              <span
                                className={`w-7 h-7 grid place-items-center rounded-full ${
                                  isThisPlaying ? 'bg-white/10' : 'bg-machine text-signal'
                                }`}
                              >
                                <Icon name={isThisPlaying ? 'speaker' : 'play'} size={15} strokeWidth={2.4} />
                              </span>
                              <span className="sr-only sm:not-sr-only">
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
                            className={`press min-h-11 min-w-11 grid place-items-center rounded-full border cursor-pointer transition-colors ${
                              isOpen ? 'bg-tea text-white border-tea' : 'bg-card text-ink border-rule hover:bg-paper-2'
                            }`}
                          >
                            <Icon name="payslip" size={20} strokeWidth={2.2} />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Payslip breakdown as a receipt card */}
                    {isOpen && (
                      <tr className="bg-paper">
                        <td colSpan={11} className="px-3 sm:px-4 pb-5 pt-1">
                          <div
                            id={stubId}
                            className="max-w-xl rounded-3xl bg-card border border-rule shadow-[var(--shadow-hard-sm)] overflow-hidden"
                          >
                            <div className="flex items-center gap-3 px-5 pt-5 pb-4">
                              <span className="w-11 h-11 shrink-0 grid place-items-center rounded-2xl bg-tea-2 text-tea">
                                <Icon name="payslip" size={22} />
                              </span>
                              <div className="min-w-0">
                                <h3 className="text-lg font-bold tracking-tight text-ink">{t('payroll.breakdownTitle')}</h3>
                                <p className="text-sm text-ink-3">
                                  {slip.worker_name} ({slip.worker_no})
                                </p>
                              </div>
                            </div>
                            <ol className="mx-5 border-t border-dashed border-rule divide-y divide-rule text-sm sm:text-[0.95rem]">
                              {slip.breakdown.map((line, lineIdx) => {
                                const { label, value } = splitLine(line)
                                const isDeduction = /deduct/i.test(label)
                                return (
                                  <li
                                    key={lineIdx}
                                    className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2.5 ${
                                      isDeduction ? 'text-alert/80' : 'text-ink-2'
                                    }`}
                                  >
                                    <span className={isDeduction ? '' : 'text-ink'}>{label}</span>
                                    {value && <span className="tabular font-semibold text-right ml-auto">{value}</span>}
                                  </li>
                                )
                              })}
                            </ol>
                            <div className="machine m-3 mt-4 rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
                              <span className="flex flex-col">
                                <span className="text-sm text-steel">{t('payroll.table.net')}</span>
                                <span className="scale-digits text-2xl sm:text-3xl text-signal whitespace-nowrap">
                                  {formatRupees(slip.net)}
                                </span>
                              </span>
                              <ActionButton tone="paper" icon="cross" onClick={() => setActiveModalPayslip(null)}>
                                {t('payroll.close')}
                              </ActionButton>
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
        <div className="rounded-3xl bg-card border border-rule shadow-[var(--shadow-hard-sm)] overflow-hidden grid md:grid-cols-[2fr_3fr]">
          <div className="relative h-40 md:h-auto">
            <img src={PHOTOS.pluckerWoman} alt="" className="absolute inset-0 w-full h-full object-cover" />
          </div>
          <div className="px-6 sm:px-8 py-10 text-center md:text-left">
            <span className="inline-grid w-12 h-12 place-items-center rounded-2xl bg-tea-2 text-tea">
              <Icon name="payslip" size={24} />
            </span>
            <p className="mt-4 mb-6 text-lg text-ink-2 max-w-xl">{t('payroll.emptyNotice')}</p>
            <ActionButton onClick={loadDemoPayroll} disabled={isLoadingDemo} icon="ledger" tone="signal">
              {t('payroll.loadDemo')}
            </ActionButton>
          </div>
        </div>
      )}
    </Page>
  )
}
