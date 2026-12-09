import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useSpeak } from '../../hooks/useSpeak'
import { useLang } from '../../hooks/useLang'
import { Icon, type IconName } from '../kit/icons'

/** Safety-yellow speaker plate. While speaking it shows moving level bars. */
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
      className={`press ${dims} shrink-0 grid place-items-center rounded-md border-2 border-ink bg-signal text-ink shadow-[var(--shadow-hard-sm)]`}
    >
      {speaking ? (
        <span className="flex items-end gap-[3px] h-7" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="w-[5px] bg-ink rounded-[1px] animate-pulse"
              style={{ height: `${[60, 100, 45, 80][i]}%`, animationDelay: `${i * 120}ms` }}
            />
          ))}
        </span>
      ) : (
        <Icon name="speaker" size={size === 'lg' ? 32 : 28} strokeWidth={2.3} />
      )}
    </button>
  )
}

/** Charcoal top bar: back plate, screen title, and the read-aloud button. */
export function ScreenHeader({ title, onBack, sayText }: { title: string; onBack: () => void; sayText: string }) {
  const { t } = useTranslation()
  return (
    <header className="machine -mx-4 -mt-6 mb-6 px-4 pt-4 pb-4 border-b-4 border-signal flex items-center gap-3">
      <button
        type="button"
        onClick={onBack}
        className="press h-16 px-3 rounded-md border-2 border-paper/80 bg-machine-2 text-paper text-xl font-semibold flex items-center gap-1.5"
      >
        <Icon name="back" size={26} strokeWidth={2.6} />
        <span>{t('seeya.back')}</span>
      </button>
      <h1 className="flex-1 font-display text-[1.75rem] font-bold leading-[1.1] text-paper">{title}</h1>
      <SpeakButton text={sayText} />
    </header>
  )
}

type Tone = 'tea' | 'signal' | 'sky' | 'cinnamon' | 'ink' | 'alert'

const PLATE: Record<Tone, string> = {
  tea: 'bg-tea text-paper',
  signal: 'bg-signal text-ink',
  sky: 'bg-sky text-paper',
  cinnamon: 'bg-cinnamon text-paper',
  ink: 'bg-ink text-signal',
  alert: 'bg-alert text-paper',
}

/**
 * The big elder-friendly action tile: paper plate, thick ink border,
 * a coloured icon block and an index number, like a labelled switch on a panel.
 */
export function BigButton({
  icon,
  label,
  onClick,
  tone = 'tea',
  disabled = false,
  index,
  hint,
}: {
  icon: IconName
  label: string
  onClick: () => void
  tone?: Tone
  disabled?: boolean
  index?: string
  hint?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="press w-full min-h-24 flex items-stretch text-left rounded-md border-2 border-ink bg-[#fbf8f1] shadow-[var(--shadow-hard)] overflow-hidden disabled:opacity-45"
    >
      <span className={`w-24 shrink-0 grid place-items-center border-r-2 border-ink ${PLATE[tone]}`}>
        <Icon name={icon} size={46} strokeWidth={2} />
      </span>
      <span className="flex-1 px-4 py-3 flex flex-col justify-center">
        {index && (
          <span className="font-stencil text-sm tracking-[0.18em] text-ink-3 leading-none mb-1">{index}</span>
        )}
        <span className="font-display text-[1.75rem] font-bold leading-[1.1] text-ink">{label}</span>
        {hint && <span className="text-xl text-ink-2 leading-snug mt-0.5">{hint}</span>}
      </span>
      <span className="w-10 shrink-0 grid place-items-center text-ink-3" aria-hidden="true">
        <Icon name="back" size={26} strokeWidth={2.4} className="rotate-180" />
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
      className={`flex items-center gap-3 rounded-md border-2 border-ink px-4 py-4 text-2xl font-semibold ${
        kind === 'error' ? 'bg-alert-2 text-alert' : 'bg-paper-2 text-ink-2'
      }`}
    >
      <Icon name={kind === 'error' ? 'warning' : 'wait'} size={30} className={kind === 'loading' ? 'animate-pulse' : ''} />
      {children}
    </p>
  )
}
