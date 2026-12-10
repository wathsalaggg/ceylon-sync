"""Gemini client factory for Ceylon Sync.

Two ways to reach Gemini, chosen in .env:
- Vertex AI with Application Default Credentials (default; needs billing on the Google Cloud project).
- The Gemini API (Google AI Studio) with an API key: set GOOGLE_GENAI_USE_VERTEXAI=false and
  GEMINI_API_KEY. The key stays on the server and is never sent to the browser.
"""

import os
from functools import lru_cache

from google import genai
from google.auth.exceptions import DefaultCredentialsError

from app.ai.env import load_env
from app.ai.fallback import FallbackClient, fallback_models

load_env()

_FALSE = ("false", "0", "no")


class GeminiNotConfiguredError(RuntimeError):
    """Raised when the Gemini client can't be created (missing key, project or credentials)."""


def uses_vertex_ai() -> bool:
    """Vertex AI unless GOOGLE_GENAI_USE_VERTEXAI is explicitly turned off."""
    return os.environ.get("GOOGLE_GENAI_USE_VERTEXAI", "true").strip().lower() not in _FALSE


@lru_cache(maxsize=1)
def get_client() -> genai.Client:
    """Return a cached Google GenAI client for Vertex AI or the Gemini API."""
    return build_client()


def build_client() -> genai.Client:
    """Build a new Google GenAI client for Vertex AI or the Gemini API.

    The ADK agent needs a fresh one per question: it runs each question in a new event loop,
    and a client's async connection can't be reused once its first loop has closed.

    Raises:
        GeminiNotConfiguredError (a RuntimeError): if the key, project or credentials are missing.
    """
    if not uses_vertex_ai():
        api_key = os.environ.get("GEMINI_API_KEY") or os.environ.get("GOOGLE_API_KEY")
        if not api_key:
            raise GeminiNotConfiguredError(
                "GOOGLE_GENAI_USE_VERTEXAI is false but GEMINI_API_KEY is not set. "
                "Get a key at https://aistudio.google.com/apikey and put it in .env."
            )
        # v1beta: newer SDKs default to v1, which has no TTS model and rejects speech settings.
        client = genai.Client(api_key=api_key, vertexai=False, http_options={"api_version": "v1beta"})
        # Free-tier quota is small: let photo reading and wording fall back to Gemma when needed.
        return FallbackClient(client) if fallback_models() else client

    project = os.environ.get("GOOGLE_CLOUD_PROJECT")
    if not project:
        raise GeminiNotConfiguredError(
            "GOOGLE_CLOUD_PROJECT is not set. Please set GOOGLE_CLOUD_PROJECT in .env or run: "
            "gcloud auth application-default login "
            "(or set GOOGLE_GENAI_USE_VERTEXAI=false and GEMINI_API_KEY to use the Gemini API)"
        )

    location = os.environ.get("GOOGLE_CLOUD_LOCATION", "global")

    try:
        return genai.Client(
            vertexai=True,
            project=project,
            location=location,
        )
    except DefaultCredentialsError as exc:
        raise GeminiNotConfiguredError(
            "Google Application Default Credentials (ADC) not found or invalid. "
            "Please run: gcloud auth application-default login"
        ) from exc
    except Exception as exc:
        raise GeminiNotConfiguredError(
            f"Failed to initialize Vertex AI client: {exc}. "
            "Please ensure ADC is configured by running: gcloud auth application-default login"
        ) from exc
