"""Tests for factory check and harvest reconciliation API endpoints."""

import json
from unittest.mock import MagicMock
import pytest
from fastapi.testclient import TestClient

from app.api.factory import get_factory_vision_client
from app.main import app

client = TestClient(app)


def test_get_demo_factory_check_success() -> None:
    response = client.get("/api/demo/factory/check")
    assert response.status_code == 200
    data = response.json()
    assert data["factory_name"] == "Demo Tea Factory"
    assert data["total_estate_kg"] == 5708.0
    assert data["total_factory_kg"] == 5624.5
    assert data["total_missing_kg"] == 83.5
    assert data["total_estimated_underpayment_cents"] == 1503000
    assert "Rs 15,030.00" in data["total_estimated_underpayment_display"]
    assert data["discrepancy_count"] == 3
    assert len(data["records"]) == 26


def test_post_factory_check_with_records_json() -> None:
    records = [
        {"date": "2026-03-02", "kg_accepted": 194.2, "rate_cents": 18000},
        {"date": "2026-03-03", "kg_accepted": 253.0, "rate_cents": 18000},
    ]

    response = client.post(
        "/api/factory/check",
        data={"records_json": json.dumps(records)},
    )
    assert response.status_code == 200
    data = response.json()
    assert len(data["records"]) >= 2
    assert "total_estate_kg" in data
    assert "total_factory_kg" in data


def test_post_factory_check_missing_inputs_rejected() -> None:
    response = client.post("/api/factory/check", data={})
    assert response.status_code == 400
    assert "either a factory slip image file or records_json" in response.json()["detail"].lower()


def test_post_factory_check_invalid_file_extension() -> None:
    response = client.post(
        "/api/factory/check",
        files={"file": ("slip.txt", b"date,kg\n2026-03-01,200", "text/plain")},
    )
    assert response.status_code == 415
    assert "unsupported file type" in response.json()["detail"].lower()


def test_post_factory_check_mock_vision_extraction() -> None:
    mock_client = MagicMock()
    mock_resp = MagicMock()
    mock_resp.text = json.dumps(
        {
            "factory_name": "Demo Tea Factory",
            "slip_no": "REC-001",
            "slips": [
                {
                    "date": "2026-03-02",
                    "kg": 194.2,
                    "rate": 180.0,
                    "amount": 34956.0,
                    "confidence": 0.95,
                    "raw_text": "2026-03-02 194.2kg @ Rs 180",
                }
            ],
        }
    )
    mock_client.models.generate_content.return_value = mock_resp

    app.dependency_overrides[get_factory_vision_client] = lambda: mock_client

    try:
        response = client.post(
            "/api/factory/check",
            files={"file": ("slip.jpg", b"\xff\xd8\xff\xe0" + b"0" * 100, "image/jpeg")},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["factory_name"] == "Demo Tea Factory"
        assert len(data["records"]) >= 1
    finally:
        app.dependency_overrides.clear()


@pytest.mark.parametrize(
    "bad",
    ["5", '{"no_slips": []}', '[{"foo": 1}]', '["x"]', '[{"date": "2026-03-02", "kg_accepted": -1}]'],
)
def test_post_factory_check_rejects_bad_records(bad: str) -> None:
    response = client.post("/api/factory/check", data={"records_json": bad})
    assert response.status_code == 422


def test_post_factory_check_rejects_invalid_json() -> None:
    response = client.post("/api/factory/check", data={"records_json": "[{"})
    assert response.status_code == 400
