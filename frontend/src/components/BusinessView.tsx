import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON } from '../api'
import { useSpeak } from '../hooks/useSpeak'
import { formatRupees } from '../utils/money'
import type {
  BuyersResponse,
  HarvestReport,
  InsightsResponse,
  MoneyFlow,
  MonthForecast,
  SeriesForecast,
} from '../types/business'

interface BusinessData {
  flow: MoneyFlow
  buyers: BuyersResponse
  harvest: HarvestReport
  forecast: MonthForecast
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-slate-900/70 border border-emerald-900/50 rounded-2xl p-5 shadow-lg">
      <h2 className="text-lg font-semibold text-emerald-300 mb-4">{title}</h2>
      {children}
    </section>
  )
}

function FlowBars({ lines, total, tone }: { lines: MoneyFlow['money_in']; total: number; tone: string }) {
  return (
    <ul className="space-y-2">
      {lines.map((line) => (
        <li key={line.category}>
          <div className="flex justify-between text-sm">
            <span className="capitalize text-slate-300">{line.category}</span>
            <span className="font-mono text-slate-100">{line.amount_display}</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden" aria-hidden="true">
            <div className={`h-full ${tone}`} style={{ width: `${total ? (line.amount_cents * 100) / total : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

function RangeRow({ label, f, money }: { label: string; f: SeriesForecast; money?: boolean }) {
  const { t } = useTranslation()
  const fmt = (v: number) => (money ? formatRupees(Math.round(v)) : `${v.toLocaleString('en-US')} kg`)
  const span = f.high - f.low || 1
  const pointPct = ((f.point - f.low) * 100) / span
  return (
    <div className="py-2">
      <div className="flex justify-between text-sm mb-1">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono text-slate-100">{fmt(f.point)}</span>
      </div>
      <div className="relative h-3 rounded-full bg-emerald-900/50" aria-hidden="true">
        <div className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-emerald-300" style={{ left: `calc(${pointPct}% - 6px)` }} />
      </div>
      <div className="flex justify-between text-xs text-slate-400 mt-1 font-mono">
        <span>{t('business.low')}: {fmt(f.low)}</span>
        <span>{t('business.high')}: {fmt(f.high)}</span>
      </div>
    </div>
  )
}

export function BusinessView() {
  const { t, i18n } = useTranslation()
  const lang = (i18n.resolvedLanguage ?? 'en').slice(0, 2)
  const { speak } = useSpeak()
  const [data, setData] = useState<BusinessData | null>(null)
  const [insights, setInsights] = useState<InsightsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      getJSON<MoneyFlow>('/api/demo/money-flow'),
      getJSON<BuyersResponse>('/api/demo/buyers'),
      getJSON<HarvestReport>('/api/demo/harvest/tea'),
      getJSON<MonthForecast>('/api/demo/forecast'),
    ])
      .then(([flow, buyers, harvest, forecast]) => setData({ flow, buyers, harvest, forecast }))
      .catch(() => setError(t('seeya.error')))
  }, [t])

  useEffect(() => {
    let cancelled = false
    getJSON<InsightsResponse>(`/api/demo/insights?lang=${lang}`)
      .then((r) => {
        if (!cancelled) setInsights(r)
      })
      .catch(() => {
        if (!cancelled) setInsights(null)
      })
    return () => {
      cancelled = true
    }
  }, [lang])

  if (error) return <p className="p-8 text-center text-rose-300">{error}</p>
  if (!data) return <p className="p-8 text-center text-slate-400">{t('seeya.loading')}</p>

  const { flow, buyers, harvest, forecast } = data
  const maxBlock = Math.max(...harvest.blocks.map((b) => b.kg_per_worker_day), 1)

  return (
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">{t('business.title')}</h1>
        <p className="text-slate-400 mt-1">{t('business.subtitle')}</p>
      </header>

      {insights && (
        <Card title={t('business.insights')}>
          <ol className="space-y-3">
            {insights.insights.map((item) => (
              <li key={item.fact_id} className="flex gap-3 items-start">
                <button
                  type="button"
                  onClick={() => void speak(item.text, lang)}
                  className="shrink-0 w-10 h-10 rounded-full bg-emerald-700 hover:bg-emerald-600 text-lg"
                  aria-label={t('seeya.listen')}
                >
                  🔊
                </button>
                <div>
                  <p className="text-slate-100">{item.text}</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {item.ai_written ? t('business.aiWritten') : t('business.fromCode')} · {t('business.source')}: {item.source}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <Card title={`${t('business.moneyFlow')} · ${flow.month}`}>
          <div className="space-y-2 mb-5">
            <div className="rounded-xl bg-emerald-900/40 px-4 py-3 flex items-center justify-between gap-3">
              <p className="text-sm text-slate-300">{t('seeya.moneyIn')}</p>
              <p className="font-mono text-emerald-300 text-base sm:text-lg whitespace-nowrap">{formatRupees(flow.money_in_cents)}</p>
            </div>
            <div className="rounded-xl bg-rose-900/30 px-4 py-3 flex items-center justify-between gap-3">
              <p className="text-sm text-slate-300">{t('seeya.moneyOut')}</p>
              <p className="font-mono text-rose-300 text-base sm:text-lg whitespace-nowrap">{formatRupees(flow.money_out_cents)}</p>
            </div>
            <div className="rounded-xl bg-slate-800 px-4 py-3 flex items-center justify-between gap-3">
              <p className="text-sm text-slate-300">{t('seeya.leftOver')}</p>
              <p className="font-mono text-white text-base sm:text-lg whitespace-nowrap">{formatRupees(flow.left_over_cents)}</p>
            </div>
          </div>
          <h3 className="text-sm text-slate-400 mb-2">{t('seeya.moneyIn')}</h3>
          <FlowBars lines={flow.money_in} total={flow.money_in_cents} tone="bg-emerald-400" />
          <h3 className="text-sm text-slate-400 mt-4 mb-2">{t('seeya.moneyOut')}</h3>
          <FlowBars lines={flow.money_out} total={flow.money_out_cents} tone="bg-rose-400" />
          <p className="text-sm text-amber-300 mt-4">
            {t('business.buyersOwe')}: <span className="font-mono">{formatRupees(flow.receivable_cents)}</span>
          </p>
        </Card>

        <Card title={`${t('business.forecast')} · ${forecast.month}`}>
          <RangeRow label={t('business.leftOver')} f={forecast.left_over_cents} money />
          <RangeRow label={t('business.income')} f={forecast.income_cents} money />
          <RangeRow label={t('business.costs')} f={forecast.costs_cents} money />
          <RangeRow label={t('business.teaKg')} f={forecast.tea_kg} />
          <RangeRow label={t('business.cinnamonKg')} f={forecast.cinnamon_kg} />
          <p className="text-xs text-slate-500 mt-3">{t('business.estimateNote')}</p>
        </Card>

        <Card title={t('business.buyers')}>
          <ul className="space-y-3">
            {buyers.buyers.map((b) => (
              <li key={b.buyer_id} className="rounded-xl bg-slate-800/60 p-3">
                <div className="flex justify-between gap-2">
                  <span className="font-medium text-slate-100">{b.name}</span>
                  <span className="text-xs text-slate-400">{t(`crop.${b.crop}`)}</span>
                </div>
                <p className="text-sm text-slate-300 mt-1">
                  {t('business.owes')}: <span className="font-mono">{formatRupees(b.outstanding_cents)}</span>
                </p>
                {b.overdue_cents > 0 && (
                  <p className="text-sm text-rose-300 mt-1">
                    ⚠️ {t('business.overdue')}: <span className="font-mono">{formatRupees(b.overdue_cents)}</span> ·{' '}
                    {t('business.daysOverdue', { days: Math.max(...b.overdue.map((o) => o.days_overdue)) })}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <h3 className="text-sm text-slate-400 mt-5 mb-2">{t('business.bestPrice')}</h3>
          <table className="w-full text-sm">
            <tbody>
              {buyers.best_prices.map((p) => (
                <tr key={p.grade} className="border-t border-slate-800">
                  <td className="py-1.5 text-slate-300">{p.grade}</td>
                  <td className="py-1.5 text-slate-400">{p.buyer_name}</td>
                  <td className="py-1.5 text-right font-mono text-slate-100">{p.price_display}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title={`${t('business.harvest')} · ${harvest.month}`}>
          <p className="text-xs text-slate-400 mb-3">{t('business.kgPerWorkerDay')}</p>
          <ul className="space-y-3">
            {harvest.blocks.map((b) => (
              <li key={b.block}>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-200">
                    {t('business.blockName', { block: b.block })} {b.block === harvest.weakest_block ? '⚠️' : ''}
                  </span>
                  <span className="font-mono text-slate-100">
                    {b.kg_per_worker_day} kg ({b.vs_estate_pct > 0 ? '+' : ''}
                    {b.vs_estate_pct}% {t('business.vsAverage')})
                  </span>
                </div>
                <div className="h-3 rounded-full bg-slate-800 overflow-hidden" aria-hidden="true">
                  <div
                    className={`h-full ${b.block === harvest.weakest_block ? 'bg-amber-400' : 'bg-emerald-400'}`}
                    style={{ width: `${(b.kg_per_worker_day * 100) / maxBlock}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
          <p className="text-sm text-slate-400 mt-4">
            {t('business.secondHalf')}:{' '}
            <span className="font-mono text-slate-100">
              {harvest.half_change_pct > 0 ? '+' : ''}
              {harvest.half_change_pct}%
            </span>
          </p>
        </Card>
      </div>
    </div>
  )
}
