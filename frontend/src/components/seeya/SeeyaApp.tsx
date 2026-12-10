import { useState } from 'react'
import { SeeyaAsk } from './SeeyaAsk'
import { SeeyaBusiness } from './SeeyaBusiness'
import { SeeyaHome, type SeeyaScreen } from './SeeyaHome'
import { SeeyaPay, type SeeyaPayroll } from './SeeyaPay'
import { SeeyaPhoto } from './SeeyaPhoto'
import { Podi } from './Podi'

/** Simple mode for elders: one big action per screen, everything can be heard aloud. */
export function SeeyaApp({ onAdvanced }: { onAdvanced: () => void }) {
  const [screen, setScreen] = useState<SeeyaScreen>('home')
  const [payroll, setPayroll] = useState<SeeyaPayroll | null>(null)
  const home = () => setScreen('home')

  return (
    <div className="hill min-h-screen">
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
      {screen !== 'home' && (
        <div className="fixed right-3 bottom-3 sm:right-6 sm:bottom-6 z-40 drop-shadow-[0_8px_14px_rgb(60_45_20/0.25)]">
          <Podi size={92} />
        </div>
      )}
    </div>
  )
}
