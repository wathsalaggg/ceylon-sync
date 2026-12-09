import { useTranslation } from 'react-i18next'
import { LogoMark } from './kit/icons'
import { HazardBar, Stencil } from './kit/parts'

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
    <div className="min-h-screen flex flex-col">
      <HazardBar />
      <div className="flex-1 flex flex-col items-center justify-center gap-6 px-5 py-10">
        <LogoMark size={88} />
        <Stencil className="text-2xl text-ink">Ceylon Sync</Stencil>
        <p className="font-display text-[1.75rem] font-bold text-center leading-snug border-y-2 border-ink py-3 w-full max-w-md">
          භාෂාව තෝරන්න
          <br />
          மொழியைத் தேர்ந்தெடுங்கள்
          <br />
          <span className="text-ink-2">Choose your language</span>
        </p>
        <div className="w-full max-w-md space-y-4">
          {CHOICES.map((c, i) => (
            <button
              key={c.code}
              type="button"
              onClick={() => choose(c.code)}
              className={`press w-full rounded-md border-2 border-ink shadow-[var(--shadow-hard)] font-bold flex items-center justify-between px-6 ${
                i === 0 ? 'min-h-32 text-5xl bg-tea text-paper' : 'min-h-24 text-4xl bg-[#fbf8f1] text-ink'
              }`}
            >
              <span>{c.label}</span>
              <span className={`font-display text-xl font-semibold uppercase tracking-[0.1em] ${i === 0 ? 'text-paper/80' : 'text-ink-3'}`}>
                {c.hint}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
