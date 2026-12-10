"""Tests for /api/ask/voice endpoint and voice pipeline (mocked models)."""

import base64
from unittest.mock import MagicMock
import pytest
from fastapi.testclient import TestClient

from app.api.ask_voice import get_voice_agent_client
from app.main import app

client = TestClient(app)


def test_ask_voice_empty_file_rejected() -> None:
    response = client.post(
        "/api/ask/voice",
        files={"file": ("recording.webm", b"", "audio/webm")},
    )
    assert response.status_code == 400
    assert "empty" in response.json()["detail"].lower()


def test_ask_voice_oversized_file_rejected() -> None:
    eleven_mb = b"0" * (11 * 1024 * 1024)
    response = client.post(
        "/api/ask/voice",
        files={"file": ("recording.webm", eleven_mb, "audio/webm")},
    )
    assert response.status_code == 413
    assert "exceeds" in response.json()["detail"].lower()


def test_ask_voice_success_flow() -> None:
    mock_client = MagicMock()

    # 1. Transcribe response
    transcribe_resp = MagicMock()
    transcribe_resp.text = "Who is the top plucker this month?"

    # 2. Agent chat response
    mock_chat = MagicMock()
    agent_resp = MagicMock()
    agent_resp.text = "The top plucker is Selvakumar with 653.4 kg."
    mock_chat.send_message.return_value = agent_resp
    mock_chat.get_history.return_value = []
    mock_client.chats.create.return_value = mock_chat

    # 3. TTS response
    tts_resp = MagicMock()
    tts_part = MagicMock()
    tts_part.inline_data.data = b"\x00\x00" * 480
    cand = MagicMock()
    cand.content.parts = [tts_part]
    tts_resp.candidates = [cand]

    spoken: list[str] = []

    def generate_content_mock(model, contents, **kwargs):
        if "tts" in model.lower():
            spoken.append(contents)
            return tts_resp
        return transcribe_resp

    mock_client.models.generate_content.side_effect = generate_content_mock

    app.dependency_overrides[get_voice_agent_client] = lambda: mock_client

    try:
        dummy_audio = b"\x1a\x45\xdf\xa3" + b"0" * 200
        response = client.post(
            "/api/ask/voice",
            files={"file": ("question.webm", dummy_audio, "audio/webm")},
        )

        assert response.status_code == 200
        data = response.json()
        assert data["transcript"] == "Who is the top plucker this month?"
        # The legacy chat path calls no tools, so "653.4" cannot be checked: the
        # safe message replaces the answer, and that is what gets spoken.
        assert data["verified"] is False
        assert data["unverified_numbers"] == ["653.4"]
        assert "Selvakumar" in data["unchecked_answer"]
        assert "could not check" in data["answer"]
        assert spoken == [data["answer"]]
        assert "audio_b64" in data
        # Verify audio_b64 is valid base64 and starts with WAV RIFF header
        audio_bytes = base64.b64decode(data["audio_b64"])
        assert audio_bytes.startswith(b"RIFF")
    finally:
        app.dependency_overrides.clear()


def _tts_and_transcribe_client(transcript: str, spoken: list[str]) -> MagicMock:
    from unittest.mock import AsyncMock
    from google.genai import types

    mock_client = MagicMock()
    mock_client.vertexai = False

    transcribe_resp = MagicMock()
    transcribe_resp.text = transcript
    tts_resp = MagicMock()
    tts_part = MagicMock()
    tts_part.inline_data.data = b"\x00\x00" * 480
    cand = MagicMock()
    cand.content.parts = [tts_part]
    tts_resp.candidates = [cand]

    def generate_content_mock(model, contents, **kwargs):
        if "tts" in model.lower():
            spoken.append(contents)
            return tts_resp
        return transcribe_resp

    mock_client.models.generate_content.side_effect = generate_content_mock

    def model_turn(part: types.Part) -> types.GenerateContentResponse:
        return types.GenerateContentResponse(
            candidates=[
                types.Candidate(
                    content=types.Content(role="model", parts=[part]),
                    finish_reason=types.FinishReason.STOP,
                )
            ]
        )

    mock_client.aio = MagicMock()
    mock_client.aio.models = MagicMock()
    mock_client._model_turn = model_turn
    mock_client.aio.models.generate_content = AsyncMock()
    return mock_client


@pytest.mark.parametrize(
    "lang, final_text, verified",
    [
        ("en", "The top plucker is W007 with 653.4 kg.", True),
        ("si", "W007 කිලෝ 999.9ක් නෙළා ඇත.", False),
    ],
)
def test_ask_voice_number_check_with_tools(lang: str, final_text: str, verified: bool) -> None:
    from google.genai import types

    spoken: list[str] = []
    mock_client = _tts_and_transcribe_client("Who is the top plucker?", spoken)
    mock_client.aio.models.generate_content.side_effect = [
        mock_client._model_turn(types.Part.from_function_call(name="top_pluckers", args={"limit": 3})),
        mock_client._model_turn(types.Part.from_text(text=final_text)),
    ]
    app.dependency_overrides[get_voice_agent_client] = lambda: mock_client
    try:
        response = client.post(
            f"/api/ask/voice?lang={lang}",
            files={"file": ("q.webm", b"\x1a\x45\xdf\xa3" + b"0" * 200, "audio/webm")},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["verified"] is verified
        assert len(data["tool_calls"]) == 1
        if verified:
            assert data["answer"] == final_text
            assert data["unchecked_answer"] is None
        else:
            assert data["unverified_numbers"] == ["999.9"]
            assert data["unchecked_answer"] == final_text
            assert "999.9" not in data["answer"]
            assert "වාර්තා" in data["answer"]  # Sinhala safe message
        # Whatever is shown is exactly what is spoken.
        assert spoken == [data["answer"]]
    finally:
        app.dependency_overrides.clear()
