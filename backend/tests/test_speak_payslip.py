"""The on-screen payslip (from a photo-based payroll) is the one that gets spoken."""

from unittest.mock import patch

from fastapi.testclient import TestClient

from app.ai.payslip_voice import get_cached_audio_path, payslip_digest
from app.api.payslip_audio import get_voice_client
from app.main import app


def _photo_payroll_payslip() -> dict:
    """Run the real payroll on confirmed photo rows that are NOT in the demo estate."""
    rows = [
        {"worker_no": "W009", "name": "Photo Worker", "date": "2026-12-02", "kg": 24.0, "present": True},
        {"worker_no": "W009", "name": "Photo Worker", "date": "2026-12-03", "kg": 19.5, "present": True},
    ]
    res = TestClient(app).post("/api/payroll", json={"rows": rows})
    assert res.status_code == 200
    return res.json()["payslips"][0]


def test_speaks_exactly_the_payslip_sent() -> None:
    payslip = _photo_payroll_payslip()
    app.dependency_overrides[get_voice_client] = lambda: object()
    try:
        with patch(
            "app.api.payslip_audio.get_or_generate_spoken_payslip", return_value=b"RIFFfake"
        ) as speak:
            res = TestClient(app).post("/api/payslip/audio", json={"payslip": payslip, "lang": "si"})
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 200
    assert res.headers["content-type"] == "audio/wav"
    spoken = speak.call_args.kwargs["payslip"]
    assert spoken.worker_no == "W009"
    assert spoken.net == payslip["net"]
    assert spoken.total_kg == payslip["total_kg"]
    assert speak.call_args.kwargs["lang"] == "si"


def test_rejects_bad_language() -> None:
    payslip = _photo_payroll_payslip()
    res = TestClient(app).post("/api/payslip/audio", json={"payslip": payslip, "lang": "fr"})
    assert res.status_code == 422


def test_audio_cache_changes_when_pay_changes() -> None:
    """Same worker, different pay: the cached audio must not be reused."""
    from app.core.wages import Payslip

    first = Payslip.model_validate(_photo_payroll_payslip())
    second = first.model_copy(update={"net": first.net + 100})
    assert payslip_digest(first) != payslip_digest(second)
    assert get_cached_audio_path("W009", "ta", payslip_digest(first)) != get_cached_audio_path(
        "W009", "ta", payslip_digest(second)
    )
