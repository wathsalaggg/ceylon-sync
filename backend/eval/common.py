"""Small helpers shared by the evaluation scripts."""

import re
import sys
import time
from pathlib import Path
from typing import Any, Callable

BACKEND_DIR = Path(__file__).resolve().parents[1]
SAMPLES_DIR = BACKEND_DIR / "samples"
RESULTS_DIR = Path(__file__).resolve().parent / "results"

if str(BACKEND_DIR) not in sys.path:  # allow `python eval/<script>.py` from backend/
    sys.path.insert(0, str(BACKEND_DIR))


class QuotaExhausted(RuntimeError):
    """Raised when Gemini answers 429 / RESOURCE_EXHAUSTED: stop instead of burning retries."""


def error_code(exc: BaseException) -> int | None:
    code = getattr(exc, "code", None)
    if isinstance(code, int):
        return code
    text = str(exc)
    for c in (429, 503, 500, 502, 504):
        if str(c) in text:
            return c
    if "RESOURCE_EXHAUSTED" in text:
        return 429
    if "UNAVAILABLE" in text or "overloaded" in text.lower():
        return 503
    return None


def with_retries(fn: Callable[[], Any], attempts: int = 4, base_delay: float = 5.0, log=print) -> tuple[Any, int]:
    """Call fn, retrying on 5xx ("model overloaded"). Returns (result, calls_made).

    429 (quota) raises QuotaExhausted at once. Other errors are re-raised.
    """
    for i in range(1, attempts + 1):
        try:
            return fn(), i
        except Exception as exc:  # noqa: BLE001 - classify and decide
            code = error_code(exc)
            if code == 429:
                text = str(exc)
                m = re.search(r"quotaId'?\s*:\s*'?([A-Za-z0-9_-]+)", text)
                v = re.search(r"quotaValue'?\s*:\s*'?(\d+)", text)
                detail = f"{m.group(1)}, limit {v.group(1) if v else '?'}" if m else " ".join(text.split())[:160]
                raise QuotaExhausted(f"quota exhausted (429): {detail}") from exc
            if code in (500, 502, 503, 504) and i < attempts:
                delay = base_delay * (2 ** (i - 1))
                log(f"  Gemini {code} (attempt {i}/{attempts}), retrying in {delay:.0f}s ...")
                time.sleep(delay)
                continue
            raise
    raise RuntimeError("unreachable")


def fmt_pct(num: int, den: int) -> str:
    if den == 0:
        return "n/a"
    return f"{num}/{den} ({100.0 * num / den:.0f}%)"


def render_table(headers: list[str], rows: list[list[str]], markdown: bool) -> str:
    if markdown:
        out = ["| " + " | ".join(headers) + " |", "|" + "|".join("---" for _ in headers) + "|"]
        out += ["| " + " | ".join(str(c) for c in r) + " |" for r in rows]
        return "\n".join(out)
    widths = [max(len(str(h)), *(len(str(r[i])) for r in rows)) if rows else len(h) for i, h in enumerate(headers)]
    line = "  ".join(h.ljust(w) for h, w in zip(headers, widths))
    sep = "  ".join("-" * w for w in widths)
    body = ["  ".join(str(c).ljust(w) for c, w in zip(r, widths)) for r in rows]
    return "\n".join([line, sep, *body])
