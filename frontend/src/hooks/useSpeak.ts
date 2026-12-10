import { useCallback, useEffect, useId, useSyncExternalStore } from 'react'

const BROWSER_VOICE: Record<string, string> = { si: 'si-LK', ta: 'ta-LK', en: 'en-GB' }

/**
 * One player for the whole app, so two voices never talk at once.
 * `request` goes up on every speak/stop, so a slow /api/speak reply that arrives
 * after the user moved on is dropped instead of played over the next screen.
 */
const player = {
  audio: null as HTMLAudioElement | null,
  url: null as string | null,
  request: 0,
  speaker: null as string | null,
  /** The caller whose last request could not be spoken in its language, shown for a few seconds. */
  failed: null as string | null,
}
const listeners = new Set<() => void>()

function notifyAll() {
  listeners.forEach((notify) => notify())
}

function setSpeaker(id: string | null) {
  player.speaker = id
  notifyAll()
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => {
    listeners.delete(notify)
  }
}

function releaseAudio() {
  player.audio?.pause()
  player.audio = null
  if (player.url) URL.revokeObjectURL(player.url)
  player.url = null
}

function stopAll() {
  player.request += 1
  player.failed = null
  releaseAudio()
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
  setSpeaker(null)
}

/**
 * Read text aloud. Uses the backend's cached Gemini voice first (natural Sinhala/Tamil),
 * then falls back to the browser's built-in speech if the backend is unavailable.
 * `speaking` is true only while this caller's text is playing; it stops when the caller unmounts.
 */
export function useSpeak() {
  const id = useId()
  const speaking = useSyncExternalStore(subscribe, () => player.speaker === id)
  const unavailable = useSyncExternalStore(subscribe, () => player.failed === id)

  const stop = useCallback(() => stopAll(), [])

  // When the screen or button that started the speech goes away, the speech stops too.
  useEffect(
    () => () => {
      if (player.speaker === id) stopAll()
    },
    [id],
  )

  const speak = useCallback(
    async (text: string, lang: string) => {
      stopAll()
      if (!text.trim()) return
      const request = player.request
      const code = lang.slice(0, 2)
      const finished = () => {
        if (player.request === request) setSpeaker(null)
      }
      setSpeaker(id)
      try {
        const response = await fetch('/api/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: text.slice(0, 400), lang: ['si', 'ta', 'en'].includes(code) ? code : 'en' }),
        })
        if (!response.ok) throw new Error('speak failed')
        const blob = await response.blob()
        if (player.request !== request) return
        player.url = URL.createObjectURL(blob)
        player.audio = new Audio(player.url)
        player.audio.onended = () => {
          if (player.request !== request) return
          releaseAudio()
          finished()
        }
        await player.audio.play()
      } catch {
        if (player.request !== request) return
        releaseAudio()
        // Only a device voice for this language: one without it reads Sinhala letters as "question mark".
        const voice = 'speechSynthesis' in window
          ? window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(code))
          : undefined
        if (voice) {
          const utterance = new SpeechSynthesisUtterance(text)
          utterance.voice = voice
          utterance.lang = BROWSER_VOICE[code] ?? 'en-GB'
          utterance.rate = 0.9
          utterance.onend = finished
          window.speechSynthesis.speak(utterance)
        } else {
          player.failed = id
          window.setTimeout(() => {
            if (player.failed !== id || player.request !== request) return
            player.failed = null
            notifyAll()
          }, 5000)
          finished()
        }
      }
    },
    [id],
  )

  return { speak, stop, speaking, unavailable }
}

/** Audio played outside this player (payslips, agent answers) that is playing right now. */
const playing = new Set<HTMLAudioElement>()

/**
 * Let Podi talk along with audio this player didn't start (a payslip or an answer from the
 * back end): register the element and Podi's mouth moves while it plays.
 */
export function trackAudio(audio: HTMLAudioElement): HTMLAudioElement {
  const on = () => {
    playing.add(audio)
    listeners.forEach((notify) => notify())
  }
  const off = () => {
    playing.delete(audio)
    listeners.forEach((notify) => notify())
  }
  audio.addEventListener('play', on)
  audio.addEventListener('pause', off)
  audio.addEventListener('ended', off)
  audio.addEventListener('error', off)
  return audio
}

/** True while anything in the app is being read aloud (used by Podi, the mascot, to talk along). */
export function useAnySpeaking(): boolean {
  return useSyncExternalStore(subscribe, () => player.speaker !== null || playing.size > 0)
}
