"""Backup models: when a Gemini model is out of quota or overloaded, try the next one.

The free Gemini API has a small daily quota per model and is sometimes busy (HTTP 429 / 503).
Instead of failing a clerk's photo or an owner's question, `generate_content` retries the same
request on backup models, by default Google's open Gemma model, then reports which model answered.

Only `client.models.generate_content` is covered (photo reading, payslip wording, insights,
transcription). Speech (TTS) is never re-routed: Gemma doesn't speak. The ADK agent uses the
async client and keeps its own model.
"""

from __future__ import annotations

import logging
import os
from typing import Any

from google.genai import errors, types

log = logging.getLogger(__name__)

RETRYABLE_CODES = {429, 503}
DEFAULT_FALLBACK_MODELS = "gemma-4-31b-it"


def fallback_models() -> list[str]:
    """Backup models from GEMINI_FALLBACK_MODELS (comma-separated; empty turns backups off)."""
    raw = os.environ.get("GEMINI_FALLBACK_MODELS", DEFAULT_FALLBACK_MODELS)
    return [m.strip() for m in raw.split(",") if m.strip()]


def _is_retryable(exc: Exception) -> bool:
    return isinstance(exc, errors.APIError) and getattr(exc, "code", None) in RETRYABLE_CODES


def _wants_audio(config: Any) -> bool:
    """Speech requests can't move to a text-only model."""
    if config is None:
        return False
    modalities = getattr(config, "response_modalities", None)
    if modalities is None and isinstance(config, dict):
        modalities = config.get("response_modalities")
    return bool(modalities) and any(str(m).upper().endswith("AUDIO") for m in modalities)


def _for_gemma(contents: Any, config: Any) -> tuple[Any, Any]:
    """Gemma takes no system instruction: fold it into the prompt instead. Everything else stays."""
    if config is None:
        return contents, config
    cfg = config.model_copy() if isinstance(config, types.GenerateContentConfig) else types.GenerateContentConfig(**config) if isinstance(config, dict) else config
    instruction = getattr(cfg, "system_instruction", None)
    if not instruction:
        return contents, cfg
    cfg.system_instruction = None
    text = instruction if isinstance(instruction, str) else str(instruction)
    items = list(contents) if isinstance(contents, (list, tuple)) else [contents]
    return [f"Instructions:\n{text}", *items], cfg


class FallbackModels:
    """Wraps `client.models`, adding backup models to `generate_content`."""

    def __init__(self, inner: Any):
        self._inner = inner
        self.last_model_used: str | None = None

    def generate_content(self, *, model: str, contents: Any, config: Any = None, **kwargs: Any) -> Any:
        try:
            response = self._inner.generate_content(model=model, contents=contents, config=config, **kwargs)
            self.last_model_used = model
            return response
        except Exception as exc:
            if not _is_retryable(exc) or _wants_audio(config):
                raise
            first_error = exc

        for backup in fallback_models():
            if backup == model:
                continue
            log.warning("Model %s unavailable (%s); retrying on %s", model, first_error, backup)
            b_contents, b_config = _for_gemma(contents, config) if backup.startswith("gemma") else (contents, config)
            try:
                response = self._inner.generate_content(model=backup, contents=b_contents, config=b_config, **kwargs)
                self.last_model_used = backup
                return response
            except Exception as exc:  # try the next backup, then give up with the first error
                if not _is_retryable(exc) and not isinstance(exc, errors.ClientError):
                    raise
                log.warning("Backup model %s failed too: %s", backup, exc)
        raise first_error

    def __getattr__(self, name: str) -> Any:
        return getattr(self._inner, name)


class FallbackClient:
    """A genai.Client whose `models.generate_content` falls back to backup models."""

    def __init__(self, inner: Any):
        self._inner = inner
        self.models = FallbackModels(inner.models)

    @property
    def inner(self) -> Any:
        return self._inner

    def __getattr__(self, name: str) -> Any:
        return getattr(self._inner, name)
