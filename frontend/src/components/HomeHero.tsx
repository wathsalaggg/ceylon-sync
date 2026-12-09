import { useTranslation } from 'react-i18next'
import type { TabKey } from './Navigation'
import { Icon, type IconName } from './kit/icons'
import { ActionButton, Caption, HazardBar, Machine, Stencil, Tag } from './kit/parts'

interface HomeHeroProps {
  onNavigate: (tab: TabKey) => void
}

/** Fictional rows for the illustration only, written like a kangani's pencil entries. */
const SHEET_ROWS = [
  { no: 'W001', name: 'K. Bandara', kg: '22.5', flag: false },
  { no: 'W003', name: 'P. Dissanayake', kg: '17.5', flag: true },
  { no: 'W007', name: 'R. Selvakumar', kg: '19.0', flag: false },
  { no: 'W008', name: 'M. Subramaniam', kg: '24.0', flag: false },
]

const HAND = { fontFamily: '"Segoe Print", "Bradley Hand", "Comic Neue", cursive' }

function CheckrollIllustration() {
  const { t } = useTranslation()
  return (
    <div className="relative" aria-hidden="true">
      {/* The paper page */}
      <div className="ledger-sheet border-2 border-ink rounded-md shadow-[8px_8px_0_0_#1c1b17] pl-14 pr-5 pt-4 pb-20 rotate-[-1.2deg]">
        <div className="flex items-baseline justify-between border-b-2 border-ink pb-1 mb-1">
          <Stencil className="text-xl text-ink">{t('hero.sheetTitle')}</Stencil>
          <span className="font-mono text-sm text-ink-2">{t('hero.sheetDate')}</span>
        </div>
        {SHEET_ROWS.map((r) => (
          <div key={r.no} className="relative h-10 flex items-center gap-3">
            {r.flag && <span className="absolute -left-14 -right-5 inset-y-0.5 border-y-2 border-signal bg-signal/25" />}
            <span className="relative font-mono text-sm text-ink-3 w-12">{r.no}</span>
            <span className="relative flex-1 italic text-lg text-ink-2" style={HAND}>
              {r.name}
            </span>
            {r.flag && (
              <span className="relative italic text-xl text-alert line-through decoration-2" style={HAND}>
                15.5
              </span>
            )}
            <span className="relative italic text-2xl text-sky" style={HAND}>
              {r.kg}
            </span>
          </div>
        ))}
      </div>

      {/* The flag stamp */}
      <div className="absolute right-3 bottom-5 rotate-[-7deg] bg-[#f9f5ec] rounded-md">
        <span className="stamp rounded-md text-alert px-3 py-1 flex items-center gap-1.5 font-stencil text-lg tracking-[0.12em] uppercase">
          <Icon name="warning" size={18} strokeWidth={2.6} />
          {t('hero.flag')}
        </span>
      </div>

      {/* The readout the page turns into */}
      <div className="absolute -bottom-14 -left-2 sm:-left-10 w-64 rotate-[1.5deg]">
        <Machine className="px-4 pt-3 pb-4">
          <Caption className="text-steel text-xs">{t('hero.takeHome')} · W001</Caption>
          <p className="scale-digits text-signal text-3xl font-semibold mt-1">
            43,460<span className="text-base align-top opacity-80">.00</span>
          </p>
        </Machine>
      </div>
    </div>
  )
}

const FEATURES: { icon: IconName; title: string; desc: string; tab: TabKey; tone: string }[] = [
  { icon: 'camera', title: 'features.visionTitle', desc: 'features.visionDesc', tab: 'review', tone: 'bg-tea text-paper' },
  { icon: 'payslip', title: 'features.payrollTitle', desc: 'features.payrollDesc', tab: 'payroll', tone: 'bg-signal text-ink' },
  { icon: 'speaker', title: 'features.voiceTitle', desc: 'features.voiceDesc', tab: 'payroll', tone: 'bg-cinnamon text-paper' },
  { icon: 'mic', title: 'features.liveTitle', desc: 'features.liveDesc', tab: 'talk', tone: 'bg-sky text-paper' },
]

