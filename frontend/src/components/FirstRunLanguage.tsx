import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Icon } from './kit/icons'
import { PHOTOS } from './kit/photos'

/**
 * Each language greets in its own words and says "continue" in its own words: shown before a
 * language is chosen, so these are not translated through i18n.
 */
const CHOICES = [
  { code: 'si', greet: 'ආයුබෝවන්', go: 'සිංහලෙන් ඉදිරියට' },
  { code: 'ta', greet: 'வணக்கம்', go: 'தமிழில் தொடருங்கள்' },
  { code: 'en', greet: 'Welcome', go: 'Continue in English' },
] as const

/**
 * First visit: the cover of the estate book. A plucker's photo beside (or above) the page, and
 * three printed rows, one per language, each greeting in its own script. The whole row is the
 * button. Tapping one ticks it, fades the others, and walks on in.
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
    <div className="hill min-h-dvh lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <img
        src={PHOTOS.pluckerElder}
        alt=""
        className="w-full h-[34vh] min-h-56 lg:h-dvh lg:sticky lg:top-0 object-cover object-[50%_30%]"
      />

      <main className="w-full max-w-2xl mx-auto px-5 sm:px-10 lg:px-14 pt-6 pb-10 lg:py-10 flex flex-col justify-center">
        <header className="pb-3 rule-double">
          <span className="serif italic text-2xl text-hill-tea">Ceylon Sync</span>
        </header>

        <nav aria-label="Language · භාෂාව · மொழி">
          <ul>
            {CHOICES.map((c, i) => {
              const picked = chosen === c.code
              const faded = chosen !== null && !picked
              return (
                <li
                  key={c.code}
                  className="word-in transition-[opacity,transform] duration-700"
                  style={{ animationDelay: `${150 + i * 160}ms`, opacity: faded ? 0 : undefined, transform: faded ? 'translateY(12px)' : undefined }}
                >
                  <button
                    type="button"
                    lang={c.code}
                    onClick={() => choose(c.code)}
                    className="ledger-row w-full flex items-center gap-5 px-2 sm:px-4 py-5 sm:py-6 text-left border-b border-hill-rule outline-none focus-visible:ring-2 focus-visible:ring-hill-tea"
                    style={{ backgroundSize: picked ? '100% 100%' : undefined }}
                  >
                    <span className="flex-1 min-w-0 flex flex-col gap-2">
                      <span className="serif font-medium leading-[1.15] text-hill-ink text-[clamp(2.6rem,6vw,4rem)]">{c.greet}</span>
                      <span className="text-xl text-hill-ink-2">{c.go}</span>
                    </span>
                    <span
                      className="row-arrow w-16 h-16 shrink-0 grid place-items-center rounded-full bg-hill-tea text-hill"
                      aria-hidden="true"
                    >
                      <Icon name={picked ? 'check' : 'back'} size={30} strokeWidth={2.2} className={picked ? '' : 'rotate-180'} />
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>
      </main>
    </div>
  )
}
