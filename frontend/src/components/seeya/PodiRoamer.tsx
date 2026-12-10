import { useEffect, useRef, useState } from 'react'
import { useAnySpeaking } from '../../hooks/useSpeak'
import { useMascotMood } from '../../hooks/useMascot'
import { Podi } from './Podi'

const SIZE = 78
const SPEED = 46 // px per second
const MARGIN = 12

function rand(min: number, max: number) {
  return min + Math.random() * (max - min)
}

/**
 * Podi strolls along the bottom of the screen: walks, stops to look around, turns at the edges,
 * waves when you point at him, and stands still while he is talking, thinking or worried.
 * Only Podi himself catches clicks, so the page underneath stays usable.
 */
export function PodiRoamer() {
  const box = useRef<HTMLDivElement>(null)
  const x = useRef(window.innerWidth - SIZE - 90)
  const dir = useRef<1 | -1>(-1)
  const [walking, setWalking] = useState(false)
  const [facing, setFacing] = useState<1 | -1>(-1)
  const [hovered, setHovered] = useState(false)
  const mood = useMascotMood()
  const speaking = useAnySpeaking()
  const busy = speaking || hovered || mood === 'think' || mood === 'worried' || mood === 'cheer'

  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  // Alternate between strolling and pausing.
  useEffect(() => {
    if (reduced) return
    let timer = 0
    const cycle = (walk: boolean) => {
      setWalking(walk)
      if (walk && Math.random() < 0.35) {
        dir.current = dir.current === 1 ? -1 : 1
        setFacing(dir.current)
      }
      timer = window.setTimeout(() => cycle(!walk), walk ? rand(3500, 7000) : rand(1800, 4200))
    }
    timer = window.setTimeout(() => cycle(true), 1500)
    return () => window.clearTimeout(timer)
  }, [reduced])

  // Move him along while walking (direct style updates: no re-render per frame).
  useEffect(() => {
    if (reduced) return
    let frame = 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const max = window.innerWidth - SIZE - MARGIN
      if (walking && !busy) {
        x.current += dir.current * SPEED * dt
        if (x.current <= MARGIN || x.current >= max) {
          x.current = Math.min(Math.max(x.current, MARGIN), max)
          dir.current = dir.current === 1 ? -1 : 1
          setFacing(dir.current)
        }
      }
      x.current = Math.min(Math.max(x.current, MARGIN), max)
      if (box.current) box.current.style.transform = `translateX(${x.current}px)`
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [walking, busy, reduced])

  const moving = walking && !busy && !reduced
  return (
    <div className="fixed left-0 bottom-2 z-40 pointer-events-none" style={reduced ? { left: 'auto', right: 12 } : undefined}>
      <div ref={box} className={`will-change-transform ${moving ? 'podi-walking' : ''}`}>
        <div
          className="pointer-events-auto drop-shadow-[0_8px_12px_rgb(0_0_0/0.3)] transition-transform duration-300"
          style={{ transform: `scaleX(${facing === 1 ? -1 : 1})` }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
        >
          <Podi size={SIZE} mood={hovered && !speaking ? 'wave' : undefined} />
        </div>
      </div>
    </div>
  )
}
