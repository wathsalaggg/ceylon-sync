"""Deterministic pay engine for cinnamon peelers.

Two pay models are common on small cinnamon lands, and both are supported:

* ``piece_rate``: the peeler earns a fixed rate per kg of dried cinnamon, by grade.
* ``share``: the peeler earns an agreed percentage of the sale value of what they
  produced (sale value = kg x buyer price for that grade).

All money is integer cents. No AI is involved in any calculation.
"""

from collections import defaultdict
from decimal import ROUND_HALF_UP, Decimal
from typing import Literal, Sequence

from pydantic import BaseModel, Field, NonNegativeInt

from app.core.money import percent_of, to_display

CinnamonPayModel = Literal["piece_rate", "share"]


class CinnamonEntry(BaseModel):
    """One day's record for a cinnamon peeler."""

    date: str = Field(description="Date string (YYYY-MM-DD) or day number")
    present: bool = Field(default=True, description="Whether the peeler worked that day")
    grade: str | None = Field(default=None, description="Cinnamon grade, e.g. Alba, C5, M5, H1")
    kg: float | None = Field(default=None, ge=0.0, description="Dried cinnamon produced, in kg")


class CinnamonRules(BaseModel):
    """Configurable pay rules for one cinnamon land. Values are set per land."""

    pay_model: CinnamonPayModel = Field(default="piece_rate")
    grade_rates_cents: dict[str, NonNegativeInt] = Field(
        default_factory=dict,
        description="piece_rate model: pay per kg in integer cents, by grade",
    )
    sale_prices_cents: dict[str, NonNegativeInt] = Field(
        default_factory=dict,
        description="share model: buyer price per kg in integer cents, by grade",
    )
    share_pct: float = Field(
        default=50.0, ge=0.0, le=100.0, description="share model: peeler's % of sale value"
    )
    epf_applicable: bool = Field(
        default=False,
        description="Whether EPF/ETF is paid for these peelers (many work on informal contracts)",
    )
    epf_employee_pct: float = Field(default=8.0, ge=0.0, le=100.0)
    epf_employer_pct: float = Field(default=12.0, ge=0.0, le=100.0)
    etf_pct: float = Field(default=3.0, ge=0.0, le=100.0)


class GradeLine(BaseModel):
    """Earnings for one grade."""

    grade: str
    kg: float = Field(ge=0.0)
    rate_cents: int = Field(ge=0, description="Pay per kg (piece rate) or sale price per kg (share)")
    amount_cents: int = Field(ge=0, description="What the peeler earns for this grade")


class CinnamonPayslip(BaseModel):
    """Monthly payslip for a cinnamon peeler. All money in integer cents."""

    worker_no: str | None = None
    worker_name: str | None = None
    pay_model: CinnamonPayModel
    days_present: int = Field(ge=0)
    total_kg: float = Field(ge=0.0)
    grade_lines: list[GradeLine] = Field(default_factory=list)
    unpriced_grades: list[str] = Field(
        default_factory=list,
        description="Grades with no configured rate or price: not paid, must be reviewed by a person",
    )
    sale_value_cents: int = Field(default=0, ge=0, description="share model: total sale value")
    gross: int = Field(ge=0)
    epf_employee: int = Field(default=0, ge=0)
    epf_employer: int = Field(default=0, ge=0)
    etf: int = Field(default=0, ge=0)
    advances: int = Field(default=0, ge=0)
    advance_deducted: int = Field(default=0, ge=0)
    advance_carried_forward: int = Field(default=0, ge=0)
    has_advance_carried_forward: bool = False
    net: int = Field(ge=0)
    breakdown: list[str] = Field(default_factory=list)


def _kg_times_cents(kg: Decimal, cents_per_kg: int) -> int:
    """Multiply kilograms by a per-kg integer-cents rate, rounding half up to whole cents."""
    return int((kg * Decimal(cents_per_kg)).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def compute_cinnamon_payslip(
    entries: Sequence[CinnamonEntry],
    rules: CinnamonRules,
    advances_cents: int = 0,
    worker_no: str | None = None,
    worker_name: str | None = None,
) -> CinnamonPayslip:
    """Compute a peeler's monthly pay deterministically from daily entries and land rules."""
    if advances_cents < 0:
        raise ValueError("advances_cents cannot be negative")

    days_present = 0
    kg_by_grade: dict[str, Decimal] = defaultdict(lambda: Decimal("0"))
    for entry in entries:
        if not entry.present:
            continue
        days_present += 1
        if entry.kg is None or entry.kg <= 0:
            continue
        grade = (entry.grade or "UNGRADED").strip() or "UNGRADED"
        kg_by_grade[grade] += Decimal(str(entry.kg))

    rate_table = (
        rules.grade_rates_cents if rules.pay_model == "piece_rate" else rules.sale_prices_cents
    )

    grade_lines: list[GradeLine] = []
    unpriced: list[str] = []
    sale_value = 0
    gross = 0
    for grade in sorted(kg_by_grade):
        kg = kg_by_grade[grade]
        rate = rate_table.get(grade)
        if rate is None:
            unpriced.append(grade)
            continue
        line_value = _kg_times_cents(kg, rate)
        if rules.pay_model == "share":
            sale_value += line_value
            amount = percent_of(line_value, rules.share_pct)
        else:
            amount = line_value
        gross += amount
        grade_lines.append(GradeLine(grade=grade, kg=float(kg), rate_cents=rate, amount_cents=amount))

    if rules.epf_applicable:
        epf_employee = percent_of(gross, rules.epf_employee_pct)
        epf_employer = percent_of(gross, rules.epf_employer_pct)
        etf = percent_of(gross, rules.etf_pct)
    else:
        epf_employee = epf_employer = etf = 0

    payable = gross - epf_employee
    advance_deducted = min(advances_cents, payable)
    carried = advances_cents - advance_deducted
    net = payable - advance_deducted

    breakdown: list[str] = [f"Days worked: {days_present}"]
    for line in grade_lines:
        if rules.pay_model == "share":
            breakdown.append(
                f"{line.grade}: {line.kg:g} kg x {to_display(line.rate_cents)} sale price, "
                f"{rules.share_pct:g}% share = {to_display(line.amount_cents)}"
            )
        else:
            breakdown.append(
                f"{line.grade}: {line.kg:g} kg x {to_display(line.rate_cents)} = {to_display(line.amount_cents)}"
            )
    for grade in unpriced:
        breakdown.append(f"{grade}: {float(kg_by_grade[grade]):g} kg has no rate set - needs review, not paid")
    breakdown.append(f"Gross: {to_display(gross)}")
    if rules.epf_applicable:
        breakdown.append(f"EPF employee ({rules.epf_employee_pct:g}%): -{to_display(epf_employee)}")
    if advance_deducted:
        breakdown.append(f"Advance deducted: -{to_display(advance_deducted)}")
    if carried:
        breakdown.append(f"Advance carried to next month: {to_display(carried)}")
    breakdown.append(f"Net pay: {to_display(net)}")

    return CinnamonPayslip(
        worker_no=worker_no,
        worker_name=worker_name,
        pay_model=rules.pay_model,
        days_present=days_present,
        total_kg=float(sum(kg_by_grade.values(), Decimal("0"))),
        grade_lines=grade_lines,
        unpriced_grades=unpriced,
        sale_value_cents=sale_value,
        gross=gross,
        epf_employee=epf_employee,
        epf_employer=epf_employer,
        etf=etf,
        advances=advances_cents,
        advance_deducted=advance_deducted,
        advance_carried_forward=carried,
        has_advance_carried_forward=carried > 0,
        net=net,
        breakdown=breakdown,
    )
