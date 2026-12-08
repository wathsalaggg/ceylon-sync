"""Thorough unit tests for the deterministic wage calculation engine."""

import pytest
from app.core.wages import (
    DailyEntry,
    WageRules,
    compute_payslip,
)
from app.core.demo_rules import DEMO_WAGE_RULES


@pytest.fixture
def standard_rules() -> WageRules:
    return WageRules(
        daily_rate_cents=135000,  # Rs 1,350.00
        kg_norm=18.0,  # 18.0 kg daily norm
        over_kilo_rate_cents=8000,  # Rs 80.00 per over-kg
        attendance_allowance_cents=20000,  # Rs 200.00 per day
        below_norm_policy="full",
        epf_employee_pct=8.0,
        epf_employer_pct=12.0,
        etf_pct=3.0,
    )


def test_zero_days(standard_rules: WageRules) -> None:
    """When a worker has zero days worked in the month."""
    payslip = compute_payslip(
        daily_entries=[],
        rules=standard_rules,
        advances_cents=0,
    )

    assert payslip.days_present == 0
    assert payslip.total_kg == 0.0
    assert payslip.over_kg == 0.0
    assert payslip.basic_pay == 0
    assert payslip.over_kilo_pay == 0
    assert payslip.allowances == 0
    assert payslip.gross == 0
    assert payslip.epf_employee == 0
    assert payslip.epf_employer == 0
    assert payslip.etf == 0
    assert payslip.advances == 0
    assert payslip.advance_deducted == 0
    assert payslip.advance_carried_forward == 0
    assert payslip.has_advance_carried_forward is False
    assert payslip.net == 0
    assert len(payslip.breakdown) > 0


def test_absent_days(standard_rules: WageRules) -> None:
    """Worker is absent on several days; only present days must count."""
    entries = [
        DailyEntry(date="2026-03-01", present=True, kg=18.0),
        DailyEntry(date="2026-03-02", present=False, kg=None),
        DailyEntry(date="2026-03-03", present=False, kg=0.0),
        DailyEntry(date="2026-03-04", present=True, kg=18.0),
    ]
    payslip = compute_payslip(entries, standard_rules, advances_cents=0)

    assert payslip.days_present == 2
    assert payslip.total_kg == 36.0
    assert payslip.basic_pay == 2 * 135000
    assert payslip.allowances == 2 * 20000


def test_null_kg_present_day(standard_rules: WageRules) -> None:
    """Worker is present for general estate work (e.g. weeding) without leaf weight."""
    entries = [
        DailyEntry(date="2026-03-01", present=True, kg=None),
        DailyEntry(date="2026-03-02", present=True, kg=20.0),
    ]
    payslip = compute_payslip(entries, standard_rules, advances_cents=0)

    assert payslip.days_present == 2
    assert payslip.total_kg == 20.0
    assert payslip.over_kg == 2.0  # only day 2 exceeded 18.0 norm
    assert payslip.over_kilo_pay == 2 * 8000
    assert payslip.basic_pay == 2 * 135000
    assert payslip.allowances == 2 * 20000


def test_exactly_at_norm(standard_rules: WageRules) -> None:
    """Worker plucks exactly the daily norm each day; zero over-kilo pay."""
    entries = [
        DailyEntry(date="2026-03-01", present=True, kg=18.0),
        DailyEntry(date="2026-03-02", present=True, kg=18.0),
        DailyEntry(date="2026-03-03", present=True, kg=18.0),
    ]
    payslip = compute_payslip(entries, standard_rules, advances_cents=0)

    assert payslip.days_present == 3
    assert payslip.total_kg == 54.0
    assert payslip.over_kg == 0.0
    assert payslip.over_kilo_pay == 0
    assert payslip.basic_pay == 3 * 135000
    assert payslip.allowances == 3 * 20000
    expected_gross = 3 * 135000 + 3 * 20000
    assert payslip.gross == expected_gross
    # EPF employee 8% of basic pay
    assert payslip.epf_employee == int(round(3 * 135000 * 0.08))
    # EPF employer 12% of basic pay
    assert payslip.epf_employer == int(round(3 * 135000 * 0.12))
    # ETF 3% of basic pay
    assert payslip.etf == int(round(3 * 135000 * 0.03))
    assert payslip.net == expected_gross - payslip.epf_employee


