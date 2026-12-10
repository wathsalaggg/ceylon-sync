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

export default function App() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabKey>('home')
  const [payrollData, setPayrollData] = useState<PayrollSummaryResponse | null>(null)
  const [cinnamonPhotoPayroll, setCinnamonPhotoPayroll] = useState<CinnamonPayrollResponse | null>(null)
  // The checkroll page behind the current photo payroll: timings and audit trail.
  const [pageRun, setPageRun] = useState<PageRun | null>(null)
  const { mode, setMode, langChosen, markLangChosen } = useAppMode()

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
