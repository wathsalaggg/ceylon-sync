"""Measure how well Gemini embeddings tell a right name from a misread one (name check threshold).

The 3 sample pages are NOT the demo estate's workers (W001 on tea_page1 is කමල් පෙරේරා, on the
demo roster it is කුමාර බණ්ඩාර), so this experiment uses the pages' truth files as the roster.

Groups of (name, roster name) pairs, all scored with cosine similarity of the embeddings:
- same_person_other_script: the roster name against the same person's name written in English,
  or in Tamil script for a Sinhala name (Sinhala script for a Tamil name). Must stay ABOVE the threshold.
- misread: the name Gemini read (eval/results/*.gemini-3.6-flash.json) where it was wrong,
  against the roster name for that worker number. Should fall BELOW the threshold.
- other_worker: one roster name against a different worker's roster name (same script and
  English against other script). Must fall BELOW the threshold.
- demo_roster_same_no: sample page name against the demo estate roster name under the same number.

Run live (ONE embed_content call per task type, no generate_content):
    .venv/bin/python eval/eval_name_check.py --live [--task-type SEMANTIC_SIMILARITY]
Re-print the saved numbers (no network):
    .venv/bin/python eval/eval_name_check.py
"""

import argparse
import json
import sys
from itertools import combinations
from pathlib import Path

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from eval.common import RESULTS_DIR, SAMPLES_DIR  # noqa: E402

from app.ai.name_check import NAME_MATCH_THRESHOLD, cosine_similarity  # noqa: E402

OUT_PATH = RESULTS_DIR / "name_check_similarity.json"
PAGES = ["tea_page1", "tea_page2", "cinnamon_page1"]
PRED_SUFFIX = ".gemini-3.6-flash.json"

# Same person, other spellings. Written by the team (romanisation + script transliteration).
VARIANTS: dict[str, dict[str, str]] = {
    "W001": {"en": "Kamal Perera", "other_script": "கமல் பெரேரா"},
    "W002": {"en": "Nimal Silva", "other_script": "நிமல் சில்வா"},
    "W003": {"en": "Sunil Bandara", "other_script": "சுனில் பண்டார"},
    "W004": {"en": "Chamila Jayawardena", "other_script": "சமிலா ஜயவர்தன"},
    "W005": {"en": "Ranjith Kumara", "other_script": "ரஞ்சித் குமார"},
    "W006": {"en": "Priyanka Dissanayake", "other_script": "பிரியங்கா திசாநாயக்க"},
    "W007": {"en": "Ajith Ratnayake", "other_script": "அஜித் ரத்நாயக்க"},
    "W008": {"en": "Samanthi Herath", "other_script": "சமந்தி ஹேரத்"},
    "W009": {"en": "Lakshmi Ramasamy", "other_script": "ලක්ෂ්මි රාමසාමි"},
    "W010": {"en": "Murugan Selvam", "other_script": "මුරුගන් සෙල්වම්"},
    "C001": {"en": "Gunapala Siriwardena", "other_script": "குணபால சிறிவர்தன"},
    "C002": {"en": "Dharmadasa Wijesinghe", "other_script": "தர்மதாச விஜேசிங்ஹ"},
    "C003": {"en": "Somalatha Gamage", "other_script": "சோமலதா கமகே"},
    "C004": {"en": "Jayantha Munasinghe", "other_script": "ஜயந்த முனசிங்ஹ"},
    "C005": {"en": "Piyasena Weerasinghe", "other_script": "பியசேன வீரசிங்ஹ"},
    "C006": {"en": "Leelawathi Karunaratne", "other_script": "லீலாவதி கருணாரத்ன"},
}


def load_roster_and_misreads() -> tuple[dict[str, str], list[dict]]:
    roster: dict[str, str] = {}
    misreads: list[dict] = []
    for page in PAGES:
        truth = json.loads((SAMPLES_DIR / f"{page}.truth.json").read_text(encoding="utf-8"))
        names = {r["worker_no"]: r["name"] for r in truth["rows"] if r.get("name")}
        roster.update(names)
        pred = json.loads((RESULTS_DIR / f"{page}{PRED_SUFFIX}").read_text(encoding="utf-8"))
        for r in pred["rows"]:
            right = names.get(r["worker_no"])
            if right and r["name"] and r["name"] != right:
                misreads.append({"page": page, "worker_no": r["worker_no"], "read": r["name"], "roster": right})
    return roster, misreads