def test_over_kilo_calculation(standard_rules: WageRules) -> None:
    """Worker has multiple days with varying weights, some below and some above norm."""
    entries = [
        DailyEntry(date="2026-03-01", present=True, kg=15.0),  # below norm: +0 over
        DailyEntry(date="2026-03-02", present=True, kg=18.0),  # at norm: +0 over
        DailyEntry(date="2026-03-03", present=True, kg=22.5),  # 4.5 kg over
        DailyEntry(date="2026-03-04", present=True, kg=20.0),  # 2.0 kg over
    ]
    payslip = compute_payslip(entries, standard_rules, advances_cents=0)

    assert payslip.days_present == 4
    assert payslip.total_kg == 75.5
    assert payslip.over_kg == 6.5
    # 6.5 kg * Rs 80.00 = 52000 cents (Rs 520.00)
    assert payslip.over_kilo_pay == 52000
    assert payslip.basic_pay == 4 * 135000  # 540000 cents
    assert payslip.allowances == 4 * 20000  # 80000 cents
    expected_gross = 540000 + 52000 + 80000  # 672000 cents
    assert payslip.gross == expected_gross
    # EPF is calculated strictly on basic_pay: 540000 * 8% = 43200
    assert payslip.epf_employee == 43200
    assert payslip.net == 672000 - 43200


def test_advances_deduction_normal(standard_rules: WageRules) -> None:
    """Cash advances within payable earnings are deducted in full."""
    entries = [DailyEntry(date=f"2026-03-{i:02d}", present=True, kg=18.0) for i in range(1, 21)]
    # 20 days: basic_pay = 20 * 135000 = 2700000 cents
    # allowances = 20 * 20000 = 400000 cents
    # gross = 3100000 cents
    # epf_employee = 2700000 * 8% = 216000 cents
    # pay before advances = 3100000 - 216000 = 2884000 cents
    advances = 500000  # Rs 5,000.00 advance
    payslip = compute_payslip(entries, standard_rules, advances_cents=advances)

    assert payslip.advances == 500000
    assert payslip.advance_deducted == 500000
    assert payslip.advance_carried_forward == 0
    assert payslip.has_advance_carried_forward is False
    assert payslip.net == 2884000 - 500000


def test_advances_exceed_pay_carried_forward(standard_rules: WageRules) -> None:
    """If cash advances exceed earnings after statutory deductions, net is 0 and rest carried forward."""
    entries = [
        DailyEntry(date="2026-03-01", present=True, kg=18.0),
        DailyEntry(date="2026-03-02", present=True, kg=18.0),
    ]
    # 2 days:
    # basic_pay = 2 * 135000 = 270000 cents
    # allowances = 2 * 20000 = 40000 cents
    # gross = 310000 cents
    # epf_employee = 270000 * 8% = 21600 cents
    # max net before advances = 310000 - 21600 = 288400 cents
    # Worker had taken Rs 5,000 (500000 cents) in advances
    advances = 500000
    payslip = compute_payslip(entries, standard_rules, advances_cents=advances)

    assert payslip.gross == 310000
    assert payslip.epf_employee == 21600
    assert payslip.advances == 500000
    assert payslip.advance_deducted == 288400
    assert payslip.advance_carried_forward == 500000 - 288400  # 211600 cents
    assert payslip.has_advance_carried_forward is True
    assert payslip.net == 0  # Net pay is never negative


def test_zero_days_with_advances(standard_rules: WageRules) -> None:
    """Worker took advance but worked 0 days: full advance carried forward."""
    payslip = compute_payslip([], standard_rules, advances_cents=100000)

    assert payslip.gross == 0
    assert payslip.net == 0
    assert payslip.advance_deducted == 0
    assert payslip.advance_carried_forward == 100000
    assert payslip.has_advance_carried_forward is True


def test_rounding_fractions_and_demo_rules() -> None:
    """Verify demo rules exist, are marked, and handle rounding properly."""
    assert DEMO_WAGE_RULES.daily_rate_cents > 0
    assert DEMO_WAGE_RULES.kg_norm > 0

    # Test fraction kg rounding in over-kilo pay
    rules = WageRules(
        daily_rate_cents=100000,
        kg_norm=10.0,
        over_kilo_rate_cents=7500,  # Rs 75.00
        attendance_allowance_cents=0,
        epf_employee_pct=8.0,
        epf_employer_pct=12.0,
        etf_pct=3.0,
    )
    # 10.33 kg plucked -> 0.33 kg over norm -> 0.33 * 7500 = 2475 cents
    entries = [DailyEntry(date="2026-03-01", present=True, kg=10.33)]
    payslip = compute_payslip(entries, rules, advances_cents=0)
    assert payslip.over_kilo_pay == 2475
    assert isinstance(payslip.net, int)
    assert isinstance(payslip.gross, int)
    assert isinstance(payslip.epf_employee, int)


