"""Tests for demo estate dataset and loader."""

import pytest
from app.data.loader import compute_demo_payroll, load_demo_estate


def test_load_demo_estate() -> None:
    data = load_demo_estate()
    assert data.estate_id == "EST-DEMO-01"
    assert "Demo" in data.estate_name
    assert len(data.workers) == 12

    # Verify both Sinhala and Tamil names exist
    names = [w.name for w in data.workers]
    # Check for Sinhala script range (0x0D80 to 0x0DFF)
    has_sinhala = any(any("\u0d80" <= ch <= "\u0dff" for ch in n) for n in names)
    # Check for Tamil script range (0x0B80 to 0x0BFF)
    has_tamil = any(any("\u0b80" <= ch <= "\u0bff" for ch in n) for n in names)

    assert has_sinhala, "Demo estate dataset must contain Sinhala worker names"
    assert has_tamil, "Demo estate dataset must contain Tamil worker names"


def test_compute_demo_payroll() -> None:
    payslips = compute_demo_payroll()
    assert len(payslips) == 12

    for slip in payslips:
        assert slip.worker_no is not None
        assert slip.worker_name is not None
        assert slip.days_present > 0
        assert slip.total_kg > 0
        assert slip.basic_pay > 0
        assert slip.gross > 0
        assert slip.epf_employee > 0
        assert slip.epf_employer > 0
        assert slip.etf > 0
        assert slip.net >= 0
        assert len(slip.breakdown) >= 9


def test_estate_totals_skip_present_rows_without_kg() -> None:
    """A present worker with no kg recorded (e.g. non-plucking duty) must not crash totals."""
    from app.core.wages import DailyEntry
    from app.data.loader import DemoEstateData, WorkerDemoData, get_demo_estate_totals_by_date

    data = DemoEstateData(
        estate_id="T",
        estate_name="Test",
        month="2026-03",
        workers=[
            WorkerDemoData(
                worker_no="W1",
                name="Test",
                entries=[
                    DailyEntry(date="2026-03-01", present=True, kg=None),
                    DailyEntry(date="2026-03-01", present=True, kg=10.5),
                ],
            )
        ],
    )
    assert get_demo_estate_totals_by_date(data) == {"2026-03-01": 10.5}
