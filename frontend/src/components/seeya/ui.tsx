import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useSpeak } from '../../hooks/useSpeak'
import { useLang } from '../../hooks/useLang'
import { Icon, type IconName } from '../kit/icons'
import { PHOTOS, type PhotoName } from '../kit/photos'
import { useMascotWhile } from '../../hooks/useMascot'

/** Round inked "listen" button. While speaking it fills and shows moving sound bars. */
export function SpeakButton({ text, size = 'lg' }: { text: string; size?: 'lg' | 'md' }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { speak, stop, speaking, unavailable } = useSpeak()
  const dims = size === 'lg' ? 'w-16 h-16' : 'w-14 h-14'
  return (
    <span className="relative shrink-0">
    <button
      type="button"
      onClick={() => (speaking ? stop() : void speak(text, lang))}
      aria-label={t('seeya.listen')}
      aria-pressed={speaking}
      className={`${dims} shrink-0 grid place-items-center rounded-full border-2 transition-all duration-300 active:scale-95 ${
        speaking
          ? 'bg-hill-tea border-hill-tea text-hill'
          : 'border-hill-tea text-hill-tea hover:bg-hill-tea hover:text-hill'
      }`}
    >
      {speaking ? (
        <span className="flex items-end gap-[3px] h-7" aria-hidden="true">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="w-[4px] bg-current rounded-full animate-pulse"
              style={{ height: `${[60, 100, 45, 80][i]}%`, animationDelay: `${i * 120}ms` }}
            />
          ))}
        </span>
      ) : (
        <Icon name="speaker" size={size === 'lg' ? 28 : 24} strokeWidth={2} />
      )}
    </button>
    {/* Said in words when the voice fails, so a tap that plays nothing is never a mystery. */}
    <span role="status" className="absolute right-0 top-full mt-2 z-20">
      {unavailable && (
        <span className="block w-56 rounded-2xl bg-hill-ink text-hill px-4 py-3 text-lg leading-snug shadow-[var(--shadow-hard)]">
          {t('seeya.voiceUnavailable')}
        </span>
      )}
    </span>
    </span>
  )
}

/** Paper header: a big "back" link, the screen title in serif, and the listen button. */
export function ScreenHeader({ title, onBack, sayText }: { title: string; onBack: () => void; sayText: string }) {
  const { t } = useTranslation()
  return (
    <header className="mb-7">
      <div className="flex items-center justify-between gap-3 pb-4">
        <button
          type="button"
          onClick={onBack}
          className="group min-h-14 -ml-2 px-2 rounded-xl flex items-center gap-2 text-xl font-semibold text-hill-tea hover:bg-hill-2"
        >
          <Icon name="back" size={26} strokeWidth={2.2} className="transition-transform group-hover:-translate-x-1" />
          <span>{t('seeya.back')}</span>
        </button>
        <SpeakButton text={sayText} />
      </div>
      <h1 className="serif text-[clamp(2.1rem,7vw,3rem)] leading-[1.05] text-hill-ink pb-4 rule-double">{title}</h1>
    </header>
  )
}

type Tone = 'tea' | 'signal' | 'sky' | 'cinnamon' | 'ink' | 'alert'

const INK: Record<Tone, string> = {
  tea: 'text-hill-tea',
  signal: 'text-hill-tea',
  sky: 'text-sky',
  cinnamon: 'text-cinnamon',
  ink: 'text-hill-ink',
  alert: 'text-stamp',
}

/**
 * The big elder-friendly action: a printed ledger row. A number, a drawn icon in an inked ring,
 * the label in large serif, and an arrow. A small framed photo (when given) shows what the
 * action is about, beside the words, never behind them, so the words stay easy to read.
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
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="ledger-row w-full min-h-28 flex items-center gap-4 sm:gap-5 px-2 sm:px-3 py-4 text-left border-b border-hill-rule outline-none focus-visible:ring-2 focus-visible:ring-hill-tea disabled:opacity-45"
    >
      {index && <span className="row-num serif-num hidden sm:block text-4xl text-hill-ink-3 w-12 shrink-0">{index}</span>}
      <span className={`w-16 h-16 shrink-0 grid place-items-center rounded-full border-2 border-current ${INK[tone]}`} aria-hidden="true">
        <Icon name={icon} size={30} strokeWidth={1.8} />
      </span>
      <span className="flex-1 min-w-0 flex flex-col">
        <span className="serif text-[1.85rem] sm:text-[2.1rem] leading-[1.1] text-hill-ink">{label}</span>
        {hint && <span className="text-lg text-hill-ink-2 leading-snug mt-1">{hint}</span>}
      </span>
      {photo && (
        <img
          src={PHOTOS[photo]}
          alt=""
          className="hidden sm:block w-24 h-20 object-cover rounded-sm border-4 border-white shadow-[var(--shadow-hard-sm)] rotate-2"
        />
      )}
      <span className="row-arrow w-11 h-11 shrink-0 grid place-items-center text-hill-tea" aria-hidden="true">
        <Icon name="back" size={28} strokeWidth={2} className="rotate-180" />
      </span>
    </button>
  )
}

/** Page frame for simple mode: warm paper, one readable column. */
export function Shell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={`w-full ${wide ? 'max-w-6xl' : 'max-w-2xl'} mx-auto px-5 sm:px-8 pt-6 pb-14 text-xl text-hill-ink`}>
      {children}
    </div>
  )
}

/** Big status line used for loading / error states. */
export function StatusLine({ kind, children }: { kind: 'loading' | 'error'; children: ReactNode }) {
  useMascotWhile(kind === 'loading' ? 'think' : 'worried')
  return (
    <p
      role={kind === 'error' ? 'alert' : 'status'}
      className={`flex items-center gap-3 px-1 py-4 text-2xl serif border-y ${
        kind === 'error' ? 'text-stamp border-stamp/40' : 'text-hill-ink-2 border-hill-rule'
      }`}
    >
      <Icon name={kind === 'error' ? 'warning' : 'wait'} size={30} className={kind === 'loading' ? 'animate-pulse' : ''} />
      {children}
    </p>
  )
}
