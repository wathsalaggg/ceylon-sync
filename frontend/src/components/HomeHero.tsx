import { useTranslation } from 'react-i18next'
import type { TabKey } from './Navigation'
import { Icon, type IconName } from './kit/icons'
import { ActionButton, IconPlate, Stencil, Tag } from './kit/parts'
import { PHOTOS, type PhotoName } from './kit/photos'

interface HomeHeroProps {
  onNavigate: (tab: TabKey) => void
}

/** Fictional rows for the illustration only. */
const SHEET_ROWS = [
  { no: 'W001', name: 'K. Bandara', kg: '22.5', flag: false },
  { no: 'W003', name: 'P. Dissanayake', kg: '17.5', flag: true },
  { no: 'W007', name: 'R. Selvakumar', kg: '19.0', flag: false },
]

/** Floating glass cards over the hero photo: what the page turns into. */
function HeroCards() {
  const { t } = useTranslation()
  return (
    <div className="relative w-full max-w-sm mx-auto lg:mx-0" aria-hidden="true">
      <div className="rise rounded-3xl bg-white/95 backdrop-blur p-5 shadow-[var(--shadow-lift)]">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-semibold text-ink">
            <IconPlate name="book" tone="tea" size="md" />
            {t('hero.sheetTitle')}
          </span>
          <span className="text-sm text-ink-3">{t('hero.sheetDate')}</span>
        </div>
        <ul className="mt-4 divide-y divide-rule">
          {SHEET_ROWS.map((r) => (
            <li key={r.no} className="flex items-center gap-3 py-2.5">
              <span className="text-xs font-semibold text-ink-3 w-11">{r.no}</span>
              <span className="flex-1 text-[0.95rem] text-ink-2">{r.name}</span>
              {r.flag ? (
                <Tag tone="signal" icon="warning">
                  {t('hero.flag')}
                </Tag>
              ) : (
                <Icon name="check" size={16} strokeWidth={2.6} className="text-tea" />
              )}
              <span className="tabular font-bold text-ink w-12 text-right">{r.kg}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rise machine absolute -bottom-20 -right-2 sm:-right-8 w-60 rounded-3xl px-5 py-4 shadow-[var(--shadow-lift)] [animation-delay:160ms]">
        <span className="text-sm text-steel">
          {t('hero.takeHome')} · W001
        </span>
        <p className="scale-digits text-signal text-[2rem] leading-tight mt-1">
          <span className="text-base text-steel mr-1">Rs</span>
          43,460<span className="text-base opacity-70">.00</span>
        </p>
      </div>
    </div>
  )
}

const FEATURES: { icon: IconName; title: string; desc: string; tab: TabKey; photo: PhotoName }[] = [
  { icon: 'camera', title: 'features.visionTitle', desc: 'features.visionDesc', tab: 'review', photo: 'teaLeaves' },
  { icon: 'payslip', title: 'features.payrollTitle', desc: 'features.payrollDesc', tab: 'payroll', photo: 'pluckersField' },
  { icon: 'speaker', title: 'features.voiceTitle', desc: 'features.voiceDesc', tab: 'payroll', photo: 'pluckerElder' },
  { icon: 'mic', title: 'features.liveTitle', desc: 'features.liveDesc', tab: 'talk', photo: 'pluckersGroup' },
]

const STEPS: { key: 's1' | 's2' | 's3'; photo: PhotoName; icon: IconName }[] = [
  { key: 's1', photo: 'teaBuds', icon: 'camera' },
  { key: 's2', photo: 'pluckerWoman', icon: 'check' },
  { key: 's3', photo: 'pluckersAerial', icon: 'speaker' },
]

const PRINCIPLES: { key: 'p1' | 'p2' | 'p3'; tone: 'sky' | 'tea' | 'cinnamon'; icon: IconName }[] = [
  { key: 'p1', tone: 'sky', icon: 'speaker' },
  { key: 'p2', tone: 'tea', icon: 'scale' },
  { key: 'p3', tone: 'cinnamon', icon: 'users' },
]

export function HomeHero({ onNavigate }: HomeHeroProps) {
  const { t } = useTranslation()

  return (
    <div className="flex-1">
      {/* Hero: full-bleed estate photo */}
      <section className="px-3 sm:px-4 pt-3">
        <div className="relative overflow-hidden rounded-[2rem] sm:rounded-[2.5rem] shadow-[var(--shadow-hard)]">
          <img src={PHOTOS.estateHero} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[rgb(8_24_16/0.9)] via-[rgb(8_24_16/0.62)] to-[rgb(8_24_16/0.15)]" />
          <div className="relative max-w-7xl mx-auto px-6 sm:px-10 pt-14 pb-24 lg:py-24 grid lg:grid-cols-[1.25fr_1fr] gap-14 items-center">
            <div className="text-white">
              <span className="glass inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium">
                <span className="w-2 h-2 rounded-full bg-signal" />
                {t('app.badge')}
              </span>
              <h1 className="rise mt-6 font-extrabold leading-[1.02] tracking-[-0.03em] text-[2.6rem] sm:text-6xl lg:text-[4.3rem]">
                {t('app.tagline')}
              </h1>
              <p className="mt-6 text-lg sm:text-xl text-white/85 max-w-xl leading-relaxed">{t('app.description')}</p>
              <div className="mt-9 flex flex-wrap gap-3">
                <ActionButton tone="signal" icon="camera" onClick={() => onNavigate('review')} className="min-h-14 px-7 text-lg">
                  {t('nav.snapReview')}
                </ActionButton>
                <button
                  type="button"
                  onClick={() => onNavigate('payroll')}
                  className="press glass min-h-14 px-6 rounded-full text-lg font-semibold text-white inline-flex items-center gap-2"
                >
                  <Icon name="payslip" size={20} />
                  {t('nav.payroll')}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('talk')}
                  className="press glass min-h-14 px-6 rounded-full text-lg font-semibold text-white inline-flex items-center gap-2"
                >
                  <Icon name="mic" size={20} />
                  {t('nav.talk')}
                </button>
              </div>
            </div>
            <HeroCards />
          </div>
        </div>
      </section>

      {/* Three steps, each with its own photo */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-20">
        <Stencil className="text-tea">{t('hero.stepsTitle')}</Stencil>
        <ol className="mt-5 grid md:grid-cols-3 gap-5">
          {STEPS.map((s, i) => (
            <li key={s.key} className="group relative overflow-hidden rounded-3xl min-h-64 flex items-end shadow-[var(--shadow-hard-sm)]">
              <img
                src={PHOTOS[s.photo]}
                alt=""
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 photo-scrim" />
              <div className="relative p-5 flex items-center gap-4 w-full">
                <span className="w-12 h-12 shrink-0 grid place-items-center rounded-2xl bg-signal text-machine font-extrabold text-xl">
                  {i + 1}
                </span>
                <span className="text-2xl font-bold leading-tight text-white">{t(`hero.${s.key}`)}</span>
                <span className="ml-auto glass w-10 h-10 rounded-full grid place-items-center text-white shrink-0">
                  <Icon name={s.icon} size={18} />
                </span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Principles */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-16">
        <div className="rounded-[2rem] bg-card border border-rule p-6 sm:p-8 shadow-[var(--shadow-hard-sm)] grid gap-6 lg:grid-cols-[1fr_3fr] items-center">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight">{t('hero.principlesTitle')}</h2>
          <ul className="grid sm:grid-cols-3 gap-4">
            {PRINCIPLES.map((p) => (
              <li key={p.key} className="flex items-center gap-3 rounded-2xl bg-paper px-4 py-4">
                <IconPlate name={p.icon} tone={p.tone} size="md" />
                <span className="text-lg font-semibold leading-snug">{t(`hero.${p.key}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Features as photo cards */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-16">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f) => (
            <button
              key={f.title}
              type="button"
              onClick={() => onNavigate(f.tab)}
              className="press group text-left flex flex-col rounded-3xl bg-card border border-rule overflow-hidden shadow-[var(--shadow-hard-sm)]"
            >
              <span className="relative block h-40 overflow-hidden">
                <img
                  src={PHOTOS[f.photo]}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <span className="absolute left-4 bottom-3 w-11 h-11 grid place-items-center rounded-xl bg-white text-tea shadow-[var(--shadow-hard-sm)]">
                  <Icon name={f.icon} size={22} />
                </span>
              </span>
              <span className="p-5 flex-1 flex flex-col">
                <span className="text-xl font-bold leading-tight">{t(f.title)}</span>
                <span className="block text-ink-2 mt-1.5 leading-snug">{t(f.desc)}</span>
                <span className="mt-4 inline-flex items-center gap-1 text-tea font-semibold">
                  {t('hero.open')}
                  <Icon name="back" size={16} strokeWidth={2.4} className="rotate-180" />
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Two crops */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-16 pb-20">
        <Stencil className="text-tea">{t('hero.cropsTitle')}</Stencil>
        <div className="mt-5 grid md:grid-cols-2 gap-5">
          {(
            [
              { tab: 'payroll', photo: 'pluckersField', icon: 'tea', label: 'nav.payroll', tone: 'bg-tea' },
              { tab: 'cinnamon', photo: 'cinnamonBundle', icon: 'cinnamon', label: 'nav.cinnamon', tone: 'bg-cinnamon' },
            ] as const
          ).map((c) => (
            <button
              key={c.tab}
              type="button"
              onClick={() => onNavigate(c.tab)}
              className="press group relative overflow-hidden rounded-3xl min-h-56 flex items-end text-left shadow-[var(--shadow-hard-sm)]"
            >
              <img
                src={PHOTOS[c.photo]}
                alt=""
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <span className="absolute inset-0 photo-scrim" />
              <span className="relative p-6 flex items-center gap-3 w-full">
                <span className={`w-12 h-12 grid place-items-center rounded-2xl text-white ${c.tone}`}>
                  <Icon name={c.icon} size={24} />
                </span>
                <span className="text-3xl font-bold text-white">{t(c.label)}</span>
                <span className="ml-auto glass w-11 h-11 rounded-full grid place-items-center text-white">
                  <Icon name="back" size={20} strokeWidth={2.4} className="rotate-180" />
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
