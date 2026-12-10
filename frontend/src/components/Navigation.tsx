import { useTranslation } from 'react-i18next'
import { Icon, LogoMark, type IconName } from './kit/icons'
import { ThemeToggle } from './ThemeToggle'

export type TabKey = 'home' | 'review' | 'payroll' | 'cinnamon' | 'business' | 'factory' | 'talk'

const TABS: { key: TabKey; label: string; icon: IconName }[] = [
  { key: 'home', label: 'nav.home', icon: 'tea' },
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

/** Frosted white app bar: brand, pill tabs, language and simple-mode switch. */
export function Navigation({ activeTab, onSelectTab, onSimpleMode }: NavigationProps) {
  const { t, i18n } = useTranslation()
  const currentLanguage = i18n.resolvedLanguage ?? i18n.language ?? 'en'

  const tabs = (
    <nav data-tour="tabs" className="flex gap-1 overflow-x-auto [scrollbar-width:none]" aria-label={t('nav.sections')}>
      {TABS.map((tab) => {
        const on = activeTab === tab.key
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onSelectTab(tab.key)}
            aria-current={on ? 'page' : undefined}
            className={`shrink-0 flex items-center gap-1.5 px-3.5 h-10 rounded-full text-[0.95rem] font-semibold whitespace-nowrap transition-colors ${
              on ? 'bg-machine text-white shadow-[var(--shadow-hard-sm)]' : 'text-ink-2 hover:bg-paper-2 hover:text-ink'
            }`}
          >
            <Icon name={tab.icon} size={17} strokeWidth={2.2} className={on ? 'text-signal' : ''} />
            {t(tab.label)}
          </button>
        )
      })}
    </nav>
  )

  return (
    <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-xl border-b border-rule">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
        <button type="button" onClick={() => onSelectTab('home')} className="flex items-center gap-2.5 shrink-0">
          <LogoMark size={36} />
          <span className="text-lg font-bold tracking-tight text-ink">{t('app.title')}</span>
        </button>

        <div className="hidden 2xl:block flex-1 min-w-0">{tabs}</div>
        <div className="flex-1 2xl:hidden" />

        <div
          role="group"
          aria-label={t('app.language')}
          className="flex gap-0.5 p-0.5 rounded-full bg-paper-2 border border-rule"
        >
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isActive = currentLanguage.startsWith(lang.code)
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => void i18n.changeLanguage(lang.code)}
                aria-pressed={isActive}
                className={`min-w-10 h-8 px-2 rounded-full text-sm font-semibold transition-colors ${
                  isActive ? 'bg-white text-ink shadow-[var(--shadow-hard-sm)]' : 'text-ink-3 hover:text-ink'
                }`}
              >
                {lang.label}
              </button>
            )
          })}
        </div>

        <ThemeToggle />
        <button
          type="button"
          onClick={onSimpleMode}
          data-tour="simple-mode"
          aria-label={t('mode.simple')}
          className="press h-10 px-4 rounded-full bg-signal text-machine font-semibold flex items-center gap-1.5 shrink-0"
        >
          <Icon name="speaker" size={18} strokeWidth={2.3} />
          <span className="hidden sm:inline">{t('mode.simple')}</span>
        </button>
      </div>
      <div className="2xl:hidden max-w-7xl mx-auto px-4 sm:px-6 pb-2.5">{tabs}</div>
    </header>
  )
}
