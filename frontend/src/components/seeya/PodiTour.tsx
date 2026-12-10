import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useSpeak } from '../../hooks/useSpeak'
import { useLang } from '../../hooks/useLang'
import { setMascotMood } from '../../hooks/useMascot'
import { Podi } from './Podi'

export interface TourStep {
  /** CSS selector of the thing Podi talks about (we use [data-tour="…"] markers). */
  target: string
  /** Already-translated line Podi says. */
  text: string
  /** Runs before the step is shown, e.g. switching to another screen. */
  before?: () => void
}

interface Rect {
  top: number
  left: number
  width: number
  height: number
}

const PODI = 112

/** First element matching the selector that is actually on screen (some bars exist twice). */
function visible(selector: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) return el
  }
  return null
}
const BUBBLE = 360
const GAP = 16

/**
 * Podi walks through the app: the page dims except the current thing, Podi waddles over to it,
 * and a speech bubble (also read aloud) says what it is for. Back / Next / Skip, arrow keys, Esc.
 */
export function PodiTour({ steps, onClose }: { steps: TourStep[]; onClose: () => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { speak, stop } = useSpeak()
  const [index, setIndex] = useState(0)
  const [rect, setRect] = useState<Rect | null>(null)
  const [walking, setWalking] = useState(false)
  const [view, setView] = useState({ w: window.innerWidth, h: window.innerHeight })
  const step = steps[index]
  // The parent rebuilds `steps` on every render; read them through a ref so only a change of
  // step (not a re-render) moves Podi, scrolls, or re-measures.
  const stepsRef = useRef(steps)
  useLayoutEffect(() => {
    stepsRef.current = steps
  })
  const last = index === steps.length - 1

  // Go to the step: run its setup, scroll its target into view, then measure it.
  useLayoutEffect(() => {
    const current = stepsRef.current[index]
    current.before?.()
    let cancelled = false
    const find = (tries: number) => {
      const el = visible(current.target)
      if (!el) {
        if (tries > 0) window.setTimeout(() => find(tries - 1), 120)
        else if (!cancelled) setRect(null)
        return
      }
      const small = window.innerWidth < 720
      el.style.scrollMarginTop = small ? '20px' : ''
      el.scrollIntoView({ behavior: 'smooth', block: small ? 'start' : 'center' })
      window.setTimeout(() => {
        if (cancelled) return
        const r = el.getBoundingClientRect()
        setRect({ top: r.top, left: r.left, width: r.width, height: r.height })
        setWalking(true)
        window.setTimeout(() => !cancelled && setWalking(false), 950)
      }, 380)
    }
    find(15)
    return () => {
      cancelled = true
    }
  }, [index])

  // Say the line once Podi has arrived.
  const spoken = useRef(-1)
  useEffect(() => {
    if (walking || !rect || spoken.current === index) return
    spoken.current = index
    void speak(stepsRef.current[index].text, lang)
  }, [walking, rect, index, lang, speak])

  // Keep the spotlight on target when the window changes.
  useEffect(() => {
    const onResize = () => {
      setView({ w: window.innerWidth, h: window.innerHeight })
      const el = visible(stepsRef.current[index].target)
      if (el) {
        const r = el.getBoundingClientRect()
        setRect({ top: r.top, left: r.left, width: r.width, height: r.height })
      }
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onResize, true)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onResize, true)
    }
  }, [index])

  const close = useCallback(() => {
    stop()
    setMascotMood('idle')
    onClose()
  }, [onClose, stop])

  const next = useCallback(() => {
    if (last) {
      setMascotMood('cheer', 2600)
      close()
    } else setIndex((i) => i + 1)
  }, [last, close])
  const back = useCallback(() => setIndex((i) => Math.max(0, i - 1)), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close, next, back])

  // Where Podi and the bubble stand: beside the target on wide screens, docked at the bottom on phones.
  const narrow = view.w < 720
  let podiLeft = view.w / 2 - PODI / 2
  let podiTop = view.h - PODI * 1.12 - 24
  let bubbleLeft = GAP
  let bubbleTop = view.h - 260
  if (rect && !narrow) {
    const roomRight = view.w - (rect.left + rect.width)
    const onRight = roomRight > PODI + BUBBLE + GAP * 3 || rect.left < PODI + BUBBLE + GAP * 3
    const centreY = rect.top + rect.height / 2
    podiTop = Math.min(Math.max(centreY - (PODI * 1.12) / 2, GAP), view.h - PODI * 1.12 - GAP)
    if (onRight) {
      podiLeft = Math.min(rect.left + rect.width + GAP, view.w - PODI - BUBBLE - GAP * 2)
      bubbleLeft = podiLeft + PODI + GAP / 2
    } else {
      podiLeft = Math.max(rect.left - PODI - GAP, BUBBLE + GAP * 2)
      bubbleLeft = podiLeft - BUBBLE - GAP / 2
    }
    bubbleTop = Math.min(Math.max(podiTop - 10, GAP), view.h - 240)
  } else if (narrow) {
    podiLeft = GAP
    podiTop = view.h - PODI * 1.12 - 18
    bubbleLeft = GAP
    bubbleTop = view.h - PODI * 1.12 - 210
  }

  const pad = 10
  return createPortal(
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label={t('tour.title')}>
      {/* Dim everything except the spotlight */}
      {rect ? (
        <div
          className="absolute rounded-2xl transition-all duration-700 ease-out pointer-events-none"
          style={{
            top: rect.top - pad,
            left: rect.left - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
            boxShadow: '0 0 0 9999px rgb(22 28 22 / 0.58), 0 0 0 3px #f2c46b',
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-[rgb(22_28_22/0.58)]" />
      )}
      <button type="button" aria-hidden="true" tabIndex={-1} className="absolute inset-0 cursor-default" onClick={() => undefined} />

      {/* Podi walks over (on phones Podi sits inside the bubble instead) */}
      {!narrow && (
      <div
        className={`absolute transition-all duration-[900ms] ease-in-out ${walking ? 'podi-walking' : ''}`}
        style={{ left: podiLeft, top: podiTop, width: PODI }}
      >
        <Podi size={PODI} mood={walking ? 'idle' : last ? 'cheer' : 'wave'} />
      </div>
      )}

      {/* Speech bubble */}
      <div
        className="absolute hill rounded-2xl p-5 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.45)] border border-hill-rule transition-all duration-700 ease-out"
        style={narrow ? { left: GAP, right: GAP, bottom: GAP } : { left: bubbleLeft, top: bubbleTop, width: BUBBLE }}
      >
        <div className="flex items-center gap-3">
          {narrow && <Podi size={64} mood={last ? 'cheer' : 'wave'} />}
          <p className="text-sm tracking-[0.15em] uppercase text-hill-ink-3">
            {t('tour.stepOf', { n: index + 1, total: steps.length })}
          </p>
        </div>
        <p className="serif text-[1.45rem] leading-snug text-hill-ink mt-2">{step.text}</p>
        <div className="mt-4 flex items-center gap-2">
          <button type="button" onClick={close} className="min-h-12 px-3 rounded-lg text-hill-ink-3 hover:text-hill-ink underline underline-offset-4">
            {t('tour.skip')}
          </button>
          <span className="flex-1" />
          {index > 0 && (
            <button type="button" onClick={back} className="min-h-12 px-4 rounded-full border-2 border-hill-tea text-hill-tea font-semibold">
              {t('tour.back')}
            </button>
          )}
          <button
            type="button"
            onClick={next}
            autoFocus
            className="min-h-12 px-5 rounded-full bg-hill-tea text-hill font-semibold hover:bg-hill-tea-2"
          >
            {last ? t('tour.done') : t('tour.next')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
