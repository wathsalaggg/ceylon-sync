import { useTranslation } from 'react-i18next'
import { BigButton, Shell, SpeakButton } from './ui'
import { useAutoSay, useLang } from '../../hooks/useLang'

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
      <div className="flex items-center gap-3 mb-6">
        <span className="text-5xl" aria-hidden="true">
          🍃
        </span>
        <p className="flex-1 text-2xl font-bold text-emerald-200 leading-snug">{welcome}</p>
        <SpeakButton text={welcome} />
      </div>

      <div className="space-y-4">
        <BigButton icon="📷" label={t('seeya.photo')} onClick={() => onGo('photo')} />
        <BigButton icon="💰" label={t('seeya.pay')} onClick={() => onGo('pay')} tone="amber" />
        <BigButton icon="🗣️" label={t('seeya.ask')} onClick={() => onGo('ask')} tone="sky" />
        <BigButton icon="📈" label={t('seeya.business')} onClick={() => onGo('business')} tone="slate" />
      </div>

      <nav aria-label={t('seeya.language')} className="mt-8 grid grid-cols-3 gap-2">
        {LANGS.map((l) => (
          <button
            key={l.code}
            type="button"
            onClick={() => void i18n.changeLanguage(l.code)}
            aria-pressed={lang === l.code}
            className={`min-h-14 rounded-2xl text-xl font-semibold ${
              lang === l.code ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-200'
            }`}
          >
            {l.label}
          </button>
        ))}
      </nav>

      <button
        type="button"
        onClick={onAdvanced}
        className="mt-6 w-full min-h-14 rounded-2xl border border-slate-700 text-lg text-slate-300"
      >
        ⚙️ {t('mode.advanced')}
      </button>
    </Shell>
  )
}
