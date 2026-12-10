/**
 * Shared building blocks for the "estate app" look:
 * white rounded cards for reading, deep tea-green panels for totals,
 * pill-shaped controls, and photo banners at the top of each page.
 */
import type { ReactNode } from 'react'
import { rupeeParts } from '../../utils/money'
import { Icon, type IconName } from './icons'
import { PHOTOS, type PhotoName } from './photos'

type Tone = 'tea' | 'cinnamon' | 'signal' | 'alert' | 'sky' | 'ink'

const TONE_TEXT: Record<Tone, string> = {
  tea: 'text-tea bg-tea-2',
  cinnamon: 'text-cinnamon bg-cinnamon-2',
  signal: 'text-signal-dim bg-[#eef8d2]',
  alert: 'text-alert bg-alert-2',
  sky: 'text-sky bg-sky-2',
  ink: 'text-ink-2 bg-paper-2',
}

const TONE_BG: Record<Tone, string> = {
  tea: 'bg-tea text-white',
  cinnamon: 'bg-cinnamon text-white',
  signal: 'bg-signal text-machine',
  alert: 'bg-alert text-white',
  sky: 'bg-sky text-white',
  ink: 'bg-machine text-white',
}

const TONE_SOFT: Record<Tone, string> = {
  tea: 'bg-tea-2 text-tea',
  cinnamon: 'bg-cinnamon-2 text-cinnamon',
  signal: 'bg-[#eef8d2] text-signal-dim',
  alert: 'bg-alert-2 text-alert',
  sky: 'bg-sky-2 text-sky',
  ink: 'bg-paper-2 text-ink',
}

/** Small eyebrow label above a section: "Payroll", "This month". */
export function Stencil({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`font-semibold uppercase tracking-[0.12em] text-[0.78rem] leading-none ${className}`}>{children}</span>
  )
}

/** Muted label above numbers and in table headers. */
export function Caption({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`font-medium text-[0.9rem] ${className}`}>{children}</span>
}

/** White rounded card with a hairline border and a soft shadow. */
export function Sheet({
  children,
  className = '',
  as: Tag = 'div',
}: {
  children: ReactNode
  className?: string
  /** Kept for older call sites; cards are plain white now. */
  ruled?: boolean
  as?: 'div' | 'section' | 'article' | 'li'
}) {
  return (
    <Tag className={`relative bg-card border border-rule rounded-3xl shadow-[var(--shadow-hard-sm)] ${className}`}>
      {children}
    </Tag>
  )
}

/** Deep tea-green panel for totals and primary actions. */
export function Machine({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`machine relative rounded-3xl overflow-hidden shadow-[var(--shadow-hard)] ${className}`}>{children}</div>
}

/**
 * Big rupee amount (integer cents) on a deep green card, like the balance
 * card of a banking app.
 */
export function RupeeReadout({
  cents,
  label,
  size = 'lg',
  tone = 'signal',
  note,
}: {
  cents: number
  label: ReactNode
  size?: 'md' | 'lg' | 'xl'
  tone?: 'signal' | 'tea' | 'alert'
  note?: ReactNode
}) {
  const { sign, rupees, cents: cc } = rupeeParts(cents)
  const digitSize = size === 'xl' ? 'text-[2.7rem] sm:text-6xl' : size === 'lg' ? 'text-[2.2rem] sm:text-5xl' : 'text-3xl'
  const color = tone === 'alert' ? 'text-[#ffb3a9]' : tone === 'tea' ? 'text-white' : 'text-signal'
  return (
    <Machine className="px-6 pt-5 pb-6">
      <div className="flex items-center justify-between gap-3">
        <Caption className="text-steel">{label}</Caption>
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold tracking-wide text-steel">LKR</span>
      </div>
      <p className={`scale-digits mt-3 leading-none ${digitSize} ${color} whitespace-nowrap`}>
        <span className="text-[0.5em] font-semibold text-steel mr-1 align-[0.35em]">Rs</span>
        {sign}
        {rupees}
        <span className="text-[0.5em] align-[0.6em] opacity-70">.{cc}</span>
      </p>
      {note && <div className="mt-4 text-[1.02rem] text-white/80">{note}</div>}
    </Machine>
  )
}

/** Small stat tile for a number with a unit (kg, days). */
export function UnitReadout({ value, unit, label }: { value: string; unit: string; label: ReactNode }) {
  return (
    <div className="rounded-2xl bg-card border border-rule px-4 py-3 shadow-[var(--shadow-hard-sm)]">
      <Caption className="text-ink-3 block text-[0.82rem]">{label}</Caption>
      <p className="scale-digits text-2xl text-ink leading-tight whitespace-nowrap mt-0.5">
        {value}
        <span className="text-sm font-medium text-ink-3 ml-1">{unit}</span>
      </p>
    </div>
  )
}

