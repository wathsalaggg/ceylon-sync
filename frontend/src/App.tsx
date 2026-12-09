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
import type { PayrollSummaryResponse } from './types'
import type { CinnamonPayrollResponse } from './types/business'

export default function App() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabKey>('home')
  const [payrollData, setPayrollData] = useState<PayrollSummaryResponse | null>(null)
  const [cinnamonPhotoPayroll, setCinnamonPhotoPayroll] = useState<CinnamonPayrollResponse | null>(null)
  const { mode, setMode, langChosen, markLangChosen } = useAppMode()

  // Each tab is its own page: start it at the top, not where the last one was scrolled.
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [activeTab])

  const handlePayrollCalculated = (summary: PayrollSummaryResponse) => {
    setPayrollData(summary)
    setActiveTab('payroll')
  }

  const handleCinnamonPayrollCalculated = (payroll: CinnamonPayrollResponse) => {
    setCinnamonPhotoPayroll(payroll)
    setActiveTab('cinnamon')
  }

  if (!langChosen) return <FirstRunLanguage onDone={markLangChosen} />
  if (mode === 'simple') return <SeeyaApp onAdvanced={() => setMode('advanced')} />

  return (
    <div className="min-h-screen text-ink flex flex-col selection:bg-signal selection:text-ink">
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
            onUpdatePayroll={setPayrollData}
          />
        )}
        {activeTab === 'cinnamon' && (
          <CinnamonView photoPayroll={cinnamonPhotoPayroll} onShowDemo={() => setCinnamonPhotoPayroll(null)} />
        )}
        {activeTab === 'business' && <BusinessView />}
        {activeTab === 'factory' && <FactoryView />}
        {activeTab === 'talk' && <TalkView />}
      </main>

      <footer className="machine border-t-4 border-signal">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3">
          <span className="font-stencil uppercase tracking-[0.14em] text-paper/90">{t('app.title')}</span>
          <span className="text-sm text-paper/75">{t('app.footer')}</span>
        </div>
      </footer>
    </div>
  )
}
