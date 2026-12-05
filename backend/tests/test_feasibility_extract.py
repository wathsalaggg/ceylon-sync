"""Tests for feasibility extraction models and validation."""

import pytest
from pydantic import ValidationError
from scripts.feasibility_extract import CheckrollExtraction, CheckrollRow


def test_checkroll_row_validation_success() -> None:
    """Verify valid CheckrollRow fields and serialization."""
    row = CheckrollRow(
        worker_no="W-101",
        name="කමල් පෙරේරා",
        date="2026-12-01",
        kg=24.5,
        present=True,
        confidence=0.92,
        raw_text="101 කමල් පෙරේරා 24.5",
    )
    assert row.worker_no == "W-101"
    assert row.kg == 24.5
    assert row.confidence == 0.92


def test_checkroll_row_unreadable_kg_null() -> None:
    """Verify unreadable checkroll cell allows kg=None and low confidence."""
    row = CheckrollRow(
        worker_no="W-102",
        name="செந்தில்",
        date="2026-12-01",
        kg=None,
        present=True,
        confidence=0.40,
        raw_text="102 செந்தில் [smudged]",
    )
    assert row.kg is None
    assert row.confidence < 0.85


def test_checkroll_row_confidence_bounds() -> None:
    """Verify confidence must be in range 0.0 to 1.0."""
    with pytest.raises(ValidationError):
        CheckrollRow(
            worker_no="W-103",
            name="Rani",
            date="2026-12-01",
            kg=18.0,
            present=True,
            confidence=1.5,  # Invalid: > 1.0
            raw_text="103 Rani 18",
        )


def test_checkroll_row_has_correction_and_grade() -> None:
    """Verify has_correction and grade fields for smudged/corrected rows and cinnamon grades."""
    row = CheckrollRow(
        worker_no="W-104",
        name="ධම්මික",
        date="2026-12-01",
        kg=19.5,
        present=True,
        confidence=0.94,
        raw_text="104 ධම්මික 15.5->19.5 Alba",
        has_correction=True,
        grade="Alba",
    )
    assert row.has_correction is True
    assert row.grade == "Alba"


def test_checkroll_extraction_container() -> None:
    """Verify extraction container parses multiple rows."""
    data = {
        "rows": [
            {
                "worker_no": "1",
                "name": "Sunil",
                "date": "1",
                "kg": 22.0,
                "present": True,
                "confidence": 0.95,
                "raw_text": "1 Sunil 22",
            }
        ]
    }
    extraction = CheckrollExtraction.model_validate(data)
    assert len(extraction.rows) == 1
    assert extraction.rows[0].worker_no == "1"
