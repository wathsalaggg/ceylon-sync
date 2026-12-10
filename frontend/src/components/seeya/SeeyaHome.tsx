import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BigButton, Shell, SpeakButton } from './ui'
import { useAutoSay, useLang } from '../../hooks/useLang'
import { Icon } from '../kit/icons'
import { PHOTOS } from '../kit/photos'
import { Podi } from './Podi'
import { ThemeToggle } from '../ThemeToggle'
import { PodiTour, type TourStep } from './PodiTour'
import { formatDayMonth } from '../../utils/dates'

export type SeeyaScreen = 'home' | 'photo' | 'pay' | 'ask' | 'business'

const LANGS = [
  { code: 'si', label: 'සිංහල' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'en', label: 'English' },
] as const

function greetingKey(hour: number): 'seeya.morning' | 'seeya.afternoon' | 'seeya.evening' {
  if (hour < 12) return 'seeya.morning'
  if (hour < 17) return 'seeya.afternoon'
  return 'seeya.evening'
}

/**
 * Simple mode's front page, laid out like the first page of an estate book: today's date and a
 * greeting for the time of day, a pinned photograph of the hills, and four numbered choices.
 */
export function SeeyaHome({ onGo, onAdvanced }: { onGo: (s: SeeyaScreen) => void; onAdvanced: () => void }) {
  const { t, i18n } = useTranslation()
  const lang = useLang()
  const now = new Date()
  const greeting = t(greetingKey(now.getHours()))
  const question = t('seeya.whatToday')
  const say = `${greeting}. ${question}`
  const [touring, setTouring] = useState(false)
  useAutoSay(touring ? null : say)
  const tour: TourStep[] = [
    { target: '[data-tour="greeting"]', text: t('tour.s1') },
    { target: '[data-tour="s-photo"]', text: t('tour.s2') },
    { target: '[data-tour="s-pay"]', text: t('tour.s3') },
    { target: '[data-tour="s-ask"]', text: t('tour.s4') },
    { target: '[data-tour="s-business"]', text: t('tour.s5') },
    { target: '[data-tour="listen"]', text: t('tour.s6') },
    { target: '[data-tour="lang"]', text: t('tour.s7') },
    { target: '[data-tour="full"]', text: t('tour.s8') },
  ]

  const date = formatDayMonth(now, lang)

  return (
    <Shell wide>
      {/* Masthead */}
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 pb-3 rule-double">
        <span className="serif italic text-2xl text-hill-tea whitespace-nowrap">{t('app.title')}</span>
        <div className="ml-auto flex items-center gap-2">
        <nav data-tour="lang" aria-label={t('seeya.language')} className="flex items-center gap-1 text-lg">
          {LANGS.map((l, i) => (
            <span key={l.code} className="flex items-center">
              {i > 0 && <span className="text-hill-rule px-1" aria-hidden="true">·</span>}
              <button
                type="button"
                lang={l.code}
                onClick={() => void i18n.changeLanguage(l.code)}
                aria-pressed={lang === l.code}
                className={`min-h-12 px-2 rounded-lg ${
                  lang === l.code ? 'text-hill-ink font-semibold underline decoration-stamp decoration-2 underline-offset-8' : 'text-hill-ink-3 hover:text-hill-ink'
                }`}
              >
                {l.label}
              </button>
            </span>
          ))}
        </nav>
        <ThemeToggle />
        </div>
      </header>

      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-x-14 gap-y-8 pt-8">
        {/* Greeting + photograph */}
        <section className="word-in">
          <p className="text-base tracking-[0.18em] uppercase text-hill-ink-3">{date}</p>
          <div data-tour="greeting" className="flex items-start justify-between gap-4 mt-2">
            <h1 className="serif text-[clamp(2.6rem,8vw,4.3rem)] leading-[1.02] text-hill-ink">
              {greeting}
              <span className="block italic text-hill-tea text-[0.62em] leading-tight mt-2">{question}</span>
            </h1>
            <div className="flex flex-col items-center gap-2 -mt-2">
              <span className={touring ? 'invisible' : ''}>
                <Podi size={118} />
              </span>
              <span data-tour="listen">
                <SpeakButton text={say} size="md" />
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setTouring(true)}
            className="group mt-5 min-h-14 pl-2 pr-5 rounded-full border-2 border-hill-tea text-hill-tea text-xl font-semibold inline-flex items-center gap-2 hover:bg-hill-tea hover:text-hill transition-colors"
          >
            <span className="w-10 h-10 grid place-items-center rounded-full bg-saffron/25 text-2xl" aria-hidden="true">👣</span>
            {t('tour.start')}
          </button>

          <figure className="pinned mt-8 max-w-md mx-auto lg:mx-0">
            <img src={PHOTOS.estateHero} alt="" className="w-full aspect-[4/3] object-cover" />
            <figcaption className="serif italic text-hill-ink-2 text-lg text-center mt-2">{t('seeya.photoCaption')}</figcaption>
          </figure>
        </section>

        {/* The four choices */}
        <section aria-label={question} className="lg:pt-6">
          <div className="border-t-2 border-hill-ink">
            <div data-tour="s-photo"><BigButton index="01" icon="camera" label={t('seeya.photo')} hint={t('seeya.photoHint')} onClick={() => onGo('photo')} photo="teaBuds" /></div>
            <div data-tour="s-pay"><BigButton index="02" icon="payslip" label={t('seeya.pay')} hint={t('seeya.payHint')} onClick={() => onGo('pay')} photo="pluckersField" /></div>
            <div data-tour="s-ask"><BigButton index="03" icon="mic" label={t('seeya.ask')} hint={t('seeya.askHint')} onClick={() => onGo('ask')} photo="pluckerElder" /></div>
            <div data-tour="s-business"><BigButton index="04" icon="chart" label={t('seeya.business')} hint={t('seeya.businessHint')} onClick={() => onGo('business')} photo="estateAerial" /></div>
          </div>

          <button
            type="button"
            onClick={onAdvanced}
            data-tour="full"
            className="group mt-6 min-h-14 px-2 -ml-2 rounded-lg flex items-center gap-2 text-lg text-hill-ink-2 hover:text-hill-ink"
          >
            <Icon name="cog" size={22} />
            <span className="underline decoration-hill-rule underline-offset-4 group-hover:decoration-hill-ink">{t('mode.advanced')}</span>
          </button>
        </section>
      </div>
      {touring && <PodiTour steps={tour} onClose={() => setTouring(false)} />}
    </Shell>
  )
}
