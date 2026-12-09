import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useSpeak } from '../../hooks/useSpeak'
import { useLang } from '../../hooks/useLang'
import { Icon, type IconName } from '../kit/icons'
import { PHOTOS, type PhotoName } from '../kit/photos'

/** Round lime speaker button. While speaking it shows moving level bars. */
export function SpeakButton({ text, size = 'lg' }: { text: string; size?: 'lg' | 'md' }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { speak, stop, speaking } = useSpeak()
  const dims = size === 'lg' ? 'w-16 h-16' : 'w-14 h-14'
  return (
    <button
      type="button"
      onClick={() => (speaking ? stop() : void speak(text, lang))}
      aria-label={t('seeya.listen')}
      aria-pressed={speaking}
      className={`press ${dims} shrink-0 grid place-items-center rounded-full bg-signal text-machine shadow-[var(--shadow-hard-sm)]`}
    >
      {speaking ? (
        <span className="flex items-end gap-[3px] h-7" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="w-[5px] bg-machine rounded-full animate-pulse"
              style={{ height: `${[60, 100, 45, 80][i]}%`, animationDelay: `${i * 120}ms` }}
            />
          ))}
        </span>
      ) : (
        <Icon name="speaker" size={size === 'lg' ? 30 : 26} strokeWidth={2.2} />
      )}
    </button>
  )
}

/** Dark green top bar: back button, screen title, and the read-aloud button. */
export function ScreenHeader({ title, onBack, sayText }: { title: string; onBack: () => void; sayText: string }) {
  const { t } = useTranslation()
  return (
    <header className="machine -mx-4 -mt-6 mb-6 px-4 pt-5 pb-5 rounded-b-[2rem] flex items-center gap-3 shadow-[var(--shadow-hard)]">
      <button
        type="button"
        onClick={onBack}
        className="press h-14 pl-2.5 pr-4 rounded-full bg-white/12 border border-white/25 text-white text-xl font-semibold flex items-center gap-1"
      >
        <Icon name="back" size={26} strokeWidth={2.4} />
        <span>{t('seeya.back')}</span>
      </button>
      <h1 className="flex-1 text-[1.6rem] font-bold leading-[1.15] text-white">{title}</h1>
      <SpeakButton text={sayText} />
    </header>
  )
}

type Tone = 'tea' | 'signal' | 'sky' | 'cinnamon' | 'ink' | 'alert'

const PLATE: Record<Tone, string> = {
  tea: 'bg-tea text-white',
  signal: 'bg-signal text-machine',
  sky: 'bg-sky text-white',
  cinnamon: 'bg-cinnamon text-white',
  ink: 'bg-machine text-signal',
  alert: 'bg-alert text-white',
}

/**
 * The big elder-friendly action tile. With a photo it becomes a picture card
 * (the photo tells what the button does, before any reading); without one it
 * is a white card with a coloured icon.
 */
export function BigButton({
  icon,
  label,
  onClick,
  tone = 'tea',
  disabled = false,
  index,
  hint,
  photo,
}: {
  icon: IconName
  label: string
  onClick: () => void
  tone?: Tone
  disabled?: boolean
  index?: string
  hint?: string
  photo?: PhotoName
}) {
  if (photo) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="press relative w-full min-h-36 flex items-end text-left rounded-[1.75rem] overflow-hidden shadow-[var(--shadow-hard)] disabled:opacity-45"
      >
        <img src={PHOTOS[photo]} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <span className="absolute inset-0 bg-gradient-to-r from-[rgb(8_24_16/0.88)] via-[rgb(8_24_16/0.55)] to-transparent" />
        <span className="relative flex items-center gap-4 p-4 w-full">
          <span className={`w-16 h-16 shrink-0 grid place-items-center rounded-2xl ${PLATE[tone]}`}>
            <Icon name={icon} size={34} strokeWidth={2} />
          </span>
          <span className="flex-1 flex flex-col">
            <span className="text-[1.65rem] font-bold leading-[1.15] text-white">{label}</span>
            {hint && <span className="text-lg text-white/85 leading-snug mt-0.5">{hint}</span>}
          </span>
          <span className="w-11 h-11 shrink-0 grid place-items-center rounded-full glass text-white" aria-hidden="true">
            <Icon name="back" size={22} strokeWidth={2.4} className="rotate-180" />
          </span>
        </span>
      </button>
    )
  }
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="press w-full min-h-24 flex items-center gap-4 p-3 text-left rounded-[1.75rem] bg-card border border-rule shadow-[var(--shadow-hard-sm)] disabled:opacity-45"
    >
      <span className={`w-[4.5rem] h-[4.5rem] shrink-0 grid place-items-center rounded-2xl ${PLATE[tone]}`}>
        <Icon name={icon} size={38} strokeWidth={2} />
      </span>
      <span className="flex-1 flex flex-col">
        {index && <span className="text-sm font-semibold text-ink-3 leading-none mb-1">{index}</span>}
        <span className="text-[1.6rem] font-bold leading-[1.15] text-ink">{label}</span>
        {hint && <span className="text-lg text-ink-2 leading-snug mt-0.5">{hint}</span>}
      </span>
      <span className="w-10 h-10 shrink-0 grid place-items-center rounded-full bg-paper-2 text-ink-2" aria-hidden="true">
        <Icon name="back" size={22} strokeWidth={2.4} className="rotate-180" />
      </span>
    </button>
  )
}

export function Shell({ children }: { children: ReactNode }) {
  return <div className="w-full max-w-md mx-auto px-4 pt-6 pb-10 text-xl text-ink">{children}</div>
}

/** Big status line used for loading / error states. */
export function StatusLine({ kind, children }: { kind: 'loading' | 'error'; children: ReactNode }) {
  return (
    <p
      role={kind === 'error' ? 'alert' : 'status'}
      className={`flex items-center gap-3 rounded-2xl px-5 py-4 text-2xl font-semibold ${
        kind === 'error' ? 'bg-alert-2 text-alert' : 'bg-card border border-rule text-ink-2'
      }`}
    >
      <Icon name={kind === 'error' ? 'warning' : 'wait'} size={30} className={kind === 'loading' ? 'animate-pulse' : ''} />
      {children}
    </p>
  )
}
