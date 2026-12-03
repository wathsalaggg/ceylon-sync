import { useTranslation } from 'react-i18next'

const SUPPORTED_LANGUAGES = [
  { code: 'si', label: 'සිංහල' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'en', label: 'English' },
] as const

export default function App() {
  const { t, i18n } = useTranslation()
  const currentLanguage = i18n.resolvedLanguage ?? i18n.language ?? 'en'

  const changeLanguage = (code: string) => {
    void i18n.changeLanguage(code)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 text-slate-100 flex flex-col justify-between selection:bg-emerald-500 selection:text-white">
      {/* Navigation Header */}
      <header className="border-b border-emerald-800/40 backdrop-blur-md bg-slate-950/40 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-2xl" role="img" aria-label="Tea leaf">
              🍃
            </span>
            <span className="font-bold text-xl tracking-tight text-emerald-400">
              {t('app.title')}
            </span>
          </div>

          {/* Language Switcher */}
          <nav aria-label={t('app.language')} className="flex items-center gap-1.5 bg-slate-800/80 p-1.5 rounded-full border border-emerald-700/40 shadow-inner">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const isActive = currentLanguage.startsWith(lang.code)
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => changeLanguage(lang.code)}
                  className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-500 text-slate-950 font-semibold shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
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

      {/* Main Hero & Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 md:py-20 flex-1 flex flex-col items-center justify-center text-center">
        {/* Track Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs sm:text-sm font-medium mb-8">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>{t('app.badge')}</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight mb-6 leading-tight">
          <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-200 bg-clip-text text-transparent">
            {t('app.title')}
          </span>
        </h1>

        {/* Tagline */}
        <p className="text-xl sm:text-2xl text-emerald-100 font-medium max-w-3xl mb-6 leading-relaxed">
          {t('app.tagline')}
        </p>

        {/* Description */}
        <p className="text-base sm:text-lg text-slate-300 max-w-2xl mb-12 leading-relaxed">
          {t('app.description')}
        </p>

        {/* Core Pillars / Feature Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full text-left">
          <div className="p-5 rounded-2xl bg-slate-900/60 border border-emerald-800/30 backdrop-blur-sm hover:border-emerald-500/50 transition-colors">
            <div className="text-2xl mb-2">📸</div>
            <h2 className="font-semibold text-white mb-1">{t('features.visionTitle')}</h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-snug">{t('features.visionDesc')}</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/60 border border-emerald-800/30 backdrop-blur-sm hover:border-emerald-500/50 transition-colors">
            <div className="text-2xl mb-2">🧮</div>
            <h2 className="font-semibold text-white mb-1">{t('features.payrollTitle')}</h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-snug">{t('features.payrollDesc')}</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/60 border border-emerald-800/30 backdrop-blur-sm hover:border-emerald-500/50 transition-colors">
            <div className="text-2xl mb-2">🔊</div>
            <h2 className="font-semibold text-white mb-1">{t('features.voiceTitle')}</h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-snug">{t('features.voiceDesc')}</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/60 border border-emerald-800/30 backdrop-blur-sm hover:border-emerald-500/50 transition-colors">
            <div className="text-2xl mb-2">🗣️</div>
            <h2 className="font-semibold text-white mb-1">{t('features.liveTitle')}</h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-snug">{t('features.liveDesc')}</p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-6 text-center text-xs sm:text-sm text-slate-400 bg-slate-950/30">
        <p>{t('app.footer')}</p>
      </footer>
    </div>
  )
}
