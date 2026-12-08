import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON } from '../../api'
import { formatRupees, spokenRupees } from '../../utils/money'
import type { InsightsResponse, MoneyFlow, MonthForecast } from '../../types/business'
import { ScreenHeader, Shell, SpeakButton } from './ui'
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

      {failed && <p className="text-rose-300 text-2xl">{t('seeya.error')}</p>}
      {!data && !failed && <p className="text-slate-300 text-2xl">{t('seeya.loading')}</p>}

      {data && lo && (
        <div className="space-y-4">
          <div className="rounded-3xl bg-emerald-800/60 p-5">
            <p className="text-xl text-emerald-100">⬇️ {t('seeya.moneyIn')}</p>
            <p className="text-3xl font-bold font-mono text-white">{formatRupees(data.flow.money_in_cents)}</p>
          </div>
          <div className="rounded-3xl bg-rose-900/60 p-5">
            <p className="text-xl text-rose-100">⬆️ {t('seeya.moneyOut')}</p>
            <p className="text-3xl font-bold font-mono text-white">{formatRupees(data.flow.money_out_cents)}</p>
          </div>
          <div className="rounded-3xl bg-amber-400 p-5 text-slate-950">
            <p className="text-xl">💰 {t('seeya.leftOver')}</p>
            <p className="text-4xl font-bold font-mono">{formatRupees(data.flow.left_over_cents)}</p>
          </div>

          <div className="rounded-3xl bg-slate-800 p-5 flex gap-4 items-start">
            <div className="flex-1">
              <p className="text-xl text-sky-200">🔮 {t('seeya.nextMonth')}</p>
              <p className="text-2xl font-semibold text-white mt-1">
                {t('seeya.between', { low: formatRupees(Math.round(lo.low)), high: formatRupees(Math.round(lo.high)) })}
              </p>
            </div>
            <SpeakButton text={forecastSay} size="md" />
          </div>

          {insights && insights.insights.length > 0 && (
            <section className="rounded-3xl bg-slate-900 border border-slate-700 p-5">
              <h2 className="text-2xl font-bold text-emerald-200 mb-4">💡 {t('seeya.thingsToKnow')}</h2>
              <ol className="space-y-4">
                {insights.insights.map((item) => (
                  <li key={item.fact_id} className="flex gap-3 items-start">
                    <SpeakButton text={item.text} size="md" />
                    <p className="text-xl leading-relaxed">{item.text}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <p className="text-xl text-slate-400 text-center">{t('seeya.demoNote')}</p>
        </div>
      )}
    </Shell>
  )
}
