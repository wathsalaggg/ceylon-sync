import { useState } from 'react'
import { SeeyaAsk } from './SeeyaAsk'
import { SeeyaBusiness } from './SeeyaBusiness'
import { SeeyaHome, type SeeyaScreen } from './SeeyaHome'
import { SeeyaPay, type SeeyaPayroll } from './SeeyaPay'
import { SeeyaPhoto } from './SeeyaPhoto'
import { PodiRoamer } from './PodiRoamer'

/** Simple mode for elders: one big action per screen, everything can be heard aloud. */
export function SeeyaApp({ onAdvanced }: { onAdvanced: () => void }) {
  const [screen, setScreen] = useState<SeeyaScreen>('home')
  const [payroll, setPayroll] = useState<SeeyaPayroll | null>(null)
  const home = () => setScreen('home')

  return (
    <div className={`hill min-h-screen ${screen !== 'home' ? 'pb-16' : ''}`}>
      {screen === 'business' && <SeeyaBusiness onBack={home} />}
      {screen === 'pay' && <SeeyaPay onBack={home} fromPhoto={payroll} />}
      {screen === 'ask' && <SeeyaAsk onBack={home} />}
      {screen === 'photo' && (
        <SeeyaPhoto
          onBack={home}
          onPayroll={(p) => {
            setPayroll(p)
            setScreen('pay')
          }}
        />
      )}
      {screen === 'home' && <SeeyaHome onGo={setScreen} onAdvanced={onAdvanced} />}
      {screen !== 'home' && <PodiRoamer />}
    </div>
  )
}
