import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { AskVoiceResponse, ToolCallRecord } from '../types'
import { Icon, type IconName } from './kit/icons'
import { ActionButton, Caption, HazardBar, Machine, Stencil } from './kit/parts'

export function TalkView() {
  const { t, i18n } = useTranslation()
  const currentLang = (i18n.resolvedLanguage ?? i18n.language ?? 'en').slice(0, 2)

  const [isRecording, setIsRecording] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [typedQuestion, setTypedQuestion] = useState('')
  const [transcript, setTranscript] = useState<string | null>(null)
  const [answer, setAnswer] = useState<string | null>(null)
  const [toolCalls, setToolCalls] = useState<ToolCallRecord[]>([])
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
      const audio = new Audio(url)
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

      const data = await response.json()
      setAnswer(data.answer)
      setToolCalls(data.tool_calls || [])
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

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
      {/* Title */}
      <header>
        <Stencil className="text-cinnamon">{t('nav.talk')}</Stencil>
        <h1 className="mt-2 font-display font-extrabold uppercase leading-[0.95] text-4xl sm:text-5xl text-ink">
          {t('talk.title')}
        </h1>
        <p className="text-ink-2 text-lg mt-2 max-w-3xl">{t('talk.subtitle')}</p>
      </header>

      {errorMessage && (
        <div role="alert">
          <HazardBar className="rounded-t-md border-2 border-b-0 border-ink" />
          <p className="border-2 border-ink rounded-b-md bg-alert-2 text-alert font-semibold text-lg px-4 py-3 flex items-center gap-2">
            <Icon name="warning" size={22} strokeWidth={2.4} className="shrink-0" />
            {errorMessage}
          </p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] items-start">
        {/* Voice console: a big round push button in a steel housing. */}
        <Machine className="p-6 sm:p-8 flex flex-col items-center gap-5">
          <Caption className="self-start text-steel flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`w-2.5 h-2.5 rounded-full border border-black ${
                isRecording ? 'bg-alert' : isProcessing ? 'bg-signal animate-pulse' : 'bg-tea'
              }`}
            />
            {t('talk.title')}
          </Caption>
          <div className="rounded-full p-3 bg-black/50 border-2 border-black shadow-[inset_0_3px_10px_rgba(0,0,0,0.7)]">
            <button
              type="button"
              onClick={isRecording ? stopRecording : startRecording}
              disabled={isProcessing}
              aria-label={isRecording ? t('talk.recording') : t('talk.recordButton')}
              className={`w-36 h-36 sm:w-40 sm:h-40 rounded-full border-4 border-ink grid place-items-center cursor-pointer transition active:scale-95 disabled:opacity-60 disabled:cursor-wait shadow-[inset_0_-8px_0_rgba(0,0,0,0.25),0_6px_0_#000] ${
                isRecording ? 'bg-alert text-paper listen-ring' : 'bg-signal text-ink'
              }`}
            >
              <Icon
                name={isRecording ? 'stop' : isProcessing ? 'wait' : 'mic'}
                size={68}
                strokeWidth={2.2}
                className={isProcessing ? 'animate-pulse' : ''}
              />
            </button>
          </div>
          <p
            className="w-full rounded-sm bg-black/55 border border-black px-3 py-2 text-center font-display font-bold uppercase tracking-[0.06em] text-xl text-signal shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)]"
            aria-live="polite"
          >
            {statusLabel}
          </p>

          {/* Alternative Text Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void handleSendText(typedQuestion)
            }}
            className="w-full flex flex-col gap-2"
          >
            <label className="flex-1 flex items-center gap-2 min-h-12 rounded-md border-2 border-black bg-[#fbf8f1] px-3 shadow-[inset_0_2px_4px_rgba(0,0,0,0.25)] focus-within:outline-3 focus-within:outline-signal focus-within:outline-offset-2">
              <Icon name="keyboard" size={22} className="text-ink-3 shrink-0" />
              <span className="sr-only">{t('talk.typePrompt')}</span>
              <input
                type="text"
                value={typedQuestion}
                onChange={(e) => setTypedQuestion(e.target.value)}
                placeholder={t('talk.typePrompt')}
                disabled={isProcessing}
                className="flex-1 min-w-0 bg-transparent py-2 text-ink placeholder:text-ink-3 text-lg focus:outline-none"
              />
            </label>
            <ActionButton type="submit" tone="signal" icon="question" disabled={isProcessing || !typedQuestion.trim()}>
              {t('talk.send')}
            </ActionButton>
          </form>
        </Machine>

        <div className="space-y-6 min-w-0">
          {/* Quick Sample Questions */}
          <section>
            <Caption className="block text-ink-2 mb-3 text-lg">{t('talk.sampleQuestionsTitle')}</Caption>
            <div className="grid gap-3">
              {samples.map(({ key, icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => void handleSendText(t(`talk.${key}`))}
                  className="press w-full min-h-14 rounded-md border-2 border-ink bg-[#fbf8f1] shadow-[var(--shadow-hard-sm)] px-4 py-3 text-left text-lg flex items-center gap-3 hover:bg-paper-2 cursor-pointer"
                >
                  <Icon name={icon} size={24} strokeWidth={2.2} className="text-tea shrink-0" />
                  {t(`talk.${key}`)}
                </button>
              ))}
            </div>
          </section>

          {/* Answer & Transparency Display */}
          {answer && (
            <div className="space-y-6">
              {/* Transcript / User Question */}
              {transcript && (
                <div className="border-2 border-ink rounded-md bg-paper-2 px-4 py-3">
                  <Caption className="text-ink-3 block">{t('talk.transcriptLabel')}</Caption>
                  <p className="text-xl text-ink">{transcript}</p>
                </div>
              )}

              {/* Assistant Answer */}
              <section
                className="border-2 border-ink rounded-md bg-[#fbf8f1] shadow-[var(--shadow-hard)] overflow-hidden"
                aria-live="polite"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b-2 border-ink bg-tea-2">
                  <h2 className="font-display font-bold uppercase tracking-[0.04em] text-2xl flex items-center gap-3 text-ink">
                    <span className="w-11 h-11 grid place-items-center rounded-md border-2 border-ink bg-tea text-paper">
                      <Icon name="speaker" size={24} strokeWidth={2.2} />
                    </span>
                    {t('talk.answerLabel')}
                  </h2>
                  {audioB64 && (
                    <ActionButton tone="paper" icon="play" onClick={() => playAudioB64(audioB64)}>
                      {t('talk.playAgain')}
                    </ActionButton>
                  )}
                </div>
                <div className="p-4 sm:p-5 text-xl leading-relaxed text-ink whitespace-pre-line">{answer}</div>
              </section>

              {/* Tool Transparency Audit: a machine log of the code that produced the numbers. */}
              {toolCalls.length > 0 && (
                <Machine className="p-4 sm:p-5">
                  <Caption className="flex items-center gap-2 text-signal mb-3 px-2">
                    <Icon name="cog" size={20} strokeWidth={2.4} />
                    {t('talk.toolCallsTitle')}
                  </Caption>
                  <ol className="rounded-sm bg-black/55 border border-black shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)] font-mono text-sm divide-y divide-machine-3">
                    {toolCalls.map((tc, idx) => (
                      <li key={idx} className="px-3 py-3">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <span className="text-steel tabular">{String(idx + 1).padStart(2, '0')}</span>
                          <span className="text-signal font-semibold">&gt; {tc.name}()</span>
                          <span className="text-steel break-all">{JSON.stringify(tc.args)}</span>
                        </div>
                        <pre className="mt-2 overflow-x-auto text-[0.8rem] leading-snug text-[#9fe0a8] pl-6 border-l-2 border-machine-3">
                          {JSON.stringify(tc.result, null, 2)}
                        </pre>
                      </li>
                    ))}
                  </ol>
                </Machine>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
