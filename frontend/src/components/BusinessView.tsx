import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON } from '../api'
import { useSpeak } from '../hooks/useSpeak'
import { formatRupees, rupeeParts } from '../utils/money'
import type {
  BuyersResponse,
  HarvestReport,
  InsightsResponse,
  MoneyFlow,
  MonthForecast,
  SeriesForecast,
  TeaMarketPrices,
} from '../types/business'
import { Icon, type IconName } from './kit/icons'
import { ActionButton, Caption, IconPlate, Page, PhotoBanner, RupeeReadout, Sheet, Tag } from './kit/parts'

interface BusinessData {
  flow: MoneyFlow
  buyers: BuyersResponse
  harvest: HarvestReport
  forecast: MonthForecast
}

/** Light gridlines every 2.5rem, for chart backgrounds. */
const GRID = {
  backgroundImage:
    'repeating-linear-gradient(to bottom, transparent 0, transparent calc(2.5rem - 1px), var(--color-rule) calc(2.5rem - 1px), var(--color-rule) 2.5rem)',
}

/** White dashboard card with an icon plate and a title row. */
function Card({
  title,
  icon,
  tone = 'tea',
  children,
  aside,
}: {
  title: string
  icon: IconName
  tone?: 'tea' | 'cinnamon' | 'sky' | 'signal' | 'ink'
  children: ReactNode
  aside?: ReactNode
}) {
  return (
    <Sheet as="section" className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <h2 className="flex items-center gap-3 text-xl font-bold tracking-tight leading-tight text-ink">
          <IconPlate name={icon} tone={tone} size="md" />
          {title}
        </h2>
        {aside}
      </div>
      {children}
    </Sheet>
  )
}

/** White KPI tile: label, icon plate and a big amount. */
function StatCard({ label, cents, icon, tone }: { label: string; cents: number; icon: IconName; tone: 'tea' | 'alert' }) {
  const { sign, rupees, cents: cc } = rupeeParts(cents)
  return (
    <Sheet className="px-6 pt-5 pb-6">
      <div className="flex items-center justify-between gap-3">
        <Caption className="text-ink-3">{label}</Caption>
        <IconPlate name={icon} tone={tone} size="md" />
      </div>
      <p className={`scale-digits mt-2 leading-none text-3xl sm:text-[2.2rem] whitespace-nowrap ${tone === 'alert' ? 'text-alert' : 'text-ink'}`}>
        <span className="text-[0.5em] font-semibold text-ink-3 mr-1 align-[0.35em]">Rs</span>
        {sign}
        {rupees}
        <span className="text-[0.5em] align-[0.6em] text-ink-3">.{cc}</span>
      </p>
    </Sheet>
  )
}

