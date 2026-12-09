import { useTranslation } from 'react-i18next'
import { Icon, LogoMark, type IconName } from './kit/icons'
import { Stencil } from './kit/parts'

export type TabKey = 'home' | 'review' | 'payroll' | 'cinnamon' | 'business' | 'factory' | 'talk'

const TABS: { key: TabKey; label: string; icon: IconName }[] = [
  { key: 'home', label: 'nav.home', icon: 'ledger' },
  { key: 'review', label: 'nav.snapReview', icon: 'camera' },
  { key: 'payroll', label: 'nav.payroll', icon: 'payslip' },
  { key: 'cinnamon', label: 'nav.cinnamon', icon: 'cinnamon' },
  { key: 'business', label: 'nav.business', icon: 'chart' },
  { key: 'factory', label: 'nav.factory', icon: 'factory' },
  { key: 'talk', label: 'nav.talk', icon: 'mic' },
]

interface NavigationProps {
  activeTab: TabKey
  onSelectTab: (tab: TabKey) => void
  onSimpleMode: () => void
}

const SUPPORTED_LANGUAGES = [
  { code: 'si', label: 'සිං' },
  { code: 'ta', label: 'த' },
  { code: 'en', label: 'EN' },
] as const

/**
 * Machine header with the brand and controls, then ledger-book index tabs:
 * the active tab joins the paper page below, like a real tabbed register.
 */
export function Navigation({ activeTab, onSelectTab, onSimpleMode }: NavigationProps) {
  const { t, i18n } = useTranslation()
  const currentLanguage = i18n.resolvedLanguage ?? i18n.language ?? 'en'

  return (
    <header className="sticky top-0 z-50">
      <div className="machine border-b-2 border-ink">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => onSelectTab('home')} className="flex items-center gap-3 mr-auto">
            <LogoMark size={36} />
            <Stencil className="text-paper text-lg">{t('app.title')}</Stencil>
          </button>

          <nav
            aria-label={t('app.language')}
            className="flex border-2 border-steel/60 rounded-md overflow-hidden"
          >
            {SUPPORTED_LANGUAGES.map((lang, i) => {
              const isActive = currentLanguage.startsWith(lang.code)
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => void i18n.changeLanguage(lang.code)}
                  aria-pressed={isActive}
                  className={`min-w-11 h-9 px-2 text-sm font-semibold ${i > 0 ? 'border-l-2 border-steel/60' : ''} ${
                    isActive ? 'bg-signal text-ink' : 'text-paper/80 hover:bg-machine-3'
                  }`}
                >
                  {lang.label}
                </button>
              )
            })}
          </nav>

          <button
            type="button"
            onClick={onSimpleMode}
            className="press h-9 px-3 rounded-md border-2 border-ink bg-signal text-ink font-display font-bold uppercase tracking-[0.06em] flex items-center gap-1.5 shadow-[2px_2px_0_0_#000]"
          >
            <Icon name="speaker" size={18} strokeWidth={2.4} />
            {t('mode.simple')}
          </button>
        </div>
      </div>

      <div className="bg-paper-2 border-b-2 border-ink">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 pt-2 flex gap-1 overflow-x-auto [scrollbar-width:none]" aria-label={t('nav.sections')}>
          {TABS.map((tab) => {
            const on = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => onSelectTab(tab.key)}
                aria-current={on ? 'page' : undefined}
                className={`shrink-0 -mb-[2px] flex items-center gap-1.5 px-3.5 h-11 rounded-t-md border-2 font-display font-semibold uppercase tracking-[0.05em] text-[0.95rem] whitespace-nowrap ${
                  on
                    ? 'bg-paper border-ink border-b-paper text-ink'
                    : 'bg-paper-3/70 border-transparent text-ink-2 hover:bg-paper hover:border-ink/30'
                }`}
              >
                <Icon name={tab.icon} size={18} strokeWidth={2.2} className={on ? 'text-tea' : ''} />
                {t(tab.label)}
              </button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
