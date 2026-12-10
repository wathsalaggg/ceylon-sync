import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from './kit/icons'
import { PHOTOS } from './kit/photos'

/**
 * Each language greets in its own words and says "continue" in its own words: shown before a
 * language is chosen, so these are not translated through i18n.
 */
const CHOICES = [
  { code: 'si', greet: 'ආයුබෝවන්', go: 'සිංහලෙන් ඉදිරියට', size: 'text-[clamp(3.4rem,11vw,6.5rem)]' },
  { code: 'ta', greet: 'வணக்கம்', go: 'தமிழில் தொடருங்கள்', size: 'text-[clamp(2.8rem,9vw,5.2rem)]' },
  { code: 'en', greet: 'Welcome', go: 'Continue in English', size: 'text-[clamp(2.8rem,9vw,5.2rem)]' },
] as const

/**
 * First visit: the hill country at dawn. The estate photo drifts slowly under moving mist, and the
 * three greetings are the buttons. Tapping one keeps it, fades the others, and walks on in.
 */
export function FirstRunLanguage({ onDone }: { onDone: () => void }) {
  const { i18n } = useTranslation()
  const [chosen, setChosen] = useState<string | null>(null)

  const choose = (code: string) => {
    if (chosen) return
    setChosen(code)
    void i18n.changeLanguage(code)
    window.setTimeout(onDone, 750)
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0e1a13] text-white">
      <img src={PHOTOS.estatePath} alt="" className="kenburns absolute inset-0 w-full h-full object-cover" />
      <div className="mist absolute -inset-x-1/4 inset-y-0 pointer-events-none" aria-hidden="true" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'linear-gradient(180deg, rgb(14 26 19 / .55) 0%, rgb(14 26 19 / .05) 35%, rgb(14 26 19 / .78) 72%, rgb(14 26 19 / .95) 100%)' }}
        aria-hidden="true"
      />

      <div className="relative min-h-screen max-w-6xl mx-auto px-6 sm:px-10 py-8 flex flex-col">
        <header className="flex items-baseline justify-between word-in">
          <span className="serif italic text-2xl tracking-tight">Ceylon Sync</span>
          <span className="text-sm tracking-[0.2em] uppercase text-white/70">Sri Lanka · 2026</span>
        </header>

        <nav aria-label="Language · භාෂාව · மொழி" className="mt-auto pb-4 sm:pb-10">
          <ul className="divide-y divide-white/20 border-t border-white/20">
            {CHOICES.map((c, i) => {
              const faded = chosen !== null && chosen !== c.code
              return (
                <li
                  key={c.code}
                  className="word-in transition-all duration-700"
                  style={{ animationDelay: `${200 + i * 180}ms`, opacity: faded ? 0 : undefined, transform: faded ? 'translateY(12px)' : undefined }}
                >
                  <button
                    type="button"
                    lang={c.code}
                    onClick={() => choose(c.code)}
                    className="group w-full flex items-end justify-between gap-6 py-4 sm:py-5 text-left outline-none focus-visible:bg-white/10 rounded-lg"
                  >
                    <span className={`serif leading-[0.95] tracking-tight ${c.size} transition-transform duration-500 group-hover:translate-x-2`}>
                      {c.greet}
                    </span>
                    <span className="hidden min-[440px]:flex items-center gap-3 pb-2 text-lg sm:text-xl text-white/80 group-hover:text-white whitespace-nowrap">
                      {c.go}
                      <span className="w-12 h-12 grid place-items-center rounded-full border border-white/50 transition-all duration-300 group-hover:bg-white group-hover:text-[#0e1a13] group-hover:translate-x-1">
                        <Icon name="back" size={22} strokeWidth={2.2} className="rotate-180" />
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="mt-5 text-sm text-white/60 word-in" style={{ animationDelay: '900ms' }}>
            භාෂාව තෝරන්න · மொழியைத் தேர்ந்தெடுங்கள் · Choose your language
          </p>
        </nav>
      </div>
    </div>
  )
}
