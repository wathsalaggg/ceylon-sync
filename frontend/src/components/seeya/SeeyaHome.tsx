import { useTranslation } from 'react-i18next'
import { BigButton, Shell, SpeakButton } from './ui'
import { useAutoSay, useLang } from '../../hooks/useLang'
import { Icon, LogoMark } from '../kit/icons'
import { PHOTOS } from '../kit/photos'

export type SeeyaScreen = 'home' | 'photo' | 'pay' | 'ask' | 'business'

const LANGS = [
  { code: 'si', label: 'සිංහල' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'en', label: 'English' },
] as const

export function SeeyaHome({ onGo, onAdvanced }: { onGo: (s: SeeyaScreen) => void; onAdvanced: () => void }) {
  const { t, i18n } = useTranslation()
  const lang = useLang()
  const welcome = t('seeya.welcome')
  useAutoSay(welcome)

  return (
    <Shell>
      {/* Greeting over the estate */}
      <section className="relative -mx-4 -mt-6 mb-6 min-h-[17rem] flex flex-col rounded-b-[2.25rem] overflow-hidden shadow-[var(--shadow-hard)]">
        <img src={PHOTOS.estateHero} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 photo-scrim" />
        <div className="relative flex items-center gap-2.5 px-5 pt-5">
          <LogoMark size={40} />
          <span className="text-lg font-bold text-white tracking-tight">{t('app.title')}</span>
        </div>
        <div className="relative mt-auto flex items-end gap-3 px-5 pb-6">
          <p className="flex-1 text-[2rem] font-bold leading-[1.12] text-white">{welcome}</p>
          <SpeakButton text={welcome} />
        </div>
      </section>

      <div className="space-y-4">
        <BigButton icon="camera" label={t('seeya.photo')} onClick={() => onGo('photo')} tone="signal" photo="teaBuds" />
        <BigButton icon="payslip" label={t('seeya.pay')} onClick={() => onGo('pay')} tone="signal" photo="pluckersField" />
        <BigButton icon="mic" label={t('seeya.ask')} onClick={() => onGo('ask')} tone="signal" photo="pluckerElder" />
        <BigButton icon="chart" label={t('seeya.business')} onClick={() => onGo('business')} tone="signal" photo="estateAerial" />
      </div>

      <nav
        aria-label={t('seeya.language')}
        className="mt-8 grid grid-cols-3 gap-1 p-1 rounded-full bg-paper-2 border border-rule"
      >
        {LANGS.map((l) => (
          <button
            key={l.code}
            type="button"
            onClick={() => void i18n.changeLanguage(l.code)}
            aria-pressed={lang === l.code}
            className={`min-h-14 rounded-full text-xl font-semibold transition-colors ${
              lang === l.code ? 'bg-machine text-signal shadow-[var(--shadow-hard-sm)]' : 'text-ink-2 hover:bg-white'
            }`}
          >
            {l.label}
          </button>
        ))}
      </nav>

      <button
        type="button"
        onClick={onAdvanced}
        className="mt-4 w-full min-h-14 flex items-center justify-center gap-2 rounded-full border border-rule bg-card text-xl text-ink-2"
      >
        <Icon name="cog" size={24} />
        {t('mode.advanced')}
      </button>
    </Shell>
  )
}
