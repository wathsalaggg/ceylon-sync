"""Loader for the fictional 12-month demo history used by forecasts."""

import json
from functools import lru_cache
from pathlib import Path

_PATH = Path(__file__).resolve().parent / "demo_history.json"


@lru_cache(maxsize=1)
def load_demo_history() -> list[dict]:
    return json.loads(_PATH.read_text(encoding="utf-8"))["months"]
