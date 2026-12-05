"""Tests for deterministic estate-to-factory harvest reconciliation."""

import pytest
from app.core.reconcile import reconcile_estate_and_factory


def test_reconcile_exact_matches() -> None:
    estate_totals = {
        "2026-03-01": 200.0,
        "2026-03-02": 250.0,
    }
    factory_records = [
        {"date": "2026-03-01", "kg_accepted": 200.0, "rate_cents": 18000},
        {"date": "2026-03-02", "kg_accepted": 250.0, "rate_cents": 18000},
    ]

    report = reconcile_estate_and_factory(estate_totals, factory_records)
    assert report.total_estate_kg == 450.0
    assert report.total_factory_kg == 450.0
    assert report.total_missing_kg == 0.0
    assert report.total_estimated_underpayment_cents == 0
    assert report.discrepancy_count == 0
    assert report.records[0].status == "matched"


def test_reconcile_deliberate_shortage() -> None:
    estate_totals = {
        "2026-03-05": 209.1,
    }
    factory_records = [
        {"date": "2026-03-05", "kg_accepted": 184.1, "rate_cents": 18000},
    ]

    report = reconcile_estate_and_factory(estate_totals, factory_records)
    assert report.total_estate_kg == 209.1
    assert report.total_factory_kg == 184.1
    assert report.total_missing_kg == 25.0
    # 25.0 kg * Rs 180.00 = 450,000 cents (Rs 4,500.00)
    assert report.total_estimated_underpayment_cents == 450000
    assert "Rs 4,500.00" in report.total_estimated_underpayment_display
    assert report.discrepancy_count == 1
    assert report.records[0].is_discrepancy is True
    assert report.records[0].status == "shortage"


def test_reconcile_tolerance_moisture_loss() -> None:
    # 0.3 kg difference is within 0.5 kg moisture loss tolerance
    estate_totals = {"2026-03-01": 200.0}
    factory_records = [{"date": "2026-03-01", "kg_accepted": 199.7, "rate_cents": 18000}]

    report = reconcile_estate_and_factory(estate_totals, factory_records, tolerance_kg=0.5)
    assert report.discrepancy_count == 0
    assert report.records[0].status == "matched"
    assert report.total_estimated_underpayment_cents == 0
