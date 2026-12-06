import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useSpeak } from './useSpeak'

/** Current UI language as a 2-letter code (si / ta / en). */
export function useLang(): string {
  const { i18n } = useTranslation()
  return (i18n.resolvedLanguage ?? i18n.language ?? 'si').slice(0, 2)
}

/** Speak `text` once whenever it changes (screen intros), and stop talking when the screen closes. */
export function useAutoSay(text: string | null) {
  const lang = useLang()
  const { speak, stop } = useSpeak()
  const last = useRef<string | null>(null)

  useEffect(() => {
    if (text && text !== last.current) {
      last.current = text
      void speak(text, lang)
    }
  }, [text, lang, speak])

  useEffect(() => stop, [stop])
}
