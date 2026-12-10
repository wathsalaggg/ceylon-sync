"""Latest Colombo Tea Auction prices, found by Gemini with Google Search grounding.

The AI reads and talks; code does the maths. Gemini searches the web and reports what it read
(sale date, average LKR per kg by elevation, a one-line trend). Code then:
- keeps only prices that come with at least one web source from the grounding metadata
  (no sources -> `available: false` with a reason, never bare numbers);
- converts rupees to integer cents with Decimal, rounding half up;
- caches the answer on disk per language for 12 hours (the free quota is small).

These prices are information only. They are NEVER used in payroll or any money maths.
"""

from __future__ import annotations

import json
import logging
import re
from datetime import datetime, timedelta, timezone
from decimal import ROUND_HALF_UP, Decimal, InvalidOperation
from pathlib import Path
from typing import Any, Callable, Literal

from google.genai import types
from pydantic import BaseModel, Field

from app.ai.models import FAST_MODEL

log = logging.getLogger(__name__)

Lang = Literal["en", "si", "ta"]
Elevation = Literal["high", "medium", "low"]

CACHE_DIR = Path(__file__).resolve().parents[2] / ".cache" / "market"
CACHE_HOURS = 12
UNAVAILABLE_CACHE_HOURS = 1
# Sanity bounds for an auction average in rupees per kg; anything outside is treated as a misread.
MIN_RUPEES_PER_KG = Decimal("50")
MAX_RUPEES_PER_KG = Decimal("20000")

DISCLAIMER = (
    "From Google Search results; may be out of date. Check with your broker or factory. "
    "Information only: never used in your payroll or money calculations."
)

_LANGUAGE_NAMES = {"en": "English", "si": "Sinhala (සිංහල)", "ta": "Tamil (தமிழ்)"}

PROMPT = """Search the web for the most recent weekly Colombo Tea Auction results (Sri Lanka).
Report the latest sale you can find: the sale date and sale number, and the average price per kg
in Sri Lankan rupees (LKR) for High Grown, Medium Grown and Low Grown teas.
Only report numbers you actually found in the search results. If a value is not found, use null.

Reply with ONLY one JSON object, no other text:
{{
  "sale_date": "the sale date as written in the source, e.g. 2 December 2026",
  "sale_number": "the sale number as written, or null",
  "high_grown_lkr_per_kg": number or null,
  "medium_grown_lkr_per_kg": number or null,
  "low_grown_lkr_per_kg": number or null,
  "trend": "one short sentence in {language} for a small tea grower about how prices moved"
}}
"""


class ElevationPrice(BaseModel):
    elevation: Elevation
    avg_cents_per_kg: int = Field(description="Average auction price per kg, integer cents (LKR).")


class Source(BaseModel):
    title: str
    uri: str


class TeaPrices(BaseModel):
    available: bool
    reason: str | None = None
    lang: Lang
    sale_date: str | None = None
    sale_number: str | None = None
    prices: list[ElevationPrice] = []
    trend: str | None = None
    sources: list[Source] = []
    search_queries: list[str] = []
    fetched_at: str
    cached: bool = False
    model: str | None = None
    disclaimer: str = DISCLAIMER
    used_in_payroll: bool = False


# ---------------------------------------------------------------- parsing (pure functions)


def parse_json_text(text: str | None) -> dict[str, Any] | None:
    """Find the first JSON object in model text: fenced ```json blocks or plain. None if there is none."""
    if not text:
        return None
    candidates: list[str] = [m.group(1) for m in re.finditer(r"```(?:json|JSON)?\s*(.*?)```", text, re.S)]
    candidates.append(text)
    decoder = json.JSONDecoder()
    for chunk in candidates:
        for start in [i for i, ch in enumerate(chunk) if ch == "{"]:
            try:
                obj, _ = decoder.raw_decode(chunk[start:])
            except ValueError:
                continue
            if isinstance(obj, dict):
                return obj
    return None


