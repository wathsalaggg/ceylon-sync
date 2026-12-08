"""Deterministic wage calculation engine for Ceylon Sync.

All monetary inputs and outputs are strictly integer cents.
Wages, incentives, EPF, ETF, and net pay are calculated deterministically
without any AI involvement.
"""

from decimal import Decimal, ROUND_HALF_UP
from typing import Any, Literal, Sequence
from pydantic import BaseModel, Field

from app.core.money import percent_of, to_display

BelowNormPolicy = Literal["full", "half", "pro_rata"]


class DailyEntry(BaseModel):
    """A single daily record for a worker."""

    date: str = Field(description="Date string or checkroll day identifier")
    present: bool = Field(default=True, description="Whether the worker was present")
    kg: float | None = Field(
        default=None,
        ge=0.0,
        description="Plucked green leaf kilograms (or None if absent / non-plucking duty)",
    )


class WageRules(BaseModel):
    """Configurable wage rules per tea estate."""

    daily_rate_cents: int = Field(ge=0, description="Basic daily wage rate in integer cents")
    kg_norm: float = Field(ge=0.0, description="Minimum plucked kilograms required for a full day")
    over_kilo_rate_cents: int = Field(
        ge=0, description="Incentive rate in integer cents per kg plucked above norm"
    )
    attendance_allowance_cents: int = Field(
        default=0, ge=0, description="Daily attendance allowance in integer cents"
    )
    below_norm_policy: BelowNormPolicy = Field(
        default="half",
        description="Policy for days plucker fails to meet kg_norm: 'full' | 'half' | 'pro_rata'",
    )
    epf_employee_pct: float = Field(
        default=8.0, ge=0.0, le=100.0, description="Employee EPF percentage (statutory 8%)"
    )
    epf_employer_pct: float = Field(
        default=12.0, ge=0.0, le=100.0, description="Employer EPF percentage (statutory 12%)"
    )
    etf_pct: float = Field(
        default=3.0, ge=0.0, le=100.0, description="Employer ETF percentage (statutory 3%)"
    )


class Payslip(BaseModel):
    """Detailed computed monthly payslip for a worker."""

    worker_no: str | None = Field(default=None, description="Worker badge / ID number")
    worker_name: str | None = Field(default=None, description="Worker name")
    days_present: int = Field(ge=0, description="Number of days worker was present")
    below_norm_days: int = Field(
        default=0,
        ge=0,
        description="Number of plucking days where plucked leaf was below kg_norm",
    )
    total_kg: float = Field(ge=0.0, description="Total plucked green leaf in kilograms")
    over_kg: float = Field(ge=0.0, description="Total excess kilograms plucked above daily norms")
    basic_pay: int = Field(ge=0, description="Basic wage in integer cents")
    over_kilo_pay: int = Field(ge=0, description="Over-kilo incentive in integer cents")
    allowances: int = Field(ge=0, description="Attendance allowances in integer cents")
    gross: int = Field(ge=0, description="Gross earnings before deductions in integer cents")
    epf_employee: int = Field(ge=0, description="Employee EPF deduction on basic pay (8%)")
    epf_employer: int = Field(ge=0, description="Employer EPF contribution on basic pay (12%)")
    etf: int = Field(ge=0, description="Employer ETF contribution on basic pay (3%)")
    advances: int = Field(ge=0, description="Cash advances requested/active in integer cents")
    advance_deducted: int = Field(
        ge=0, description="Actual cash advance deducted this month in integer cents"
    )
    advance_carried_forward: int = Field(
        default=0,
        ge=0,
        description="Advance amount carried forward if advances exceeded earnings",
    )
    has_advance_carried_forward: bool = Field(
        default=False,
        description="Flag indicating unpaid advance carried forward to the following month",
    )
    net: int = Field(ge=0, description="Net pay in integer cents (never negative)")
    breakdown: list[str] = Field(
        default_factory=list,
        description="Plain-English explanation of each payslip line item",
    )