const PRINCIPLES: { key: 'p1' | 'p2' | 'p3'; tone: 'sky' | 'tea' | 'alert'; icon: IconName }[] = [
  { key: 'p1', tone: 'sky', icon: 'speaker' },
  { key: 'p2', tone: 'tea', icon: 'scale' },
  { key: 'p3', tone: 'alert', icon: 'check' },
]

export function HomeHero({ onNavigate }: HomeHeroProps) {
  const { t } = useTranslation()

  return (
    <div className="flex-1">
      {/* Hero */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-10 pb-24 lg:pt-14 grid lg:grid-cols-[1.1fr_1fr] gap-14 items-center">
        <div>
          <span className="inline-flex items-center gap-2 border-2 border-ink rounded-sm bg-[#fbf8f1] px-2.5 py-1 font-display font-semibold uppercase tracking-[0.08em] text-sm">
            <span className="w-2.5 h-2.5 rounded-full bg-tea" />
            {t('app.badge')}
          </span>
          <h1 className="mt-6 font-display font-extrabold uppercase leading-[0.95] text-[2.75rem] sm:text-6xl lg:text-[4.4rem] text-ink">
            {t('app.tagline')}
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-ink-2 max-w-xl leading-relaxed">{t('app.description')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ActionButton tone="tea" icon="camera" onClick={() => onNavigate('review')} className="min-h-14 px-6 text-xl">
              {t('nav.snapReview')}
            </ActionButton>
            <ActionButton tone="paper" icon="payslip" onClick={() => onNavigate('payroll')} className="min-h-14 px-6 text-xl">
              {t('nav.payroll')}
            </ActionButton>
            <ActionButton tone="paper" icon="factory" onClick={() => onNavigate('factory')} className="min-h-14 px-6 text-xl">
              {t('nav.factory')}
            </ActionButton>
          </div>
        </div>
        <div className="max-w-md w-full mx-auto lg:mr-6">
          <CheckrollIllustration />
        </div>
      </section>

      {/* Three steps */}
      <section className="machine border-y-2 border-ink">
        <HazardBar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <Stencil className="text-signal">{t('hero.stepsTitle')}</Stencil>
          <ol className="mt-5 grid sm:grid-cols-3 gap-4">
            {(['s1', 's2', 's3'] as const).map((s, i) => (
              <li key={s} className="flex items-center gap-4 border-2 border-machine-3 rounded-md px-4 py-4 bg-machine-2">
                <span className="scale-digits text-4xl font-semibold text-signal">0{i + 1}</span>
                <span className="font-display text-2xl font-bold uppercase leading-tight text-paper">{t(`hero.${s}`)}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Principles and feature nameplates */}
      <section className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-14 grid gap-10 lg:grid-cols-[1fr_2fr]">
        <div>
          <Stencil className="text-ink-3">{t('hero.principlesTitle')}</Stencil>
          <ul className="mt-4 space-y-3">
            {PRINCIPLES.map((p, i) => (
              <li key={p.key} className="flex items-start gap-3 border-b border-rule pb-3">
                <span className="mt-1">
                  <Tag tone={p.tone} icon={p.icon}>
                    0{i + 1}
                  </Tag>
                </span>
                <span className="text-xl font-semibold leading-snug">{t(`hero.${p.key}`)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid sm:grid-cols-2 gap-5">
          {FEATURES.map((f, i) => (
            <button
              key={f.title}
              type="button"
              onClick={() => onNavigate(f.tab)}
              className="press text-left flex gap-4 items-start rounded-md border-2 border-ink bg-[#fbf8f1] shadow-[var(--shadow-hard)] p-4 hover:bg-white"
            >
              <span className={`w-14 h-14 shrink-0 grid place-items-center rounded-md border-2 border-ink ${f.tone}`}>
                <Icon name={f.icon} size={30} />
              </span>
              <span className="flex-1">
                <span className="font-mono text-xs text-ink-3">0{i + 1}</span>
                <span className="block font-display text-2xl font-bold uppercase leading-tight">{t(f.title)}</span>
                <span className="block text-ink-2 mt-1 leading-snug">{t(f.desc)}</span>
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
