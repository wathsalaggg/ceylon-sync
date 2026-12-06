import { useState } from 'react'
import { SeeyaAsk } from './SeeyaAsk'
import { SeeyaBusiness } from './SeeyaBusiness'
import { SeeyaHome, type SeeyaScreen } from './SeeyaHome'
import { SeeyaPay, type SeeyaPayroll } from './SeeyaPay'

/** Simple mode for elders: one big action per screen, everything can be heard aloud. */
export function SeeyaApp({ onAdvanced }: { onAdvanced: () => void }) {
  const [screen, setScreen] = useState<SeeyaScreen>('home')
  const [payroll] = useState<SeeyaPayroll | null>(null)
  const home = () => setScreen('home')

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-950 to-slate-950">
      {screen === 'business' && <SeeyaBusiness onBack={home} />}
      {screen === 'pay' && <SeeyaPay onBack={home} fromPhoto={payroll} />}
      {screen === 'ask' && <SeeyaAsk onBack={home} />}
      {!['business', 'pay', 'ask'].includes(screen) && <SeeyaHome onGo={setScreen} onAdvanced={onAdvanced} />}
    </div>
  )
}
