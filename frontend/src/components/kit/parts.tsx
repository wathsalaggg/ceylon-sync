/**
 * Shared building blocks for the "ledger + factory floor" look.
 * Paper surfaces hold things to read; machine (charcoal) panels hold totals and controls.
 */
import type { ReactNode } from 'react'
import { rupeeParts } from '../../utils/money'
import { Icon, type IconName } from './icons'

type Tone = 'tea' | 'cinnamon' | 'signal' | 'alert' | 'sky' | 'ink'

const TONE_TEXT: Record<Tone, string> = {
  tea: 'text-tea',
  cinnamon: 'text-cinnamon',
  signal: 'text-signal',
  alert: 'text-alert',
  sky: 'text-sky',
  ink: 'text-ink',
}

const TONE_BG: Record<Tone, string> = {
  tea: 'bg-tea text-paper',
  cinnamon: 'bg-cinnamon text-paper',
  signal: 'bg-signal text-ink',
  alert: 'bg-alert text-paper',
  sky: 'bg-sky text-paper',
  ink: 'bg-ink text-paper',
}

/** Small stencil-cut section label, like paint on a crate: "01 · PAY". */
export function Stencil({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`font-stencil uppercase tracking-[0.14em] text-[0.95rem] leading-none ${className}`}>{children}</span>
  )
}

/** Condensed uppercase caption used above numbers and in tables. */
export function Caption({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <span className={`font-display font-semibold uppercase tracking-[0.08em] text-[0.95rem] ${className}`}>{children}</span>
  )
}

/** Paper card with an ink border and a hard print shadow. */
export function Sheet({
  children,
  className = '',
  ruled = false,
  as: Tag = 'div',
}: {
  children: ReactNode
  className?: string
  ruled?: boolean
  as?: 'div' | 'section' | 'article' | 'li'
}) {
  return (
    <Tag
      className={`relative border-2 border-ink rounded-md shadow-[var(--shadow-hard)] ${
        ruled ? 'ledger-sheet' : 'bg-[#fbf8f1]'
      } ${className}`}
    >
      {children}
    </Tag>
  )
}

/** Charcoal machine panel with corner screws. */
export function Machine({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`machine relative rounded-md border-2 border-ink shadow-[var(--shadow-hard)] ${className}`}>
      <Screw className="left-2 top-2" />
      <Screw className="right-2 top-2" />
      <Screw className="left-2 bottom-2" />
      <Screw className="right-2 bottom-2" />
      {children}
    </div>
  )
}

function Screw({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute w-2 h-2 rounded-full bg-machine-3 border border-black/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] ${className}`}
    />
  )
}

/**
 * Weighing-scale style readout of a rupee amount in integer cents.
 * The unlit "8" segments behind the digits make it read like a real display.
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
  const digitSize = size === 'xl' ? 'text-[2.6rem] sm:text-6xl' : size === 'lg' ? 'text-[2.1rem] sm:text-5xl' : 'text-3xl'
  const color = tone === 'tea' ? 'text-[#9fe0a8]' : tone === 'alert' ? 'text-[#ff9b8f]' : 'text-signal'
  return (
    <Machine className="px-5 pt-4 pb-5">
      <div className="flex items-baseline justify-between gap-3">
        <Caption className="text-steel">{label}</Caption>
        <Caption className="text-steel/80">LKR</Caption>
      </div>
      <div className="mt-2 rounded-sm bg-black/55 border border-black px-3 py-2 shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)] overflow-hidden">
        <p className={`scale-digits font-semibold leading-none ${digitSize} ${color} whitespace-nowrap`}>
          {sign}
          {rupees}
          <span className="text-[0.55em] align-top opacity-80">.{cc}</span>
        </p>
      </div>
      {note && <div className="mt-3 text-[1.05rem] text-paper/80">{note}</div>}
    </Machine>
  )
}

/** Small readout of any number with a unit (kg, days). */
export function UnitReadout({ value, unit, label }: { value: string; unit: string; label: ReactNode }) {
  return (
    <div className="machine rounded-md border-2 border-ink px-3 py-2.5">
      <Caption className="text-steel block text-[0.8rem]">{label}</Caption>
      <p className="scale-digits text-2xl text-signal leading-tight whitespace-nowrap">
        {value}
        <span className="text-sm text-steel ml-1">{unit}</span>
      </p>
    </div>
  )
}

/** A big icon chip, square with ink border: the "button plate" on a machine. */
export function IconPlate({
  name,
  tone = 'ink',
  size = 'lg',
}: {
  name: IconName
  tone?: Tone
  size?: 'md' | 'lg'
}) {
  const box = size === 'lg' ? 'w-16 h-16' : 'w-12 h-12'
  return (
    <span className={`${box} shrink-0 grid place-items-center rounded-md border-2 border-ink ${TONE_BG[tone]}`}>
      <Icon name={name} size={size === 'lg' ? 34 : 26} strokeWidth={2.2} />
    </span>
  )
}

/** Status tag like a printed label: VERIFIED / CHECK / ESTIMATE. */
export function Tag({ children, tone = 'ink', icon }: { children: ReactNode; tone?: Tone; icon?: IconName }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-sm border-2 border-current px-1.5 py-0.5 font-display font-bold uppercase tracking-[0.08em] text-[0.85rem] leading-none ${TONE_TEXT[tone]}`}
    >
      {icon && <Icon name={icon} size={14} strokeWidth={2.6} />}
      {children}
    </span>
  )
}

/** Yellow-black hazard strip used above warnings. */
export function HazardBar({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`hazard h-2.5 ${className}`} />
}

/** Segmented crop switch (tea / cinnamon) with icon plates. */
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
      className={`grid gap-0 border-2 border-ink rounded-md overflow-hidden shadow-[var(--shadow-hard-sm)]`}
    >
      {options.map((o, i) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(o.value)}
            className={`flex items-center justify-center gap-2 font-display font-bold uppercase tracking-[0.06em] ${
              big ? 'min-h-16 text-2xl' : 'min-h-11 text-lg'
            } ${i > 0 ? 'border-l-2 border-ink' : ''} ${on ? TONE_BG[o.tone] : 'bg-[#fbf8f1] text-ink-2 hover:bg-paper-2'}`}
          >
            <Icon name={o.icon} size={big ? 26 : 20} strokeWidth={2.2} />
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

/** Primary/secondary industrial button for advanced screens. */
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
  const colors = tone === 'paper' ? 'bg-[#fbf8f1] text-ink hover:bg-paper-2' : TONE_BG[tone]
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`press inline-flex items-center justify-center gap-2 min-h-12 px-4 rounded-md border-2 border-ink shadow-[var(--shadow-hard-sm)] font-display font-bold uppercase tracking-[0.06em] text-lg disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${colors} ${className}`}
    >
      {icon && <Icon name={icon} size={20} strokeWidth={2.4} />}
      {children}
    </button>
  )
}
