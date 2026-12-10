import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON } from '../api'
import { formatRupees } from '../utils/money'
import type { CinnamonPayrollResponse } from '../types/business'
import { Icon } from './kit/icons'
import { ActionButton, CropSwitch, Page, PhotoBanner, RupeeReadout, Tag, UnitReadout } from './kit/parts'
import { PHOTOS } from './kit/photos'
import { PageRunCard } from './PageRunCard'
import type { PageRun } from '../utils/audit'

type PayModel = 'piece_rate' | 'share'

/** First letters of a peeler's name for the round avatar. */
function initials(name: string | null, fallback: string | null): string {
  const source = (name ?? '').trim()
  if (!source) return (fallback ?? '?').slice(0, 2).toUpperCase()
  const parts = source.split(/[\s.]+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)
  return letters.toUpperCase()
}

interface CinnamonViewProps {
  /** Payroll worked out from a reviewed checkroll photo; shown instead of the demo land. */
  photoPayroll?: CinnamonPayrollResponse | null
  /** The checkroll page the photo payroll came from. */
  pageRun?: PageRun | null
  onShowDemo?: () => void
}

export function CinnamonView({ photoPayroll = null, pageRun = null, onShowDemo }: CinnamonViewProps) {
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

  const th = 'px-4 py-3 text-sm font-medium text-ink-3 whitespace-nowrap'

  return (
    <Page>
      <PhotoBanner photo="cinnamonSticks" eyebrow={t('nav.cinnamon')} title={t('cinnamon.title')} subtitle={t('cinnamon.subtitle')}>
        {photoPayroll && (
          <ActionButton tone="paper" icon="back" onClick={onShowDemo}>
            {t('cinnamon.showDemo')}
          </ActionButton>
        )}
      </PhotoBanner>

      {photoPayroll && pageRun && <PageRunCard run={pageRun} />}

      {!photoPayroll && (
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
        <p role="alert" className="rounded-2xl bg-alert-2 text-alert px-4 py-3 font-semibold flex items-center gap-2">
          <Icon name="warning" size={20} strokeWidth={2.4} />
          {error}
        </p>
      )}
      {!data && !error && (
        <p role="status" className="flex items-center gap-2 text-ink-2 font-medium">
          <Icon name="wait" size={20} className="animate-spin" />
          {t('seeya.loading')}
        </p>
      )}

      {data && (
        <>
          <section aria-label={t('cinnamon.title')} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-5">
              <RupeeReadout size="xl" cents={data.total_net_cents} label={t('cinnamon.net')} />
            </div>
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1 grid gap-3 content-start">
                <UnitReadout label={t('cinnamon.totalKg')} value={String(data.total_kg)} unit="kg" />
                <div className="rounded-2xl bg-card border border-rule px-4 py-3 shadow-[var(--shadow-hard-sm)]">
                  <span className="block text-[0.82rem] font-medium text-ink-3">{t('cinnamon.gross')}</span>
                  <p className="scale-digits text-xl sm:text-2xl text-ink leading-tight whitespace-nowrap mt-0.5">
                    {formatRupees(data.total_gross_cents)}
                  </p>
                </div>
              </div>
              <div className="relative hidden sm:block sm:col-span-2 min-h-40 rounded-3xl overflow-hidden shadow-[var(--shadow-hard-sm)]">
                <img src={PHOTOS.cinnamonBundle} alt="" className="absolute inset-0 w-full h-full object-cover" />
              </div>
            </div>
          </section>

          {data.needs_review_count > 0 && (
            <p role="alert" className="rounded-2xl bg-amber-2 text-amber px-4 py-3 font-semibold flex items-center gap-2">
              <Icon name="warning" size={20} strokeWidth={2.4} />
              {t('cinnamon.needsReview', { count: data.needs_review_count })}
            </p>
          )}

          <div className="overflow-x-auto rounded-3xl bg-card border border-rule shadow-[var(--shadow-hard-sm)]">
            <table className="w-full text-left border-collapse text-sm sm:text-base">
              <thead>
                <tr className="border-b border-rule">
                  <th scope="col" className={th}>
                    {t('cinnamon.peeler')}
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    {t('cinnamon.days')}
                  </th>
                  <th scope="col" className={th}>
                    {t('cinnamon.grades')}
                  </th>
                  <th scope="col" className={`${th} text-right hidden sm:table-cell`}>
                    {t('cinnamon.gross')}
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    {t('cinnamon.net')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rule">
                {data.payslips.map((p) => (
                  <tr
                    key={p.worker_no}
                    className={`align-middle transition-colors ${
                      p.unpriced_grades.length > 0 ? 'bg-amber-2/60' : 'hover:bg-paper'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="w-10 h-10 shrink-0 grid place-items-center rounded-full bg-cinnamon-2 text-cinnamon font-bold text-sm"
                        >
                          {initials(p.worker_name, p.worker_no)}
                        </span>
                        <div className="min-w-0">
                          <span className="block font-semibold text-ink whitespace-nowrap">{p.worker_name}</span>
                          <span className="block text-sm text-ink-3 tabular">{p.worker_no}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular text-ink-2">{p.days_present}</td>
                    <td className="px-4 py-3">
                      <span className="flex flex-wrap gap-1.5 min-w-40">
                        {p.grade_lines.map((g) => (
                          <Tag key={g.grade} tone="cinnamon">
                            <span className="whitespace-nowrap">
                              {g.grade} <span className="tabular font-bold">{g.kg} kg</span>
                            </span>
                          </Tag>
                        ))}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right tabular font-semibold text-ink-2 whitespace-nowrap hidden sm:table-cell">
                      {formatRupees(p.gross)}
                    </td>
                    <td className="px-4 py-3 text-right tabular font-bold text-ink text-base sm:text-lg whitespace-nowrap">
                      {formatRupees(p.net)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </Page>
  )
}