/** One flow category: label, amount and a rounded share bar. */
function FlowBars({ lines, total, tone }: { lines: MoneyFlow['money_in']; total: number; tone: string }) {
  return (
    <ul className="space-y-3.5">
      {lines.map((line) => (
        <li key={line.category}>
          <div className="flex justify-between gap-3 text-[0.95rem]">
            <span className="capitalize text-ink-2">{line.category}</span>
            <span className="tabular font-bold text-ink whitespace-nowrap">{line.amount_display}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-paper-2 overflow-hidden" aria-hidden="true">
            <div className={`h-full rounded-full ${tone}`} style={{ width: `${total ? (line.amount_cents * 100) / total : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Forecast as a range: low to high in words, a soft band, and a tick at the likely value. */
function RangeRow({ label, f, money }: { label: string; f: SeriesForecast; money?: boolean }) {
  const { t } = useTranslation()
  const fmt = (v: number) => (money ? formatRupees(Math.round(v)) : `${v.toLocaleString('en-US')} kg`)
  const top = Math.max(f.high, f.point, 1) * 1.1
  const lowPct = Math.max(0, (f.low * 100) / top)
  const highPct = Math.max(lowPct, (f.high * 100) / top)
  const pointPct = Math.max(0, (f.point * 100) / top)
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap justify-between items-baseline gap-x-3 gap-y-1 mb-2.5">
        <span className="font-semibold text-ink">{label}</span>
        <span className="tabular font-bold text-ink whitespace-nowrap">
          {fmt(f.low)} <span className="text-ink-3 font-medium">–</span> {fmt(f.high)}
        </span>
      </div>
      <div className="relative h-3 rounded-full bg-paper-2" aria-hidden="true">
        <div
          className="absolute inset-y-0 rounded-full bg-signal"
          style={{ left: `${lowPct}%`, width: `${highPct - lowPct}%` }}
        />
        <div
          className="absolute -inset-y-1 w-1.5 rounded-full bg-tea ring-2 ring-white"
          style={{ left: `calc(${pointPct}% - 3px)` }}
        />
      </div>
      <div className="flex flex-wrap justify-between gap-x-3 text-sm text-ink-3 mt-1.5 tabular">
        <span>
          {t('business.low')}: {fmt(f.low)}
        </span>
        <span className="text-tea font-semibold">
          {t('business.likely')}: {fmt(f.point)}
        </span>
        <span>
          {t('business.high')}: {fmt(f.high)}
        </span>
      </div>
    </li>
  )
}

/**
 * Latest Colombo Tea Auction averages from Google Search (via Gemini grounding).
 * Loaded only on a button press (small free quota). Information only: never used in payroll.
 */
function TeaPricesCard({ lang }: { lang: string }) {
  const { t } = useTranslation()
  const [state, setState] = useState<'idle' | 'loading' | 'error' | 'done'>('idle')
  const [result, setResult] = useState<TeaMarketPrices | null>(null)

  const check = () => {
    setState('loading')
    getJSON<TeaMarketPrices>(`/api/market/tea-prices?lang=${lang}`)
      .then((r) => {
        setResult(r)
        setState('done')
      })
      .catch(() => setState('error'))
  }

  // A result in another language is stale once the user switches language.
  const shown = state === 'done' && result && result.lang === lang ? result : null
  const hasPrices = !!shown && shown.available && shown.sources.length > 0 && shown.prices.length > 0

  return (
    <Card
      title={t('market.title')}
      icon="trend"
      tone="cinnamon"
      aside={
        <ActionButton tone="paper" icon="trend" onClick={check} disabled={state === 'loading'}>
          {shown ? t('market.refresh') : t('market.check')}
        </ActionButton>
      }
    >
      {!shown && state !== 'loading' && state !== 'error' && <p className="text-ink-2">{t('market.intro')}</p>}

      {state === 'loading' && (
        <p className="flex items-center gap-2 font-semibold text-ink-2" aria-live="polite">
          <Icon name="wait" size={22} className="animate-pulse text-tea" />
          {t('market.loading')}
        </p>
      )}

      {state === 'error' && (
        <p role="alert" className="rounded-2xl bg-alert-2 text-alert font-semibold px-4 py-3 flex items-center gap-2">
          <Icon name="warning" size={20} strokeWidth={2.4} className="shrink-0" />
          {t('market.error')}
        </p>
      )}

      {shown && !hasPrices && (
        <p className="rounded-2xl bg-amber-2 text-ink px-4 py-3 flex items-start gap-2">
          <Icon name="warning" size={20} strokeWidth={2.4} className="shrink-0 mt-0.5 text-amber" />
          {t('market.notAvailable')}
        </p>
      )}

      {shown && hasPrices && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-ink-2">
            {shown.sale_date && (
              <Tag tone="ink" icon="note">
                {t('market.saleDate')}: {shown.sale_date}
              </Tag>
            )}
            {shown.sale_number && <Tag tone="ink">{t('market.saleNumber', { number: shown.sale_number })}</Tag>}
            {shown.cached && (
              <span className="text-sm text-ink-3">
                {t('market.cached', { time: new Date(shown.fetched_at).toLocaleString() })}
              </span>
            )}
          </div>
          <ul className="grid gap-3 sm:grid-cols-3">
            {shown.prices.map((p) => (
              <li key={p.elevation} className="rounded-2xl bg-paper p-4">
                <Caption className="text-ink-3">{t(`market.${p.elevation}`)}</Caption>
                <p className="mt-1 tabular font-bold text-2xl text-ink whitespace-nowrap">{formatRupees(p.avg_cents_per_kg)}</p>
                <p className="text-sm text-ink-3">{t('market.perKg')}</p>
              </li>
            ))}
          </ul>
          {shown.trend && (
            <p className="flex items-start gap-2 text-lg leading-relaxed text-ink">
              <Icon name="trend" size={20} className="shrink-0 mt-1 text-tea" />
              {shown.trend}
            </p>
          )}
          <div>
            <Caption className="text-ink-3 block mb-2">{t('market.sources')}</Caption>
            <ul className="space-y-1.5">
              {shown.sources.map((s) => (
                <li key={s.uri}>
                  <a
                    href={s.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky font-semibold underline underline-offset-2 break-all hover:text-ink"
                  >
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="mt-5 rounded-2xl bg-sky-2 text-sky text-sm px-4 py-3 space-y-1">
        <p className="flex items-start gap-2">
          <Icon name="question" size={18} className="shrink-0 mt-0.5" />
          {t('market.webNote')}
        </p>
        <p className="flex items-start gap-2 font-semibold">
          <Icon name="payslip" size={18} className="shrink-0 mt-0.5" />
          {t('market.infoOnly')}
        </p>
      </div>
    </Card>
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
      <Page className="max-w-3xl">
        <p role="alert" className="rounded-2xl bg-alert-2 text-alert font-semibold text-lg px-5 py-4 flex items-center gap-3">
          <Icon name="warning" size={22} strokeWidth={2.4} className="shrink-0" />
          {error}
        </p>
      </Page>
    )
  if (!data)
    return (
      <p className="p-10 flex items-center justify-center gap-2 font-semibold text-lg text-ink-2" aria-live="polite">
        <Icon name="wait" size={24} className="animate-pulse text-tea" />
        {t('seeya.loading')}
      </p>
    )

  const { flow, buyers, harvest, forecast } = data
  const maxBlock = Math.max(...harvest.blocks.map((b) => b.kg_per_worker_day), 1)
  const outPct = Math.min(100, (flow.money_out_cents / Math.max(1, flow.money_in_cents)) * 100)

  return (
    <Page>
      <PhotoBanner
        photo="estateAerial"
        eyebrow={t('nav.business')}
        title={t('business.title')}
        subtitle={t('business.subtitle')}
      >
        <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium text-white">
          <Icon name="chart" size={16} />
          {flow.month}
        </span>
      </PhotoBanner>

      {/* KPI row: money in, money out, and what is left over on the deep green panel. */}
      <section aria-label={`${t('business.moneyFlow')} · ${flow.month}`} className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <StatCard label={t('seeya.moneyIn')} cents={flow.money_in_cents} icon="moneyIn" tone="tea" />
          <StatCard label={t('seeya.moneyOut')} cents={flow.money_out_cents} icon="moneyOut" tone="alert" />
          <RupeeReadout size="md" tone="signal" cents={flow.left_over_cents} label={t('seeya.leftOver')} />
        </div>

        <Sheet className="p-5 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-3 text-xl font-bold tracking-tight text-ink">
              <IconPlate name="coins" tone="tea" size="md" />
              {t('business.moneyFlow')}
            </h2>
            <span className="flex items-center gap-2 rounded-full bg-cinnamon-2 px-3.5 py-1.5">
              <Caption className="text-cinnamon">{t('business.buyersOwe')}</Caption>
              <span className="tabular font-bold text-ink whitespace-nowrap">{formatRupees(flow.receivable_cents)}</span>
            </span>
          </div>
          <div>
            <div className="h-4 flex gap-1 rounded-full overflow-hidden bg-paper-2" aria-hidden="true">
              <div className="bg-alert rounded-full" style={{ width: `${outPct}%` }} />
              <div className="flex-1 bg-signal rounded-full" />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-2">
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-alert" aria-hidden="true" />
                {t('seeya.moneyOut')}
              </span>
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-signal" aria-hidden="true" />
                {t('seeya.leftOver')}
              </span>
            </div>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-paper p-4 sm:p-5">
              <Caption className="text-tea flex items-center gap-1.5 mb-4">
                <Icon name="moneyIn" size={18} strokeWidth={2.4} />
                {t('seeya.moneyIn')}
              </Caption>
              <FlowBars lines={flow.money_in} total={flow.money_in_cents} tone="bg-tea" />
            </div>
            <div className="rounded-2xl bg-paper p-4 sm:p-5">
              <Caption className="text-alert flex items-center gap-1.5 mb-4">
                <Icon name="moneyOut" size={18} strokeWidth={2.4} />
                {t('seeya.moneyOut')}
              </Caption>
              <FlowBars lines={flow.money_out} total={flow.money_out_cents} tone="bg-alert" />
            </div>
          </div>
        </Sheet>
      </section>

      {insights && (
        <section className="space-y-4">
          <h2 className="flex items-center gap-3 text-xl font-bold tracking-tight text-ink">
            <IconPlate name="note" tone="signal" size="md" solid />
            {t('business.insights')}
          </h2>
          <ol className="grid gap-4 lg:grid-cols-3">
            {insights.insights.map((item, i) => (
              <Sheet as="li" key={item.fact_id} className="p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <span className="w-11 h-11 shrink-0 grid place-items-center rounded-xl bg-tea-2 text-tea font-bold text-lg tabular">
                    {i + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => void speak(item.text, lang)}
                    className="press w-11 h-11 grid place-items-center rounded-full bg-paper-2 text-tea hover:bg-tea-2 cursor-pointer"
                    aria-label={t('seeya.listen')}
                  >
                    <Icon name="speaker" size={20} strokeWidth={2.2} />
                  </button>
                </div>
                <p className="text-lg leading-relaxed text-ink flex-1">{item.text}</p>
                <div className="flex flex-wrap items-center gap-2 text-sm text-ink-3 pt-3 border-t border-rule">
                  <Tag tone={item.ai_written ? 'sky' : 'tea'} icon={item.ai_written ? 'note' : 'check'}>
                    {item.ai_written ? t('business.aiWritten') : t('business.fromCode')}
                  </Tag>
                  <span className="break-all">
                    {t('business.source')}: {item.source}
                  </span>
                </div>
              </Sheet>
            ))}
          </ol>
        </section>
      )}

      <TeaPricesCard lang={lang} />

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <Card
          title={t('business.forecast')}
          icon="trend"
          tone="sky"
          aside={
            <Tag tone="signal" icon="question">
              {forecast.month}
            </Tag>
          }
        >
          <ul className="divide-y divide-rule">
            <RangeRow label={t('business.leftOver')} f={forecast.left_over_cents} money />
            <RangeRow label={t('business.income')} f={forecast.income_cents} money />
            <RangeRow label={t('business.costs')} f={forecast.costs_cents} money />
            <RangeRow label={t('business.teaKg')} f={forecast.tea_kg} />
            <RangeRow label={t('business.cinnamonKg')} f={forecast.cinnamon_kg} />
          </ul>
          <p className="mt-5 rounded-2xl bg-sky-2 text-sky text-sm px-4 py-3 flex items-start gap-2">
            <Icon name="question" size={18} className="shrink-0 mt-0.5" />
            {t('business.estimateNote')}
          </p>
        </Card>

        <Card title={`${t('business.harvest')} · ${harvest.month}`} icon="tea">
          <Caption className="text-ink-3 block mb-3">{t('business.kgPerWorkerDay')}</Caption>
          {/* Bar chart: rounded tea-green columns on light gridlines; the weakest block is amber. */}
          <div className="rounded-2xl bg-paper px-3" style={GRID}>
            <ul className="h-56 flex items-end gap-3 pt-6" aria-hidden="true">
              {harvest.blocks.map((b) => {
                const weak = b.block === harvest.weakest_block
                return (
                  <li key={b.block} className="flex-1 h-full flex flex-col justify-end items-center min-w-0">
                    <span className={`tabular text-sm font-bold mb-1 ${weak ? 'text-amber' : 'text-ink'}`}>
                      {b.kg_per_worker_day}
                    </span>
                    <div
                      className={`w-full max-w-14 rounded-t-xl ${weak ? 'bg-amber' : 'bg-tea'}`}
                      style={{ height: `${(b.kg_per_worker_day * 80) / maxBlock}%` }}
                    />
                  </li>
                )
              })}
            </ul>
          </div>
          <ul className="mt-3 divide-y divide-rule">
            {harvest.blocks.map((b) => {
              const weak = b.block === harvest.weakest_block
              return (
                <li
                  key={b.block}
                  className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5 px-2 rounded-xl ${weak ? 'bg-amber-2/60' : ''}`}
                >
                  <span className="flex items-center gap-2 font-semibold text-ink">
                    <span className={`w-3 h-3 rounded-full ${weak ? 'bg-amber' : 'bg-tea'}`} aria-hidden="true" />
                    {t('business.blockName', { block: b.block })}
                    {weak && <Icon name="warning" size={16} strokeWidth={2.4} className="text-amber" />}
                  </span>
                  <span className="tabular text-sm text-ink-2 text-right">
                    <span className="font-bold text-ink">{b.kg_per_worker_day} kg</span> ({b.vs_estate_pct > 0 ? '+' : ''}
                    {b.vs_estate_pct}% {t('business.vsAverage')})
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="mt-4 rounded-2xl bg-paper px-4 py-3 flex flex-wrap justify-between items-center gap-3 text-ink-2">
            <span>{t('business.secondHalf')}</span>
            <Tag tone={harvest.half_change_pct < 0 ? 'alert' : 'tea'} icon="trend">
              <span className="tabular">
                {harvest.half_change_pct > 0 ? '+' : ''}
                {harvest.half_change_pct}%
              </span>
            </Tag>
          </p>
        </Card>
      </div>

      {/* Buyers: tidy list with round initials, then best prices as a table. */}
      <Sheet as="section" className="overflow-hidden">
        <h2 className="px-5 sm:px-6 pt-5 pb-4 flex items-center gap-3 text-xl font-bold tracking-tight text-ink">
          <IconPlate name="users" tone="cinnamon" size="md" />
          {t('business.buyers')}
        </h2>
        <ol className="divide-y divide-rule border-t border-rule">
          {buyers.buyers.map((b) => (
            <li key={b.buyer_id} className="px-5 sm:px-6 py-4 flex flex-wrap items-center gap-x-4 gap-y-2 hover:bg-paper">
              <span
                aria-hidden="true"
                className={`w-10 h-10 shrink-0 rounded-full grid place-items-center font-bold ${
                  b.crop === 'cinnamon' ? 'bg-cinnamon-2 text-cinnamon' : 'bg-tea-2 text-tea'
                }`}
              >
                {b.name.charAt(0)}
              </span>
              <span className="font-semibold text-lg text-ink">{b.name}</span>
              <Tag tone={b.crop === 'cinnamon' ? 'cinnamon' : 'tea'} icon={b.crop === 'cinnamon' ? 'cinnamon' : 'tea'}>
                {t(`crop.${b.crop}`)}
              </Tag>
              <span className="sm:ml-auto text-ink-2">
                {t('business.owes')}: <span className="tabular font-bold text-ink">{formatRupees(b.outstanding_cents)}</span>
              </span>
              {b.overdue_cents > 0 && (
                <span className="basis-full sm:pl-14 flex flex-wrap items-center gap-2 text-alert text-sm">
                  <Tag tone="alert" icon="warning">
                    {t('business.overdue')}
                  </Tag>
                  <span className="tabular font-bold">{formatRupees(b.overdue_cents)}</span>
                  <span>· {t('business.daysOverdue', { days: Math.max(...b.overdue.map((o) => o.days_overdue)) })}</span>
                </span>
              )}
            </li>
          ))}
        </ol>
        <div className="border-t border-rule">
          <Caption className="block px-5 sm:px-6 py-3 bg-paper text-ink-3 text-sm">{t('business.bestPrice')}</Caption>
          <table className="w-full">
            <tbody className="divide-y divide-rule">
              {buyers.best_prices.map((p) => (
                <tr key={p.grade} className="hover:bg-paper">
                  <td className="py-3 pl-5 sm:pl-6 pr-3 font-semibold text-ink">{p.grade}</td>
                  <td className="py-3 px-3 text-ink-2">{p.buyer_name}</td>
                  <td className="py-3 pl-3 pr-5 sm:pr-6 text-right tabular font-bold text-ink whitespace-nowrap">{p.price_display}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Sheet>
    </Page>
  )
}
