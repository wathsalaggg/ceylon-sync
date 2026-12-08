"""Tests for harvest analytics and forecasts."""

import pytest
from fastapi.testclient import TestClient

from app.core.analytics import cinnamon_harvest_report, tea_harvest_report
from app.core.forecast import forecast_month, forecast_series, next_month
from app.data.cinnamon_loader import load_demo_cinnamon
from app.data.history import load_demo_history
from app.data.loader import load_demo_estate
from app.main import app


def test_tea_report_totals_match_blocks_and_days() -> None:
    r = tea_harvest_report(load_demo_estate())
    assert r.total_kg == pytest.approx(sum(b.total_kg for b in r.blocks), abs=0.5)
    assert r.total_kg == pytest.approx(sum(r.daily_kg.values()), abs=0.5)
    assert r.best_block in {"A", "B", "C"} and r.weakest_block in {"A", "B", "C"}
    assert len(r.attendance) == 12


def test_cinnamon_grade_shares_sum_to_100() -> None:
    r = cinnamon_harvest_report(load_demo_cinnamon())
    assert sum(r.grade_share_pct.values()) == pytest.approx(100, abs=0.5)


def test_next_month_rolls_year() -> None:
    assert next_month("2026-12") == "2027-01"
    assert next_month("2026-03") == "2026-04"


def test_forecast_series_point_and_range() -> None:
    months = [f"2025-{m:02d}" for m in range(1, 13)]
    values = [100.0] * 12
    f = forecast_series("x", months, values)
    assert f.month == "2026-01" and f.point == 100.0
    assert f.low <= f.point <= f.high


def test_forecast_needs_history() -> None:
    with pytest.raises(ValueError):
        forecast_series("x", ["2026-01", "2026-02"], [1.0, 2.0])


def test_demo_forecast_ranges_are_ordered() -> None:
    f = forecast_month(load_demo_history())
    assert f.month == "2026-04" and f.is_estimate
    for s in (f.tea_kg, f.cinnamon_kg, f.income_cents, f.costs_cents, f.left_over_cents):
        assert s.low <= s.point <= s.high


def test_insight_endpoints() -> None:
    c = TestClient(app)
    assert c.get("/api/demo/harvest/tea").status_code == 200
    assert c.get("/api/demo/harvest/cinnamon").json()["total_kg"] > 0
    assert c.get("/api/demo/forecast").json()["is_estimate"] is True


def test_demo_money_forecast_is_integer_cents() -> None:
    f = forecast_month(load_demo_history())
    for s in (f.income_cents, f.costs_cents, f.left_over_cents):
        assert all(type(v) is int for v in (s.point, s.low, s.high))
    assert f.left_over_cents.point == f.income_cents.point - f.costs_cents.point


def test_half_change_compares_daily_averages() -> None:
    from app.core.analytics import _half_change_pct

    # 3 equal days split 1 + 2: same daily yield means no change (was +100%).
    assert _half_change_pct(20.0, 1, 40.0, 2) == 0.0
    assert _half_change_pct(20.0, 1, 30.0, 1) == 50.0
    assert _half_change_pct(0.0, 0, 30.0, 1) == 0.0