def demo_rosters() -> dict[str, str]:
    from app.data.cinnamon_loader import load_demo_cinnamon
    from app.data.loader import load_demo_estate

    out = {w.worker_no: w.name for w in load_demo_estate().workers}
    out.update({p.worker_no: p.name for p in load_demo_cinnamon().peelers})
    return out


def build_pairs(roster: dict[str, str], misreads: list[dict], demo: dict[str, str]) -> list[dict]:
    pairs: list[dict] = []
    for no, name in roster.items():
        for kind, text in VARIANTS.get(no, {}).items():
            pairs.append({"group": "same_person_other_script", "variant": kind, "worker_no": no, "a": text, "b": name})
    for m in misreads:
        pairs.append({"group": "misread", "worker_no": m["worker_no"], "page": m["page"], "a": m["read"], "b": m["roster"]})
    for (n1, a), (n2, b) in combinations(roster.items(), 2):
        pairs.append({"group": "other_worker", "variant": "same_text", "worker_no": f"{n1}~{n2}", "a": a, "b": b})
        if n1 in VARIANTS:
            pairs.append({"group": "other_worker", "variant": "en", "worker_no": f"{n1}~{n2}", "a": VARIANTS[n1]["en"], "b": b})
    for no, name in roster.items():
        if no in demo:
            pairs.append({"group": "demo_roster_same_no", "worker_no": no, "a": name, "b": demo[no]})
    return pairs


def embed_live(texts: list[str], task_type: str | None) -> dict[str, list[float]]:
    from google.genai import types

    from app.ai.client import get_client
    from app.ai.models import EMBED_MODEL

    config = types.EmbedContentConfig(task_type=task_type) if task_type else None
    resp = get_client().models.embed_content(model=EMBED_MODEL, contents=texts, config=config)
    vectors = [list(e.values) for e in resp.embeddings]
    if len(vectors) != len(texts):
        raise RuntimeError(f"asked for {len(texts)} embeddings, got {len(vectors)}")
    return dict(zip(texts, vectors))


def summarise(pairs: list[dict]) -> dict[str, dict]:
    out: dict[str, dict] = {}
    for g in sorted({p["group"] for p in pairs}):
        s = sorted(p["similarity"] for p in pairs if p["group"] == g)
        out[g] = {"n": len(s), "min": round(s[0], 4), "median": round(s[len(s) // 2], 4), "max": round(s[-1], 4)}
    return out


def print_report(data: dict) -> None:
    print(f"model={data['model']} task_type={data['task_type']} threshold={data['threshold']}")
    for g, s in data["summary"].items():
        print(f"  {g:28s} n={s['n']:3d}  min={s['min']:.3f}  median={s['median']:.3f}  max={s['max']:.3f}")
    t = data["threshold"]
    for p in data["pairs"]:
        if p["group"] in ("misread", "same_person_other_script", "demo_roster_same_no"):
            side = "below" if p["similarity"] < t else "ABOVE"
            print(f"  {p['group']:28s} {p['worker_no']:5s} {p['similarity']:.3f} {side}  {p['a']}  vs  {p['b']}")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--live", action="store_true", help="call embed_content once and overwrite the saved JSON")
    ap.add_argument("--task-type", default=None, help="e.g. SEMANTIC_SIMILARITY (default: none)")
    ap.add_argument("--out", type=Path, default=OUT_PATH)
    args = ap.parse_args(argv)

    if not args.live:
        if not args.out.is_file():
            print(f"No saved results at {args.out}; run with --live", file=sys.stderr)
            return 1
        print_report(json.loads(args.out.read_text(encoding="utf-8")))
        return 0

    from app.ai.models import EMBED_MODEL

    roster, misreads = load_roster_and_misreads()
    pairs = build_pairs(roster, misreads, demo_rosters())
    texts = sorted({p["a"] for p in pairs} | {p["b"] for p in pairs})
    vecs = embed_live(texts, args.task_type)
    for p in pairs:
        p["similarity"] = round(cosine_similarity(vecs[p["a"]], vecs[p["b"]]), 4)
    data = {
        "model": EMBED_MODEL,
        "task_type": args.task_type,
        "embed_calls": 1,
        "texts_embedded": len(texts),
        "threshold": NAME_MATCH_THRESHOLD,
        "summary": summarise(pairs),
        "pairs": pairs,
    }
    args.out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print_report(data)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
