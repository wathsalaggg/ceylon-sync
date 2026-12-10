export interface FlowLine {
  category: string
  amount_cents: number
  amount_display: string
  share_pct: number
}

export interface MoneyFlow {
  month: string
  money_in_cents: number
  money_out_cents: number
  left_over_cents: number
  money_in: FlowLine[]
  money_out: FlowLine[]
  by_crop_profit_cents: Record<string, number>
  receivable_cents: number
  summary: string
}

export interface OverdueDelivery {
  date: string
  grade: string
  kg: number
  outstanding_cents: number
  due_date: string
  days_overdue: number
}

export interface BuyerSummary {
  buyer_id: string
  name: string
  type: string
  crop: string
  delivered_kg: number
  delivered_value_cents: number
  paid_cents: number
  outstanding_cents: number
  overdue_cents: number
  overdue: OverdueDelivery[]
  latest_prices_cents: Record<string, number>
  price_change_pct: Record<string, number>
}

export interface BestPrice {
  grade: string
  buyer_id: string
  buyer_name: string
  price_cents_per_kg: number
  price_display: string
}

export interface BuyersResponse {
  as_of: string
  buyers: BuyerSummary[]
  best_prices: BestPrice[]
  total_outstanding_cents: number
  total_overdue_cents: number
}

export interface BlockStats {
  block: string
  workers: number
  worker_days: number
  total_kg: number
  kg_per_worker_day: number
  vs_estate_pct: number
}

export interface HarvestReport {
  month: string
  total_kg: number
  kg_per_worker_day: number
  daily_kg: Record<string, number>
  blocks: BlockStats[]
  best_block: string | null
  weakest_block: string | null
  first_half_kg: number
  second_half_kg: number
  half_change_pct: number
}

export interface SeriesForecast {
  metric: string
  month: string
  point: number
  low: number
  high: number
  method: string
}

export interface MonthForecast {
  month: string
  is_estimate: boolean
  tea_kg: SeriesForecast
  cinnamon_kg: SeriesForecast
  income_cents: SeriesForecast
  costs_cents: SeriesForecast
  left_over_cents: SeriesForecast
}

export interface Insight {
  fact_id: string
  text: string
  source: string
  numbers: string[]
  ai_written: boolean
}

export interface InsightsResponse {
  lang: string
  insights: Insight[]
}

export interface GradeLine {
  grade: string
  kg: number
  rate_cents: number
  amount_cents: number
}

export interface CinnamonPayslip {
  worker_no: string | null
  worker_name: string | null
  pay_model: 'piece_rate' | 'share'
  days_present: number
  total_kg: number
  grade_lines: GradeLine[]
  unpriced_grades: string[]
  sale_value_cents: number
  gross: number
  epf_employee: number
  advances: number
  advance_deducted: number
  advance_carried_forward: number
  net: number
  breakdown: string[]
}

export interface CinnamonPayrollResponse {
  land_name: string | null
  month: string | null
  pay_model: 'piece_rate' | 'share'
  payslips: CinnamonPayslip[]
  rules?: Record<string, unknown>
  total_kg: number
  total_gross_cents: number
  total_net_cents: number
  needs_review_count: number
}

/** Colombo Tea Auction averages found by Google Search. Information only: never used in payroll. */
export interface ElevationPrice {
  elevation: 'high' | 'medium' | 'low'
  avg_cents_per_kg: number
}

export interface PriceSource {
  title: string
  uri: string
}

export interface TeaMarketPrices {
  available: boolean
  reason: string | null
  lang: string
  sale_date: string | null
  sale_number: string | null
  prices: ElevationPrice[]
  trend: string | null
  sources: PriceSource[]
  search_queries: string[]
  fetched_at: string
  cached: boolean
  model: string | null
  disclaimer: string
  used_in_payroll: boolean
}
