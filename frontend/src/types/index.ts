export interface CheckrollRow {
  worker_no: string
  name: string
  date: string
  kg: number | null
  present: boolean
  confidence: number
  raw_text: string
}

export interface ExtractedRow extends CheckrollRow {
  needs_review: boolean
  review_reasons: string[]
  is_resolved?: boolean
}

export interface ExtractionResponse {
  rows: ExtractedRow[]
  flagged_count: number
}

export interface Payslip {
  worker_no: string | null
  worker_name: string | null
  days_present: number
  total_kg: number
  over_kg: number
  basic_pay: number
  over_kilo_pay: number
  allowances: number
  gross: number
  epf_employee: number
  epf_employer: number
  etf: number
  advances: number
  advance_deducted: number
  advance_carried_forward: number
  has_advance_carried_forward: boolean
  net: number
  breakdown: string[]
}

export interface PayrollSummaryResponse {
  payslips: Payslip[]
  worker_count: number
  total_days_present: number
  total_kg: number
  total_basic_pay_cents: number
  total_over_kilo_pay_cents: number
  total_allowances_cents: number
  total_gross_cents: number
  total_epf_employee_cents: number
  total_epf_employer_cents: number
  total_etf_cents: number
  total_advances_cents: number
  total_net_cents: number
}

export interface ToolCallRecord {
  name: string
  args: Record<string, unknown>
  result: unknown
}

export interface AskVoiceResponse {
  transcript: string
  answer: string
  tool_calls: ToolCallRecord[]
  audio_b64: string
}
