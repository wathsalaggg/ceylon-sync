"""Tests for AI models constants and client configuration."""

import os
from unittest.mock import patch
import pytest

from app.ai import models
from app.ai.client import get_client


def test_model_constants() -> None:
    """Ensure required model constants are defined and not using legacy versions."""
    assert models.VISION_MODEL == "gemini-4-neon"
    assert models.FAST_MODEL == "gemini-3.8-flash"
    assert models.TTS_MODEL == "gemini-3.8-flash-tts"


def test_client_missing_project_raises_runtime_error() -> None:
    """Ensure missing GOOGLE_CLOUD_PROJECT gives a helpful error message."""
    get_client.cache_clear()
    with patch.dict(os.environ, {}, clear=True):
        with pytest.raises(RuntimeError, match="GOOGLE_CLOUD_PROJECT is not set"):
            get_client()
    get_client.cache_clear()
