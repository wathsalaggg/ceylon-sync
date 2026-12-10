import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { postJSON } from '../../api'
import { useAutoSay, useLang } from '../../hooks/useLang'
import { trackAudio, useSpeak } from '../../hooks/useSpeak'
import type { AskEstateResponse, AskVoiceResponse } from '../../types'
import { AnswerCheckBadge } from '../AnswerCheckBadge'
import { Icon } from '../kit/icons'
import { ScreenHeader, Shell, SpeakButton, StatusLine } from './ui'

type Phase = 'idle' | 'listening' | 'thinking' | 'answered' | 'error'

export function SeeyaAsk({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { speak, stop } = useSpeak()
  const [phase, setPhase] = useState<Phase>('idle')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [check, setCheck] = useState<{ verified?: boolean; usedTools: boolean }>({ usedTools: false })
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

  const showAnswer = (r: AskEstateResponse, audioB64?: string) => {
    if (!mountedRef.current) return
    const text = r.answer
    setAnswer(text)
    setCheck({ verified: r.verified, usedTools: (r.tool_calls ?? []).length > 0 })
    setPhase('answered')
    if (audioB64) {
      audioRef.current?.pause()
      audioRef.current = trackAudio(new Audio(`data:audio/wav;base64,${audioB64}`))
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
      const r = await postJSON<AskEstateResponse>('/api/ask', { question: text, lang })
      showAnswer(r)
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
      showAnswer(r, r.audio_b64)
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

      {/* The big push-to-talk button, centred on a deep green panel. */}
      <div className="machine rounded-[2rem] px-5 pt-8 pb-6 mb-7 flex flex-col items-center gap-5 shadow-[var(--shadow-hard)]">
        <button
          type="button"
          onClick={() => void toggleMic()}
          disabled={phase === 'thinking'}
          aria-label={micLabel}
          className={`w-44 h-44 rounded-full grid place-items-center transition active:scale-95 disabled:opacity-60 ring-8 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.5)] ${
            phase === 'listening' ? 'bg-alert text-white ring-alert/25 listen-ring' : 'bg-signal text-machine ring-signal/20'
          }`}
        >
          <Icon
            name={phase === 'listening' ? 'stop' : phase === 'thinking' ? 'wait' : 'mic'}
            size={76}
            strokeWidth={2.2}
            className={phase === 'thinking' ? 'animate-pulse' : ''}
          />
        </button>
        <p className="text-[1.75rem] font-bold tracking-tight text-white text-center leading-tight" aria-live="polite">
          {micLabel}
        </p>
      </div>

      {question && (
        <div className="mb-3 rounded-2xl bg-paper-2 border border-rule px-5 py-4">
          <p className="text-lg font-medium text-ink-3">{t('seeya.youAsked')}</p>
          <p className="text-xl text-ink mt-0.5">{question}</p>
        </div>
      )}
      {phase === 'answered' && (
        <div
          className="mb-7 bg-card border border-rule rounded-3xl shadow-[var(--shadow-hard)] p-5 flex gap-4 items-start"
          aria-live="polite"
        >
          <div className="flex-1 min-w-0">
            <p className="text-2xl leading-relaxed text-ink">{answer}</p>
            <div className="mt-3 empty:hidden">
              <AnswerCheckBadge verified={check.verified} usedTools={check.usedTools} large />
            </div>
          </div>
          <SpeakButton text={answer} />
        </div>
      )}
      {phase === 'error' && (
        <div className="mb-6">
          <StatusLine kind="error">{error}</StatusLine>
        </div>
      )}

      <p className="text-xl font-semibold text-ink-2 mb-3">{t('seeya.orTap')}</p>
      <div className="space-y-3">
        {(['q1', 'q2', 'q3'] as const).map((q) => (
          <button
            key={q}
            type="button"
            disabled={phase === 'thinking' || phase === 'listening'}
            onClick={() => void askText(t(`seeya.${q}`))}
            className="press w-full min-h-20 rounded-3xl bg-card border border-rule shadow-[var(--shadow-hard-sm)] p-3 pr-4 text-left text-xl font-semibold text-ink flex items-center gap-4 disabled:opacity-50"
          >
            <span className="w-14 h-14 shrink-0 grid place-items-center rounded-2xl bg-sky-2 text-sky" aria-hidden="true">
              <Icon name="question" size={30} strokeWidth={2.2} />
            </span>
            <span className="flex-1">{t(`seeya.${q}`)}</span>
          </button>
        ))}
      </div>
    </Shell>
  )
}
