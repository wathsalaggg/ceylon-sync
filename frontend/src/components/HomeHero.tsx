import { useTranslation } from 'react-i18next'
import type { TabKey } from './Navigation'

interface HomeHeroProps {
  onNavigate: (tab: TabKey) => void
}

export function HomeHero({ onNavigate }: HomeHeroProps) {
  const { t } = useTranslation()

  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-4 sm:px-6 py-10 md:py-16">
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
      <p className="text-base sm:text-lg text-slate-300 max-w-2xl mb-10 leading-relaxed">
        {t('app.description')}
      </p>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-4 mb-16">
        <button
          type="button"
          onClick={() => onNavigate('review')}
          className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shadow-lg shadow-emerald-500/20 transition-all duration-150 cursor-pointer flex items-center gap-2"
        >
          <span>📸</span>
          <span>{t('nav.snapReview')}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('payroll')}
          className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold border border-emerald-700/50 shadow-md transition-all duration-150 cursor-pointer flex items-center gap-2"
        >
          <span>🧮</span>
          <span>{t('nav.payroll')}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('factory')}
          className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-teal-300 font-semibold border border-teal-700/50 shadow-md transition-all duration-150 cursor-pointer flex items-center gap-2"
        >
          <span>🏭</span>
          <span>{t('nav.factory')}</span>
        </button>
      </div>

      {/* 4 Feature Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full max-w-5xl text-left">
        <div
          onClick={() => onNavigate('review')}
          className="p-5 rounded-2xl bg-slate-900/60 border border-emerald-800/30 backdrop-blur-sm hover:border-emerald-500/50 transition-colors cursor-pointer"
        >
          <div className="text-2xl mb-2">📸</div>
          <h2 className="font-semibold text-white mb-1">{t('features.visionTitle')}</h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-snug">{t('features.visionDesc')}</p>
        </div>

        <div
          onClick={() => onNavigate('payroll')}
          className="p-5 rounded-2xl bg-slate-900/60 border border-emerald-800/30 backdrop-blur-sm hover:border-emerald-500/50 transition-colors cursor-pointer"
        >
          <div className="text-2xl mb-2">🧮</div>
          <h2 className="font-semibold text-white mb-1">{t('features.payrollTitle')}</h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-snug">{t('features.payrollDesc')}</p>
        </div>

        <div
          onClick={() => onNavigate('payroll')}
          className="p-5 rounded-2xl bg-slate-900/60 border border-emerald-800/30 backdrop-blur-sm hover:border-emerald-500/50 transition-colors cursor-pointer"
        >
          <div className="text-2xl mb-2">🔊</div>
          <h2 className="font-semibold text-white mb-1">{t('features.voiceTitle')}</h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-snug">{t('features.voiceDesc')}</p>
        </div>

        <div
          onClick={() => onNavigate('talk')}
          className="p-5 rounded-2xl bg-slate-900/60 border border-emerald-800/30 backdrop-blur-sm hover:border-emerald-500/50 transition-colors cursor-pointer"
        >
          <div className="text-2xl mb-2">🗣️</div>
          <h2 className="font-semibold text-white mb-1">{t('features.liveTitle')}</h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-snug">{t('features.liveDesc')}</p>
        </div>
      </div>
    </div>
  )
}
