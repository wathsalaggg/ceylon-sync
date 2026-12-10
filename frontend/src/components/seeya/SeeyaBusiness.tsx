import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON } from '../../api'
import { formatRupees, spokenRupees } from '../../utils/money'
import type { InsightsResponse, MoneyFlow, MonthForecast } from '../../types/business'
import { Icon } from '../kit/icons'
import { ScreenHeader, Shell, SpeakButton, StatusLine } from './ui'
import { formatMonthYear } from '../../utils/dates'
import { useAutoSay, useLang } from '../../hooks/useLang'

interface Data {
  flow: MoneyFlow
  forecast: MonthForecast
}

export function SeeyaBusiness({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [data, setData] = useState<Data | null>(null)
  const [insights, setInsights] = useState<InsightsResponse | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([getJSON<MoneyFlow>('/api/demo/money-flow'), getJSON<MonthForecast>('/api/demo/forecast')])
      .then(([flow, forecast]) => !cancelled && setData({ flow, forecast }))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    getJSON<InsightsResponse>(`/api/demo/insights?lang=${lang}`)
      .then((r) => !cancelled && setInsights(r))
      .catch(() => !cancelled && setInsights(null))
    return () => {
      cancelled = true
    }
  }, [lang])

  const word = t('seeya.rupees')
  const moneySay = data
    ? t('seeya.moneySay', {
        in: spokenRupees(data.flow.money_in_cents, word),
        out: spokenRupees(data.flow.money_out_cents, word),
        left: spokenRupees(data.flow.left_over_cents, word),
      })
    : null
  const lo = data?.forecast.left_over_cents
  const forecastSay = lo
    ? t('seeya.forecastSay', { low: spokenRupees(Math.round(lo.low), word), high: spokenRupees(Math.round(lo.high), word) })
    : ''
  useAutoSay(moneySay)

  const monthLabel = data ? formatMonthYear(new Date(`${data.flow.month}-01T00:00:00`), lang) : ''

  return (
    <Shell>
      <ScreenHeader title={t('seeya.businessTitle')} onBack={onBack} sayText={moneySay ?? t('seeya.loading')} />

      {failed && <StatusLine kind="error">{t('seeya.error')}</StatusLine>}
      {!data && !failed && <StatusLine kind="loading">{t('seeya.loading')}</StatusLine>}

      {data && lo && (
        <div className="space-y-10">
          {/* The month as a printed estate receipt, stamped with what is left over. */}
          <div className="relative">
          <span
            aria-hidden="true"
            className="stamp-mark absolute z-10 right-4 sm:right-8 bottom-8 hidden min-[420px]:grid place-items-center w-28 h-28 text-center serif text-2xl leading-tight p-2 bg-transparent"
          >
            {t('seeya.leftOver')}
          </span>
          <div className="receipt relative px-6 sm:px-9 pt-9 pb-10 rotate-[-0.4deg]">
            <div className="flex items-baseline justify-between gap-3 border-b-2 border-hill-ink pb-3">
              <p className="serif text-2xl text-hill-ink">{t('seeya.receiptTitle')}</p>
              <p className="text-base tracking-[0.15em] uppercase text-hill-ink-3">{monthLabel}</p>
            </div>

            <dl className="mt-5 space-y-3 text-xl">
              <div className="flex items-end">
                <dt className="flex items-center gap-2 text-hill-tea">
                  <Icon name="moneyIn" size={22} strokeWidth={2} />
                  {t('seeya.moneyIn')}
                </dt>
                <span className="leader" aria-hidden="true" />
                <dd className="serif-num text-2xl text-hill-ink whitespace-nowrap">{formatRupees(data.flow.money_in_cents)}</dd>
              </div>
              <div className="flex items-end">
                <dt className="flex items-center gap-2 text-cinnamon">
                  <Icon name="moneyOut" size={22} strokeWidth={2} />
                  {t('seeya.moneyOut')}
                </dt>
                <span className="leader" aria-hidden="true" />
                <dd className="serif-num text-2xl text-hill-ink whitespace-nowrap">− {formatRupees(data.flow.money_out_cents)}</dd>
              </div>
            </dl>

            {/* How much of what came in was spent: a printed bar, ink on paper. */}
            <div className="mt-6 h-3 bg-hill-2 relative" role="img" aria-label={moneySay ?? ''}>
              <div
                className="absolute inset-y-0 left-0 bg-cinnamon/80"
                style={{ width: `${Math.min(100, (data.flow.money_out_cents / Math.max(1, data.flow.money_in_cents)) * 100)}%` }}
              />
            </div>

            <div className="mt-7 pt-5 border-t-2 border-double border-hill-ink flex items-end justify-between gap-4">
              <div>
                <p className="text-lg text-hill-ink-2">{t('seeya.leftOver')}</p>
                <p className="serif-num text-[clamp(2.6rem,10vw,4rem)] leading-none text-hill-ink mt-1 whitespace-nowrap">
                  <span className="text-[0.45em] text-hill-ink-3 align-top mr-1">Rs</span>
                  {formatRupees(data.flow.left_over_cents).replace(/^Rs\s*/, '')}
                </p>
              </div>
            </div>
          </div>

          </div>

          <section className="flex gap-4 items-start border-y border-hill-rule py-5">
            <Icon name="trend" size={30} strokeWidth={1.8} className="text-sky shrink-0 mt-1" />
            <div className="flex-1 min-w-0">
              <p className="text-lg text-hill-ink-3 uppercase tracking-[0.12em]">{t('seeya.nextMonth')}</p>
              <p className="serif text-[1.65rem] text-hill-ink mt-1 leading-snug">
                {t('seeya.between', { low: formatRupees(Math.round(lo.low)), high: formatRupees(Math.round(lo.high)) })}
              </p>
            </div>
            <SpeakButton text={forecastSay} size="md" />
          </section>

          {insights && insights.insights.length > 0 && (
            <section>
              <h2 className="serif text-[2rem] text-hill-ink pb-3 rule-double">{t('seeya.thingsToKnow')}</h2>
              <ol>
                {insights.insights.map((item, i) => (
                  <li key={item.fact_id} className="flex gap-5 items-start py-5 border-b border-hill-rule">
                    <span className="serif-num text-4xl text-stamp w-10 shrink-0 leading-none pt-1">{i + 1}</span>
                    <p className="flex-1 text-xl leading-relaxed text-hill-ink">{item.text}</p>
                    <SpeakButton text={item.text} size="md" />
                  </li>
                ))}
              </ol>
            </section>
          )}
          <p className="serif italic text-center text-hill-ink-3">{t('seeya.demoNote')}</p>
        </div>
      )}
    </Shell>
  )
}