def compute_payslip(
    daily_entries: Sequence[DailyEntry | dict[str, Any] | Any],
    rules: WageRules,
    advances_cents: int = 0,
    worker_no: str | None = None,
    worker_name: str | None = None,
) -> Payslip:
    """Compute monthly payslip deterministically from daily entries, wage rules, and advances.

    All currency calculations use integer cents.
    If advances exceed pay after EPF, net is 0 and the remaining advance is flagged as carried forward.

    Args:
        daily_entries: List of daily checkroll records for the month.
        rules: Estate-specific wage rules and statutory rates.
        advances_cents: Cash advance amount in integer cents.
        worker_no: Optional worker badge ID.
        worker_name: Optional worker name.

    Returns:
        Payslip model with integer cents and plain-English breakdown.
    """
    if advances_cents < 0:
        raise ValueError("advances_cents cannot be negative")

    days_present = 0
    below_norm_days = 0
    total_kg_dec = Decimal("0")
    over_kg_dec = Decimal("0")
    over_kilo_pay = 0
    basic_pay = 0

    norm_dec = Decimal(str(rules.kg_norm))
    daily_rate_dec = Decimal(str(rules.daily_rate_cents))
    over_rate_dec = Decimal(str(rules.over_kilo_rate_cents))

    for item in daily_entries:
        # Convert dict or object to standard attributes
        if isinstance(item, dict):
            present = bool(item.get("present", True))
            raw_kg = item.get("kg")
        else:
            present = bool(getattr(item, "present", True))
            raw_kg = getattr(item, "kg", None)

        if not present:
            continue

        days_present += 1

        # Non-plucking duty day (e.g. weeding, manuring): no kg recorded -> full daily rate
        if raw_kg is None:
            basic_pay += rules.daily_rate_cents
            continue

        kg_dec = Decimal(str(raw_kg))
        total_kg_dec += kg_dec

        if kg_dec >= norm_dec:
            # Met or exceeded norm: full daily basic wage + over-kilo pay
            basic_pay += rules.daily_rate_cents
            day_over = kg_dec - norm_dec
            if day_over > 0:
                over_kg_dec += day_over
                day_over_pay = (day_over * over_rate_dec).quantize(
                    Decimal("1"), rounding=ROUND_HALF_UP
                )
                over_kilo_pay += int(day_over_pay)
        else:
            # Below daily norm
            below_norm_days += 1
            if rules.below_norm_policy == "full":
                basic_pay += rules.daily_rate_cents
            elif rules.below_norm_policy == "half":
                # Half-day basic pay
                day_basic = (daily_rate_dec / Decimal("2")).quantize(
                    Decimal("1"), rounding=ROUND_HALF_UP
                )
                basic_pay += int(day_basic)
            elif rules.below_norm_policy == "pro_rata":
                # Proportional to kg / norm, capped at daily_rate_cents
                if norm_dec > 0 and kg_dec > 0:
                    day_basic = min(
                        daily_rate_dec,
                        (kg_dec / norm_dec * daily_rate_dec).quantize(
                            Decimal("1"), rounding=ROUND_HALF_UP
                        ),
                    )
                    basic_pay += int(day_basic)
                else:
                    basic_pay += 0

    # 1. Earnings
    allowances = days_present * rules.attendance_allowance_cents
    gross = basic_pay + over_kilo_pay + allowances

    # 2. Statutory contributions (strictly on basic_pay)
    epf_employee = percent_of(basic_pay, rules.epf_employee_pct)
    epf_employer = percent_of(basic_pay, rules.epf_employer_pct)
    etf = percent_of(basic_pay, rules.etf_pct)

    # 3. Net pay before advances
    payable_before_advances = max(0, gross - epf_employee)

    # 4. Advance handling - net is never negative
    if advances_cents > payable_before_advances:
        advance_deducted = payable_before_advances
        advance_carried_forward = advances_cents - payable_before_advances
        has_advance_carried_forward = True
        net = 0
    else:
        advance_deducted = advances_cents
        advance_carried_forward = 0
        has_advance_carried_forward = False
        net = payable_before_advances - advances_cents

    total_kg_float = float(total_kg_dec)
    over_kg_float = float(over_kg_dec)

    # 5. Plain English breakdown
    basic_wage_desc = (
        f"Basic wage: {days_present} days ({below_norm_days} day(s) below norm, policy: {rules.below_norm_policy}) = {to_display(basic_pay)}"
        if below_norm_days > 0
        else f"Basic wage: {days_present} days × {to_display(rules.daily_rate_cents)} = {to_display(basic_pay)}"
    )

    breakdown = [
        f"Days present: {days_present} days",
        f"Total green leaf plucked: {total_kg_float:.2f} kg (excess above norm: {over_kg_float:.2f} kg)",
        basic_wage_desc,
        f"Over-kilo incentive: {over_kg_float:.2f} kg × {to_display(rules.over_kilo_rate_cents)}/kg = {to_display(over_kilo_pay)}",
        f"Attendance allowance: {days_present} days × {to_display(rules.attendance_allowance_cents)} = {to_display(allowances)}",
        f"Gross earnings: {to_display(gross)}",
        f"Employee EPF deduction ({rules.epf_employee_pct:.1f}% of basic wage): {to_display(epf_employee)}",
        f"Employer EPF contribution ({rules.epf_employer_pct:.1f}% of basic wage): {to_display(epf_employer)}",
        f"Employer ETF contribution ({rules.etf_pct:.1f}% of basic wage): {to_display(etf)}",
    ]

    if advances_cents > 0:
        if has_advance_carried_forward:
            breakdown.append(
                f"Cash advance requested: {to_display(advances_cents)} (exceeds earnings after EPF of {to_display(payable_before_advances)})"
            )
            breakdown.append(f"Cash advance deducted: {to_display(advance_deducted)}")
            breakdown.append(
                f"Remaining advance carried forward to next month: {to_display(advance_carried_forward)}"
            )
        else:
            breakdown.append(f"Cash advance deducted: {to_display(advance_deducted)}")
    else:
        breakdown.append("Cash advance deducted: Rs 0.00")

    breakdown.append(f"Net payable: {to_display(net)}")

    return Payslip(
        worker_no=worker_no,
        worker_name=worker_name,
        days_present=days_present,
        below_norm_days=below_norm_days,
        total_kg=total_kg_float,
        over_kg=over_kg_float,
        basic_pay=basic_pay,
        over_kilo_pay=over_kilo_pay,
        allowances=allowances,
        gross=gross,
        epf_employee=epf_employee,
        epf_employer=epf_employer,
        etf=etf,
        advances=advances_cents,
        advance_deducted=advance_deducted,
        advance_carried_forward=advance_carried_forward,
        has_advance_carried_forward=has_advance_carried_forward,
        net=net,
        breakdown=breakdown,
    )
