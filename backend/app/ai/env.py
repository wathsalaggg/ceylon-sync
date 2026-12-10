"""Load the repository-root .env once, before model names or the client are read."""

from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv

_ENV_PATH = Path(__file__).resolve().parents[3] / ".env"


@lru_cache(maxsize=1)
def load_env() -> None:
    """Load .env from the repository root (or the current directory). Existing env vars win."""
    if _ENV_PATH.is_file():
        load_dotenv(dotenv_path=_ENV_PATH)
    else:
        load_dotenv()