def rupees_to_cents(value: Any) -> int | None:
    """'Rs. 1,234.565' / 1234.565 -> 123457 (Decimal, half up). None for missing or implausible values."""
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        raw = str(value)
    elif isinstance(value, str):
        match = re.search(r"\d[\d,]*(?:\.\d+)?", value)
        if not match:
            return None
        raw = match.group(0).replace(",", "")
    else:
        return None
    try:
        rupees = Decimal(raw)
    except InvalidOperation:
        return None
    if not rupees.is_finite() or not (MIN_RUPEES_PER_KG <= rupees <= MAX_RUPEES_PER_KG):
        return None
    return int((rupees * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def extract_sources(response: Any) -> tuple[list[Source], list[str]]:
    """Web sources (uri + title) and search queries from the first candidate's grounding metadata."""
    try:
        meta = response.candidates[0].grounding_metadata
    except (AttributeError, IndexError, TypeError):
        return [], []
    if meta is None:
        return [], []
    sources: list[Source] = []
    seen: set[str] = set()
    for chunk in getattr(meta, "grounding_chunks", None) or []:
        web = getattr(chunk, "web", None)
        uri = getattr(web, "uri", None) if web else None
        if not uri or not str(uri).startswith(("https://", "http://")) or uri in seen:
            continue
        seen.add(uri)
        title = getattr(web, "title", None) or getattr(web, "domain", None) or uri
        sources.append(Source(title=str(title), uri=str(uri)))
    queries = [str(q) for q in (getattr(meta, "web_search_queries", None) or []) if q]
    return sources, queries


def _text(value: Any) -> str | None:
    if value is None:
        return None
    text = str(value).strip()
    return text or None


def build_result(response: Any, lang: Lang, now: datetime, model: str | None = None) -> TeaPrices:
    """Turn a grounded Gemini response into TeaPrices. Numbers only when sources exist."""
    fetched_at = now.isoformat(timespec="seconds")
    sources, queries = extract_sources(response)
    base = dict(lang=lang, fetched_at=fetched_at, sources=sources, search_queries=queries, model=model)
    if not sources:
        return TeaPrices(available=False, reason="no_sources", **base)

    data = parse_json_text(getattr(response, "text", None))
    if data is None:
        return TeaPrices(available=False, reason="unreadable_answer", **base)

    prices = [
        ElevationPrice(elevation=elevation, avg_cents_per_kg=cents)
        for elevation, key in (("high", "high_grown_lkr_per_kg"), ("medium", "medium_grown_lkr_per_kg"), ("low", "low_grown_lkr_per_kg"))
        if (cents := rupees_to_cents(data.get(key))) is not None
    ]
    if not prices:
        return TeaPrices(available=False, reason="no_prices_found", **base)

    return TeaPrices(
        available=True,
        sale_date=_text(data.get("sale_date")),
        sale_number=_text(data.get("sale_number")),
        prices=prices,
        trend=_text(data.get("trend")),
        **base,
    )


# ---------------------------------------------------------------- Gemini call + cache


def cache_path(lang: str, cache_dir: Path = CACHE_DIR) -> Path:
    return cache_dir / f"tea-prices-{lang}.json"


def _read_cache(path: Path, now: datetime) -> TeaPrices | None:
    try:
        result = TeaPrices.model_validate_json(path.read_text(encoding="utf-8"))
        fetched = datetime.fromisoformat(result.fetched_at)
    except (OSError, ValueError):
        return None
    hours = CACHE_HOURS if result.available else UNAVAILABLE_CACHE_HOURS
    if fetched.tzinfo is None or now - fetched > timedelta(hours=hours):
        return None
    return result.model_copy(update={"cached": True})


def _write_cache(path: Path, result: TeaPrices) -> None:
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(result.model_dump_json(indent=2), encoding="utf-8")
    except OSError as exc:  # a cache we can't write is not worth failing the request
        log.warning("Could not write market cache %s: %s", path, exc)


def ask_gemini(client: Any, lang: Lang) -> tuple[Any, str]:
    """One grounded Gemini call. Uses the plain client: backup models (Gemma) can't search the web."""
    raw = getattr(client, "inner", client)
    config = types.GenerateContentConfig(
        tools=[types.Tool(google_search=types.GoogleSearch())],
        temperature=0.0,
    )
    response = raw.models.generate_content(
        model=FAST_MODEL,
        contents=PROMPT.format(language=_LANGUAGE_NAMES[lang]),
        config=config,
    )
    return response, FAST_MODEL


def get_tea_prices(
    lang: Lang,
    client_factory: Callable[[], Any],
    cache_dir: Path | None = None,
    now: datetime | None = None,
) -> TeaPrices:
    """Cached prices if fresh, else one grounded Gemini call. Gemini errors propagate to the caller."""
    now = now or datetime.now(timezone.utc)
    path = cache_path(lang, cache_dir or CACHE_DIR)
    cached = _read_cache(path, now)
    if cached is not None:
        return cached
    response, model = ask_gemini(client_factory(), lang)
    result = build_result(response, lang, now, model=model)
    _write_cache(path, result)
    return result
