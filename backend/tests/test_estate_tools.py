"""Tests for estate analysis tools (ADK tools)."""

import pytest
from app.ai.estate_tools import (
    advances_due,
    block_yield,
    payroll_summary,
    top_pluckers,
    worker_totals,
)


def test_worker_totals_found() -> None:
    result = worker_totals("W001")
    assert "error" not in result
    assert result["worker_no"] == "W001"
    assert result["days_present"] > 0
    assert result["total_kg"] > 0
    assert result["avg_kg_per_day"] > 0
    assert isinstance(result["advances_cents"], int)
    assert "Rs" in result["advances_display"]


def test_worker_totals_case_insensitive() -> None:
    result = worker_totals("w001")
    assert "error" not in result
    assert result["worker_no"] == "W001"


def test_worker_totals_not_found() -> None:
    result = worker_totals("UNKNOWN_BADGE")
    assert "error" in result
    assert "not found" in result["error"].lower()


def test_top_pluckers() -> None:
    top5 = top_pluckers(limit=5)
    assert len(top5) == 5

    # Check rank ordering
    for idx, item in enumerate(top5, start=1):
        assert item["rank"] == idx

    # Check descending sort
    for i in range(len(top5) - 1):
        assert top5[i]["total_kg"] >= top5[i + 1]["total_kg"]


def test_block_yield() -> None:
    yield_data = block_yield()
    assert yield_data["estate_id"] == "EST-DEMO-01"
    assert yield_data["total_leaf_kg"] > 0
    assert yield_data["total_workers"] == 12
    assert yield_data["active_pluckers"] > 0
    assert yield_data["days_recorded"] > 0
    assert yield_data["best_day"]["date"] is not None
    assert yield_data["best_day"]["harvest_kg"] > 0


def test_payroll_summary() -> None:
    summary = payroll_summary()
    assert summary["worker_count"] == 12
    assert summary["total_days_worked"] > 0
    assert summary["total_leaf_kg"] > 0
    assert summary["basic_pay_cents"] > 0
    assert "Rs" in summary["basic_pay_display"]
    assert summary["gross_cents"] > 0
    assert summary["epf_employee_cents"] > 0
    assert summary["net_payable_cents"] > 0
    assert "Rs" in summary["net_payable_display"]


def test_advances_due() -> None:
    advances = advances_due()
    assert len(advances) > 0

    # Ensure all have advances > 0
    for item in advances:
        assert item["advances_cents"] > 0
        assert "Rs" in item["advances_display"]

    # Ensure descending order
    for i in range(len(advances) - 1):
        assert advances[i]["advances_cents"] >= advances[i + 1]["advances_cents"]
