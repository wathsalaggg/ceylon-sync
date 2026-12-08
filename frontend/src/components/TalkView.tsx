import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { AskVoiceResponse, ToolCallRecord } from '../types'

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
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t('talk.errorVoice')
      setErrorMessage(message)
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
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : t('talk.errorVoice')
      setErrorMessage(message)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 w-full flex-1 flex flex-col items-center">
      {/* Title */}
      <div className="text-center mb-8">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight flex items-center justify-center gap-3">
          <span>🗣️</span>
          <span>{t('talk.title')}</span>
        </h1>
        <p className="text-slate-300 mt-2 text-sm sm:text-base max-w-xl">
          {t('talk.subtitle')}
        </p>
      </div>

      {errorMessage && (
        <div className="w-full mb-6 p-4 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-sm text-center">
          {errorMessage}
        </div>
      )}

      {/* Main Microphone Button */}
      <div className="flex flex-col items-center justify-center my-6">
        <button
          type="button"
          onClick={isRecording ? stopRecording : startRecording}
          disabled={isProcessing}
          aria-label={isRecording ? t('talk.recording') : t('talk.recordButton')}
          className={`relative group w-32 h-32 sm:w-36 sm:h-36 rounded-full flex items-center justify-center cursor-pointer transition-all duration-300 shadow-2xl ${
            isRecording
              ? 'bg-rose-500 hover:bg-rose-600 animate-pulse ring-8 ring-rose-500/30'
              : 'bg-gradient-to-tr from-emerald-600 to-teal-500 hover:scale-105 ring-8 ring-emerald-500/20 shadow-emerald-500/20'
          }`}
        >
          <span className="text-4xl sm:text-5xl">{isRecording ? '⏹️' : '🎙️'}</span>
        </button>

        <span className="mt-4 text-sm sm:text-base font-semibold text-slate-200">
          {isProcessing
            ? t('talk.processing')
            : isRecording
            ? t('talk.recording')
            : t('talk.recordButton')}
        </span>
      </div>

      {/* Alternative Text Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void handleSendText(typedQuestion)
        }}
        className="w-full max-w-2xl flex items-center gap-2 mb-8 bg-slate-900/80 p-2 rounded-2xl border border-emerald-900/50 shadow-lg"
      >
        <input
          type="text"
          value={typedQuestion}
          onChange={(e) => setTypedQuestion(e.target.value)}
          placeholder={t('talk.typePrompt')}
          disabled={isProcessing}
          className="flex-1 bg-transparent px-3 py-2 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none"
        />
        <button
          type="submit"
          disabled={isProcessing || !typedQuestion.trim()}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white font-medium text-xs sm:text-sm transition-colors cursor-pointer"
        >
          {t('talk.send')}
        </button>
      </form>

      {/* Quick Sample Questions */}
      <div className="w-full max-w-2xl mb-8 text-center">
        <span className="text-xs text-slate-400 block mb-2 font-medium">
          {t('talk.sampleQuestionsTitle')}
        </span>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => void handleSendText(t('talk.sampleQ1'))}
            className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-emerald-300 border border-emerald-800/40 text-xs transition-colors cursor-pointer"
          >
            🍃 {t('talk.sampleQ1')}
          </button>
          <button
            type="button"
            onClick={() => void handleSendText(t('talk.sampleQ2'))}
            className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-emerald-300 border border-emerald-800/40 text-xs transition-colors cursor-pointer"
          >
            💰 {t('talk.sampleQ2')}
          </button>
          <button
            type="button"
            onClick={() => void handleSendText(t('talk.sampleQ3'))}
            className="px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-emerald-300 border border-emerald-800/40 text-xs transition-colors cursor-pointer"
          >
            📈 {t('talk.sampleQ3')}
          </button>
        </div>
      </div>

      {/* Answer & Transparency Display */}
      {answer && (
        <div className="w-full max-w-3xl space-y-6">
          {/* Transcript / User Question */}
          {transcript && (
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 text-xs sm:text-sm">
              <span className="text-slate-400 font-semibold block mb-1">
                🗣️ {t('talk.transcriptLabel')}:
              </span>
              <p className="text-slate-200 italic">"{transcript}"</p>
            </div>
          )}

          {/* Assistant Answer */}
          <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-950/40 to-slate-900/80 border border-emerald-600/40 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between gap-4 mb-3">
              <span className="font-bold text-emerald-400 text-sm sm:text-base flex items-center gap-2">
                <span>🤖</span>
                <span>{t('talk.answerLabel')}</span>
              </span>
              {audioB64 && (
                <button
                  type="button"
                  onClick={() => playAudioB64(audioB64)}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5 shadow cursor-pointer"
                >
                  <span>🔊</span>
                  <span>{t('talk.playAgain')}</span>
                </button>
              )}
            </div>
            <div className="text-slate-100 text-sm sm:text-base leading-relaxed whitespace-pre-line">
              {answer}
            </div>
          </div>

          {/* Tool Transparency Audit */}
          {toolCalls.length > 0 && (
            <div className="p-5 rounded-2xl bg-slate-900/70 border border-emerald-900/50 text-xs">
              <span className="font-bold text-emerald-300 block mb-3 text-sm flex items-center gap-2">
                <span>🔍</span>
                <span>{t('talk.toolCallsTitle')}</span>
              </span>
              <div className="space-y-3">
                {toolCalls.map((tc, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 font-mono"
                  >
                    <div className="flex items-center justify-between text-emerald-400 font-semibold mb-1">
                      <span>⚙️ {tc.name}()</span>
                      <span className="text-slate-400 text-[10px]">
                        {JSON.stringify(tc.args)}
                      </span>
                    </div>
                    <pre className="text-slate-300 overflow-x-auto text-[11px] p-2 bg-slate-900/80 rounded mt-1">
                      {JSON.stringify(tc.result, null, 2)}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
