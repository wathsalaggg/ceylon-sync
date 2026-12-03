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

    def generate_content_mock(model, contents, **kwargs):
        if "tts" in model.lower():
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
        assert "Selvakumar" in data["answer"]
        assert "audio_b64" in data
        # Verify audio_b64 is valid base64 and starts with WAV RIFF header
        audio_bytes = base64.b64decode(data["audio_b64"])
        assert audio_bytes.startswith(b"RIFF")
    finally:
        app.dependency_overrides.clear()
