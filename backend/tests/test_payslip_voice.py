"""Tests for spoken payslip generation and audio endpoints (mocked models)."""

import io
from pathlib import Path
from unittest.mock import MagicMock
import pytest
from fastapi.testclient import TestClient

from app.ai.payslip_voice import (
    CACHE_DIR,
    ensure_wav,
    generate_payslip_explanation,
    get_deterministic_explanation,
    get_or_generate_spoken_payslip,
    verify_explanation_amounts,
)
from app.api.payslip_audio import get_voice_client
from app.core.wages import Payslip
from app.main import app

client = TestClient(app)


@pytest.fixture
def sample_payslip() -> Payslip:
    return Payslip(
        worker_no="W001",
        worker_name="කුමාර බණ්ඩාර",
        days_present=20,
        total_kg=400.0,
        over_kg=40.0,
        basic_pay=2700000,  # Rs 27,000.00
        over_kilo_pay=320000,  # Rs 3,200.00
        allowances=400000,  # Rs 4,000.00
        gross=3420000,  # Rs 34,200.00
        epf_employee=216000,  # Rs 2,160.00
        epf_employer=324000,
        etf=81000,
        advances=500000,  # Rs 5,000.00
        advance_deducted=500000,
        advance_carried_forward=0,
        net=2704000,  # Rs 27,040.00
        breakdown=["Sample line"],
    )


def test_ensure_wav_with_existing_header() -> None:
    riff_data = b"RIFF\x24\x00\x00\x00WAVEfmt \x10\x00\x00\x00" + b"\x00" * 32
    assert ensure_wav(riff_data) == riff_data


def test_ensure_wav_from_raw_pcm() -> None:
    raw_pcm = b"\x00\x00" * 480  # 480 samples of 16-bit mono
    wav_result = ensure_wav(raw_pcm, sample_rate=24000)
    assert wav_result.startswith(b"RIFF")
    assert b"WAVE" in wav_result
    assert len(wav_result) == len(raw_pcm) + 44  # Standard 44-byte header


def test_verify_explanation_amounts(sample_payslip: Payslip) -> None:
    # Text containing all required amounts: 27,000, 3,200, 4,000, 34,200, 2,160, 5,000, 27,040
    valid_text = (
        "Hello කුමාර, basic is 27,000, over kilo 3,200, allowance 4,000, "
        "gross is 34,200, EPF is 2,160, advance 5,000, net is 27,040."
    )
    assert verify_explanation_amounts(valid_text, sample_payslip) is True

    # Missing net amount (27,040 omitted or altered to 30,000)
    invalid_text = (
        "Hello කුමාර, basic is 27,000, over kilo 3,200, allowance 4,000, "
        "gross is 34,200, EPF is 2,160, advance 5,000, net is 30,000."
    )
    assert verify_explanation_amounts(invalid_text, sample_payslip) is False


def test_deterministic_explanation_accuracy(sample_payslip: Payslip) -> None:
    si_text = get_deterministic_explanation(sample_payslip, "si")
    ta_text = get_deterministic_explanation(sample_payslip, "ta")

    assert verify_explanation_amounts(si_text, sample_payslip) is True
    assert verify_explanation_amounts(ta_text, sample_payslip) is True
    assert "27,040" in si_text
    assert "27,040" in ta_text


def test_generate_payslip_explanation_fallback_on_bad_model_output(sample_payslip: Payslip) -> None:
    mock_client = MagicMock()
    mock_response = MagicMock()
    # Model dropped numbers:
    mock_response.text = "ඔබට හොඳ වැටුපක් ලැබී ඇත. ස්තූතියි!"
    mock_client.models.generate_content.return_value = mock_response

    result = generate_payslip_explanation(sample_payslip, lang="si", client=mock_client)
    # Must fallback to deterministic template containing all numbers
    assert "27,040" in result
    assert "27,000" in result
    assert verify_explanation_amounts(result, sample_payslip) is True


def test_payslip_audio_api_endpoint(tmp_path: Path) -> None:
    mock_client = MagicMock()

    # Mock FAST_MODEL text generation
    text_response = MagicMock()
    text_response.text = (
        "ආයුබෝවන් කුමාර බණ්ඩාර. මූලික වැටුප 27,000. දළ ආදායම 34,200. "
        "EPF 2,160. අත්තිකාරම් 5,000. අමතර දළු 3,200. දීමනා 4,000. ශුද්ධ වැටුප 27,040."
    )

    # Mock TTS_MODEL audio generation
    tts_response = MagicMock()
    fake_part = MagicMock()
    fake_part.inline_data.data = b"\x01\x00" * 2400
    candidate = MagicMock()
    candidate.content.parts = [fake_part]
    tts_response.candidates = [candidate]

    def side_effect(model, contents, **kwargs):
        if "tts" in model.lower():
            return tts_response
        return text_response

    mock_client.models.generate_content.side_effect = side_effect

    app.dependency_overrides[get_voice_client] = lambda: mock_client

    try:
        # POST call
        response = client.post("/api/payslip/W001/audio?lang=si")
        assert response.status_code == 200
        assert response.headers["content-type"] == "audio/wav"
        assert response.content.startswith(b"RIFF")

        # Worker not found
        not_found = client.post("/api/payslip/NON_EXISTENT_ID/audio?lang=si")
        assert not_found.status_code == 404

        # Invalid language
        bad_lang = client.post("/api/payslip/W001/audio?lang=fr")
        assert bad_lang.status_code == 422
    finally:
        app.dependency_overrides.clear()


def test_verify_rejects_altered_or_extra_numbers(sample_payslip: Payslip) -> None:
    base = "basic 27,000, over kilo 3,200, allowance 4,000, gross 34,200, EPF 2,160, advance 5,000, net 27,040."
    assert verify_explanation_amounts(base, sample_payslip) is True
    # Every amount padded with a wrong leading digit used to pass a substring check.
    padded = "basic 927,000, over kilo 93,200, allowance 94,000, gross 934,200, EPF 92,160, advance 95,000, net 927,040."
    assert verify_explanation_amounts(padded, sample_payslip) is False
    # An invented extra number is rejected.
    assert verify_explanation_amounts(base + " Bonus 1,500.", sample_payslip) is False
    # Days, kg and EPF percent are fine to mention.
    assert verify_explanation_amounts(base + " 20 days, 400.0 kg, EPF 8%.", sample_payslip) is True
