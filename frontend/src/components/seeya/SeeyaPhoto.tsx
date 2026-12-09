import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON, postJSON } from '../../api'
import { useAutoSay } from '../../hooks/useLang'
import type { ExtractedRow, ExtractionResponse, PayrollSummaryResponse } from '../../types'
import type { CinnamonPayrollResponse } from '../../types/business'
import type { Crop, SeeyaPayroll } from './SeeyaPay'
import { Icon } from '../kit/icons'
import { Caption, Machine, Stencil, Tag } from '../kit/parts'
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
          <p className="font-display text-[1.75rem] font-bold leading-tight">{t('crop.choose')}</p>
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
          <p className="font-display text-[1.75rem] font-bold leading-tight" aria-live="polite">
            {step === 'camera' ? t('seeya.photoTitle') : t('seeya.reading')}
          </p>
          {/* Viewfinder over a ruled checkroll page. */}
          <div className="relative ledger-sheet border-2 border-ink rounded-md h-56 overflow-hidden shadow-[var(--shadow-hard)]">
            {['left-3 top-3 border-l-4 border-t-4', 'right-3 top-3 border-r-4 border-t-4', 'left-3 bottom-3 border-l-4 border-b-4', 'right-3 bottom-3 border-r-4 border-b-4'].map((c) => (
              <span key={c} aria-hidden="true" className={`absolute w-8 h-8 border-ink ${c}`} />
            ))}
            <div className="absolute inset-0 grid place-items-center text-ink-2">
              <Icon name="book" size={88} strokeWidth={1.6} />
            </div>
            {step === 'reading' && (
              <div aria-hidden="true" className="scan-line absolute left-0 right-0 h-1 bg-signal shadow-[0_0_18px_4px_rgba(244,180,0,0.6)]" />
            )}
            <span className="absolute left-14 bottom-3">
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
              <BigButton icon="camera" label={t('seeya.takePhoto')} tone="tea" onClick={() => fileRef.current?.click()} />
            </>
          )}
        </div>
      )}

      {step === 'review' && current && (
        <div className="space-y-5">
          {/* Row counter, like a machine tally. */}
          <div className="flex items-center gap-3">
            <div className="flex-1 flex gap-1" aria-hidden="true">
              {queue.map((_, i) => (
                <span key={i} className={`h-3 flex-1 rounded-[2px] border border-ink ${i < pos ? 'bg-tea' : i === pos ? 'bg-signal' : 'bg-paper-2'}`} />
              ))}
            </div>
            <span className="font-mono text-xl font-semibold tabular">{t('seeya.rowOf', { n: pos + 1, total: flaggedCount })}</span>
          </div>

          <div className="ledger-sheet border-2 border-ink rounded-md shadow-[var(--shadow-hard)] pl-14 pr-4 pt-3 pb-4">
            <div className="flex items-start justify-between gap-2">
              <p className="font-display text-[2rem] font-bold leading-tight">{rowName(current)}</p>
              <span className="font-mono text-xl text-ink-2 mt-1.5">{current.worker_no}</span>
            </div>
            {current.raw_text && (
              <p className="mt-1 text-xl text-ink-2 italic">
                <Icon name="note" size={18} className="inline -mt-1 mr-1.5 text-ink-3 not-italic" />“{current.raw_text}”
              </p>
            )}
            {current.has_correction && (
              <div className="mt-2">
                <Tag tone="alert" icon="warning">
                  {t('review.table.correction')}
                </Tag>
              </div>
            )}
          </div>

          <Machine className="px-5 py-5 text-center">
            {current.present ? (
              <p className="scale-digits text-6xl font-semibold text-signal">
                {current.kg ?? '– – .–'}
                <span className="text-2xl text-steel ml-2">kg</span>
              </p>
            ) : (
              <p className="font-display text-5xl font-bold uppercase text-[#ff9b8f] flex items-center justify-center gap-3">
                <Icon name="absent" size={44} />
                {t('seeya.absent')}
              </p>
            )}
            {current.grade && <p className="mt-2 font-display text-2xl text-paper">{t('seeya.rowGrade', { grade: current.grade })}</p>}
          </Machine>

          <div className="flex items-center gap-3">
            <p className="flex-1 font-display text-[2rem] font-bold">{t('seeya.isThisRight')}</p>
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
              className="press min-h-32 rounded-md border-2 border-ink bg-tea text-paper shadow-[var(--shadow-hard)] grid place-items-center"
              aria-label={t('seeya.yes')}
            >
              <span className="stamp rounded-md px-5 py-2 flex flex-col items-center -rotate-3">
                <Icon name="check" size={52} strokeWidth={3} />
                <span className="font-stencil text-2xl tracking-[0.12em]">{t('seeya.yes')}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTyped('')
                setGrade(current.grade ?? null)
                setStep('fix')
              }}
              className="press min-h-32 rounded-md border-2 border-ink bg-alert text-paper shadow-[var(--shadow-hard)] grid place-items-center"
              aria-label={t('seeya.no')}
            >
              <span className="stamp rounded-md px-5 py-2 flex flex-col items-center rotate-2">
                <Icon name="cross" size={52} strokeWidth={3} />
                <span className="font-stencil text-2xl tracking-[0.12em]">{t('seeya.no')}</span>
              </span>
            </button>
          </div>
        </div>
      )}

      {step === 'fix' && current && (
        <div className="space-y-4">
          <p className="font-display text-[1.75rem] font-bold leading-tight">
            {rowName(current)} · {t('seeya.whatKg')}
          </p>
          <Machine className="px-5 py-4">
            <div className="rounded-sm bg-black/55 border border-black px-4 py-2 shadow-[inset_0_2px_6px_rgba(0,0,0,0.6)] text-right">
              <span className="scale-digits text-6xl font-semibold text-signal">{typed || current.kg || '0'}</span>
              <span className="scale-digits text-2xl text-steel ml-2">kg</span>
            </div>
          </Machine>
          {crop === 'cinnamon' && (
            <div role="radiogroup" className="grid grid-cols-4 gap-2">
              {GRADES.map((g) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={grade === g}
                  onClick={() => setGrade(g)}
                  className={`min-h-14 rounded-md border-2 border-ink font-display text-2xl font-bold ${
                    grade === g ? 'bg-cinnamon text-paper shadow-[inset_0_3px_0_rgba(0,0,0,0.25)]' : 'bg-[#fbf8f1] text-ink shadow-[var(--shadow-hard-sm)]'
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
                className={`press min-h-16 rounded-md border-2 border-ink shadow-[var(--shadow-hard-sm)] font-mono text-4xl font-semibold grid place-items-center ${
                  k === '⌫' ? 'bg-paper-3 text-ink' : 'bg-[#fbf8f1] text-ink'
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
              className="press min-h-16 rounded-md border-2 border-ink bg-paper-2 text-ink shadow-[var(--shadow-hard-sm)] text-xl font-bold flex items-center justify-center gap-2"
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
              className="press min-h-16 rounded-md border-2 border-ink bg-tea text-paper shadow-[var(--shadow-hard-sm)] text-2xl font-bold flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Icon name="check" size={28} strokeWidth={3} />
              {t('seeya.save')}
            </button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="space-y-5">
          <div className="ledger-sheet border-2 border-ink rounded-md shadow-[var(--shadow-hard)] py-8 grid place-items-center">
            <span className="stamp rounded-md text-tea px-6 py-3 -rotate-6 flex items-center gap-3">
              <Icon name="check" size={48} strokeWidth={3} />
              <Stencil className="text-4xl">OK</Stencil>
            </span>
          </div>
          <p className="font-display text-[1.75rem] font-bold text-center leading-tight">
            {flaggedCount ? t('seeya.checkDone') : readSay}
          </p>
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
