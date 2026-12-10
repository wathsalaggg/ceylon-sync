"""Backup models: a busy or out-of-quota Gemini model falls back to Gemma."""

import os
from unittest.mock import MagicMock, patch

import pytest
from google.genai import errors, types

from app.ai.fallback import FallbackClient, FallbackModels, fallback_models


def _err(code: int) -> errors.APIError:
    cls = errors.ClientError if code < 500 else errors.ServerError
    return cls(code, {"error": {"code": code, "message": "test", "status": "TEST"}})


def _models(*effects):
    inner = MagicMock()
    inner.generate_content.side_effect = list(effects)
    return inner, FallbackModels(inner)


@pytest.fixture(autouse=True)
def _gemma_backup():
    with patch.dict(os.environ, {"GEMINI_FALLBACK_MODELS": "gemma-4-31b-it"}):
        yield


@pytest.mark.parametrize("code", [429, 503])
def test_quota_or_busy_falls_back_to_gemma(code: int) -> None:
    inner, models = _models(_err(code), "gemma answer")
    assert models.generate_content(model="gemini-3.5-flash-lite", contents="hi") == "gemma answer"
    assert inner.generate_content.call_args_list[1].kwargs["model"] == "gemma-4-31b-it"
    assert models.last_model_used == "gemma-4-31b-it"


def test_success_does_not_touch_backup() -> None:
    inner, models = _models("gemini answer")
    assert models.generate_content(model="gemini-3.5-flash-lite", contents="hi") == "gemini answer"
    assert inner.generate_content.call_count == 1
    assert models.last_model_used == "gemini-3.5-flash-lite"


def test_other_errors_are_not_hidden() -> None:
    _, models = _models(_err(400))
    with pytest.raises(errors.ClientError):
        models.generate_content(model="gemini-3.5-flash-lite", contents="hi")


def test_speech_is_never_rerouted() -> None:
    inner, models = _models(_err(429))
    config = types.GenerateContentConfig(response_modalities=["AUDIO"])
    with pytest.raises(errors.ClientError):
        models.generate_content(model="gemini-3.8-flash-tts", contents="hi", config=config)
    assert inner.generate_content.call_count == 1


def test_gemma_gets_the_system_instruction_inside_the_prompt() -> None:
    inner, models = _models(_err(429), "ok")
    config = types.GenerateContentConfig(system_instruction="Read the checkroll.", response_mime_type="application/json")
    models.generate_content(model="gemini-3-flash-preview", contents=["IMAGE"], config=config)
    backup = inner.generate_content.call_args_list[1].kwargs
    assert backup["config"].system_instruction is None
    assert backup["config"].response_mime_type == "application/json"
    assert backup["contents"][0].startswith("Instructions:\nRead the checkroll.")
    assert backup["contents"][1] == "IMAGE"
    assert config.system_instruction == "Read the checkroll."  # caller's config untouched


def test_when_backups_fail_too_the_first_error_is_raised() -> None:
    first = _err(429)
    _, models = _models(first, _err(503))
    with pytest.raises(errors.ClientError) as info:
        models.generate_content(model="gemini-3.5-flash-lite", contents="hi")
    assert info.value is first


def test_backups_can_be_turned_off() -> None:
    with patch.dict(os.environ, {"GEMINI_FALLBACK_MODELS": ""}):
        assert fallback_models() == []


def test_client_wrapper_passes_everything_else_through() -> None:
    inner = MagicMock()
    client = FallbackClient(inner)
    assert client.aio is inner.aio
    assert client.inner is inner
