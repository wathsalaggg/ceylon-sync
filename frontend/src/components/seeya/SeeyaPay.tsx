import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON } from '../../api'
import { useAutoSay } from '../../hooks/useLang'
import { setMascotMood } from '../../hooks/useMascot'
import { formatRupees, spokenRupees } from '../../utils/money'
import type { PayrollSummaryResponse } from '../../types'
import type { CinnamonPayrollResponse } from '../../types/business'
import { Icon } from '../kit/icons'
import { CropSwitch, RupeeReadout, Tag } from '../kit/parts'
import { ScreenHeader, Shell, SpeakButton, StatusLine } from './ui'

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
  useEffect(() => {
    if (payroll) setMascotMood('cheer', 2600)
  }, [payroll])
  const { lines, total } = payroll ? toLines(payroll) : { lines: [], total: 0 }
  const word = t('seeya.rupees')
  const totalSay = payroll ? t('seeya.payTotal', { count: lines.length, amount: spokenRupees(total, word) }) : null
  useAutoSay(totalSay)

  return (
    <Shell>
      <ScreenHeader title={t('seeya.payTitle')} onBack={onBack} sayText={totalSay ?? t('seeya.loading')} />

      <div className="mb-5">
        <CropSwitch
          big
          label={t('crop.choose')}
          value={crop}
          onChange={setCrop}
          options={[
            { value: 'tea', label: t('crop.tea'), icon: 'tea', tone: 'tea' },
            { value: 'cinnamon', label: t('crop.cinnamon'), icon: 'cinnamon', tone: 'cinnamon' },
          ]}
        />
      </div>

      {failed && !payroll && <StatusLine kind="error">{t('seeya.error')}</StatusLine>}
      {!payroll && !failed && <StatusLine kind="loading">{t('seeya.loading')}</StatusLine>}

      {payroll && (
        <>
          <div className="mb-6">
            <RupeeReadout
              size="xl"
              cents={total}
              label={t('seeya.netPay')}
              note={
                <span className="flex items-center gap-2">
                  <Icon name="users" size={22} />
                  {lines.length} {t('seeya.workers')}
                </span>
              }
            />
          </div>
          <ol className="space-y-3">
            {lines.map((line) => (
              <li
                key={line.id}
                className={`flex items-center gap-3 p-4 rounded-3xl border shadow-[var(--shadow-hard-sm)] ${
                  line.review ? 'bg-amber-2/60 border-amber/40' : 'bg-card border-rule'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-14 h-14 shrink-0 grid place-items-center rounded-full bg-tea-2 text-tea text-2xl font-bold"
                >
                  {line.name.trim().charAt(0).toUpperCase() || '?'}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-2xl font-semibold text-ink leading-tight">{line.name}</p>
                  <p className="scale-digits text-[1.7rem] font-bold text-tea tabular leading-tight mt-0.5 whitespace-nowrap">
                    {formatRupees(line.net)}
                  </p>
                  {line.review && (
                    <span className="mt-1.5 inline-block">
                      <Tag tone="alert" icon="warning">
                        {t('seeya.needCheck', { count: 1 })}
                      </Tag>
                    </span>
                  )}
                </div>
                <SpeakButton text={t('seeya.payLine', { name: line.name, amount: spokenRupees(line.net, word) })} />
              </li>
            ))}
          </ol>
          {!usePhoto && (
            <p className="mt-5 text-center">
              <Tag tone="ink">{t('seeya.demoNote')}</Tag>
            </p>
          )}
        </>
      )}
    </Shell>
  )
}
