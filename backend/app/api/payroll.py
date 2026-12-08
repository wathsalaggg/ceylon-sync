"""Payroll calculation API endpoints for confirmed checkroll rows and demo data."""

from collections import defaultdict
from fastapi import APIRouter, HTTPException, Query, status
from pydantic import BaseModel, Field, NonNegativeInt

from app.core.demo_rules import DEMO_WAGE_RULES
from app.core.wages import DailyEntry, Payslip, WageRules, compute_payslip
from app.data.loader import compute_demo_payroll, load_demo_estate

router = APIRouter(prefix="/api", tags=["payroll"])


class ConfirmedRow(BaseModel):
    """A human-verified checkroll row ready for payroll processing."""

    worker_no: str = Field(description="Worker ID / badge number")
    name: str = Field(description="Worker name")
    date: str = Field(description="Date string (YYYY-MM-DD) or day number")
    kg: float | None = Field(default=None, ge=0.0, description="Plucked kilograms")
    present: bool = Field(default=True, description="Whether worker was present")
    confidence: float = Field(default=1.0, description="Verification confidence")
    raw_text: str = Field(default="", description="Original handwritten text")


class PayrollCalculateRequest(BaseModel):
    """Payload for calculating estate payroll from confirmed rows."""

    rows: list[ConfirmedRow] = Field(
        description="List of verified daily checkroll rows for workers"
    )
    rules: WageRules | None = Field(
        default=None,
        description="Optional estate wage rules. Uses demo defaults if not specified.",
    )
    advances: dict[str, NonNegativeInt] = Field(
        default_factory=dict,
        description="Optional dictionary mapping worker_no to cash advance amount in integer cents",
    )


class PayrollSummaryResponse(BaseModel):
    """Estate payroll result containing all individual worker payslips and totals."""

    payslips: list[Payslip] = Field(description="List of computed worker payslips")
    worker_count: int = Field(ge=0, description="Total number of workers processed")
    total_days_present: int = Field(ge=0, description="Combined days worked across all workers")
    total_kg: float = Field(ge=0.0, description="Total green leaf kilograms plucked")
    total_basic_pay_cents: int = Field(ge=0, description="Total basic wage in integer cents")
    total_over_kilo_pay_cents: int = Field(
        ge=0, description="Total over-kilo incentives in integer cents"
    )
    total_allowances_cents: int = Field(
        ge=0, description="Total attendance allowances in integer cents"
    )
    total_gross_cents: int = Field(ge=0, description="Total gross earnings in integer cents")
    total_epf_employee_cents: int = Field(
        ge=0, description="Total employee EPF deductions (8%) in integer cents"
    )
    total_epf_employer_cents: int = Field(
        ge=0, description="Total employer EPF contributions (12%) in integer cents"
    )
    total_etf_cents: int = Field(
        ge=0, description="Total employer ETF contributions (3%) in integer cents"
    )
    total_advances_cents: int = Field(
        ge=0, description="Total cash advances deducted in integer cents"
    )
    total_net_cents: int = Field(ge=0, description="Total net wages payable in integer cents")


def _aggregate_payroll(payslips: list[Payslip]) -> PayrollSummaryResponse:
    """Aggregate individual worker payslips into an estate-wide payroll summary."""
    total_days = sum(p.days_present for p in payslips)
    total_kg = round(sum(p.total_kg for p in payslips), 2)
    total_basic = sum(p.basic_pay for p in payslips)
    total_over_kilo = sum(p.over_kilo_pay for p in payslips)
    total_allowances = sum(p.allowances for p in payslips)
    total_gross = sum(p.gross for p in payslips)
    total_epf_emp = sum(p.epf_employee for p in payslips)
    total_epf_empr = sum(p.epf_employer for p in payslips)
    total_etf = sum(p.etf for p in payslips)
    total_advances = sum(p.advance_deducted for p in payslips)
    total_net = sum(p.net for p in payslips)

    return PayrollSummaryResponse(
        payslips=payslips,
        worker_count=len(payslips),
        total_days_present=total_days,
        total_kg=total_kg,
        total_basic_pay_cents=total_basic,
        total_over_kilo_pay_cents=total_over_kilo,
        total_allowances_cents=total_allowances,
        total_gross_cents=total_gross,
        total_epf_employee_cents=total_epf_emp,
        total_epf_employer_cents=total_epf_empr,
        total_etf_cents=total_etf,
        total_advances_cents=total_advances,
        total_net_cents=total_net,
    )


@router.post(
    "/payroll",
    response_model=PayrollSummaryResponse,
    summary="Compute monthly payroll from confirmed checkroll rows",
)
def calculate_payroll(payload: PayrollCalculateRequest) -> PayrollSummaryResponse:
    """Calculate payslips for all workers from a list of confirmed checkroll rows."""
    if not payload.rows:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot calculate payroll with empty rows list.",
        )

    rules = payload.rules or DEMO_WAGE_RULES

    # Group rows by worker_no
    worker_rows = defaultdict(list)
    worker_names: dict[str, str] = {}

    for row in payload.rows:
        worker_rows[row.worker_no].append(
            DailyEntry(
                date=row.date,
                present=row.present,
                kg=row.kg,
            )
        )
        if row.name and row.worker_no not in worker_names:
            worker_names[row.worker_no] = row.name

    payslips: list[Payslip] = []
    for worker_no, entries in worker_rows.items():
        name = worker_names.get(worker_no, f"Worker {worker_no}")
        advances = payload.advances.get(worker_no, 0)
        payslip = compute_payslip(
            daily_entries=entries,
            rules=rules,
            advances_cents=advances,
            worker_no=worker_no,
            worker_name=name,
        )
        payslips.append(payslip)

    # Sort payslips by worker_no for consistent ordering
    payslips.sort(key=lambda p: p.worker_no or "")

    return _aggregate_payroll(payslips)


@router.get(
    "/demo/payroll",
    response_model=PayrollSummaryResponse,
    summary="Get demo estate payroll precomputed from fictional checkroll data",
)
def get_demo_payroll() -> PayrollSummaryResponse:
    """Return precomputed monthly payroll for the 12 fictional estate workers."""
    payslips = compute_demo_payroll(rules=DEMO_WAGE_RULES)
    return _aggregate_payroll(payslips)
