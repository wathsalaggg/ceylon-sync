"""Tests for /api/extract endpoint with mocked Gemini client."""

import io
from unittest.mock import MagicMock
import pytest
from fastapi.testclient import TestClient

from app.api.extract import get_name_roster, get_vision_client
from app.main import app

client = TestClient(app)


def test_extract_invalid_file_type() -> None:
    """Non-image files must be rejected with 400."""
    response = client.post(
        "/api/extract",
        files={"file": ("notes.txt", b"plain text data", "text/plain")},
    )
    assert response.status_code == 400
    assert "Invalid file type" in response.json()["detail"]


def test_extract_empty_file() -> None:
    """Empty files must be rejected with 400."""
    response = client.post(
        "/api/extract",
        files={"file": ("empty.jpg", b"", "image/jpeg")},
    )
    assert response.status_code == 400
    assert "empty" in response.json()["detail"].lower()


def test_extract_oversized_file() -> None:
    """Files exceeding 10 MB must be rejected with 413."""
    eleven_mb = b"0" * (11 * 1024 * 1024)
    response = client.post(
        "/api/extract",
        files={"file": ("large.jpg", eleven_mb, "image/jpeg")},
    )
    assert response.status_code == 413
    assert "exceeds" in response.json()["detail"].lower()


def test_extract_success_and_flagging_logic() -> None:
    """Check that mocked Gemini extraction accurately flags rows needing review."""
    mock_gemini_client = MagicMock()
    mock_response = MagicMock()

    # Provide 6 distinct rows:
    # 1. Normal (high confidence, reasonable kg) -> needs_review=False
    # 2. Low confidence (< 0.85) -> needs_review=True
    # 3. Present with null kg -> needs_review=True
    # 4. Out-of-range kg (72.0 kg) -> needs_review=True
    # 5. Smudged value with has_correction=True -> needs_review=True
    # 6. Crossed-out value with has_correction=True and grade="C5" -> needs_review=True
    mock_response.text = """{
        "rows": [
            {
                "worker_no": "101",
                "name": "කමල්",
                "date": "2026-12-01",
                "kg": 22.5,
                "present": true,
                "confidence": 0.95,
                "raw_text": "101 කමල් 22.5",
                "has_correction": false,
                "grade": null
            },
            {
                "worker_no": "102",
                "name": "සුනිල්",
                "date": "2026-12-01",
                "kg": 18.0,
                "present": true,
                "confidence": 0.72,
                "raw_text": "102 සුනිල් 18?",
                "has_correction": false,
                "grade": null
            },
            {
                "worker_no": "103",
                "name": "மலர்",
                "date": "2026-12-01",
                "kg": null,
                "present": true,
                "confidence": 0.90,
                "raw_text": "103 மலர் -",
                "has_correction": false,
                "grade": null
            },
            {
                "worker_no": "104",
                "name": "පෙරේරා",
                "date": "2026-12-01",
                "kg": 72.0,
                "present": true,
                "confidence": 0.93,
                "raw_text": "104 පෙරේරා 72",
                "has_correction": false,
                "grade": null
            },
            {
                "worker_no": "105",
                "name": "ශිරාණි",
                "date": "2026-12-01",
                "kg": 17.5,
                "present": true,
                "confidence": 0.92,
                "raw_text": "105 ශිරාණි 17.5 (smudge)",
                "has_correction": true,
                "grade": null
            },
            {
                "worker_no": "106",
                "name": "ධම්මික",
                "date": "2026-12-01",
                "kg": 19.5,
                "present": true,
                "confidence": 0.94,
                "raw_text": "106 ධම්මික 15.5->19.5 C5",
                "has_correction": true,
                "grade": "C5"
            }
        ]
    }"""
    mock_gemini_client.models.generate_content.return_value = mock_response

    # Override dependency (no roster: this test covers the original flag rules only;
    # the name check has its own tests in test_name_check.py)
    app.dependency_overrides[get_vision_client] = lambda: mock_gemini_client
    app.dependency_overrides[get_name_roster] = lambda: None

    try:
        dummy_image = b"\xff\xd8\xff\xe0\x00\x10JFIF" + b"0" * 100
        response = client.post(
            "/api/extract",
            files={"file": ("checkroll.jpg", dummy_image, "image/jpeg")},
        )

        assert response.status_code == 200
        data = response.json()
        assert "rows" in data
        assert len(data["rows"]) == 6
        assert data["flagged_count"] == 5

        rows = data["rows"]
        # Row 0: clean
        assert rows[0]["worker_no"] == "101"
        assert rows[0]["needs_review"] is False
        assert len(rows[0]["review_reasons"]) == 0
        assert rows[0]["has_correction"] is False
        assert rows[0]["grade"] is None

        # Row 1: low confidence
        assert rows[1]["worker_no"] == "102"
        assert rows[1]["needs_review"] is True
        assert any("confidence" in r.lower() for r in rows[1]["review_reasons"])

        # Row 2: missing kg while present
        assert rows[2]["worker_no"] == "103"
        assert rows[2]["needs_review"] is True
        assert any("missing or unreadable" in r.lower() for r in rows[2]["review_reasons"])

        # Row 3: weight out of bounds
        assert rows[3]["worker_no"] == "104"
        assert rows[3]["needs_review"] is True
        assert any("outside" in r.lower() for r in rows[3]["review_reasons"])

        # Row 4: smudged value flagged via has_correction
        assert rows[4]["worker_no"] == "105"
        assert rows[4]["needs_review"] is True
        assert rows[4]["has_correction"] is True
        assert any("correction" in r.lower() for r in rows[4]["review_reasons"])

        # Row 5: crossed-out value flagged via has_correction and preserves grade
        assert rows[5]["worker_no"] == "106"
        assert rows[5]["needs_review"] is True
        assert rows[5]["has_correction"] is True
        assert rows[5]["grade"] == "C5"
        assert any("correction" in r.lower() for r in rows[5]["review_reasons"])
    finally:
        app.dependency_overrides.clear()


def test_extract_gemini_error_handling() -> None:
    """If Gemini service throws an error, return 502."""
    mock_gemini_client = MagicMock()
    mock_gemini_client.models.generate_content.side_effect = RuntimeError("Vertex AI unavailable")

    app.dependency_overrides[get_vision_client] = lambda: mock_gemini_client

    try:
        dummy_image = b"\xff\xd8\xff\xe0\x00\x10JFIF" + b"0" * 100
        response = client.post(
            "/api/extract",
            files={"file": ("checkroll.jpg", dummy_image, "image/jpeg")},
        )
        assert response.status_code == 502
        assert "extraction failed" in response.json()["detail"].lower()
    finally:
        app.dependency_overrides.clear()
