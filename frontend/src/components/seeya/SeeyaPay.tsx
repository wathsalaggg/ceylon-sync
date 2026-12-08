import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON } from '../../api'
import { useAutoSay } from '../../hooks/useLang'
import { formatRupees, spokenRupees } from '../../utils/money'
import type { PayrollSummaryResponse } from '../../types'
import type { CinnamonPayrollResponse } from '../../types/business'
import { ScreenHeader, Shell, SpeakButton } from './ui'

export type Crop = 'tea' | 'cinnamon'

/** Payroll handed over from the photo screen. Without it, the demo month is shown. */
export interface SeeyaPayroll {
  crop: Crop
  tea?: PayrollSummaryResponse
  cinnamon?: CinnamonPayrollResponse
}

interface Line {
  id: string
  name: string
  net: number
  review: boolean
}

function toLines(p: SeeyaPayroll): { lines: Line[]; total: number } {
  if (p.crop === 'tea' && p.tea) {
    return {
      lines: p.tea.payslips.map((s) => ({
        id: s.worker_no ?? '',
        name: s.worker_name ?? s.worker_no ?? '',
        net: s.net,
        review: false,
      })),
      total: p.tea.total_net_cents,
    }
  }
  if (p.cinnamon) {
    return {
      lines: p.cinnamon.payslips.map((s) => ({
        id: s.worker_no ?? '',
        name: s.worker_name ?? s.worker_no ?? '',
        net: s.net,
        review: s.unpriced_grades.length > 0,
      })),
      total: p.cinnamon.total_net_cents,
    }
  }
  return { lines: [], total: 0 }
}

export function SeeyaPay({ onBack, fromPhoto }: { onBack: () => void; fromPhoto: SeeyaPayroll | null }) {
  const { t } = useTranslation()
  const [crop, setCrop] = useState<Crop>(fromPhoto?.crop ?? 'tea')
  const [demo, setDemo] = useState<SeeyaPayroll | null>(null)
  // Remember which crop failed, so switching crop shows "loading" again rather than an old error.
  const [failedCrop, setFailedCrop] = useState<string | null>(null)
  const failed = failedCrop === crop
  const usePhoto = fromPhoto !== null && fromPhoto.crop === crop

  useEffect(() => {
    if (usePhoto) return
    let cancelled = false
    const load =
      crop === 'tea'
        ? getJSON<PayrollSummaryResponse>('/api/demo/payroll').then((tea): SeeyaPayroll => ({ crop, tea }))
        : getJSON<CinnamonPayrollResponse>('/api/demo/cinnamon/payroll').then(
            (cinnamon): SeeyaPayroll => ({ crop, cinnamon }),
          )
    load
      .then((d) => !cancelled && setDemo(d))
      .catch(() => !cancelled && setFailedCrop(crop))
    return () => {
      cancelled = true
    }
  }, [crop, usePhoto])

  const payroll = usePhoto ? fromPhoto : demo?.crop === crop ? demo : null
  const { lines, total } = payroll ? toLines(payroll) : { lines: [], total: 0 }
  const word = t('seeya.rupees')
  const totalSay = payroll ? t('seeya.payTotal', { count: lines.length, amount: spokenRupees(total, word) }) : null
  useAutoSay(totalSay)

  return (
    <Shell>
      <ScreenHeader title={t('seeya.payTitle')} onBack={onBack} sayText={totalSay ?? t('seeya.loading')} />

      <div role="radiogroup" className="grid grid-cols-2 gap-3 mb-5">
        {(['tea', 'cinnamon'] as const).map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={crop === c}
            onClick={() => setCrop(c)}
            className={`min-h-16 rounded-2xl text-2xl font-bold ${
              crop === c ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-200'
            }`}
          >
            {c === 'tea' ? '🍃' : '🌿'} {t(`crop.${c}`)}
          </button>
        ))}
      </div>

      {failed && !payroll && <p className="text-rose-300 text-2xl">{t('seeya.error')}</p>}
      {!payroll && !failed && <p className="text-slate-300 text-2xl">{t('seeya.loading')}</p>}

      {payroll && (
        <>
          <div className="rounded-3xl bg-amber-400 text-slate-950 p-5 mb-5">
            <p className="text-xl">
              {t('seeya.netPay')} · {lines.length} {t('seeya.workers')}
            </p>
            <p className="text-4xl font-bold font-mono">{formatRupees(total)}</p>
          </div>
          <ul className="space-y-3">
            {lines.map((line) => (
              <li key={line.id} className="rounded-3xl bg-slate-800 p-4 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-2xl font-semibold truncate">{line.name}</p>
                  <p className="text-3xl font-bold font-mono text-emerald-300">{formatRupees(line.net)}</p>
                  {line.review && <p className="text-xl text-amber-300">⚠️ {t('seeya.needCheck', { count: 1 })}</p>}
                </div>
                <SpeakButton text={t('seeya.payLine', { name: line.name, amount: spokenRupees(line.net, word) })} />
              </li>
            ))}
          </ul>
          {!usePhoto && <p className="text-xl text-slate-400 text-center mt-5">{t('seeya.demoNote')}</p>}
        </>
      )}
    </Shell>
  )
}
