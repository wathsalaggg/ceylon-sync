import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON } from '../../api'
import { formatRupees, spokenRupees } from '../../utils/money'
import type { InsightsResponse, MoneyFlow, MonthForecast } from '../../types/business'
import { Icon } from '../kit/icons'
import { Caption, RupeeReadout, Tag } from '../kit/parts'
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

          {/* Money in vs out as one bar: out is the dark part, what is left is yellow. */}
          <div className="border-2 border-ink rounded-md bg-[#fbf8f1] shadow-[var(--shadow-hard)] p-4 space-y-3">
            <div
              className="h-9 flex border-2 border-ink rounded-sm overflow-hidden"
              role="img"
              aria-label={moneySay ?? ''}
            >
              <div
                className="bg-alert"
                style={{ width: `${Math.min(100, (data.flow.money_out_cents / Math.max(1, data.flow.money_in_cents)) * 100)}%` }}
              />
              <div className="flex-1 hazard opacity-90" />
            </div>
            <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3">
              <div>
                <Caption className="text-tea flex items-center gap-1">
                  <Icon name="moneyIn" size={20} strokeWidth={2.6} />
                  {t('seeya.moneyIn')}
                </Caption>
                <p className="font-mono text-xl font-semibold tabular whitespace-nowrap">{formatRupees(data.flow.money_in_cents)}</p>
              </div>
              <div>
                <Caption className="text-alert flex items-center gap-1">
                  <Icon name="moneyOut" size={20} strokeWidth={2.6} />
                  {t('seeya.moneyOut')}
                </Caption>
                <p className="font-mono text-xl font-semibold tabular whitespace-nowrap">{formatRupees(data.flow.money_out_cents)}</p>
              </div>
            </div>
          </div>

          <div className="border-2 border-dashed border-ink rounded-md bg-sky-2 p-4 flex gap-3 items-start">
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Caption className="text-sky flex items-center gap-1">
                  <Icon name="trend" size={20} strokeWidth={2.4} />
                  {t('seeya.nextMonth')}
                </Caption>
              </div>
              <p className="text-2xl font-semibold mt-1 leading-snug">
                {t('seeya.between', { low: formatRupees(Math.round(lo.low)), high: formatRupees(Math.round(lo.high)) })}
              </p>
            </div>
            <SpeakButton text={forecastSay} size="md" />
          </div>

          {insights && insights.insights.length > 0 && (
            <section className="bg-[#f9f5ec] border-2 border-ink rounded-md shadow-[var(--shadow-hard)] overflow-hidden">
              <h2 className="px-4 py-2 font-display text-[1.75rem] font-bold flex items-center gap-2 border-b-2 border-ink bg-signal">
                <Icon name="note" size={28} />
                {t('seeya.thingsToKnow')}
              </h2>
              <ol>
                {insights.insights.map((item, i) => (
                  <li key={item.fact_id} className="flex gap-3 items-stretch pr-3 border-t border-rule first:border-t-0">
                    <span className="w-11 shrink-0 pt-3 text-center font-stencil text-2xl text-margin border-r-[1.5px] border-margin">{i + 1}</span>
                    <p className="flex-1 py-3 text-xl leading-relaxed">{item.text}</p>
                    <div className="py-3">
                      <SpeakButton text={item.text} size="md" />
                    </div>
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
