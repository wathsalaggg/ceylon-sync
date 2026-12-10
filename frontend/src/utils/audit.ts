import type { ExtractedRow } from '../types'

/** One checkroll page, from choosing the photo to confirmed payroll. Times are real measurements. */
export interface PageRun {
  crop: 'tea' | 'cinnamon'
  source: 'photo' | 'sample'
  fileName: string | null
  /** When the photo was chosen (ms since epoch). */
  startedAt: number
  /** How long Gemini took to read the page, in ms (null for the sample page). */
  readMs: number | null
  /** When the person pressed confirm (ms since epoch). */
  confirmedAt: number
  /** Rows exactly as the AI read them. */
  aiRows: ExtractedRow[]
  /** Rows as the person confirmed them. */
  confirmedRows: ExtractedRow[]
}

export type AuditField = 'name' | 'present' | 'kg' | 'grade'

export interface AuditChange {
  field: AuditField
  ai: string
  confirmed: string
}

export interface AuditEntry {
  worker_no: string
  name: string
  date: string
  confidence: number
  flagged: boolean
  reasons: string[]
  changes: AuditChange[]
}

const FIELDS: AuditField[] = ['name', 'present', 'kg', 'grade']

function show(value: unknown): string {
  if (value === null || value === undefined || value === '') return ''
  return String(value)
}

/** Compare what the AI read with what the person confirmed, row by row. */
export function buildAudit(aiRows: ExtractedRow[], confirmedRows: ExtractedRow[]): AuditEntry[] {
  return confirmedRows.map((row, i) => {
    const ai = aiRows[i] ?? row
    const changes: AuditChange[] = []
    for (const field of FIELDS) {
      const before = show(ai[field])
      const after = show(row[field])
      if (before !== after) changes.push({ field, ai: before, confirmed: after })
    }
    return {
      worker_no: row.worker_no,
      name: row.name,
      date: row.date,
      confidence: ai.confidence,
      flagged: Boolean(ai.needs_review),
      reasons: ai.review_reasons ?? [],
      changes,
    }
  })
}

export interface RunStats {
  rows: number
  flagged: number
  changedValues: number
  readSeconds: number | null
  totalSeconds: number
}

export function runStats(run: PageRun): RunStats {
  const audit = buildAudit(run.aiRows, run.confirmedRows)
  return {
    rows: run.confirmedRows.length,
    flagged: audit.filter((a) => a.flagged).length,
    changedValues: audit.reduce((n, a) => n + a.changes.length, 0),
    readSeconds: run.readMs === null ? null : Math.max(1, Math.round(run.readMs / 1000)),
    totalSeconds: Math.max(1, Math.round((run.confirmedAt - run.startedAt) / 1000)),
  }
}

/** "1 min 05 s" or "42 s". */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m} min ${String(s).padStart(2, '0')} s`
}

function csvCell(value: string | number | boolean): string {
  const text = String(value)
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/** Audit trail as CSV: one line per field the person changed, plus one per untouched row. */
export function auditCsv(run: PageRun): string {
  const header = [
    'page_file', 'crop', 'confirmed_at', 'worker_no', 'name', 'date', 'ai_confidence',
    'flagged_by_ai', 'flag_reasons', 'field', 'ai_value', 'confirmed_value', 'changed_by_person',
  ]
  const confirmedAt = new Date(run.confirmedAt).toISOString()
  const lines = [header.join(',')]
  for (const entry of buildAudit(run.aiRows, run.confirmedRows)) {
    const base = [
      run.fileName ?? 'sample', run.crop, confirmedAt, entry.worker_no, entry.name, entry.date,
      entry.confidence.toFixed(2), entry.flagged, entry.reasons.join('; '),
    ]
    if (entry.changes.length === 0) {
      lines.push([...base, '', '', '', false].map(csvCell).join(','))
    }
    for (const c of entry.changes) {
      lines.push([...base, c.field, c.ai, c.confirmed, true].map(csvCell).join(','))
    }
  }
  return lines.join('\n') + '\n'
}

/** Save the audit trail as a file (UTF-8 with BOM so Excel shows Sinhala and Tamil). */
export function downloadAuditCsv(run: PageRun): void {
  const blob = new Blob(['﻿' + auditCsv(run)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const stamp = new Date(run.confirmedAt).toISOString().slice(0, 16).replace(/[:T]/g, '-')
  a.download = `ceylon-sync-audit-${stamp}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

const MANUAL_KEY = 'ceylon.manualMinutesPerPage'

/** The team's own stopwatch timing for one page done by hand (minutes), saved on this device. */
export function readManualMinutes(): number | null {
  try {
    const v = Number(localStorage.getItem(MANUAL_KEY))
    return Number.isFinite(v) && v > 0 ? v : null
  } catch {
    return null
  }
}

export function writeManualMinutes(minutes: number | null): void {
  try {
    if (minutes && minutes > 0) localStorage.setItem(MANUAL_KEY, String(minutes))
    else localStorage.removeItem(MANUAL_KEY)
  } catch {
    // Storage blocked: the value lasts for this visit only.
  }
}
