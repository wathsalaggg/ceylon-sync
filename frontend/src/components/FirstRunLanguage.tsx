import { useTranslation } from 'react-i18next'
import { LogoMark } from './kit/icons'
import { PHOTOS } from './kit/photos'

const CHOICES = [
  { code: 'si', label: 'සිංහල', hint: 'Sinhala' },
  { code: 'ta', label: 'தமிழ்', hint: 'Tamil' },
  { code: 'en', label: 'English', hint: 'English' },
] as const

/** Shown once on the very first visit. Sinhala is first and largest. */
export function FirstRunLanguage({ onDone }: { onDone: () => void }) {
  const { i18n } = useTranslation()

  const choose = (code: string) => {
    void i18n.changeLanguage(code).then(onDone)
  }

  return (
    <div className="relative min-h-screen flex flex-col">
      <img src={PHOTOS.estatePath} alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 photo-scrim" />
      <div className="relative flex-1 flex flex-col items-center justify-end gap-6 px-5 pt-16 pb-10">
        <div className="flex flex-col items-center gap-3 mb-auto">
          <LogoMark size={76} />
          <span className="text-2xl font-bold text-white tracking-tight">Ceylon Sync</span>
        </div>
        <p className="text-[1.65rem] font-bold text-center leading-snug text-white w-full max-w-md">
          භාෂාව තෝරන්න
          <br />
          மொழியைத் தேர்ந்தெடுங்கள்
          <br />
          <span className="text-white/75">Choose your language</span>
        </p>
        <div className="w-full max-w-md space-y-3">
          {CHOICES.map((c, i) => (
            <button
              key={c.code}
              type="button"
              onClick={() => choose(c.code)}
              className={`press w-full rounded-[1.75rem] font-bold flex items-center justify-between px-6 shadow-[var(--shadow-hard)] ${
                i === 0 ? 'min-h-28 text-5xl bg-signal text-machine' : 'min-h-20 text-4xl bg-white text-ink'
              }`}
            >
              <span>{c.label}</span>
              <span className={`text-lg font-semibold ${i === 0 ? 'text-machine/70' : 'text-ink-3'}`}>{c.hint}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
