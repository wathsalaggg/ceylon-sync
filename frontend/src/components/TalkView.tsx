import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { AskEstateResponse, AskVoiceResponse, ToolCallRecord } from '../types'
import { AnswerCheckBadge } from './AnswerCheckBadge'
import { Icon, type IconName } from './kit/icons'
import { Caption, Machine, Page, PhotoBanner, Sheet } from './kit/parts'
import { PHOTOS } from './kit/photos'
import { trackAudio } from '../hooks/useSpeak'

export function TalkView() {
  const { t, i18n } = useTranslation()
  const currentLang = (i18n.resolvedLanguage ?? i18n.language ?? 'en').slice(0, 2)

  const [isRecording, setIsRecording] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [typedQuestion, setTypedQuestion] = useState('')
  const [transcript, setTranscript] = useState<string | null>(null)
  const [answer, setAnswer] = useState<string | null>(null)
  const [toolCalls, setToolCalls] = useState<ToolCallRecord[]>([])
  const [verified, setVerified] = useState<boolean | undefined>(undefined)
  const [audioB64, setAudioB64] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const mountedRef = useRef(true)

  // Leaving the tab turns the mic off and drops any recording that wasn't sent.
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      const recorder = mediaRecorderRef.current
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null
        recorder.stop()
      }
      recorder?.stream.getTracks().forEach((track) => track.stop())
    }
  }, [])

  const playAudioB64 = (b64: string) => {
    if (!mountedRef.current) return
    try {
      const binaryString = atob(b64)
      const len = binaryString.length
      const bytes = new Uint8Array(len)
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i)
      }
      const blob = new Blob([bytes], { type: 'audio/wav' })
      const url = URL.createObjectURL(blob)
      const audio = trackAudio(new Audio(url))
      audio.onended = () => URL.revokeObjectURL(url)
      void audio.play()
    } catch {
      // Audio playback failed silently
    }
  }

  const startRecording = async () => {
    setErrorMessage(null)
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMessage(t('talk.errorMic'))
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      audioChunksRef.current = []

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : 'audio/mp4'

      const recorder = new MediaRecorder(stream, { mimeType })
      mediaRecorderRef.current = recorder

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      recorder.onstop = async () => {
        // Stop audio tracks
        stream.getTracks().forEach((track) => track.stop())

        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType })
        await handleSendVoice(audioBlob)
      }

      recorder.start()
      setIsRecording(true)
    } catch {
      setErrorMessage(t('talk.errorMic'))
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    }
  }

  const handleSendVoice = async (audioBlob: Blob) => {
    setIsProcessing(true)
    setErrorMessage(null)

    const formData = new FormData()
    formData.append('file', audioBlob, 'recording.webm')

    try {
      const response = await fetch(`/api/ask/voice?lang=${currentLang}`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        throw new Error('Voice query failed')
      }

      const data: AskVoiceResponse = await response.json()
      setTranscript(data.transcript)
      setAnswer(data.answer)
      setToolCalls(data.tool_calls)
      setVerified(data.verified)
      setAudioB64(data.audio_b64)

      if (data.audio_b64) {
        playAudioB64(data.audio_b64)
      }
    } catch {
      setErrorMessage(t('talk.errorVoice'))
    } finally {
      setIsProcessing(false)
    }
  }

  const handleSendText = async (questionText: string) => {
    if (!questionText.trim()) return

    setIsProcessing(true)
    setErrorMessage(null)
    setTranscript(questionText)
    setAnswer(null)
    setToolCalls([])
    setVerified(undefined)
    setAudioB64(null)

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: questionText, lang: currentLang }),
      })

      if (!response.ok) {
        throw new Error('Query failed')
      }

      const data: AskEstateResponse = await response.json()
      setAnswer(data.answer)
      setToolCalls(data.tool_calls || [])
      setVerified(data.verified)
      setTypedQuestion('')
    } catch {
      setErrorMessage(t('talk.errorVoice'))
    } finally {
      setIsProcessing(false)
    }
  }

  const statusLabel = isProcessing ? t('talk.processing') : isRecording ? t('talk.recording') : t('talk.recordButton')
  const samples: { key: 'sampleQ1' | 'sampleQ2' | 'sampleQ3'; icon: IconName }[] = [
    { key: 'sampleQ1', icon: 'tea' },
    { key: 'sampleQ2', icon: 'coins' },
    { key: 'sampleQ3', icon: 'trend' },
  ]

  const inputBar = (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void handleSendText(typedQuestion)
      }}
      className="flex items-center gap-2 rounded-full border border-rule bg-white p-1.5 pl-4 shadow-[var(--shadow-hard-sm)] focus-within:border-tea focus-within:ring-4 focus-within:ring-tea/15"
    >
      <label className="flex-1 min-w-0 flex items-center gap-2">
        <Icon name="keyboard" size={20} className="text-ink-3 shrink-0" />
        <span className="sr-only">{t('talk.typePrompt')}</span>
        <input
          type="text"
          value={typedQuestion}
          onChange={(e) => setTypedQuestion(e.target.value)}
          placeholder={t('talk.typePrompt')}
          disabled={isProcessing}
          className="flex-1 min-w-0 h-11 bg-transparent text-ink placeholder:text-ink-3 text-base sm:text-lg outline-none"
        />
      </label>
      <button
        type="submit"
        disabled={isProcessing || !typedQuestion.trim()}
        className="press shrink-0 inline-flex items-center justify-center gap-2 h-11 min-w-11 px-3 sm:px-5 rounded-full bg-tea text-white font-semibold hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
      >
        <Icon name="back" size={18} strokeWidth={2.4} className="rotate-180" />
        <span className="sr-only sm:not-sr-only">{t('talk.send')}</span>
      </button>
    </form>
  )

  return (
    <Page>
      <PhotoBanner photo="pluckersGroup" eyebrow={t('nav.talk')} title={t('talk.title')} subtitle={t('talk.subtitle')} />

      {errorMessage && (
        <p role="alert" className="rounded-2xl bg-alert-2 text-alert font-semibold text-lg px-5 py-4 flex items-center gap-3">
          <Icon name="warning" size={22} strokeWidth={2.4} className="shrink-0" />
          {errorMessage}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] items-start">
        {/* Voice console: a big round lime mic on the deep green panel. */}
        <Machine className="p-6 sm:p-8 flex flex-col items-center gap-6 lg:sticky lg:top-6">
          <span className="self-start inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-medium text-steel">
            <span
              aria-hidden="true"
              className={`w-2 h-2 rounded-full ${
                isRecording ? 'bg-alert' : isProcessing ? 'bg-signal animate-pulse' : 'bg-signal'
              }`}
            />
            {t('talk.answerLabel')}
          </span>
          <div className="rounded-full p-4 bg-white/5 ring-1 ring-white/10">
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isProcessing}
              aria-label={isRecording ? t('talk.recording') : t('talk.recordButton')}
              className={`w-36 h-36 sm:w-40 sm:h-40 rounded-full grid place-items-center cursor-pointer transition active:scale-95 disabled:opacity-60 disabled:cursor-wait shadow-[var(--shadow-lift)] ${
                isRecording ? 'bg-alert text-white listen-ring' : 'bg-signal text-machine hover:brightness-105'
              }`}
            >
              <Icon
                name={isRecording ? 'stop' : isProcessing ? 'wait' : 'mic'}
                size={64}
                strokeWidth={2}
                className={isProcessing ? 'animate-pulse' : ''}
              />
            </button>
          </div>
          <p className="text-center text-lg font-semibold text-white leading-snug" aria-live="polite">
            {statusLabel}
          </p>

          {/* Sample questions as soft chips on the panel. */}
          <div className="w-full pt-5 border-t border-white/10">
            <Caption className="block text-steel mb-3">{t('talk.sampleQuestionsTitle')}</Caption>
            <div className="grid gap-2">
              {samples.map(({ key, icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => void handleSendText(t(`talk.${key}`))}
                  className="w-full min-h-12 rounded-2xl bg-white/8 hover:bg-white/15 ring-1 ring-white/10 px-4 py-2.5 text-left text-[0.98rem] text-white flex items-center gap-3 cursor-pointer transition-colors"
                >
                  <Icon name={icon} size={20} strokeWidth={2.2} className="text-signal shrink-0" />
                  {t(`talk.${key}`)}
                </button>
              ))}
            </div>
          </div>
        </Machine>

        {/* Conversation */}
        <Sheet as="section" className="min-w-0 p-4 sm:p-6 flex flex-col gap-5">
          {answer ? (
            <div className="space-y-5">
              {/* You asked: right-aligned tea bubble */}
              {transcript && (
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-3xl rounded-br-lg bg-tea text-white px-5 py-3.5 shadow-[var(--shadow-hard-sm)]">
                    <span className="block text-xs font-medium text-white/75">{t('talk.transcriptLabel')}</span>
                    <p className="text-lg leading-snug">{transcript}</p>
                  </div>
                </div>
              )}

              {/* Estate answer: left-aligned white card */}
              <div className="flex items-start gap-3" aria-live="polite">
                <span className="hidden sm:grid w-10 h-10 shrink-0 place-items-center rounded-full bg-tea-2 text-tea">
                  <Icon name="speaker" size={20} strokeWidth={2.2} />
                </span>
                <section className="min-w-0 flex-1 max-w-[95%] rounded-3xl rounded-tl-lg bg-card border border-rule shadow-[var(--shadow-hard-sm)] px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <h2 className="text-sm font-semibold text-tea">{t('talk.answerLabel')}</h2>
                    {audioB64 && (
                      <button
                        type="button"
                        onClick={() => playAudioB64(audioB64)}
                        className="press inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-paper-2 text-ink text-sm font-semibold hover:bg-tea-2 cursor-pointer"
                      >
                        <Icon name="play" size={16} strokeWidth={2.4} />
                        {t('talk.playAgain')}
                      </button>
                    )}
                  </div>
                  <div className="text-lg sm:text-xl leading-relaxed text-ink whitespace-pre-line">{answer}</div>
                  <div className="mt-3 empty:hidden">
                    <AnswerCheckBadge verified={verified} usedTools={toolCalls.length > 0} />
                  </div>

                  {/* Tool log: proof that the numbers came from code. */}
                  {toolCalls.length > 0 && (
                    <div className="mt-4 pt-4 border-t border-rule">
                      <Caption className="flex items-center gap-1.5 text-ink-3 text-sm mb-2.5">
                        <Icon name="cog" size={16} strokeWidth={2.4} />
                        {t('talk.toolCallsTitle')}
                      </Caption>
                      <ol className="space-y-2">
                        {toolCalls.map((tc, idx) => (
                          <li key={idx} className="rounded-2xl bg-paper px-3 py-2.5">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                              <span className="inline-flex items-center gap-1 rounded-full bg-tea-2 text-tea px-2.5 py-1 font-semibold leading-none">
                                <Icon name="check" size={12} strokeWidth={2.8} />
                                {tc.name}()
                              </span>
                              <span className="text-ink-3 text-xs break-all">{JSON.stringify(tc.args)}</span>
                            </div>
                            <pre className="mt-2 max-h-48 overflow-auto rounded-xl bg-white border border-rule px-3 py-2 text-xs leading-snug text-ink-2">
                              {JSON.stringify(tc.result, null, 2)}
                            </pre>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </section>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center text-center gap-4 py-8 sm:py-12">
              <img
                src={PHOTOS.pluckerElder}
                alt=""
                className="w-24 h-24 rounded-full object-cover ring-4 ring-tea-2 shadow-[var(--shadow-hard-sm)]"
              />
              <p className="max-w-md text-ink-2 text-lg leading-relaxed">{t('talk.subtitle')}</p>
            </div>
          )}

          {inputBar}
        </Sheet>
      </div>
    </Page>
  )
}
