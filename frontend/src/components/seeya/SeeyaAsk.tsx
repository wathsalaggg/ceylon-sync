import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { postJSON } from '../../api'
import { useAutoSay, useLang } from '../../hooks/useLang'
import { useSpeak } from '../../hooks/useSpeak'
import type { AskVoiceResponse } from '../../types'
import { Icon } from '../kit/icons'
import { Caption } from '../kit/parts'
import { ScreenHeader, Shell, SpeakButton, StatusLine } from './ui'

type Phase = 'idle' | 'listening' | 'thinking' | 'answered' | 'error'

export function SeeyaAsk({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { speak, stop } = useSpeak()
  const [phase, setPhase] = useState<Phase>('idle')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  const recorderRef = useRef<MediaRecorder | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const mountedRef = useRef(true)
  useAutoSay(t('seeya.askTitle'))

  // Leaving the screen turns the mic off, drops any unsent recording and silences the answer.
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      const recorder = recorderRef.current
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null
        recorder.stop()
      }
      recorder?.stream.getTracks().forEach((track) => track.stop())
      audioRef.current?.pause()
      stop()
    }
  }, [stop])

  const fail = (message: string) => {
    if (!mountedRef.current) return
    setError(message)
    setPhase('error')
    void speak(message, lang)
  }

  const showAnswer = (text: string, audioB64?: string) => {
    if (!mountedRef.current) return
    setAnswer(text)
    setPhase('answered')
    if (audioB64) {
      audioRef.current?.pause()
      audioRef.current = new Audio(`data:audio/wav;base64,${audioB64}`)
      void audioRef.current.play().catch(() => speak(text, lang))
    } else {
      void speak(text, lang)
    }
  }

  const askText = async (text: string) => {
    stop()
    setQuestion(text)
    setPhase('thinking')
    try {
      const r = await postJSON<{ answer: string }>('/api/ask', { question: text, lang })
      showAnswer(r.answer)
    } catch {
      fail(t('seeya.error'))
    }
  }

  const sendVoice = async (blob: Blob) => {
    setPhase('thinking')
    const form = new FormData()
    form.append('file', blob, 'question.webm')
    try {
      const response = await fetch(`/api/ask/voice?lang=${lang}`, { method: 'POST', body: form })
      if (!response.ok) throw new Error('voice failed')
      const r = (await response.json()) as AskVoiceResponse
      setQuestion(r.transcript)
      showAnswer(r.answer, r.audio_b64)
    } catch {
      fail(t('seeya.error'))
    }
  }

  const toggleMic = async () => {
    if (phase === 'listening') {
      recorderRef.current?.stop()
      return
    }
    stop()
    audioRef.current?.pause()
    if (!navigator.mediaDevices?.getUserMedia) return fail(t('seeya.micBlocked'))
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
      const chunks: Blob[] = []
      const recorder = new MediaRecorder(stream, { mimeType })
      recorder.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data)
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop())
        void sendVoice(new Blob(chunks, { type: mimeType }))
      }
      recorderRef.current = recorder
      recorder.start()
      setQuestion('')
      setAnswer('')
      setPhase('listening')
    } catch {
      fail(t('seeya.micBlocked'))
    }
  }

  const micLabel =
    phase === 'listening' ? t('seeya.listening') : phase === 'thinking' ? t('seeya.thinking') : t('seeya.tapToSpeak')

  return (
    <Shell>
      <ScreenHeader title={t('seeya.askTitle')} onBack={onBack} sayText={answer || t('seeya.askTitle')} />

      <div className="flex flex-col items-center gap-4 mb-7">
        {/* The big mic is a round industrial push button in a square steel housing. */}
        <div className="machine rounded-md border-2 border-ink p-5 shadow-[var(--shadow-hard)]">
          <button
            type="button"
            onClick={() => void toggleMic()}
            disabled={phase === 'thinking'}
            aria-label={micLabel}
            className={`w-40 h-40 rounded-full border-4 border-ink grid place-items-center transition active:scale-95 disabled:opacity-60 shadow-[inset_0_-8px_0_rgba(0,0,0,0.25),0_6px_0_#000] ${
              phase === 'listening' ? 'bg-alert text-paper listen-ring' : 'bg-signal text-ink'
            }`}
          >
            <Icon
              name={phase === 'listening' ? 'stop' : phase === 'thinking' ? 'wait' : 'mic'}
              size={72}
              strokeWidth={2.2}
              className={phase === 'thinking' ? 'animate-pulse' : ''}
            />
          </button>
        </div>
        <p className="font-display text-[1.75rem] font-bold text-center" aria-live="polite">
          {micLabel}
        </p>
      </div>

      {question && (
        <div className="mb-3 border-2 border-ink rounded-md bg-paper-2 px-4 py-3">
          <Caption className="text-ink-3 block">{t('seeya.youAsked')}</Caption>
          <p className="text-xl">{question}</p>
        </div>
      )}
      {phase === 'answered' && (
        <div className="mb-6 border-2 border-ink rounded-md bg-tea-2 shadow-[var(--shadow-hard)] p-4 flex gap-3 items-start" aria-live="polite">
          <p className="flex-1 text-2xl leading-relaxed">{answer}</p>
          <SpeakButton text={answer} size="md" />
        </div>
      )}
      {phase === 'error' && (
        <div className="mb-6">
          <StatusLine kind="error">{error}</StatusLine>
        </div>
      )}

      <Caption className="block text-ink-2 mb-3 text-lg">{t('seeya.orTap')}</Caption>
      <div className="space-y-3">
        {(['q1', 'q2', 'q3'] as const).map((q) => (
          <button
            key={q}
            type="button"
            disabled={phase === 'thinking' || phase === 'listening'}
            onClick={() => void askText(t(`seeya.${q}`))}
            className="press w-full min-h-16 rounded-md border-2 border-ink bg-[#fbf8f1] shadow-[var(--shadow-hard-sm)] px-4 py-3 text-left text-xl flex items-center gap-3 disabled:opacity-50"
          >
            <Icon name="question" size={28} className="text-sky shrink-0" />
            {t(`seeya.${q}`)}
          </button>
        ))}
      </div>
    </Shell>
  )
}
