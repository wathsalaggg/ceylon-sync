"""Tests for factory slip review flags (confidence, corrections, impossible values)."""

import json
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.ai.factory_extract import (
    MAX_SLIP_DAILY_KG,
    FactorySlipItem,
    compute_slip_review,
    review_slip_item,
)
from app.api.factory import get_factory_vision_client
from app.main import app

client = TestClient(app)


def _codes(**kw) -> list[str]:
    base = {"date": "2026-03-02", "kg": 194.2, "confidence": 0.95}
    base.update(kw)
    return compute_slip_review(**base)[0]


def test_clean_row_is_not_flagged() -> None:
    codes, reasons = compute_slip_review(date="2026-03-02", kg=194.2, confidence=0.95, delivered_kg=200.0)
    assert codes == [] and reasons == []


def test_confidence_threshold_is_085() -> None:
    assert _codes(confidence=0.85) == []
    assert _codes(confidence=0.84) == ["low_confidence"]


def test_correction_flagged() -> None:
    assert _codes(has_correction=True) == ["correction"]


@pytest.mark.parametrize(
    ("kg", "code"),
    [(None, "kg_missing"), (-3.0, "kg_negative"), (MAX_SLIP_DAILY_KG + 1, "kg_too_high")],
)
def test_bad_kg_flagged(kg, code) -> None:
    assert _codes(kg=kg) == [code]


def test_max_daily_kg_itself_is_allowed() -> None:
    assert _codes(kg=MAX_SLIP_DAILY_KG) == []


def test_accepted_more_than_delivered_flagged() -> None:
    assert _codes(kg=250.0, delivered_kg=200.0) == ["accepted_over_delivered"]
    # small scale noise is fine, and accepted below delivered is normal
    assert _codes(kg=200.5, delivered_kg=200.0) == []
    assert _codes(kg=180.0, delivered_kg=200.0) == []


@pytest.mark.parametrize("bad_date", [None, "", "2026-03-??", "02/03", "2026-02-30"])
def test_unreadable_date_flagged(bad_date) -> None:
    assert _codes(date=bad_date) == ["date_unreadable"]


def test_reasons_are_human_readable_and_match_codes() -> None:
    item = FactorySlipItem(date=None, kg=None, confidence=0.4, has_correction=True)
    review = review_slip_item(item)
    assert review.needs_review
    assert review.review_codes == ["low_confidence", "correction", "kg_missing", "date_unreadable"]
    assert len(review.review_reasons) == 4
    assert "0.40" in review.review_reasons[0]


def test_demo_check_flags_rows_but_keeps_totals() -> None:
    data = client.get("/api/demo/factory/check").json()
    # The maths is unchanged by review flags.
    assert data["total_estimated_underpayment_cents"] == 1503000
    assert data["total_factory_kg"] == 5624.5
    assert data["needs_review_count"] == 2
    assert data["provisional"] is True
    flagged = {r["date"]: r for r in data["records"] if r["needs_review"]}
    assert set(flagged) == {"2026-03-17", "2026-03-24"}
    assert flagged["2026-03-17"]["review_codes"] == ["low_confidence"]
    assert flagged["2026-03-17"]["confidence"] == 0.78
    assert flagged["2026-03-24"]["review_codes"] == ["correction"]
    assert {r["date"] for r in data["slip_reviews"]} == {"2026-03-17", "2026-03-24"}


def test_records_json_without_flags_is_not_provisional() -> None:
    records = [{"date": "2026-03-02", "kg_accepted": 194.2, "rate_cents": 18000}]
    data = client.post("/api/factory/check", data={"records_json": json.dumps(records)}).json()
    assert data["needs_review_count"] == 0
    assert data["provisional"] is False
    assert all(not r["needs_review"] for r in data["records"])


def test_records_json_confidence_is_respected() -> None:
    records = [{"date": "2026-03-02", "kg_accepted": 194.2, "confidence": 0.5}]
    data = client.post("/api/factory/check", data={"records_json": json.dumps(records)}).json()
    assert data["needs_review_count"] == 1
    assert data["provisional"] is True


def _mock_vision(slips: list[dict]) -> MagicMock:
    mock_client = MagicMock()
    mock_resp = MagicMock()
    mock_resp.text = json.dumps({"factory_name": "Hill Factory", "slip_no": "R-9", "slips": slips})
    mock_client.models.generate_content.return_value = mock_resp
    return mock_client


def test_vision_slip_flags_and_provisional_total() -> None:
    slips = [
        {"date": "2026-03-02", "kg": 194.2, "rate": 180.0, "confidence": 0.95},
        {"date": "2026-03-05", "kg": 184.1, "rate": 180.0, "confidence": 0.62},
        {"date": "2026-03-06", "kg": 253.3, "delivered_kg": 240.0, "rate": 180.0, "confidence": 0.9},
        {"date": None, "kg": 210.0, "rate": 180.0, "confidence": 0.9},
        {"date": "2026-03-07", "kg": None, "rate": 180.0, "confidence": 0.3, "has_correction": True},
    ]
    app.dependency_overrides[get_factory_vision_client] = lambda: _mock_vision(slips)
    try:
        response = client.post(
            "/api/factory/check",
            files={"file": ("slip.jpg", b"\xff\xd8\xff\xe0" + b"0" * 100, "image/jpeg")},
        )
    finally:
        app.dependency_overrides.clear()

    assert response.status_code == 200
    data = response.json()
    assert data["needs_review_count"] == 4
    assert data["provisional"] is True
    by_date = {r["date"]: r for r in data["records"]}
    # Flagged row with numbers is kept in the maths, and marked.
    assert by_date["2026-03-05"]["factory_kg"] == 184.1
    assert by_date["2026-03-05"]["needs_review"] is True
    assert by_date["2026-03-05"]["review_codes"] == ["low_confidence"]
    assert by_date["2026-03-06"]["review_codes"] == ["accepted_over_delivered"]
    assert by_date["2026-03-02"]["needs_review"] is False
    # Rows that cannot be placed on a day are still reported for checking.
    review_codes = [r["review_codes"] for r in data["slip_reviews"]]
    assert ["date_unreadable"] in review_codes
    assert ["low_confidence", "correction", "kg_missing"] in review_codes
    # Slip with no kg for 03-07 contributes 0 kg, not a guessed value.
    assert by_date["2026-03-07"]["factory_kg"] == 0.0
    assert by_date["2026-03-07"]["needs_review"] is True


def test_vision_negative_kg_is_flagged_not_crash() -> None:
    slips = [{"date": "2026-03-02", "kg": -5.0, "confidence": 0.95}]
    app.dependency_overrides[get_factory_vision_client] = lambda: _mock_vision(slips)
    try:
        response = client.post(
            "/api/factory/check",
            files={"file": ("slip.jpg", b"\xff\xd8\xff\xe0" + b"0" * 100, "image/jpeg")},
        )
    finally:
        app.dependency_overrides.clear()
    assert response.status_code == 200
    data = response.json()
    assert data["provisional"] is True
    assert data["slip_reviews"][0]["review_codes"] == ["kg_negative"]
