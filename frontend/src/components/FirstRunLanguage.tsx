import { useTranslation } from 'react-i18next'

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
    <div className="min-h-screen flex flex-col items-center justify-center gap-6 px-6 py-10 bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 text-white">
      <span className="text-7xl" aria-hidden="true">
        🍃
      </span>
      <p className="text-2xl text-center text-emerald-200 leading-relaxed">
        භාෂාව තෝරන්න
        <br />
        மொழியைத் தேர்ந்தெடுங்கள்
        <br />
        Choose your language
      </p>
      <div className="w-full max-w-md space-y-4">
        {CHOICES.map((c, i) => (
          <button
            key={c.code}
            type="button"
            onClick={() => choose(c.code)}
            className={`w-full rounded-3xl font-bold shadow-xl active:scale-[0.98] transition ${
              i === 0 ? 'min-h-32 text-5xl bg-emerald-500 text-slate-950' : 'min-h-24 text-4xl bg-slate-800 text-white'
            }`}
          >
            {c.label}
            <span className="block text-base font-normal opacity-70">{c.hint}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
