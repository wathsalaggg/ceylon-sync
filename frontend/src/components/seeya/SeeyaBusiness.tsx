import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON } from '../../api'
import { formatRupees, spokenRupees } from '../../utils/money'
import type { InsightsResponse, MoneyFlow, MonthForecast } from '../../types/business'
import { Icon } from '../kit/icons'
import { RupeeReadout, Tag } from '../kit/parts'
import { ScreenHeader, Shell, SpeakButton, StatusLine } from './ui'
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

  return (
    <Shell>
      <ScreenHeader title={t('seeya.businessTitle')} onBack={onBack} sayText={moneySay ?? t('seeya.loading')} />

      {failed && <StatusLine kind="error">{t('seeya.error')}</StatusLine>}
      {!data && !failed && <StatusLine kind="loading">{t('seeya.loading')}</StatusLine>}

      {data && lo && (
        <div className="space-y-5">
          <RupeeReadout size="xl" cents={data.flow.left_over_cents} label={t('seeya.leftOver')} />

          {/* Money in vs out as one bar: money out is the cinnamon part, what is left is lime. */}
          <div className="bg-card border border-rule rounded-3xl shadow-[var(--shadow-hard-sm)] p-5 space-y-4">
            <div className="h-10 flex gap-1 rounded-full overflow-hidden bg-paper-2" role="img" aria-label={moneySay ?? ''}>
              <div
                className="bg-cinnamon rounded-full"
                style={{ width: `${Math.min(100, (data.flow.money_out_cents / Math.max(1, data.flow.money_in_cents)) * 100)}%` }}
              />
              <div className="flex-1 bg-signal rounded-full" />
            </div>
            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-tea-2 px-4 py-3">
                <p className="text-lg font-semibold text-tea flex items-center gap-1.5">
                  <Icon name="moneyIn" size={22} strokeWidth={2.4} />
                  {t('seeya.moneyIn')}
                </p>
                <p className="scale-digits text-xl font-bold text-ink tabular whitespace-nowrap mt-1">
                  {formatRupees(data.flow.money_in_cents)}
                </p>
              </div>
              <div className="rounded-2xl bg-cinnamon-2 px-4 py-3">
                <p className="text-lg font-semibold text-cinnamon flex items-center gap-1.5">
                  <Icon name="moneyOut" size={22} strokeWidth={2.4} />
                  {t('seeya.moneyOut')}
                </p>
                <p className="scale-digits text-xl font-bold text-ink tabular whitespace-nowrap mt-1">
                  {formatRupees(data.flow.money_out_cents)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-card border border-rule rounded-3xl shadow-[var(--shadow-hard-sm)] p-5 flex gap-4 items-start">
            <span className="w-14 h-14 shrink-0 grid place-items-center rounded-2xl bg-sky-2 text-sky" aria-hidden="true">
              <Icon name="trend" size={30} strokeWidth={2.2} />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-lg font-semibold text-sky">{t('seeya.nextMonth')}</p>
              <p className="text-2xl font-bold text-ink mt-1 leading-snug">
                {t('seeya.between', { low: formatRupees(Math.round(lo.low)), high: formatRupees(Math.round(lo.high)) })}
              </p>
            </div>
            <SpeakButton text={forecastSay} size="md" />
          </div>

          {insights && insights.insights.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-[1.75rem] font-bold tracking-tight text-ink flex items-center gap-3 pt-2">
                <span className="w-12 h-12 grid place-items-center rounded-2xl bg-signal text-machine" aria-hidden="true">
                  <Icon name="note" size={26} />
                </span>
                {t('seeya.thingsToKnow')}
              </h2>
              <ol className="space-y-3">
                {insights.insights.map((item, i) => (
                  <li
                    key={item.fact_id}
                    className="flex gap-4 items-start p-4 bg-card border border-rule rounded-3xl shadow-[var(--shadow-hard-sm)]"
                  >
                    <span
                      className="w-12 h-12 shrink-0 grid place-items-center rounded-full bg-machine text-signal text-2xl font-bold tabular">
                      {i + 1}
                    </span>
                    <p className="flex-1 text-xl leading-relaxed text-ink pt-1.5">{item.text}</p>
                    <SpeakButton text={item.text} size="md" />
                  </li>
                ))}
              </ol>
            </section>
          )}
          <p className="text-center">
            <Tag tone="ink">{t('seeya.demoNote')}</Tag>
          </p>
        </div>
      )}
    </Shell>
  )
}
