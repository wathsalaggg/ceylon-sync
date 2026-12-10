import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON, postJSON } from '../../api'
import { useAutoSay } from '../../hooks/useLang'
import { useMascotWhile, type MascotMood } from '../../hooks/useMascot'
import type { ExtractedRow, ExtractionResponse, PayrollSummaryResponse } from '../../types'
import type { CinnamonPayrollResponse } from '../../types/business'
import type { Crop, SeeyaPayroll } from './SeeyaPay'
import { Icon } from '../kit/icons'
import { Machine, Tag } from '../kit/parts'
import { PHOTOS } from '../kit/photos'
import { BigButton, ScreenHeader, Shell, SpeakButton, StatusLine } from './ui'

type Step = 'crop' | 'camera' | 'reading' | 'review' | 'fix' | 'done' | 'error'

const GRADES = ['Alba', 'C5', 'C4', 'M5', 'M4', 'H1', 'H2'] as const

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'] as const

function rowName(row: ExtractedRow): string {
  return row.name?.trim() || row.worker_no
}

export function SeeyaPhoto({ onBack, onPayroll }: { onBack: () => void; onPayroll: (p: SeeyaPayroll) => void }) {
  const { t } = useTranslation()
  const [step, setStep] = useState<Step>('crop')
  const [crop, setCrop] = useState<Crop>('tea')
  const [rows, setRows] = useState<ExtractedRow[]>([])
  const [queue, setQueue] = useState<number[]>([])
  const [pos, setPos] = useState(0)
  const [typed, setTyped] = useState('')
  const [grade, setGrade] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement | null>(null)

  const current = step === 'review' || step === 'fix' ? rows[queue[pos]] : undefined
  const rowSay = current
    ? `${current.present ? t('seeya.rowSay', { name: rowName(current), kg: current.kg ?? '?' }) : t('seeya.rowAbsent', { name: rowName(current) })}${
        current.grade ? ` ${t('seeya.rowGrade', { grade: current.grade })}` : ''
      }`
    : ''
  const flaggedCount = queue.length
  // A present row with no kg (or a cinnamon row with no grade) can't be confirmed as-is:
  // the wage engine would pay a full day for it. Send ✓ to the number pad instead.
  const missingValue = !!current && current.present && (current.kg == null || (crop === 'cinnamon' && !current.grade))
  const typedKg = typed ? Number.parseFloat(typed) : null
  const readSay = `${t('seeya.readDone', { count: rows.length })} ${
    flaggedCount ? t('seeya.needCheck', { count: flaggedCount }) : t('seeya.allGood')
  }`

  const say: Record<Step, string> = {
    crop: t('crop.choose'),
    camera: t('seeya.photoTitle'),
    reading: t('seeya.reading'),
    review: rowSay,
    fix: t('seeya.whatKg'),
    done: flaggedCount ? t('seeya.checkDone') : readSay,
    error: t('seeya.error'),
  }
  useAutoSay(say[step])
  const mood: Record<Step, MascotMood> = {
    crop: 'idle', camera: 'idle', reading: 'think', review: 'idle', fix: 'idle', done: 'cheer', error: 'worried',
  }
  useMascotWhile(mood[step])

  const read = async (file: File) => {
    setStep('reading')
    const form = new FormData()
    form.append('file', file)
    try {
      const response = await fetch(`/api/extract?crop=${crop}`, { method: 'POST', body: form })
      if (!response.ok) throw new Error('extract failed')
      const data = (await response.json()) as ExtractionResponse
      const flagged = data.rows.flatMap((r, i) => (r.needs_review ? [i] : []))
      setRows(data.rows)
      setQueue(flagged)
      setPos(0)
      setStep(flagged.length ? 'review' : 'done')
    } catch {
      setStep('error')
    }
  }

  const next = () => {
    if (pos + 1 < queue.length) {
      setPos(pos + 1)
      setStep('review')
    } else {
      setStep('done')
    }
  }

  const update = (patch: Partial<ExtractedRow>) => {
    const index = queue[pos]
    setRows((old) => old.map((r, i) => (i === index ? { ...r, ...patch, needs_review: false, is_resolved: true } : r)))
    next()
  }

  const press = (key: (typeof KEYS)[number]) => {
    if (key === '⌫') return setTyped((v) => v.slice(0, -1))
    if (key === '.' && typed.includes('.')) return
    if (typed.length >= 5) return
    setTyped((v) => v + key)
  }

  const saveTyped = () => {
    const kg = typed ? Number.parseFloat(typed) : current?.kg
    if (kg == null || !Number.isFinite(kg)) return
    if (crop === 'cinnamon' && !grade) return
    setTyped('')
    update(crop === 'cinnamon' ? { kg, grade, present: true } : { kg, present: true })
  }

  const makePayroll = async () => {
    setBusy(true)
    try {
      if (crop === 'tea') {
        const tea = await postJSON<PayrollSummaryResponse>('/api/payroll', {
          rows: rows.map((r) => ({
            worker_no: r.worker_no,
            name: rowName(r),
            date: r.date,
            kg: r.kg,
            present: r.present,
            confidence: r.confidence,
            raw_text: r.raw_text,
          })),
        })
        onPayroll({ crop, tea })
      } else {
        const land = await getJSON<CinnamonPayrollResponse>('/api/demo/cinnamon/payroll')
        const byWorker = new Map<string, { worker_no: string; name: string; entries: object[] }>()
        for (const r of rows) {
          const peeler = byWorker.get(r.worker_no) ?? { worker_no: r.worker_no, name: rowName(r), entries: [] }
          peeler.entries.push({ date: r.date, present: r.present, grade: r.grade ?? null, kg: r.kg })
          byWorker.set(r.worker_no, peeler)
        }
        const cinnamon = await postJSON<CinnamonPayrollResponse>('/api/cinnamon/payroll', {
          peelers: [...byWorker.values()],
          rules: land.rules,
        })
        onPayroll({ crop, cinnamon })
      }
    } catch {
      setStep('error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Shell>
      <ScreenHeader title={t('seeya.photo')} onBack={onBack} sayText={say[step]} />

      {step === 'crop' && (
        <div className="space-y-4">
          {/* Small photo accent: fresh tea buds, so the screen says "picture" before any reading. */}
          <div className="relative h-36 rounded-[1.75rem] overflow-hidden shadow-[var(--shadow-hard-sm)]" aria-hidden="true">
            <img src={PHOTOS.teaBuds} alt="" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[rgb(8_24_16/0.6)] to-transparent" />
            <span className="absolute left-4 bottom-4 w-14 h-14 grid place-items-center rounded-2xl bg-signal text-machine">
              <Icon name="camera" size={30} strokeWidth={2.2} />
            </span>
          </div>
          <p className="text-[1.75rem] font-bold tracking-tight leading-tight pt-1">{t('crop.choose')}</p>
          {(['tea', 'cinnamon'] as const).map((c) => (
            <BigButton
              key={c}
              icon={c}
              label={t(`crop.${c}`)}
              tone={c === 'tea' ? 'tea' : 'cinnamon'}
              onClick={() => {
                setCrop(c)
                setStep('camera')
              }}
            />
          ))}
        </div>
      )}

      {(step === 'camera' || step === 'reading') && (
        <div className="space-y-5">
          <p className="text-[1.75rem] font-bold tracking-tight leading-tight" aria-live="polite">
            {step === 'camera' ? t('seeya.photoTitle') : t('seeya.reading')}
          </p>
          {/* Viewfinder: deep green card with soft lime corner marks. */}
          <div className="machine relative rounded-[2rem] h-64 overflow-hidden shadow-[var(--shadow-hard)]">
            {[
              'left-5 top-5 border-l-4 border-t-4 rounded-tl-2xl',
              'right-5 top-5 border-r-4 border-t-4 rounded-tr-2xl',
              'left-5 bottom-5 border-l-4 border-b-4 rounded-bl-2xl',
              'right-5 bottom-5 border-r-4 border-b-4 rounded-br-2xl',
            ].map((c) => (
              <span key={c} aria-hidden="true" className={`absolute w-10 h-10 border-signal ${c}`} />
            ))}
            <div className="absolute inset-0 grid place-items-center">
              <span className="w-28 h-28 grid place-items-center rounded-full bg-white/10 text-white/85">
                <Icon name="book" size={64} strokeWidth={1.6} />
              </span>
            </div>
            {step === 'reading' && (
              <div
                aria-hidden="true"
                className="scan-line absolute left-6 right-6 h-1 rounded-full bg-signal shadow-[0_0_20px_5px_rgb(190_230_80/0.55)]"
              />
            )}
            <span className="absolute left-1/2 -translate-x-1/2 bottom-6">
              <Tag tone={crop === 'tea' ? 'tea' : 'cinnamon'} icon={crop}>
                {t(`crop.${crop}`)}
              </Tag>
            </span>
          </div>
          {step === 'camera' && (
            <>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (file) void read(file)
                }}
              />
              <BigButton icon="camera" label={t('seeya.takePhoto')} tone="signal" onClick={() => fileRef.current?.click()} />
            </>
          )}
        </div>
      )}

      {step === 'review' && current && (
        <div className="space-y-5">
          {/* Progress through the rows that need a check. */}
          <div className="flex items-center gap-3">
            <div className="flex-1 flex gap-1.5" aria-hidden="true">
              {queue.map((_, i) => (
                <span
                  key={i}
                  className={`h-3 flex-1 rounded-full ${i < pos ? 'bg-tea' : i === pos ? 'bg-signal' : 'bg-paper-3'}`}
                />
              ))}
            </div>
            <span className="text-xl font-bold tabular text-ink-2">{t('seeya.rowOf', { n: pos + 1, total: flaggedCount })}</span>
          </div>

          <div className="bg-card border border-rule rounded-3xl shadow-[var(--shadow-hard-sm)] p-5">
            <div className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="w-14 h-14 shrink-0 grid place-items-center rounded-full bg-tea-2 text-tea text-2xl font-bold"
              >
                {rowName(current).trim().charAt(0).toUpperCase() || '?'}
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[2rem] font-bold tracking-tight leading-tight text-ink">{rowName(current)}</p>
                <p className="text-lg font-medium text-ink-3 tabular">{current.worker_no}</p>
              </div>
            </div>
            {current.raw_text && (
              <p className="mt-3 rounded-2xl bg-paper px-4 py-3 text-xl text-ink-2 italic">
                <Icon name="note" size={18} className="inline -mt-1 mr-1.5 text-ink-3 not-italic" />“{current.raw_text}”
              </p>
            )}
            {current.has_correction && (
              <div className="mt-3">
                <Tag tone="alert" icon="warning">
                  {t('review.table.correction')}
                </Tag>
              </div>
            )}
          </div>

          <Machine className="px-5 py-6 text-center">
            {current.present ? (
              <p className="scale-digits text-6xl font-bold text-signal">
                {current.kg ?? '– – .–'}
                <span className="text-2xl font-semibold text-steel ml-2">kg</span>
              </p>
            ) : (
              <p className="text-5xl font-bold text-[#ffb3a9] flex items-center justify-center gap-3">
                <Icon name="absent" size={44} />
                {t('seeya.absent')}
              </p>
            )}
            {current.grade && <p className="mt-2 text-2xl font-semibold text-white/90">{t('seeya.rowGrade', { grade: current.grade })}</p>}
          </Machine>

          <div className="flex items-center gap-3">
            <p className="flex-1 text-[2rem] font-bold tracking-tight leading-tight">{t('seeya.isThisRight')}</p>
            <SpeakButton text={rowSay} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => {
                if (missingValue) {
                  setTyped('')
                  setGrade(current.grade ?? null)
                  setStep('fix')
                } else {
                  update({})
                }
              }}
              className="press min-h-36 rounded-[2rem] bg-tea text-white shadow-[var(--shadow-hard)] flex flex-col items-center justify-center gap-2"
              aria-label={t('seeya.yes')}
            >
              <span className="w-16 h-16 grid place-items-center rounded-full bg-white/20">
                <Icon name="check" size={44} strokeWidth={3} />
              </span>
              <span className="text-2xl font-bold">{t('seeya.yes')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTyped('')
                setGrade(current.grade ?? null)
                setStep('fix')
              }}
              className="press min-h-36 rounded-[2rem] bg-alert-2 text-alert border border-alert/25 shadow-[var(--shadow-hard)] flex flex-col items-center justify-center gap-2"
              aria-label={t('seeya.no')}
            >
              <span className="w-16 h-16 grid place-items-center rounded-full bg-alert text-white">
                <Icon name="cross" size={44} strokeWidth={3} />
              </span>
              <span className="text-2xl font-bold">{t('seeya.no')}</span>
            </button>
          </div>
        </div>
      )}

      {step === 'fix' && current && (
        <div className="space-y-4">
          <p className="text-[1.75rem] font-bold tracking-tight leading-tight">
            {rowName(current)} · {t('seeya.whatKg')}
          </p>
          <div className="rounded-3xl bg-tea-2 border border-tea/20 px-6 py-5 text-right">
            <span className="scale-digits text-6xl font-bold text-tea">{typed || current.kg || '0'}</span>
            <span className="text-2xl font-semibold text-tea/70 ml-2">kg</span>
          </div>
          {crop === 'cinnamon' && (
            <div role="radiogroup" className="grid grid-cols-4 gap-2">
              {GRADES.map((g) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={grade === g}
                  onClick={() => setGrade(g)}
                  className={`press min-h-14 rounded-2xl text-2xl font-bold transition-colors ${
                    grade === g
                      ? 'bg-cinnamon text-white shadow-[var(--shadow-hard-sm)]'
                      : 'bg-card border border-rule text-ink shadow-[var(--shadow-hard-sm)]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          )}
          <div className="grid grid-cols-3 gap-3">
            {KEYS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => press(k)}
                className={`press min-h-[4.5rem] rounded-2xl shadow-[var(--shadow-hard-sm)] text-4xl font-bold tabular grid place-items-center ${
                  k === '⌫' ? 'bg-paper-2 border border-rule text-ink-2' : 'bg-card border border-rule text-ink'
                }`}
                aria-label={k === '⌫' ? t('seeya.clear') : k}
              >
                {k === '⌫' ? <Icon name="back" size={32} strokeWidth={2.6} /> : k}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => update({ present: false, kg: null })}
              className="press min-h-16 rounded-full bg-card border border-rule text-ink shadow-[var(--shadow-hard-sm)] text-xl font-bold flex items-center justify-center gap-2 px-4"
            >
              <Icon name="absent" size={26} />
              {t('seeya.markAbsent')}
            </button>
            <button
              type="button"
              onClick={saveTyped}
              disabled={
                (typedKg == null && current.kg == null) ||
                (typedKg != null && !Number.isFinite(typedKg)) ||
                (crop === 'cinnamon' && !grade)
              }
              className="press min-h-16 rounded-full bg-tea text-white shadow-[var(--shadow-hard-sm)] text-2xl font-bold flex items-center justify-center gap-2 px-4 disabled:opacity-40"
            >
              <Icon name="check" size={28} strokeWidth={3} />
              {t('seeya.save')}
            </button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="space-y-5">
          <div className="bg-card border border-rule rounded-3xl shadow-[var(--shadow-hard-sm)] px-5 py-8 flex flex-col items-center gap-4 text-center">
            <span className="w-24 h-24 grid place-items-center rounded-full bg-tea text-white ring-8 ring-tea-2" aria-hidden="true">
              <Icon name="check" size={52} strokeWidth={3} />
            </span>
            <p className="text-[1.75rem] font-bold tracking-tight leading-tight text-ink">
              {flaggedCount ? t('seeya.checkDone') : readSay}
            </p>
          </div>
          <BigButton icon="payslip" label={t('seeya.seePay')} tone="signal" onClick={() => void makePayroll()} disabled={busy} />
          <BigButton icon="camera" label={t('seeya.again')} tone="ink" onClick={() => setStep('camera')} />
        </div>
      )}

      {step === 'error' && (
        <div className="space-y-5">
          <StatusLine kind="error">{t('seeya.error')}</StatusLine>
          <BigButton icon="camera" label={t('seeya.again')} tone="tea" onClick={() => setStep('camera')} />
        </div>
      )}
    </Shell>
  )
}
