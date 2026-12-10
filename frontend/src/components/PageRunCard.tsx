import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  buildAudit,
  downloadAuditCsv,
  formatDuration,
  readManualMinutes,
  runStats,
  writeManualMinutes,
} from '../utils/audit'
import type { PageRun } from '../utils/audit'
import { Icon } from './kit/icons'
import { ActionButton, IconPlate, Stencil } from './kit/parts'

/** Small stat tile: big number, short label. */
function Stat({ value, label, tone = 'ink' }: { value: string; label: string; tone?: 'ink' | 'tea' | 'amber' }) {
  const color = tone === 'tea' ? 'text-tea' : tone === 'amber' ? 'text-amber' : 'text-ink'
  return (
    <div className="rounded-2xl bg-paper border border-rule px-4 py-3">
      <p className={`scale-digits text-2xl leading-tight whitespace-nowrap ${color}`}>{value}</p>
      <span className="block text-[0.82rem] font-medium text-ink-3 mt-0.5">{label}</span>
    </div>
  )
}

/**
 * What just happened to one checkroll page: real timings from photo to payroll, how many rows a
 * person checked or changed, a comparison with the team's own by-hand timing, and the audit trail.
 */
export function PageRunCard({ run }: { run: PageRun }) {
  const { t } = useTranslation()
  const stats = runStats(run)
  const changes = buildAudit(run.aiRows, run.confirmedRows).flatMap((e) =>
    e.changes.map((c) => ({ ...c, worker_no: e.worker_no })),
  )
  const [manual, setManual] = useState<number | null>(() => readManualMinutes())
  const [draft, setDraft] = useState(manual ? String(manual) : '')

  const saveManual = () => {
    const minutes = Number(draft)
    const value = Number.isFinite(minutes) && minutes > 0 ? minutes : null
    writeManualMinutes(value)
    setManual(value)
  }

  // Only a real photo run is compared with the by-hand timing; the sample page has no photo to read.
  const manualSeconds = manual && run.source === 'photo' ? manual * 60 : null
  const savedSeconds = manualSeconds ? Math.max(0, manualSeconds - stats.totalSeconds) : null
  const timesFaster = manualSeconds ? manualSeconds / stats.totalSeconds : null

  return (
    <section
      aria-labelledby="page-run-title"
      className="rounded-3xl bg-card border border-rule p-5 sm:p-6 shadow-[var(--shadow-hard-sm)] space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <IconPlate name="wait" tone="tea" />
          <div>
            <Stencil>{run.source === 'photo' ? t('timer.fromPhoto') : t('timer.fromSample')}</Stencil>
            <h2 id="page-run-title" className="text-xl sm:text-2xl font-bold text-ink leading-tight">
              {t('timer.title', { time: formatDuration(stats.totalSeconds) })}
            </h2>
          </div>
        </div>
        <ActionButton tone="paper" icon="ledger" onClick={() => downloadAuditCsv(run)}>
          <span>{t('audit.download')}</span>
        </ActionButton>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat value={String(stats.rows)} label={t('timer.rows')} />
        <Stat
          value={stats.readSeconds === null ? '—' : formatDuration(stats.readSeconds)}
          label={t('timer.readTime')}
          tone="tea"
        />
        <Stat value={String(stats.flagged)} label={t('timer.checked')} tone={stats.flagged ? 'amber' : 'ink'} />
        <Stat value={String(stats.changedValues)} label={t('timer.changed')} tone={stats.changedValues ? 'amber' : 'ink'} />
      </div>

      {/* Comparison with the team's own stopwatch timing of the same page done by hand. */}
      <div className="rounded-2xl border border-dashed border-tea/40 bg-tea/5 p-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <label className="flex items-center gap-2 text-ink">
          <span className="font-medium">{t('timer.manualLabel')}</span>
          <input
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={saveManual}
            onKeyDown={(e) => {
              if (e.key === 'Enter') saveManual()
            }}
            className="w-20 h-10 rounded-xl border border-rule bg-white px-3 text-ink scale-digits outline-none focus:border-tea focus:ring-4 focus:ring-tea/15"
            aria-describedby="manual-hint"
          />
          <span className="text-ink-3">{t('timer.minutes')}</span>
        </label>
        {savedSeconds !== null && timesFaster !== null ? (
          <p className="text-lg font-semibold text-tea flex items-center gap-2">
            <Icon name="trend" className="w-5 h-5" />
            {t('timer.saved', { time: formatDuration(savedSeconds), times: timesFaster >= 10 ? Math.round(timesFaster) : timesFaster.toFixed(1) })}
          </p>
        ) : (
          <p id="manual-hint" className="text-sm text-ink-3">
            {run.source === 'photo' ? t('timer.manualHint') : t('timer.sampleHint')}
          </p>
        )}
      </div>

      {/* Audit trail: what the AI read and what the person changed. */}
      <div>
        <h3 className="font-semibold text-ink mb-2">{t('audit.title')}</h3>
        {changes.length === 0 ? (
          <p className="text-sm text-ink-3 flex items-center gap-2">
            <Icon name="check" className="w-4 h-4 text-tea" />
            {t('audit.noChanges')}
          </p>
        ) : (
          <ul className="space-y-1.5">
            {changes.map((c, i) => (
              <li key={`${c.worker_no}-${c.field}-${i}`} className="text-sm flex flex-wrap items-center gap-2">
                <span className="font-semibold text-ink">{c.worker_no}</span>
                <span className="text-ink-3">{t(`audit.field.${c.field}`)}:</span>
                <span className="line-through text-ink-3">{c.ai || t('audit.blank')}</span>
                <span aria-hidden="true">→</span>
                <span className="font-semibold text-amber">{c.confirmed || t('audit.blank')}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-ink-3 mt-3">{t('audit.note')}</p>
      </div>
    </section>
  )
}
