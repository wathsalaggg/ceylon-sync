"""Tests for the deterministic cinnamon peeler pay engine."""

import pytest

from app.core.cinnamon import CinnamonEntry, CinnamonRules, compute_cinnamon_payslip

PIECE = CinnamonRules(
    pay_model="piece_rate",
    grade_rates_cents={"Alba": 100000, "C5": 60000, "H1": 40000},
)
SHARE = CinnamonRules(
    pay_model="share",
    sale_prices_cents={"Alba": 300000, "C5": 200000},
    share_pct=50,
)


def e(date: str, grade: str | None, kg: float | None, present: bool = True) -> CinnamonEntry:
    return CinnamonEntry(date=date, grade=grade, kg=kg, present=present)


def test_piece_rate_by_grade() -> None:
    slip = compute_cinnamon_payslip(
        [e("1", "C5", 2.0), e("2", "C5", 1.5), e("3", "Alba", 1.1), e("4", None, None, present=False)],
        PIECE,
    )
    assert slip.days_present == 3
    assert slip.total_kg == pytest.approx(4.6)
    by_grade = {line.grade: line.amount_cents for line in slip.grade_lines}
    assert by_grade == {"Alba": 110000, "C5": 210000}  # 1.1 x 1000.00 ; 3.5 x 600.00
    assert slip.gross == 320000
    assert slip.net == 320000
    assert all(isinstance(v, int) for v in (slip.gross, slip.net))


def test_share_model_splits_sale_value() -> None:
    slip = compute_cinnamon_payslip([e("1", "C5", 2.0), e("2", "Alba", 1.0)], SHARE)
    assert slip.sale_value_cents == 2 * 200000 + 300000
    assert slip.gross == 350000  # 50% of Rs 7,000.00
    assert slip.pay_model == "share"


def test_unpriced_grade_is_flagged_not_paid() -> None:
    slip = compute_cinnamon_payslip([e("1", "M5", 1.8), e("2", "C5", 1.0)], PIECE)
    assert slip.unpriced_grades == ["M5"]
    assert slip.gross == 60000
    assert any("M5" in line and "needs review" in line for line in slip.breakdown)


def test_missing_grade_goes_to_ungraded_review() -> None:
    slip = compute_cinnamon_payslip([e("1", None, 1.0)], PIECE)
    assert slip.unpriced_grades == ["UNGRADED"]
    assert slip.gross == 0


def test_rounding_half_up_to_whole_cents() -> None:
    rules = CinnamonRules(pay_model="piece_rate", grade_rates_cents={"C5": 33333})
    slip = compute_cinnamon_payslip([e("1", "C5", 0.15)], rules)
    assert slip.gross == 5000  # 0.15 x 333.33 = 49.9995 -> 50.00


def test_epf_only_when_applicable() -> None:
    rules = PIECE.model_copy(update={"epf_applicable": True})
    slip = compute_cinnamon_payslip([e("1", "C5", 1.0)], rules)
    assert slip.epf_employee == 4800
    assert slip.epf_employer == 7200
    assert slip.etf == 1800
    assert slip.net == 60000 - 4800
    assert compute_cinnamon_payslip([e("1", "C5", 1.0)], PIECE).epf_employee == 0


def test_advance_larger_than_pay_is_carried_forward() -> None:
    slip = compute_cinnamon_payslip([e("1", "C5", 1.0)], PIECE, advances_cents=100000)
    assert slip.net == 0
    assert slip.advance_deducted == 60000
    assert slip.advance_carried_forward == 40000
    assert slip.has_advance_carried_forward is True


def test_negative_advance_rejected() -> None:
    with pytest.raises(ValueError):
        compute_cinnamon_payslip([], PIECE, advances_cents=-1)


def test_no_entries_is_zero_pay() -> None:
    slip = compute_cinnamon_payslip([], PIECE)
    assert slip.gross == slip.net == slip.days_present == 0
