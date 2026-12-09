import { useTranslation } from 'react-i18next'
import { BigButton, Shell, SpeakButton } from './ui'
import { useAutoSay, useLang } from '../../hooks/useLang'
import { Icon, LogoMark } from '../kit/icons'
import { Stencil } from '../kit/parts'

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
      <div className="flex items-center gap-3 mb-5">
        <LogoMark size={44} />
        <Stencil className="text-ink text-lg flex-1">{t('app.title')}</Stencil>
      </div>

      <div className="flex items-center gap-3 mb-6 border-y-2 border-ink py-4">
        <p className="flex-1 font-display text-[2rem] font-bold leading-[1.1]">{welcome}</p>
        <SpeakButton text={welcome} />
      </div>

      <div className="space-y-4">
        <BigButton index="01" icon="camera" label={t('seeya.photo')} onClick={() => onGo('photo')} tone="tea" />
        <BigButton index="02" icon="payslip" label={t('seeya.pay')} onClick={() => onGo('pay')} tone="signal" />
        <BigButton index="03" icon="mic" label={t('seeya.ask')} onClick={() => onGo('ask')} tone="sky" />
        <BigButton index="04" icon="chart" label={t('seeya.business')} onClick={() => onGo('business')} tone="ink" />
      </div>

      <nav
        aria-label={t('seeya.language')}
        className="mt-8 grid grid-cols-3 border-2 border-ink rounded-md overflow-hidden shadow-[var(--shadow-hard-sm)]"
      >
        {LANGS.map((l, i) => (
          <button
            key={l.code}
            type="button"
            onClick={() => void i18n.changeLanguage(l.code)}
            aria-pressed={lang === l.code}
            className={`min-h-14 text-xl font-semibold ${i > 0 ? 'border-l-2 border-ink' : ''} ${
              lang === l.code ? 'bg-ink text-signal' : 'bg-[#fbf8f1] text-ink-2'
            }`}
          >
            {l.label}
          </button>
        ))}
      </nav>

      <button
        type="button"
        onClick={onAdvanced}
        className="mt-4 w-full min-h-14 flex items-center justify-center gap-2 rounded-md border-2 border-dashed border-ink-3 text-xl text-ink-2"
      >
        <Icon name="cog" size={24} />
        {t('mode.advanced')}
      </button>
    </Shell>
  )
}
