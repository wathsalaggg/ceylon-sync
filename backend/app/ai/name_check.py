"""Check each name Gemini read against the worker roster, using Gemini embeddings.

Why: pay is linked by worker number, and on our sample pages Gemini read every worker number
right but misread half the Sinhala names while reporting 0.95 confidence. A wrong name next
to a right number is worth showing to a person.

How: the extracted name and the roster name for the same worker number are embedded with
`EMBED_MODEL` in ONE batched call per page, and code computes the cosine similarity. Below
`NAME_MATCH_THRESHOLD` the row gets a review reason. Embeddings let the same person written
in Sinhala, Tamil or English match. Roster embeddings are cached in memory and on disk.

Fail safe: if the embedding call fails (quota, network), the page is returned without the
name comparison and `name_check` is "skipped". The worker-number check needs no AI and still runs.
"""

import json
import logging
import math
import os
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal, Sequence

from app.ai.models import EMBED_MODEL

logger = logging.getLogger(__name__)

# Tuned on the 3 sample pages: see docs/EVALUATION.md, "Name check with Gemini embeddings"
# and eval/results/name_check_similarity.json (eval/eval_name_check.py).
NAME_MATCH_THRESHOLD = float(os.environ.get("NAME_CHECK_THRESHOLD") or 0.79)
EMBED_TASK_TYPE: str | None = None
EMBED_BATCH_LIMIT = 100  # texts per embed_content request (API limit); a page is far below this
_DEFAULT_CACHE_PATH = Path(__file__).resolve().parents[2] / ".cache" / "name_embeddings.json"

NameCheckStatus = Literal["done", "skipped"]


@dataclass
class NameCheckRow:
    """Name check result for one extracted row."""

    worker_no: str
    name: str
    roster_name: str | None = None
    similarity: float | None = None
    reasons: list[str] = field(default_factory=list)


@dataclass
class NameCheckReport:
    status: NameCheckStatus
    rows: list[NameCheckRow]
    embed_calls: int = 0
    error: str | None = None


def normalize_name(text: str | None) -> str:
    """NFC, single spaces, case-folded: so trivially equal spellings match without the AI."""
    return " ".join(unicodedata.normalize("NFC", text or "").split()).casefold()


def cosine_similarity(a: Sequence[float], b: Sequence[float]) -> float:
    if len(a) != len(b) or not a:
        raise ValueError("Vectors must be non-empty and the same length")
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    if na == 0 or nb == 0:
        raise ValueError("Zero vector")
    return dot / (na * nb)


class EmbeddingCache:
    """Roster name embeddings, kept in memory and in a JSON file (backend/.cache, git-ignored)."""

    def __init__(self, path: Path | None = _DEFAULT_CACHE_PATH) -> None:
        self.path = path
        self._mem: dict[str, list[float]] = {}
        self._loaded = False

    @staticmethod
    def key(text: str, model: str = EMBED_MODEL, task_type: str | None = EMBED_TASK_TYPE) -> str:
        return f"{model}|{task_type or ''}|{normalize_name(text)}"

    def _load(self) -> None:
        if self._loaded:
            return
        self._loaded = True
        if self.path and self.path.is_file():
            try:
                self._mem.update(json.loads(self.path.read_text(encoding="utf-8")))
            except (OSError, ValueError) as exc:
                logger.warning("Name check: ignoring unreadable embedding cache %s: %s", self.path, exc)

    def get(self, text: str) -> list[float] | None:
        self._load()
        return self._mem.get(self.key(text))

    def put_many(self, items: dict[str, list[float]]) -> None:
        self._load()
        for text, vec in items.items():
            self._mem[self.key(text)] = vec
        if not self.path or not items:
            return
        try:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            tmp = self.path.with_suffix(".tmp")
            tmp.write_text(json.dumps(self._mem), encoding="utf-8")
            tmp.replace(self.path)
        except OSError as exc:  # the memory cache still works
            logger.warning("Name check: could not write embedding cache %s: %s", self.path, exc)


_default_cache: EmbeddingCache | None = None


def default_cache() -> EmbeddingCache:
    global _default_cache
    if _default_cache is None:
        _default_cache = EmbeddingCache()
    return _default_cache


def name_check_enabled() -> bool:
    return (os.environ.get("NAME_CHECK") or "on").strip().lower() not in ("off", "false", "0", "no")


def roster_for_crop(crop: str) -> dict[str, str] | None:
    """worker_no -> name from the demo estate (tea) or demo cinnamon land. None if turned off."""
    if not name_check_enabled():
        return None
    if crop == "cinnamon":
        from app.data.cinnamon_loader import load_demo_cinnamon

        return {p.worker_no: p.name for p in load_demo_cinnamon().peelers}
    from app.data.loader import load_demo_estate

    return {w.worker_no: w.name for w in load_demo_estate().workers}


