import { useTranslation } from 'react-i18next'

export type TabKey = 'home' | 'review' | 'payroll' | 'factory' | 'talk'

interface NavigationProps {
  activeTab: TabKey
  onSelectTab: (tab: TabKey) => void
}

const SUPPORTED_LANGUAGES = [
  { code: 'si', label: 'සිංහල' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'en', label: 'English' },
] as const

export function Navigation({ activeTab, onSelectTab }: NavigationProps) {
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
        <nav className="flex items-center gap-1 bg-slate-900/80 p-1 rounded-xl border border-emerald-900/60 shadow-inner">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer ${
              activeTab === 'home'
                ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            {t('nav.home')}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('review')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer ${
              activeTab === 'review'
                ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            {t('nav.snapReview')}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('payroll')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer ${
              activeTab === 'payroll'
                ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            {t('nav.payroll')}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('factory')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'factory'
                ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <span>🏭</span>
            <span>{t('nav.factory')}</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('talk')}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all duration-150 cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'talk'
                ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <span>🗣️</span>
            <span>{t('nav.talk')}</span>
          </button>
        </nav>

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
