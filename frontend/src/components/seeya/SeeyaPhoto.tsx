import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON, postJSON } from '../../api'
import { useAutoSay } from '../../hooks/useLang'
import type { ExtractedRow, ExtractionResponse, PayrollSummaryResponse } from '../../types'
import type { CinnamonPayrollResponse } from '../../types/business'
import type { Crop, SeeyaPayroll } from './SeeyaPay'
import { BigButton, ScreenHeader, Shell, SpeakButton } from './ui'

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
          <p className="text-2xl font-semibold">{t('crop.choose')}</p>
          {(['tea', 'cinnamon'] as const).map((c) => (
            <BigButton
              key={c}
              icon={c === 'tea' ? '🍃' : '🌿'}
              label={t(`crop.${c}`)}
              tone={c === 'tea' ? 'emerald' : 'amber'}
              onClick={() => {
                setCrop(c)
                setStep('camera')
              }}
            />
          ))}
        </div>
      )}

      {step === 'camera' && (
        <div className="space-y-5 text-center">
          <p className="text-2xl font-semibold">{t('seeya.photoTitle')}</p>
          <p className="text-7xl" aria-hidden="true">
            📖
          </p>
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
          <BigButton icon="📷" label={t('seeya.takePhoto')} onClick={() => fileRef.current?.click()} />
        </div>
      )}

      {step === 'reading' && (
        <div className="text-center space-y-6 py-10" aria-live="polite">
          <p className="text-7xl animate-pulse" aria-hidden="true">
            📖
          </p>
          <p className="text-2xl">{t('seeya.reading')}</p>
        </div>
      )}

      {step === 'review' && current && (
        <div className="space-y-5">
          <p className="text-xl text-slate-300">
            {t('seeya.needCheck', { count: flaggedCount })} · {t('seeya.rowOf', { n: pos + 1, total: flaggedCount })}
          </p>
          <div className="rounded-3xl bg-slate-800 p-6 text-center">
            <p className="text-3xl font-bold">{rowName(current)}</p>
            <p className="text-lg text-slate-400">{current.worker_no}</p>
            <p className="text-6xl font-bold font-mono text-amber-300 my-4">
              {current.present ? `${current.kg ?? '?'} kg` : t('seeya.absent')}
            </p>
            {current.grade && <p className="text-2xl">{t('seeya.rowGrade', { grade: current.grade })}</p>}
            {current.raw_text && <p className="text-base text-slate-400 mt-2">“{current.raw_text}”</p>}
          </div>
          <div className="flex items-center gap-3">
            <p className="flex-1 text-3xl font-bold text-center">{t('seeya.isThisRight')}</p>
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
              className="min-h-28 rounded-3xl bg-emerald-600 text-6xl font-bold active:scale-95 transition"
              aria-label={t('seeya.yes')}
            >
              ✓<span className="block text-2xl">{t('seeya.yes')}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTyped('')
                setGrade(current.grade ?? null)
                setStep('fix')
              }}
              className="min-h-28 rounded-3xl bg-rose-600 text-6xl font-bold active:scale-95 transition"
              aria-label={t('seeya.no')}
            >
              ✗<span className="block text-2xl">{t('seeya.no')}</span>
            </button>
          </div>
        </div>
      )}

      {step === 'fix' && current && (
        <div className="space-y-4">
          <p className="text-2xl font-semibold">
            {rowName(current)} · {t('seeya.whatKg')}
          </p>
          <p className="rounded-3xl bg-slate-900 border-2 border-amber-400 min-h-20 text-5xl font-mono font-bold text-center py-3">
            {typed || current.kg || ' '} kg
          </p>
          {crop === 'cinnamon' && (
            <div role="radiogroup" className="grid grid-cols-4 gap-2">
              {GRADES.map((g) => (
                <button
                  key={g}
                  type="button"
                  role="radio"
                  aria-checked={grade === g}
                  onClick={() => setGrade(g)}
                  className={`min-h-14 rounded-2xl text-xl font-bold ${
                    grade === g ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'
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
                className="min-h-16 rounded-2xl bg-slate-700 text-4xl font-bold active:scale-95 transition"
                aria-label={k === '⌫' ? t('seeya.clear') : k}
              >
                {k}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => update({ present: false, kg: null })}
              className="min-h-16 rounded-2xl bg-slate-600 text-xl font-bold"
            >
              🚫 {t('seeya.markAbsent')}
            </button>
            <button
              type="button"
              onClick={saveTyped}
              disabled={
                (typedKg == null && current.kg == null) ||
                (typedKg != null && !Number.isFinite(typedKg)) ||
                (crop === 'cinnamon' && !grade)
              }
              className="min-h-16 rounded-2xl bg-emerald-600 text-2xl font-bold disabled:opacity-40"
            >
              ✓ {t('seeya.save')}
            </button>
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="space-y-5 text-center">
          <p className="text-7xl" aria-hidden="true">
            ✅
          </p>
          <p className="text-2xl font-semibold">{flaggedCount ? t('seeya.checkDone') : readSay}</p>
          <BigButton icon="💰" label={t('seeya.seePay')} tone="amber" onClick={() => void makePayroll()} disabled={busy} />
          <BigButton icon="📷" label={t('seeya.again')} tone="slate" onClick={() => setStep('camera')} />
        </div>
      )}

      {step === 'error' && (
        <div className="space-y-5 text-center">
          <p className="text-2xl text-rose-300">{t('seeya.error')}</p>
          <BigButton icon="📷" label={t('seeya.again')} onClick={() => setStep('camera')} />
        </div>
      )}
    </Shell>
  )
}
