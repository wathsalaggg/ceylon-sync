"""Demo default wage rules for Ceylon Sync.

CRITICAL:
DEMO VALUES - configure per estate.
Actual daily rates, norms, and incentives vary by estate, collective agreements,
and wage board decisions.
"""

from app.core.wages import WageRules

# DEMO VALUES - configure per estate
DEMO_WAGE_RULES = WageRules(
    daily_rate_cents=135000,  # Rs 1,350.00 daily basic wage
    kg_norm=18.0,  # 18.0 kg daily leaf plucking norm
    over_kilo_rate_cents=8000,  # Rs 80.00 per kg plucked above norm
    attendance_allowance_cents=20000,  # Rs 200.00 attendance incentive per day
    below_norm_policy="half",  # Half-day basic pay for below-norm plucking days
    epf_employee_pct=8.0,  # Statutory 8% EPF employee contribution
    epf_employer_pct=12.0,  # Statutory 12% EPF employer contribution
    etf_pct=3.0,  # Statutory 3% ETF employer contribution
)
