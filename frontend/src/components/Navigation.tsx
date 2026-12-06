import { useTranslation } from 'react-i18next'

export type TabKey = 'home' | 'review' | 'payroll' | 'cinnamon' | 'business' | 'factory' | 'talk'

const TABS: { key: TabKey; label: string; icon?: string }[] = [
  { key: 'home', label: 'nav.home' },
  { key: 'review', label: 'nav.snapReview' },
  { key: 'payroll', label: 'nav.payroll' },
  { key: 'cinnamon', label: 'nav.cinnamon', icon: '🌿' },
  { key: 'business', label: 'nav.business', icon: '📈' },
  { key: 'factory', label: 'nav.factory', icon: '🏭' },
  { key: 'talk', label: 'nav.talk', icon: '🗣️' },
]

interface NavigationProps {
  activeTab: TabKey
  onSelectTab: (tab: TabKey) => void
  onSimpleMode: () => void
}

const SUPPORTED_LANGUAGES = [
  { code: 'si', label: 'සිංහල' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'en', label: 'English' },
] as const

export function Navigation({ activeTab, onSelectTab, onSimpleMode }: NavigationProps) {
  const { t, i18n } = useTranslation()
  const currentLanguage = i18n.resolvedLanguage ?? i18n.language ?? 'en'

  const changeLanguage = (code: string) => {
    void i18n.changeLanguage(code)
  }

  return (
    <header className="border-b border-emerald-800/40 backdrop-blur-md bg-slate-950/60 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        {/* Brand */}
        <div
          onClick={() => onSelectTab('home')}
          className="flex items-center space-x-3 cursor-pointer select-none group"
        >
          <span className="text-2xl transition-transform group-hover:scale-110" role="img" aria-label="Tea leaf">
            🍃
          </span>
          <span className="font-bold text-xl tracking-tight text-emerald-400 group-hover:text-emerald-300 transition-colors">
            {t('app.title')}
          </span>
        </div>

        {/* Center Navigation Tabs */}
        <nav className="flex flex-wrap items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-emerald-900/60 shadow-inner">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => onSelectTab(tab.key)}
              aria-current={activeTab === tab.key ? 'page' : undefined}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer flex items-center gap-1.5 ${
                activeTab === tab.key
                  ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              {tab.icon && <span aria-hidden="true">{tab.icon}</span>}
              <span>{t(tab.label)}</span>
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={onSimpleMode}
          className="px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer"
        >
          👴 {t('mode.simple')}
        </button>

        {/* Language Switcher */}
        <nav
          aria-label={t('app.language')}
          className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-full border border-emerald-800/40 shadow-inner"
        >
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isActive = currentLanguage.startsWith(lang.code)
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => changeLanguage(lang.code)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-emerald-500 text-slate-950 font-semibold shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
                aria-pressed={isActive}
              >
                {lang.label}
              </button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
