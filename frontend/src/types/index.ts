export interface CheckrollRow {
  worker_no: string
  name: string
  date: string
  kg: number | null
  present: boolean
  confidence: number
  raw_text: string
  has_correction?: boolean
  grade?: string | null
}

export interface ExtractedRow extends CheckrollRow {
  needs_review: boolean
  review_reasons: string[]
  is_resolved?: boolean
}

export interface ExtractionResponse {
  rows: ExtractedRow[]
  flagged_count: number
  /** Names compared with the worker roster (Gemini embeddings), or skipped if that call failed */
  name_check?: 'done' | 'skipped'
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

/** Number check done by code: every number in the answer must be in a tool result. */
export interface AnswerCheckFields {
  verified: boolean
  unverified_numbers: string[]
  /** Debug only: the agent's draft when it failed the check. Never show or speak it. */
  unchecked_answer?: string | null
}

export interface AskEstateResponse extends AnswerCheckFields {
  answer: string
  tool_calls: ToolCallRecord[]
}

export interface AskVoiceResponse extends AskEstateResponse {
  transcript: string
  audio_b64: string
}

export interface DailyReconciliation {
  date: string
  estate_kg: number
  factory_kg: number
  difference_kg: number
  missing_kg: number
  rate_cents: number
  estimated_loss_cents: number
  is_discrepancy: boolean
  status: 'matched' | 'shortage' | 'excess' | string
  /** The factory slip row behind this day needs a person to check it. */
  needs_review?: boolean
  review_codes?: string[]
  review_reasons?: string[]
  confidence?: number | null
}

/** Review verdict for one factory slip row read from a photo. */
export interface SlipRowReview {
  date: string | null
  kg: number | null
  confidence: number
  has_correction: boolean
  needs_review: boolean
  review_codes: string[]
  review_reasons: string[]
}

export interface ReconciliationReport {
  factory_name: string
  month: string
  total_estate_kg: number
  total_factory_kg: number
  total_missing_kg: number
  total_estimated_underpayment_cents: number
  total_estimated_underpayment_display: string
  total_delivery_days: number
  discrepancy_count: number
  records: DailyReconciliation[]
  /** Slip rows a person must check; while any exist the loss total is provisional. */
  slip_reviews?: SlipRowReview[]
  needs_review_count?: number
  provisional?: boolean
}
