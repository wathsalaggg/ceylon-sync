"""Tests for AI models constants and client configuration."""

import importlib
import os
from unittest.mock import patch
import pytest

from app.ai import models
from app.ai.client import get_client, uses_vertex_ai


def _reload_models(env: dict[str, str]):
    with patch.dict(os.environ, env, clear=True):
        return importlib.reload(models)


def test_model_defaults_without_overrides() -> None:
    """With nothing in the environment, the Vertex AI defaults are used."""
    try:
        m = _reload_models({})
        assert m.VISION_MODEL == "gemini-4-neon"
        assert m.FAST_MODEL == "gemini-3.8-flash"
        assert m.TTS_MODEL == "gemini-3.8-flash-tts"
    finally:
        importlib.reload(models)


def test_model_names_can_be_overridden() -> None:
    """Free-tier models can be chosen in .env without code changes."""
    try:
        m = _reload_models(
            {"GEMINI_VISION_MODEL": "gemini-3.6-flash", "GEMINI_FAST_MODEL": "gemini-3.5-flash"}
        )
        assert m.VISION_MODEL == "gemini-3.6-flash"
        assert m.FAST_MODEL == "gemini-3.5-flash"
        assert m.TTS_MODEL == "gemini-3.8-flash-tts"
    finally:
        importlib.reload(models)


def test_client_missing_project_raises_runtime_error() -> None:
    """Ensure missing GOOGLE_CLOUD_PROJECT gives a helpful error message."""
    get_client.cache_clear()
    with patch.dict(os.environ, {}, clear=True):
        with pytest.raises(RuntimeError, match="GOOGLE_CLOUD_PROJECT is not set"):
            get_client()
    get_client.cache_clear()


def test_vertex_is_default_and_can_be_turned_off() -> None:
    with patch.dict(os.environ, {}, clear=True):
        assert uses_vertex_ai() is True
    with patch.dict(os.environ, {"GOOGLE_GENAI_USE_VERTEXAI": "false"}, clear=True):
        assert uses_vertex_ai() is False


def test_gemini_api_client_uses_api_key() -> None:
    """With Vertex AI off, the client is a Gemini API client built from GEMINI_API_KEY."""
    get_client.cache_clear()
    env = {"GOOGLE_GENAI_USE_VERTEXAI": "false", "GEMINI_API_KEY": "test-key-not-real"}
    with patch.dict(os.environ, env, clear=True), patch("app.ai.client.genai.Client") as client_cls:
        get_client()
    get_client.cache_clear()
    client_cls.assert_called_once_with(api_key="test-key-not-real", vertexai=False, http_options={"api_version": "v1beta"})


def test_gemini_api_without_key_raises() -> None:
    get_client.cache_clear()
    with patch.dict(os.environ, {"GOOGLE_GENAI_USE_VERTEXAI": "false"}, clear=True):
        with pytest.raises(RuntimeError, match="GEMINI_API_KEY is not set"):
            get_client()
    get_client.cache_clear()


def test_api_returns_503_when_gemini_not_configured() -> None:
    from fastapi.testclient import TestClient

    from app.main import app

    get_client.cache_clear()
    with patch.dict(os.environ, {}, clear=True):
        response = TestClient(app).post("/api/speak", json={"text": "hello", "lang": "en"})
    get_client.cache_clear()
    assert response.status_code == 503
    assert "not configured" in response.json()["detail"]