def test_below_norm_policy_full() -> None:
    """When policy is 'full', below-norm plucking days still receive full daily rate."""
    rules = WageRules(
        daily_rate_cents=135000,
        kg_norm=18.0,
        over_kilo_rate_cents=8000,
        attendance_allowance_cents=20000,
        below_norm_policy="full",
    )
    entries = [
        DailyEntry(date="2026-03-01", present=True, kg=12.0),  # 12.0 kg < 18.0 kg norm
        DailyEntry(date="2026-03-02", present=True, kg=20.0),  # 20.0 kg >= 18.0 kg norm (+2 over)
    ]
    payslip = compute_payslip(entries, rules)
    assert payslip.days_present == 2
    assert payslip.below_norm_days == 1
    assert payslip.basic_pay == 2 * 135000  # 270000 cents
    assert payslip.over_kilo_pay == 2 * 8000  # 16000 cents
    assert payslip.allowances == 2 * 20000  # 40000 cents
    assert payslip.gross == 270000 + 16000 + 40000


def test_below_norm_policy_half() -> None:
    """When policy is 'half', below-norm plucking days receive half daily rate."""
    rules = WageRules(
        daily_rate_cents=135000,
        kg_norm=18.0,
        over_kilo_rate_cents=8000,
        attendance_allowance_cents=20000,
        below_norm_policy="half",
    )
    entries = [
        DailyEntry(date="2026-03-01", present=True, kg=12.0),  # 12.0 kg < 18.0 kg norm -> 67500 cents
        DailyEntry(date="2026-03-02", present=True, kg=20.0),  # 20.0 kg >= 18.0 kg norm -> 135000 cents
    ]
    payslip = compute_payslip(entries, rules)
    assert payslip.days_present == 2
    assert payslip.below_norm_days == 1
    # Day 1: 135000 // 2 = 67500; Day 2: 135000 -> basic_pay = 202500
    assert payslip.basic_pay == 67500 + 135000
    assert payslip.over_kilo_pay == 2 * 8000  # 16000 cents
    assert payslip.allowances == 2 * 20000  # 40000 cents (full attendance allowance)
    assert payslip.gross == 202500 + 16000 + 40000
    # Statutory EPF is calculated strictly on basic_pay: 202500 * 8% = 16200
    assert payslip.epf_employee == 16200


def test_below_norm_policy_pro_rata() -> None:
    """When policy is 'pro_rata', below-norm days receive basic pay proportional to kg / norm."""
    rules = WageRules(
        daily_rate_cents=135000,
        kg_norm=18.0,
        over_kilo_rate_cents=8000,
        attendance_allowance_cents=20000,
        below_norm_policy="pro_rata",
    )
    entries = [
        DailyEntry(date="2026-03-01", present=True, kg=12.0),  # 12/18 * 135000 = 90000 cents
        DailyEntry(date="2026-03-02", present=True, kg=20.0),  # 135000 cents
    ]
    payslip = compute_payslip(entries, rules)
    assert payslip.days_present == 2
    assert payslip.below_norm_days == 1
    # Day 1: 90000 cents; Day 2: 135000 cents -> 225000 cents
    assert payslip.basic_pay == 90000 + 135000
    assert payslip.over_kilo_pay == 2 * 8000
    assert payslip.allowances == 2 * 20000
    assert payslip.gross == 225000 + 16000 + 40000
    # EPF on 225000 * 8% = 18000 cents
    assert payslip.epf_employee == 18000


def test_below_norm_zero_kg_plucking() -> None:
    """Zero kg plucked on a plucking day with different below-norm policies."""
    entries = [DailyEntry(date="2026-03-01", present=True, kg=0.0)]

    # Half policy -> half day basic pay
    half_rules = WageRules(daily_rate_cents=135000, kg_norm=18.0, over_kilo_rate_cents=8000, below_norm_policy="half")
    slip_half = compute_payslip(entries, half_rules)
    assert slip_half.basic_pay == 67500
    assert slip_half.below_norm_days == 1

    # Pro-rata policy -> 0 cents basic pay
    pr_rules = WageRules(daily_rate_cents=135000, kg_norm=18.0, over_kilo_rate_cents=8000, below_norm_policy="pro_rata")
    slip_pr = compute_payslip(entries, pr_rules)
    assert slip_pr.basic_pay == 0
    assert slip_pr.below_norm_days == 1

    # Full policy -> full day basic pay
    full_rules = WageRules(daily_rate_cents=135000, kg_norm=18.0, over_kilo_rate_cents=8000, below_norm_policy="full")
    slip_full = compute_payslip(entries, full_rules)
    assert slip_full.basic_pay == 135000
    assert slip_full.below_norm_days == 1



def test_negative_advances_are_rejected() -> None:
    with pytest.raises(ValueError):
        compute_payslip([{"present": True, "kg": 20.0}], DEMO_WAGE_RULES, advances_cents=-100)
