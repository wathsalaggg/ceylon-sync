import { useEffect, useState, type ReactNode } from 'react'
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
import { Icon, type IconName } from './kit/icons'
import { Caption, HazardBar, RupeeReadout, Stencil, Tag } from './kit/parts'

interface BusinessData {
  flow: MoneyFlow
  buyers: BuyersResponse
  harvest: HarvestReport
  forecast: MonthForecast
}

/** Ruled paper lines every 2.5rem, for chart backgrounds. */
const RULED = {
  backgroundImage:
    'repeating-linear-gradient(to bottom, transparent 0, transparent calc(2.5rem - 1px), var(--color-rule) calc(2.5rem - 1px), var(--color-rule) 2.5rem)',
}

/** Paper card with a condensed uppercase title strip. */
function Card({ title, icon, children, aside }: { title: string; icon: IconName; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="border-2 border-ink rounded-md bg-[#fbf8f1] shadow-[var(--shadow-hard)] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b-2 border-ink bg-paper-2">
        <h2 className="font-display font-bold uppercase tracking-[0.04em] text-2xl leading-tight flex items-center gap-2">
          <Icon name={icon} size={24} strokeWidth={2.2} />
          {title}
        </h2>
        {aside}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  )
}

/** One flow category per ruled line: label, amount and a share bar. */
function FlowBars({ lines, total, tone }: { lines: MoneyFlow['money_in']; total: number; tone: string }) {
  return (
    <ul className="bg-[#f9f5ec] border-2 border-ink rounded-sm">
      {lines.map((line) => (
        <li key={line.category} className="px-3 py-2 border-t border-rule first:border-t-0">
          <div className="flex justify-between gap-3">
            <span className="capitalize text-ink-2">{line.category}</span>
            <span className="font-mono tabular text-ink whitespace-nowrap">{line.amount_display}</span>
          </div>
          <div className="mt-1 h-2.5 border border-ink bg-paper-2" aria-hidden="true">
            <div className={`h-full ${tone}`} style={{ width: `${total ? (line.amount_cents * 100) / total : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Forecast range bar: the yellow band is low..high, the ink tick is the likely value. */
function RangeRow({ label, f, money }: { label: string; f: SeriesForecast; money?: boolean }) {
  const { t } = useTranslation()
  const fmt = (v: number) => (money ? formatRupees(Math.round(v)) : `${v.toLocaleString('en-US')} kg`)
  const top = Math.max(f.high, f.point, 1) * 1.1
  const lowPct = Math.max(0, (f.low * 100) / top)
  const highPct = Math.max(lowPct, (f.high * 100) / top)
  const pointPct = Math.max(0, (f.point * 100) / top)
  return (
    <li className="px-3 py-3 border-t border-rule first:border-t-0">
      <div className="flex justify-between items-baseline gap-3 mb-2">
        <Caption className="text-ink-2">{label}</Caption>
        <span className="font-mono tabular font-semibold text-ink whitespace-nowrap">{fmt(f.point)}</span>
      </div>
      <div className="relative h-5 border-2 border-ink rounded-sm bg-paper-2" aria-hidden="true">
        <div
          className="absolute inset-y-0 bg-signal border-x-2 border-ink"
          style={{ left: `${lowPct}%`, width: `${highPct - lowPct}%` }}
        />
        <div className="absolute -inset-y-1 w-1 bg-ink" style={{ left: `calc(${pointPct}% - 2px)` }} />
      </div>
      <div className="flex justify-between gap-3 text-sm text-ink-2 mt-1 font-mono tabular">
        <span>
          {t('business.low')}: {fmt(f.low)}
        </span>
        <span>
          {t('business.high')}: {fmt(f.high)}
        </span>
      </div>
    </li>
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

  if (error)
    return (
      <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-8">
        <HazardBar className="rounded-t-md border-2 border-b-0 border-ink" />
        <p
          role="alert"
          className="border-2 border-ink rounded-b-md bg-alert-2 text-alert font-semibold text-lg px-4 py-3 flex items-center gap-2"
        >
          <Icon name="warning" size={22} strokeWidth={2.4} />
          {error}
        </p>
      </div>
    )
  if (!data)
    return (
      <p
        className="p-8 flex items-center justify-center gap-2 font-display font-semibold uppercase tracking-[0.08em] text-xl text-ink-2"
        aria-live="polite"
      >
        <Icon name="wait" size={24} className="animate-pulse" />
        {t('seeya.loading')}
      </p>
    )

  const { flow, buyers, harvest, forecast } = data
  const maxBlock = Math.max(...harvest.blocks.map((b) => b.kg_per_worker_day), 1)
  const outPct = Math.min(100, (flow.money_out_cents / Math.max(1, flow.money_in_cents)) * 100)

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
      <header>
        <Stencil className="text-cinnamon">{t('nav.business')}</Stencil>
        <h1 className="mt-2 font-display font-extrabold uppercase leading-[0.95] text-4xl sm:text-5xl text-ink">
          {t('business.title')}
        </h1>
        <p className="text-ink-2 text-lg mt-2 max-w-3xl">{t('business.subtitle')}</p>
      </header>

      {/* Money in / out / left over: machine readouts, then one flow bar. */}
      <section aria-label={`${t('business.moneyFlow')} · ${flow.month}`} className="space-y-4">
        <Stencil className="text-ink-2 block">
          {t('business.moneyFlow')} · {flow.month}
        </Stencil>
        <div className="grid gap-4 md:grid-cols-3">
          <RupeeReadout size="md" tone="tea" cents={flow.money_in_cents} label={t('seeya.moneyIn')} />
          <RupeeReadout size="md" tone="alert" cents={flow.money_out_cents} label={t('seeya.moneyOut')} />
          <RupeeReadout size="md" tone="signal" cents={flow.left_over_cents} label={t('seeya.leftOver')} />
        </div>
        <div className="border-2 border-ink rounded-md bg-[#fbf8f1] shadow-[var(--shadow-hard)] p-4 space-y-3">
          <div className="h-9 flex border-2 border-ink rounded-sm overflow-hidden" aria-hidden="true">
            <div className="bg-alert" style={{ width: `${outPct}%` }} />
            <div className="flex-1 hazard opacity-90" />
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-ink-2">
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 bg-alert border-2 border-ink" aria-hidden="true" />
              {t('seeya.moneyOut')}
            </span>
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 hazard border-2 border-ink" aria-hidden="true" />
              {t('seeya.leftOver')}
            </span>
            <span className="sm:ml-auto flex items-center gap-2">
              <Caption className="text-cinnamon">{t('business.buyersOwe')}</Caption>
              <span className="font-mono tabular font-semibold text-ink whitespace-nowrap">
                {formatRupees(flow.receivable_cents)}
              </span>
            </span>
          </div>
          <div className="grid md:grid-cols-2 gap-4 pt-1">
            <div>
              <Caption className="text-tea flex items-center gap-1 mb-2">
                <Icon name="moneyIn" size={20} strokeWidth={2.6} />
                {t('seeya.moneyIn')}
              </Caption>
              <FlowBars lines={flow.money_in} total={flow.money_in_cents} tone="bg-tea" />
            </div>
            <div>
              <Caption className="text-alert flex items-center gap-1 mb-2">
                <Icon name="moneyOut" size={20} strokeWidth={2.6} />
                {t('seeya.moneyOut')}
              </Caption>
              <FlowBars lines={flow.money_out} total={flow.money_out_cents} tone="bg-alert" />
            </div>
          </div>
        </div>
      </section>

      {insights && (
        <section className="bg-[#f9f5ec] border-2 border-ink rounded-md shadow-[var(--shadow-hard)] overflow-hidden">
          <h2 className="px-4 py-2 font-display font-bold uppercase text-2xl flex items-center gap-2 border-b-2 border-ink bg-signal text-ink">
            <Icon name="note" size={26} />
            {t('business.insights')}
          </h2>
          <ol>
            {insights.insights.map((item, i) => (
              <li key={item.fact_id} className="flex gap-3 items-stretch pr-3 border-t border-rule first:border-t-0">
                <span className="w-11 shrink-0 pt-3 text-center font-stencil text-2xl text-margin border-r-[1.5px] border-margin">
                  {i + 1}
                </span>
                <div className="flex-1 py-3">
                  <p className="text-lg leading-relaxed text-ink">{item.text}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-ink-3">
                    <Tag tone={item.ai_written ? 'sky' : 'tea'} icon={item.ai_written ? 'note' : 'check'}>
                      {item.ai_written ? t('business.aiWritten') : t('business.fromCode')}
                    </Tag>
                    <span className="font-mono">
                      {t('business.source')}: {item.source}
                    </span>
                  </p>
                </div>
                <div className="py-3">
                  <button
                    type="button"
                    onClick={() => void speak(item.text, lang)}
                    className="press w-12 h-12 grid place-items-center rounded-md border-2 border-ink bg-[#fbf8f1] text-ink shadow-[var(--shadow-hard-sm)] hover:bg-paper-2 cursor-pointer"
                    aria-label={t('seeya.listen')}
                  >
                    <Icon name="speaker" size={24} strokeWidth={2.2} />
                  </button>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <Card
          title={`${t('business.forecast')} · ${forecast.month}`}
          icon="trend"
          aside={
            <Tag tone="sky" icon="trend">
              {t('business.likely')}
            </Tag>
          }
        >
          <ul className="bg-[#f9f5ec] border-2 border-ink rounded-sm">
            <RangeRow label={t('business.leftOver')} f={forecast.left_over_cents} money />
            <RangeRow label={t('business.income')} f={forecast.income_cents} money />
            <RangeRow label={t('business.costs')} f={forecast.costs_cents} money />
            <RangeRow label={t('business.teaKg')} f={forecast.tea_kg} />
            <RangeRow label={t('business.cinnamonKg')} f={forecast.cinnamon_kg} />
          </ul>
          <p className="text-sm text-ink-2 mt-3 flex items-start gap-2">
            <Icon name="question" size={18} className="shrink-0 mt-0.5 text-sky" />
            {t('business.estimateNote')}
          </p>
        </Card>

        <Card title={`${t('business.harvest')} · ${harvest.month}`} icon="tea">
          <Caption className="text-ink-2 block mb-2">{t('business.kgPerWorkerDay')}</Caption>
          {/* Bar chart: solid ink columns on ruled paper; the weakest block is in signal yellow. */}
          <div className="border-2 border-ink rounded-sm bg-[#f9f5ec]" style={RULED}>
            <ul className="h-56 flex items-end gap-3 px-3 pt-6" aria-hidden="true">
              {harvest.blocks.map((b) => {
                const weak = b.block === harvest.weakest_block
                return (
                  <li key={b.block} className="flex-1 h-full flex flex-col justify-end items-center min-w-0">
                    <span className="font-mono tabular text-sm font-semibold text-ink mb-1">{b.kg_per_worker_day}</span>
                    <div
                      className={`w-full max-w-16 border-2 border-b-0 border-ink ${weak ? 'bg-signal' : 'bg-ink'}`}
                      style={{ height: `${(b.kg_per_worker_day * 80) / maxBlock}%` }}
                    />
                  </li>
                )
              })}
            </ul>
          </div>
          <ul className="mt-2">
            {harvest.blocks.map((b) => {
              const weak = b.block === harvest.weakest_block
              return (
                <li key={b.block} className="flex flex-wrap items-center justify-between gap-x-3 py-1.5 border-t border-rule first:border-t-0">
                  <span className="flex items-center gap-2 font-display font-semibold uppercase tracking-[0.04em] text-ink">
                    <span className={`w-3.5 h-3.5 border-2 border-ink ${weak ? 'bg-signal' : 'bg-ink'}`} aria-hidden="true" />
                    {t('business.blockName', { block: b.block })}
                    {weak && <Icon name="warning" size={18} strokeWidth={2.4} className="text-alert" />}
                  </span>
                  <span className="font-mono tabular text-sm text-ink-2 text-right">
                    {b.kg_per_worker_day} kg ({b.vs_estate_pct > 0 ? '+' : ''}
                    {b.vs_estate_pct}% {t('business.vsAverage')})
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="mt-3 pt-3 border-t-2 border-ink flex justify-between gap-3 text-ink-2">
            <span>{t('business.secondHalf')}</span>
            <span className={`font-mono tabular font-semibold ${harvest.half_change_pct < 0 ? 'text-alert' : 'text-tea'}`}>
              {harvest.half_change_pct > 0 ? '+' : ''}
              {harvest.half_change_pct}%
            </span>
          </p>
        </Card>
      </div>

      {/* Buyers register as a ruled ledger sheet. */}
      <section className="bg-[#f9f5ec] border-2 border-ink rounded-md shadow-[var(--shadow-hard)] overflow-hidden">
        <h2 className="px-4 py-2.5 font-display font-bold uppercase text-2xl flex items-center gap-2 border-b-2 border-ink bg-paper-2">
          <Icon name="users" size={24} strokeWidth={2.2} />
          {t('business.buyers')}
        </h2>
        <ol>
          {buyers.buyers.map((b, i) => (
            <li key={b.buyer_id} className="flex items-stretch border-t border-rule first:border-t-0">
              <span className="w-11 shrink-0 pt-3.5 text-center font-mono text-sm text-ink-3 border-r-[1.5px] border-margin">
                {i + 1}
              </span>
              <div className="flex-1 px-3 py-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <span className="font-display font-bold uppercase tracking-[0.03em] text-xl text-ink">{b.name}</span>
                <Tag tone={b.crop === 'cinnamon' ? 'cinnamon' : 'tea'} icon={b.crop === 'cinnamon' ? 'cinnamon' : 'tea'}>
                  {t(`crop.${b.crop}`)}
                </Tag>
                <span className="sm:ml-auto text-ink-2">
                  {t('business.owes')}:{' '}
                  <span className="font-mono tabular font-semibold text-ink">{formatRupees(b.outstanding_cents)}</span>
                </span>
                {b.overdue_cents > 0 && (
                  <span className="basis-full flex flex-wrap items-center gap-2 text-alert">
                    <Tag tone="alert" icon="warning">
                      {t('business.overdue')}
                    </Tag>
                    <span className="font-mono tabular font-semibold">{formatRupees(b.overdue_cents)}</span>
                    <span>· {t('business.daysOverdue', { days: Math.max(...b.overdue.map((o) => o.days_overdue)) })}</span>
                  </span>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className="border-t-2 border-ink">
          <Caption className="block px-4 py-2 bg-paper-2 border-b border-rule text-ink-2">{t('business.bestPrice')}</Caption>
          <table className="w-full">
            <tbody>
              {buyers.best_prices.map((p, i) => (
                <tr key={p.grade} className="border-t border-rule first:border-t-0">
                  <td className="w-11 text-center font-mono text-sm text-ink-3 border-r-[1.5px] border-margin py-2">{i + 1}</td>
                  <td className="py-2 px-3 font-display font-semibold uppercase text-ink">{p.grade}</td>
                  <td className="py-2 px-3 text-ink-2">{p.buyer_name}</td>
                  <td className="py-2 px-3 text-right font-mono tabular font-semibold text-ink whitespace-nowrap">{p.price_display}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
