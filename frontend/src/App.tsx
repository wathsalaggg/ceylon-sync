import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigation } from './components/Navigation'
import type { TabKey } from './components/Navigation'
import { HomeHero } from './components/HomeHero'
import { SnapReview } from './components/SnapReview'
import { PayrollView } from './components/PayrollView'
import { FactoryView } from './components/FactoryView'
import { TalkView } from './components/TalkView'
import { BusinessView } from './components/BusinessView'
import { CinnamonView } from './components/CinnamonView'
import { FirstRunLanguage } from './components/FirstRunLanguage'
import { SeeyaApp } from './components/seeya/SeeyaApp'
import { useAppMode } from './hooks/useAppMode'
import { LogoMark } from './components/kit/icons'
import type { PayrollSummaryResponse } from './types'
import type { CinnamonPayrollResponse } from './types/business'
import type { PageRun } from './utils/audit'
import { Podi } from './components/seeya/Podi'
import { PodiTour, type TourStep } from './components/seeya/PodiTour'

export default function App() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabKey>('home')
  const [payrollData, setPayrollData] = useState<PayrollSummaryResponse | null>(null)
  const [cinnamonPhotoPayroll, setCinnamonPhotoPayroll] = useState<CinnamonPayrollResponse | null>(null)
  // The checkroll page behind the current photo payroll: timings and audit trail.
  const [pageRun, setPageRun] = useState<PageRun | null>(null)
  const { mode, setMode, langChosen, markLangChosen } = useAppMode()
  const [touring, setTouring] = useState(false)
  const tab = (key: TabKey, text: string, label: string): TourStep => ({
    target: '[data-tour="banner"]',
    text: `${t(label)}: ${t(text)}`,
    before: () => setActiveTab(key),
  })
  const tour: TourStep[] = [
    { target: '[data-tour="tabs"]', text: t('tour.f1'), before: () => setActiveTab('home') },
    tab('review', 'tour.f2', 'nav.snapReview'),
    tab('payroll', 'tour.f3', 'nav.payroll'),
    tab('cinnamon', 'tour.f4', 'nav.cinnamon'),
    tab('business', 'tour.f5', 'nav.business'),
    tab('factory', 'tour.f6', 'nav.factory'),
    tab('talk', 'tour.f7', 'nav.talk'),
    { target: '[data-tour="simple-mode"]', text: t('tour.f8') },
  ]

  // Each tab is its own page: start it at the top, not where the last one was scrolled.
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [activeTab])

  const handlePayrollCalculated = (summary: PayrollSummaryResponse, run: PageRun) => {
    setPayrollData(summary)
    setPageRun(run)
    setActiveTab('payroll')
  }

  const handleCinnamonPayrollCalculated = (payroll: CinnamonPayrollResponse, run: PageRun) => {
    setCinnamonPhotoPayroll(payroll)
    setPageRun(run)
    setActiveTab('cinnamon')
  }

  if (!langChosen) return <FirstRunLanguage onDone={markLangChosen} />
  if (mode === 'simple') return <SeeyaApp onAdvanced={() => setMode('advanced')} />

  return (
    <div className="min-h-screen text-ink flex flex-col selection:bg-signal selection:text-machine">
      {/* Navigation Bar */}
      <Navigation activeTab={activeTab} onSelectTab={setActiveTab} onSimpleMode={() => setMode('simple')} />

      {/* Main View Area */}
      <main className="flex-1 flex flex-col">
        {activeTab === 'home' && <HomeHero onNavigate={setActiveTab} />}
        {activeTab === 'review' && (
          <SnapReview
            onPayrollCalculated={handlePayrollCalculated}
            onCinnamonPayrollCalculated={handleCinnamonPayrollCalculated}
          />
        )}
        {activeTab === 'payroll' && (
          <PayrollView
            payrollData={payrollData}
            pageRun={pageRun}
            onUpdatePayroll={(data) => {
              // Demo payroll replaces the photo payroll, so its timings no longer apply.
              setPayrollData(data)
              setPageRun(null)
            }}
          />
        )}
        {activeTab === 'cinnamon' && (
          <CinnamonView photoPayroll={cinnamonPhotoPayroll} pageRun={pageRun} onShowDemo={() => setCinnamonPhotoPayroll(null)} />
        )}
        {activeTab === 'business' && <BusinessView />}
        {activeTab === 'factory' && <FactoryView />}
        {activeTab === 'talk' && <TalkView />}
      </main>

      {/* Podi, the helper: tap for a spoken hint, or take the tour */}
      <div className="fixed right-3 bottom-3 sm:right-6 sm:bottom-6 z-40 flex items-end gap-2">
        <button
          type="button"
          onClick={() => setTouring(true)}
          aria-label={t('tour.start')}
          title={t('tour.start')}
          className="mb-5 w-11 h-11 grid place-items-center rounded-full bg-[#1f4d36] text-xl shadow-[var(--shadow-hard)] hover:bg-[#2f6b4c] hover:scale-105 transition-transform"
        >
          <span aria-hidden="true">👣</span>
        </button>
        <div className="drop-shadow-[0_8px_14px_rgb(60_45_20/0.25)]">
          <Podi size={84} />
        </div>
      </div>
      {touring && <PodiTour steps={tour} onClose={() => setTouring(false)} />}

      <footer className="mt-auto border-t border-rule bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2.5">
            <LogoMark size={28} />
            <span className="font-bold tracking-tight">{t('app.title')}</span>
          </span>
          <span className="text-sm text-ink-3">
            {t('app.footer')} · {t('app.photoCredit')}
          </span>
        </div>
      </footer>
    </div>
  )
}