/** Rounded icon tile with a soft tinted background. */
export function IconPlate({
  name,
  tone = 'ink',
  size = 'lg',
  solid = false,
}: {
  name: IconName
  tone?: Tone
  size?: 'md' | 'lg'
  solid?: boolean
}) {
  const box = size === 'lg' ? 'w-14 h-14 rounded-2xl' : 'w-11 h-11 rounded-xl'
  return (
    <span className={`${box} shrink-0 grid place-items-center ${solid ? TONE_BG[tone] : TONE_SOFT[tone]}`}>
      <Icon name={name} size={size === 'lg' ? 28 : 22} strokeWidth={2} />
    </span>
  )
}

/** Status pill: Verified / Check / Estimate. */
export function Tag({ children, tone = 'ink', icon }: { children: ReactNode; tone?: Tone; icon?: IconName }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-[0.8rem] leading-none whitespace-nowrap ${TONE_TEXT[tone]}`}
    >
      {icon && <Icon name={icon} size={13} strokeWidth={2.6} />}
      {children}
    </span>
  )
}

/** Thin amber accent line above warnings. */
export function HazardBar({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`hazard h-1 ${className}`} />
}

/** Segmented pill switch (tea / cinnamon). */
export function CropSwitch<T extends string>({
  value,
  options,
  onChange,
  label,
  big = false,
}: {
  value: T
  options: { value: T; label: string; icon: IconName; tone: Tone }[]
  onChange: (v: T) => void
  label: string
  big?: boolean
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      className="grid gap-1 p-1 rounded-full bg-paper-2 border border-rule"
    >
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`flex items-center justify-center gap-2 rounded-full font-semibold transition-colors ${
              big ? 'min-h-14 text-xl' : 'min-h-10 text-base'
            } ${on ? `${TONE_BG[o.tone]} shadow-[var(--shadow-hard-sm)]` : 'text-ink-2 hover:bg-white'}`}
          >
            <Icon name={o.icon} size={big ? 24 : 18} strokeWidth={2.2} />
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/** Rounded pill button. tone="paper" is the white secondary style. */
export function ActionButton({
  children,
  onClick,
  icon,
  tone = 'ink',
  disabled = false,
  type = 'button',
  className = '',
}: {
  children: ReactNode
  onClick?: () => void
  icon?: IconName
  tone?: Tone | 'paper'
  disabled?: boolean
  type?: 'button' | 'submit'
  className?: string
}) {
  const colors =
    tone === 'paper' ? 'bg-card text-ink border border-rule hover:bg-paper-2' : `${TONE_BG[tone]} hover:brightness-110`
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`press inline-flex items-center justify-center gap-2 min-h-12 px-5 rounded-full font-semibold text-base shadow-[var(--shadow-hard-sm)] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${colors} ${className}`}
    >
      {icon && <Icon name={icon} size={20} strokeWidth={2.2} />}
      {children}
    </button>
  )
}

/**
 * Page header with an estate photo behind the title.
 * Every full-mode screen opens with one, so each page has its own picture.
 */
export function PhotoBanner({
  photo,
  eyebrow,
  title,
  subtitle,
  children,
  position = 'center',
}: {
  photo: PhotoName
  eyebrow?: ReactNode
  title: ReactNode
  subtitle?: ReactNode
  children?: ReactNode
  position?: string
}) {
  return (
    <section data-tour="banner" className="relative overflow-hidden rounded-[2rem] min-h-[15rem] sm:min-h-[17rem] flex items-end shadow-[var(--shadow-hard)]">
      <img
        src={PHOTOS[photo]}
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
        style={{ objectPosition: position }}
      />
      <div className="absolute inset-0 photo-scrim" />
      <div className="relative w-full px-6 sm:px-8 pt-16 pb-6 sm:pb-8 flex flex-wrap items-end justify-between gap-5 text-white">
        <div className="max-w-2xl">
          {eyebrow && <Stencil className="text-signal">{eyebrow}</Stencil>}
          <h1 className="mt-2 text-3xl sm:text-[2.6rem] font-bold leading-[1.08] tracking-[-0.02em]">{title}</h1>
          {subtitle && <p className="mt-2 text-base sm:text-lg text-white/85 leading-relaxed">{subtitle}</p>}
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </section>
  )
}

/** Standard page frame for full-mode screens. */
export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`max-w-7xl mx-auto w-full px-4 sm:px-6 pt-6 pb-16 space-y-6 ${className}`}>{children}</div>
}
