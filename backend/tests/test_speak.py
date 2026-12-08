"""Tests for the cached speak endpoint (TTS mocked)."""

from unittest.mock import patch

from fastapi.testclient import TestClient

from app.api import speak as speak_module
from app.main import app


def test_speak_generates_once_then_uses_cache(tmp_path) -> None:
    client = TestClient(app)
    app.dependency_overrides[speak_module.get_tts_client] = lambda: object()
    try:
        with patch.object(speak_module, "CACHE_DIR", tmp_path), \
             patch.object(speak_module, "generate_tts_wav", return_value=b"RIFFfake") as tts:
            r1 = client.post("/api/speak", json={"text": "ආයුබෝවන්", "lang": "si"})
            r2 = client.post("/api/speak", json={"text": "ආයුබෝවන්", "lang": "si"})
    finally:
        app.dependency_overrides.clear()
    assert r1.status_code == r2.status_code == 200
    assert r1.headers["content-type"] == "audio/wav"
    assert r1.content == b"RIFFfake"
    assert tts.call_count == 1
    assert len(list(tmp_path.glob("si-*.wav"))) == 1


def test_cache_path_depends_on_text_and_language(tmp_path) -> None:
    a = speak_module.cache_path("hello", "si", tmp_path)
    assert a != speak_module.cache_path("hello", "ta", tmp_path)
    assert a != speak_module.cache_path("hello!", "si", tmp_path)
    assert a == speak_module.cache_path(" hello ", "si", tmp_path)


def test_speak_rejects_long_or_bad_input() -> None:
    client = TestClient(app)
    assert client.post("/api/speak", json={"text": "x" * 401, "lang": "si"}).status_code == 422
    assert client.post("/api/speak", json={"text": "hi", "lang": "fr"}).status_code == 422
    assert client.post("/api/speak", json={"text": "", "lang": "si"}).status_code == 422


def test_speak_reports_tts_failure(tmp_path) -> None:
    app.dependency_overrides[speak_module.get_tts_client] = lambda: object()
    try:
        with patch.object(speak_module, "CACHE_DIR", tmp_path), \
             patch.object(speak_module, "generate_tts_wav", side_effect=RuntimeError("quota")):
            r = TestClient(app).post("/api/speak", json={"text": "unique-fail-text-123", "lang": "en"})
    finally:
        app.dependency_overrides.clear()
    assert r.status_code == 502


def test_speak_rejects_blank_text() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    response = TestClient(app).post("/api/speak", json={"text": "   ", "lang": "si"})
    assert response.status_code == 422
