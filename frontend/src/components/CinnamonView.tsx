import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJSON } from '../api'
import { formatRupees } from '../utils/money'
import type { CinnamonPayrollResponse } from '../types/business'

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
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-8 space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">🌿 {t('cinnamon.title')}</h1>
        <p className="text-slate-400 mt-1">{t('cinnamon.subtitle')}</p>
      </header>

      {photoPayroll ? (
        <button
          type="button"
          onClick={onShowDemo}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-800 text-slate-200 hover:bg-slate-700"
        >
          {t('cinnamon.showDemo')}
        </button>
      ) : (
        <div role="radiogroup" className="inline-flex rounded-xl bg-slate-900 p-1 border border-emerald-900/60">
          {(['piece_rate', 'share'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={model === m}
              onClick={() => setModel(m)}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                model === m ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {m === 'piece_rate' ? t('cinnamon.pieceRate') : t('cinnamon.share')}
            </button>
          ))}
        </div>
      )}

      {error && !data && <p className="text-rose-300">{error}</p>}
      {!data && !error && <p className="text-slate-400">{t('seeya.loading')}</p>}

      {data && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-900/70 border border-emerald-900/50 p-4">
              <p className="text-xs text-slate-400">{t('cinnamon.totalKg')}</p>
              <p className="font-mono text-xl text-white">{data.total_kg} kg</p>
            </div>
            <div className="rounded-xl bg-slate-900/70 border border-emerald-900/50 p-4">
              <p className="text-xs text-slate-400">{t('cinnamon.gross')}</p>
              <p className="font-mono text-xl text-emerald-300">{formatRupees(data.total_gross_cents)}</p>
            </div>
            <div className="rounded-xl bg-slate-900/70 border border-emerald-900/50 p-4">
              <p className="text-xs text-slate-400">{t('cinnamon.net')}</p>
              <p className="font-mono text-xl text-white">{formatRupees(data.total_net_cents)}</p>
            </div>
          </div>

          {data.needs_review_count > 0 && (
            <p className="text-amber-300">⚠️ {t('cinnamon.needsReview', { count: data.needs_review_count })}</p>
          )}

          <div className="overflow-x-auto rounded-2xl border border-emerald-900/50">
            <table className="w-full text-sm">
              <thead className="bg-slate-900 text-slate-400">
                <tr>
                  <th className="text-left p-3">{t('cinnamon.peeler')}</th>
                  <th className="text-right p-3">{t('cinnamon.days')}</th>
                  <th className="text-left p-3">{t('cinnamon.grades')}</th>
                  <th className="text-right p-3">{t('cinnamon.gross')}</th>
                  <th className="text-right p-3">{t('cinnamon.net')}</th>
                </tr>
              </thead>
              <tbody>
                {data.payslips.map((p) => (
                  <tr key={p.worker_no} className="border-t border-slate-800 align-top">
                    <td className="p-3">
                      <span className="text-slate-100">{p.worker_name}</span>
                      <span className="block text-xs text-slate-500">{p.worker_no}</span>
                    </td>
                    <td className="p-3 text-right font-mono">{p.days_present}</td>
                    <td className="p-3 text-slate-300">
                      {p.grade_lines.map((g) => (
                        <span key={g.grade} className="inline-block mr-2 whitespace-nowrap">
                          {g.grade}: {g.kg} kg
                        </span>
                      ))}
                    </td>
                    <td className="p-3 text-right font-mono">{formatRupees(p.gross)}</td>
                    <td className="p-3 text-right font-mono text-emerald-300">{formatRupees(p.net)}</td>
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
