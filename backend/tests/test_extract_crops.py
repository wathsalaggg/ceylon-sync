"""Crop-aware extraction rules: tea vs cinnamon."""

from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.ai.extract import CheckrollRow, build_prompt, compute_needs_review, flag_extraction_rows
from app.api.extract import get_vision_client
from app.main import app


def row(**kw) -> CheckrollRow:
    base = dict(worker_no="C001", name="x", date="2026-12-03", kg=2.0, present=True, confidence=0.95)
    base.update(kw)
    return CheckrollRow(**base)


def test_prompt_mentions_crop() -> None:
    assert "CINNAMON" in build_prompt("cinnamon")
    assert "TEA" in build_prompt("tea")


def test_cinnamon_weight_limit_is_lower_than_tea() -> None:
    assert compute_needs_review(0.95, 12.0, True, crop="tea")[0] is False
    flagged, reasons = compute_needs_review(0.95, 12.0, True, crop="cinnamon", grade="C5")
    assert flagged and any("cinnamon" in r for r in reasons)


def test_cinnamon_requires_known_grade() -> None:
    assert compute_needs_review(0.95, 2.0, True, crop="cinnamon", grade="C5") == (False, [])
    assert compute_needs_review(0.95, 2.0, True, crop="cinnamon", grade=None)[0] is True
    flagged, reasons = compute_needs_review(0.95, 2.0, True, crop="cinnamon", grade="Z9")
    assert flagged and "Z9" in reasons[0]


def test_absent_cinnamon_row_needs_no_grade() -> None:
    assert compute_needs_review(0.95, None, False, crop="cinnamon") == (False, [])


def test_flag_rows_reports_crop() -> None:
    result = flag_extraction_rows([row(grade="C5"), row(grade=None)], crop="cinnamon")
    assert result.crop == "cinnamon"
    assert result.flagged_count == 1


def test_extract_api_passes_crop_to_prompt() -> None:
    mock_client = MagicMock()
    mock_client.models.generate_content.return_value.text = (
        '{"rows":[{"worker_no":"C001","name":"x","date":"3","kg":2.2,"present":true,'
        '"confidence":0.95,"raw_text":"","has_correction":false,"grade":"C5"}]}'
    )
    app.dependency_overrides[get_vision_client] = lambda: mock_client
    try:
        response = TestClient(app).post(
            "/api/extract?crop=cinnamon",
            files={"file": ("page.jpg", b"fake-bytes", "image/jpeg")},
        )
    finally:
        app.dependency_overrides.clear()
    assert response.status_code == 200
    body = response.json()
    assert body["crop"] == "cinnamon"
    assert body["flagged_count"] == 0
    prompt = mock_client.models.generate_content.call_args.kwargs["contents"][1]
    assert "CINNAMON" in prompt


def test_extract_api_rejects_unknown_crop() -> None:
    response = TestClient(app).post(
        "/api/extract?crop=rubber",
        files={"file": ("page.jpg", b"fake-bytes", "image/jpeg")},
    )
    assert response.status_code == 422
