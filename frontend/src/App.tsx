import { useState } from 'react'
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
import type { PayrollSummaryResponse } from './types'

export default function App() {
  const { t } = useTranslation()
  const [activeTab, setActiveTab] = useState<TabKey>('home')
  const [payrollData, setPayrollData] = useState<PayrollSummaryResponse | null>(null)

  const handlePayrollCalculated = (summary: PayrollSummaryResponse) => {
    setPayrollData(summary)
    setActiveTab('payroll')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 text-slate-100 flex flex-col justify-between selection:bg-emerald-500 selection:text-white">
      {/* Navigation Bar */}
      <Navigation activeTab={activeTab} onSelectTab={setActiveTab} />

      {/* Main View Area */}
      <main className="flex-1 flex flex-col">
        {activeTab === 'home' && <HomeHero onNavigate={setActiveTab} />}
        {activeTab === 'review' && (
          <SnapReview onPayrollCalculated={handlePayrollCalculated} />
        )}
        {activeTab === 'payroll' && (
          <PayrollView
            payrollData={payrollData}
            onUpdatePayroll={setPayrollData}
          />
        )}
        {activeTab === 'cinnamon' && <CinnamonView />}
        {activeTab === 'business' && <BusinessView />}
        {activeTab === 'factory' && <FactoryView />}
        {activeTab === 'talk' && <TalkView />}
      </main>

      {/* Global Footer */}
      <footer className="border-t border-slate-800/80 py-6 text-center text-xs sm:text-sm text-slate-400 bg-slate-950/40">
        <p>{t('app.footer')}</p>
      </footer>
    </div>
  )
}
