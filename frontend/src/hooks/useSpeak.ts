import { useCallback, useRef, useState } from 'react'

const BROWSER_VOICE: Record<string, string> = { si: 'si-LK', ta: 'ta-LK', en: 'en-GB' }

/**
 * Read text aloud. Uses the backend's cached Gemini voice first (natural Sinhala/Tamil),
 * then falls back to the browser's built-in speech if the backend is unavailable.
 */
export function useSpeak() {
  const [speaking, setSpeaking] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const stop = useCallback(() => {
    audioRef.current?.pause()
    if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    setSpeaking(false)
  }, [])

  const speak = useCallback(
    async (text: string, lang: string) => {
      stop()
      if (!text.trim()) return
      const code = lang.slice(0, 2)
      setSpeaking(true)
      try {
        const response = await fetch('/api/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: text.slice(0, 400), lang: ['si', 'ta', 'en'].includes(code) ? code : 'en' }),
        })
        if (!response.ok) throw new Error('speak failed')
        const url = URL.createObjectURL(await response.blob())
        const audio = new Audio(url)
        audioRef.current = audio
        audio.onended = () => {
          setSpeaking(false)
          URL.revokeObjectURL(url)
        }
        await audio.play()
      } catch {
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(text)
          utterance.lang = BROWSER_VOICE[code] ?? 'en-GB'
          utterance.rate = 0.9
          utterance.onend = () => setSpeaking(false)
          window.speechSynthesis.speak(utterance)
        } else {
          setSpeaking(false)
        }
      }
    },
    [stop],
  )

  return { speak, stop, speaking }
}
