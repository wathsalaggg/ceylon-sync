"""Vertex AI client factory and initialization for Ceylon Sync."""

import os
from functools import lru_cache
from pathlib import Path
from dotenv import load_dotenv
from google import genai
from google.auth.exceptions import DefaultCredentialsError

# Load environment variables from repository root .env
_REPO_ROOT = Path(__file__).resolve().parents[3]
_ENV_PATH = _REPO_ROOT / ".env"
if _ENV_PATH.is_file():
    load_dotenv(dotenv_path=_ENV_PATH)
else:
    load_dotenv()


class GeminiNotConfiguredError(RuntimeError):
    """Raised when the Vertex AI client can't be created (missing project or credentials)."""


@lru_cache(maxsize=1)
def get_client() -> genai.Client:
    """Return a cached Google GenAI Client configured for Vertex AI with ADC.

    Raises:
        GeminiNotConfiguredError (a RuntimeError): If GOOGLE_CLOUD_PROJECT is not set or Application Default Credentials fail.
    """
    project = os.environ.get("GOOGLE_CLOUD_PROJECT")
    if not project:
        raise GeminiNotConfiguredError(
            "GOOGLE_CLOUD_PROJECT is not set. Please set GOOGLE_CLOUD_PROJECT in .env or run: "
            "gcloud auth application-default login"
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