def _lookup(roster: dict[str, str], worker_no: str) -> str | None:
    no = (worker_no or "").strip()
    if no in roster:
        return roster[no]
    upper = {k.strip().upper(): v for k, v in roster.items()}
    return upper.get(no.upper())


def _embed(client, texts: list[str]) -> tuple[dict[str, list[float]], int]:
    """Embed texts; one embed_content call per EMBED_BATCH_LIMIT texts. Returns (vectors, calls)."""
    from google.genai import types

    config = types.EmbedContentConfig(task_type=EMBED_TASK_TYPE) if EMBED_TASK_TYPE else None
    out: dict[str, list[float]] = {}
    calls = 0
    for start in range(0, len(texts), EMBED_BATCH_LIMIT):
        chunk = texts[start : start + EMBED_BATCH_LIMIT]
        resp = client.models.embed_content(model=EMBED_MODEL, contents=chunk, config=config)
        calls += 1
        vectors = [list(e.values or []) for e in (resp.embeddings or [])]
        if len(vectors) != len(chunk) or any(not v for v in vectors):
            raise ValueError(f"Embedding response had {len(vectors)} vectors for {len(chunk)} names")
        out.update(zip(chunk, vectors))
    return out, calls


def mismatch_reason(name: str, worker_no: str, roster_name: str) -> str:
    return f"Name '{name}' doesn't look like worker {worker_no} on the roster ('{roster_name}'). Check the name."


def check_names(
    rows: Sequence,
    roster: dict[str, str],
    client,
    threshold: float = NAME_MATCH_THRESHOLD,
    cache: EmbeddingCache | None = None,
) -> NameCheckReport:
    """Compare each row's name with the roster name for its worker number.

    rows: objects with `worker_no` and `name`. Never raises for embedding errors.
    """
    cache = cache if cache is not None else default_cache()
    results: list[NameCheckRow] = []
    to_compare: list[NameCheckRow] = []

    for r in rows:
        res = NameCheckRow(worker_no=r.worker_no, name=r.name or "")
        results.append(res)
        res.roster_name = _lookup(roster, r.worker_no)
        if res.roster_name is None:
            res.reasons.append(f"Worker number {r.worker_no or '(blank)'} not on the roster. Check the number.")
            continue
        if not normalize_name(res.name):
            continue  # nothing read: no name flag
        if normalize_name(res.name) == normalize_name(res.roster_name):
            res.similarity = 1.0
            continue
        to_compare.append(res)

    if not to_compare:
        return NameCheckReport(status="done", rows=results)

    roster_vecs = {x.roster_name: cache.get(x.roster_name) for x in to_compare}
    texts = list(dict.fromkeys([x.name for x in to_compare] + [n for n, v in roster_vecs.items() if v is None]))
    try:
        vectors, calls = _embed(client, texts)
    except Exception as exc:  # noqa: BLE001 - quota, network, bad response: extraction must still succeed
        logger.warning("Name check skipped: embedding call failed: %s", exc)
        return NameCheckReport(status="skipped", rows=results, error=str(exc))

    new_roster = {n: vectors[n] for n, v in roster_vecs.items() if v is None}
    cache.put_many(new_roster)
    roster_vecs.update(new_roster)

    try:
        for x in to_compare:
            x.similarity = round(cosine_similarity(vectors[x.name], roster_vecs[x.roster_name]), 4)
            if x.similarity < threshold:
                x.reasons.append(mismatch_reason(x.name, x.worker_no, x.roster_name))
    except ValueError as exc:
        logger.warning("Name check skipped: bad embedding vectors: %s", exc)
        for x in to_compare:
            x.similarity = None
            x.reasons.clear()
        return NameCheckReport(status="skipped", rows=results, embed_calls=calls, error=str(exc))

    return NameCheckReport(status="done", rows=results, embed_calls=calls)


def apply_name_check(response, roster: dict[str, str] | None, client, **kwargs):
    """Add name check reasons to an ExtractionResponse (existing flags are kept as they are)."""
    if roster is None:
        response.name_check = "skipped"
        return response
    report = check_names(response.rows, roster, client, **kwargs)
    for row, res in zip(response.rows, report.rows):
        if res.reasons:
            row.review_reasons.extend(res.reasons)
            row.needs_review = True
    response.flagged_count = sum(1 for r in response.rows if r.needs_review)
    response.name_check = report.status
    return response
