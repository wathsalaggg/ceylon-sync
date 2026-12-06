import { useTranslation } from 'react-i18next'
import { useSpeak } from '../../hooks/useSpeak'
import { useLang } from '../../hooks/useLang'

export function SpeakButton({ text, size = 'lg' }: { text: string; size?: 'lg' | 'md' }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { speak, speaking } = useSpeak()
  const dims = size === 'lg' ? 'w-16 h-16 text-3xl' : 'w-14 h-14 text-2xl'
  return (
    <button
      type="button"
      onClick={() => void speak(text, lang)}
      aria-label={t('seeya.listen')}
      className={`${dims} shrink-0 rounded-full bg-amber-400 text-slate-950 shadow-lg active:scale-95 transition ${
        speaking ? 'animate-pulse ring-4 ring-amber-200' : ''
      }`}
    >
      🔊
    </button>
  )
}

export function ScreenHeader({ title, onBack, sayText }: { title: string; onBack: () => void; sayText: string }) {
  const { t } = useTranslation()
  return (
    <header className="flex items-center gap-3 mb-6">
      <button
        type="button"
        onClick={onBack}
        className="h-16 px-4 rounded-2xl bg-slate-800 text-xl font-semibold text-white active:scale-95 transition flex items-center gap-2"
      >
        <span aria-hidden="true">⬅</span>
        <span>{t('seeya.back')}</span>
      </button>
      <h1 className="flex-1 text-2xl font-bold text-white leading-snug">{title}</h1>
      <SpeakButton text={sayText} />
    </header>
  )
}

type Tone = 'emerald' | 'amber' | 'sky' | 'rose' | 'slate'

const TONES: Record<Tone, string> = {
  emerald: 'bg-emerald-600 hover:bg-emerald-500 text-white',
  amber: 'bg-amber-400 hover:bg-amber-300 text-slate-950',
  sky: 'bg-sky-600 hover:bg-sky-500 text-white',
  rose: 'bg-rose-600 hover:bg-rose-500 text-white',
  slate: 'bg-slate-700 hover:bg-slate-600 text-white',
}

export function BigButton({
  icon,
  label,
  onClick,
  tone = 'emerald',
  disabled = false,
}: {
  icon: string
  label: string
  onClick: () => void
  tone?: Tone
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`w-full min-h-24 rounded-3xl px-5 py-4 flex items-center gap-4 text-left text-2xl font-bold shadow-xl active:scale-[0.98] transition disabled:opacity-40 ${TONES[tone]}`}
    >
      <span className="text-5xl" aria-hidden="true">
        {icon}
      </span>
      <span className="leading-tight">{label}</span>
    </button>
  )
}

export function Shell({ children }: { children: React.ReactNode }) {
  return <div className="w-full max-w-md mx-auto px-4 py-6 text-xl text-slate-100">{children}</div>
}
