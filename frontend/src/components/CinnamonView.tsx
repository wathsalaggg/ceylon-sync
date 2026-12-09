import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON } from '../api'
import { formatRupees } from '../utils/money'
import type { CinnamonPayrollResponse } from '../types/business'
import { Icon } from './kit/icons'
import { ActionButton, Caption, CropSwitch, HazardBar, IconPlate, RupeeReadout, Stencil, Tag, UnitReadout } from './kit/parts'

type PayModel = 'piece_rate' | 'share'

interface CinnamonViewProps {
  /** Payroll worked out from a reviewed checkroll photo; shown instead of the demo land. */
  photoPayroll?: CinnamonPayrollResponse | null
  onShowDemo?: () => void
}

export function CinnamonView({ photoPayroll = null, onShowDemo }: CinnamonViewProps) {
  const { t } = useTranslation()
  const [model, setModel] = useState<PayModel>('piece_rate')
  const [demoData, setDemoData] = useState<CinnamonPayrollResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getJSON<CinnamonPayrollResponse>(`/api/demo/cinnamon/payroll?pay_model=${model}`)
      .then((r) => {
        if (!cancelled) {
          setDemoData(r)
          setError(null)
        }
      })
      .catch(() => {
        if (!cancelled) setError(t('seeya.error'))
      })
    return () => {
      cancelled = true
    }
  }, [model, t])

  const data = photoPayroll ?? demoData

  return (
    <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
      <header className="flex items-start gap-4">
        <IconPlate name="cinnamon" tone="cinnamon" />
        <div>
          <Stencil className="text-cinnamon">{t('nav.cinnamon')}</Stencil>
          <h1 className="mt-2 font-display font-extrabold uppercase text-4xl sm:text-5xl leading-none text-ink">
            {t('cinnamon.title')}
          </h1>
          <p className="mt-2 text-ink-2 text-base sm:text-lg max-w-2xl">{t('cinnamon.subtitle')}</p>
        </div>
      </header>

      {photoPayroll ? (
        <ActionButton tone="paper" icon="back" onClick={onShowDemo}>
          {t('cinnamon.showDemo')}
        </ActionButton>
      ) : (
        <div className="max-w-xl">
          <CropSwitch
            label={t('cinnamon.title')}
            value={model}
            onChange={setModel}
            options={[
              { value: 'piece_rate', label: t('cinnamon.pieceRate'), icon: 'scale', tone: 'cinnamon' },
              { value: 'share', label: t('cinnamon.share'), icon: 'coins', tone: 'cinnamon' },
            ]}
          />
        </div>
      )}

      {error && !data && (
        <div role="alert" className="border-2 border-ink rounded-md overflow-hidden shadow-[var(--shadow-hard-sm)]">
          <HazardBar />
          <p className="bg-alert-2 text-alert px-4 py-3 font-semibold flex items-center gap-2">
            <Icon name="warning" size={20} strokeWidth={2.4} />
            {error}
          </p>
        </div>
      )}
      {!data && !error && (
        <p role="status" className="flex items-center gap-2 text-ink-2">
          <Icon name="wait" size={20} className="animate-spin" />
          <Caption>{t('seeya.loading')}</Caption>
        </p>
      )}

      {data && (
        <>
          <section aria-label={t('cinnamon.title')} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5">
              <RupeeReadout size="xl" cents={data.total_net_cents} label={t('cinnamon.net')} />
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start">
              <UnitReadout label={t('cinnamon.totalKg')} value={String(data.total_kg)} unit="kg" />
              <RupeeReadout size="md" cents={data.total_gross_cents} label={t('cinnamon.gross')} />
            </div>
          </section>

          {data.needs_review_count > 0 && (
            <div role="alert" className="border-2 border-ink rounded-md overflow-hidden shadow-[var(--shadow-hard-sm)]">
              <HazardBar />
              <p className="bg-alert-2 text-alert px-4 py-3 font-semibold flex items-center gap-2">
                <Icon name="warning" size={20} strokeWidth={2.4} />
                {t('cinnamon.needsReview', { count: data.needs_review_count })}
              </p>
            </div>
          )}

          <div className="overflow-x-auto border-2 border-ink rounded-md bg-[#f9f5ec] shadow-[var(--shadow-hard)]">
            <table className="w-full text-left border-collapse text-sm sm:text-base">
              <thead>
                <tr className="bg-cinnamon-2 border-b-2 border-ink text-ink">
                  <th scope="col" className="w-11 min-w-11 px-2 border-r-[1.5px] border-margin" />
                  <th scope="col" className="text-left px-3 py-2.5">
                    <Caption>{t('cinnamon.peeler')}</Caption>
                  </th>
                  <th scope="col" className="text-right px-3 py-2.5">
                    <Caption>{t('cinnamon.days')}</Caption>
                  </th>
                  <th scope="col" className="text-left px-3 py-2.5">
                    <Caption>{t('cinnamon.grades')}</Caption>
                  </th>
                  <th scope="col" className="text-right px-3 py-2.5">
                    <Caption>{t('cinnamon.gross')}</Caption>
                  </th>
                  <th scope="col" className="text-right px-3 py-2.5">
                    <Caption>{t('cinnamon.net')}</Caption>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.payslips.map((p, idx) => (
                  <tr key={p.worker_no} className={`align-top hover:bg-paper-2/60 ${idx > 0 ? 'border-t border-rule' : ''}`}>
                    <td className="w-11 min-w-11 px-2 border-r-[1.5px] border-margin text-center font-mono text-ink-3 tabular py-3">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="px-3 py-3">
                      <span className="font-semibold text-ink text-base sm:text-lg whitespace-nowrap">{p.worker_name}</span>
                      <span className="block font-mono text-sm text-ink-3">{p.worker_no}</span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular text-ink-2">{p.days_present}</td>
                    <td className="px-3 py-3">
                      <span className="flex flex-wrap gap-1.5">
                        {p.grade_lines.map((g) => (
                          <Tag key={g.grade} tone="cinnamon">
                            <span className="whitespace-nowrap">
                              {g.grade}: <span className="font-mono tabular normal-case">{g.kg} kg</span>
                            </span>
                          </Tag>
                        ))}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular font-semibold text-ink whitespace-nowrap">
                      {formatRupees(p.gross)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular font-bold text-cinnamon bg-cinnamon-2/60 whitespace-nowrap">
                      {formatRupees(p.net)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
