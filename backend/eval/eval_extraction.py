"""Score checkroll extraction against hand-checked ground truth.

Usage (from backend/):
    .venv/bin/python eval/eval_extraction.py                  # score saved samples/*.extract.json (5 Dec model)
    .venv/bin/python eval/eval_extraction.py --markdown       # same, as Markdown tables
    .venv/bin/python eval/eval_extraction.py --live           # call Gemini on each sample image, save + score
    .venv/bin/python eval/eval_extraction.py --results MODEL  # re-score saved eval/results/<page>.<MODEL>.json

Ground truth: samples/<page>.truth.json. A truth name of null means "not verified" and is left
out of name accuracy. Rows with expect_flag are deliberate traps that a person must be asked to check.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
import unicodedata
from pathlib import Path
from typing import Any

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from eval.common import RESULTS_DIR, SAMPLES_DIR, QuotaExhausted, fmt_pct, render_table, with_retries

from app.ai.extract import CheckrollRow, flag_extraction_rows  # noqa: E402

FIELDS = ["worker_no", "present", "kg", "grade", "name"]
_ZERO_WIDTH = re.compile("[​‌‍﻿]")


# ----------------------------------------------------------------------------- loading

def truth_files(samples_dir: Path = SAMPLES_DIR) -> list[Path]:
    return sorted(samples_dir.glob("*.truth.json"))


def load_truth(path: Path) -> dict[str, Any]:
    data = json.loads(path.read_text(encoding="utf-8"))
    data.setdefault("page", path.name.replace(".truth.json", ".jpg"))
    data["name"] = path.name.removesuffix(".truth.json")
    return data


def ensure_flags(pred: dict[str, Any], crop: str) -> tuple[list[dict[str, Any]], bool]:
    """Return rows that carry needs_review. If the file has no flags, apply the app's own
    flag function (app.ai.extract.flag_extraction_rows). Second value: True if flags were added."""
    rows = pred.get("rows", [])
    if rows and all("needs_review" in r for r in rows):
        return rows, False
    checked = []
    for r in rows:
        checked.append(CheckrollRow(
            worker_no=str(r.get("worker_no") or ""),
            name=str(r.get("name") or ""),
            date=str(r.get("date") or ""),
            kg=r.get("kg"),
            present=bool(r.get("present", True)),
            confidence=float(r.get("confidence") or 0.0),
            raw_text=str(r.get("raw_text") or ""),
            has_correction=bool(r.get("has_correction", False)),
            grade=r.get("grade"),
        ))
    flagged = flag_extraction_rows(checked, crop=crop)
    out = []
    for orig, fr in zip(rows, flagged.rows):
        merged = dict(orig)
        merged["needs_review"] = fr.needs_review
        merged["review_reasons"] = fr.review_reasons
        out.append(merged)
    return out, True


# ----------------------------------------------------------------------------- comparing

def norm_id(v: Any) -> str:
    return re.sub(r"\s+", "", str(v or "")).upper()


def norm_name(v: Any) -> str:
    s = unicodedata.normalize("NFC", str(v or ""))
    s = _ZERO_WIDTH.sub("", s)
    return re.sub(r"\s+", " ", s).strip()


def same_kg(a: Any, b: Any) -> bool:
    if a is None or b is None:
        return a is None and b is None
    try:
        return abs(float(a) - float(b)) < 1e-6
    except (TypeError, ValueError):
        return False


def same_grade(a: Any, b: Any) -> bool:
    if not a or not b:
        return not a and not b
    return str(a).strip().lower() == str(b).strip().lower()


def match_rows(truth_rows: list[dict], pred_rows: list[dict]) -> tuple[list[tuple[dict, dict]], list[dict], list[dict]]:
    """Pair rows by worker_no; leftovers are paired in page order (their worker_no is then wrong).
    Returns (pairs, missing_truth_rows, extra_pred_rows)."""
    pred_left = list(pred_rows)
    pairs: list[tuple[dict, dict] | None] = []
    unmatched_truth: list[int] = []
    for i, t in enumerate(truth_rows):
        hit = next((p for p in pred_left if norm_id(p.get("worker_no")) == norm_id(t["worker_no"])), None)
        if hit is not None:
            pred_left.remove(hit)
            pairs.append((t, hit))
        else:
            pairs.append(None)
            unmatched_truth.append(i)
    missing = []
    for i in unmatched_truth:
        if pred_left:
            pairs[i] = (truth_rows[i], pred_left.pop(0))
        else:
            missing.append(truth_rows[i])
    return [p for p in pairs if p is not None], missing, pred_left


def score_page(truth: dict[str, Any], pred: dict[str, Any]) -> dict[str, Any]:
    crop = truth.get("crop", "tea")
    pred_rows, flags_added = ensure_flags(pred, crop)
    pairs, missing, extra = match_rows(truth["rows"], pred_rows)
    grade_in_file = any("grade" in r for r in pred.get("rows", []))

    acc = {f: [0, 0] for f in FIELDS}  # field -> [correct, scored]
    wrong_confident: list[dict[str, Any]] = []
    expect_hits: list[dict[str, Any]] = []
    expect_misses: list[dict[str, Any]] = []
    flagged = 0
    for t, p in pairs:
        wrong: list[str] = []
        checks = {
            "worker_no": norm_id(t["worker_no"]) == norm_id(p.get("worker_no")),
            "present": bool(t.get("present")) == bool(p.get("present")),
            "kg": same_kg(t.get("kg"), p.get("kg")),
        }
        if crop == "cinnamon" and grade_in_file:
            checks["grade"] = same_grade(t.get("grade"), p.get("grade"))
        if t.get("name") is not None:
            checks["name"] = norm_name(t["name"]) == norm_name(p.get("name"))
        for f, ok in checks.items():
            acc[f][1] += 1
            acc[f][0] += int(ok)
            if not ok:
                wrong.append(f)
        is_flagged = bool(p.get("needs_review"))
        flagged += int(is_flagged)
        if wrong and not is_flagged:
            wrong_confident.append({
                "page": truth["name"], "worker_no": t["worker_no"], "fields": wrong,
                "truth": {f: t.get(f) for f in wrong}, "got": {f: p.get(f) for f in wrong},
            })
        if t.get("expect_flag"):
            item = {"page": truth["name"], "worker_no": t["worker_no"], "case": t["expect_flag"],
                    "reasons": p.get("review_reasons", [])}
            (expect_hits if is_flagged else expect_misses).append(item)
    for t in missing:
        if t.get("expect_flag"):
            expect_misses.append({"page": truth["name"], "worker_no": t["worker_no"], "case": t["expect_flag"],
                                  "reasons": ["row not found"]})

    return {
        "page": truth["name"],
        "crop": crop,
        "truth_rows": len(truth["rows"]),
        "pred_rows": len(pred_rows),
        "matched": len(pairs),
        "missing": [t["worker_no"] for t in missing],
        "extra": [p.get("worker_no") for p in extra],
        "accuracy": acc,
        "flagged": flagged,
        "flags_added_offline": flags_added,
        "grade_in_file": grade_in_file,
        "wrong_but_confident": wrong_confident,
        "expect_flag_hits": expect_hits,
        "expect_flag_misses": expect_misses,
        "seconds": pred.get("_eval", {}).get("seconds"),
        "model": pred.get("_eval", {}).get("model"),
        "flag_reasons": {p.get("worker_no"): p.get("review_reasons", []) for p in pred_rows if p.get("needs_review")},
    }


def summarise(pages: list[dict[str, Any]]) -> dict[str, Any]:
    acc = {f: [0, 0] for f in FIELDS}
    for pg in pages:
        for f in FIELDS:
            acc[f][0] += pg["accuracy"][f][0]
            acc[f][1] += pg["accuracy"][f][1]
    times = [pg["seconds"] for pg in pages if pg["seconds"] is not None]
    return {
        "truth_rows": sum(p["truth_rows"] for p in pages),
        "pred_rows": sum(p["pred_rows"] for p in pages),
        "matched": sum(p["matched"] for p in pages),
        "missing": [m for p in pages for m in p["missing"]],
        "extra": [e for p in pages for e in p["extra"]],
        "accuracy": acc,
        "flagged": sum(p["flagged"] for p in pages),
        "wrong_but_confident": [w for p in pages for w in p["wrong_but_confident"]],
        "expect_flag_hits": [h for p in pages for h in p["expect_flag_hits"]],
        "expect_flag_misses": [m for p in pages for m in p["expect_flag_misses"]],
        "seconds_total": round(sum(times), 1) if times else None,
    }


# ----------------------------------------------------------------------------- predictions

def saved_prediction_path(truth: dict[str, Any], samples_dir: Path) -> Path:
    return samples_dir / f"{truth['page']}.extract.json"


def load_saved_predictions(truths: list[dict], samples_dir: Path = SAMPLES_DIR) -> dict[str, dict]:
    preds = {}
    for t in truths:
        path = saved_prediction_path(t, samples_dir)
        preds[t["name"]] = json.loads(path.read_text(encoding="utf-8")) if path.is_file() else {"rows": []}
    return preds


def load_result_predictions(truths: list[dict], model: str, results_dir: Path = RESULTS_DIR) -> dict[str, dict]:
    preds = {}
    for t in truths:
        path = results_dir / f"{t['name']}.{model}.json"
        preds[t["name"]] = json.loads(path.read_text(encoding="utf-8")) if path.is_file() else {"rows": []}
    return preds


def run_live(truths: list[dict], samples_dir: Path = SAMPLES_DIR, results_dir: Path = RESULTS_DIR) -> tuple[dict[str, dict], str, list[str]]:
    """Run the real extraction (same functions the /api/extract route uses) on each sample image."""
    from app.ai.client import get_client
    from app.ai.extract import process_image
    from app.ai.models import VISION_MODEL

    client = get_client()
    results_dir.mkdir(parents=True, exist_ok=True)
    preds: dict[str, dict] = {}
    errors: list[str] = []
    for t in truths:
        image = samples_dir / t["page"]
        crop = t.get("crop", "tea")
        print(f"[live] {t['name']} ({crop}) with {VISION_MODEL} ...", file=sys.stderr)
        start = time.perf_counter()
        try:
            raw, calls = with_retries(lambda: process_image(image, client=client, crop=crop),
                                      log=lambda m: print(m, file=sys.stderr))
        except QuotaExhausted as exc:
            errors.append(f"{t['name']}: {exc}")
            print(f"  stopping: {exc}", file=sys.stderr)
            break
        except Exception as exc:  # noqa: BLE001
            errors.append(f"{t['name']}: {type(exc).__name__}: {str(exc)[:200]}")
            print(f"  failed: {errors[-1]}", file=sys.stderr)
            continue
        seconds = round(time.perf_counter() - start, 1)
        checked = flag_extraction_rows(raw.rows, crop=crop)
        data = checked.model_dump()
        data["_eval"] = {"model": VISION_MODEL, "seconds": seconds, "api_calls": calls,
                         "image": t["page"], "run_at": time.strftime("%Y-%m-%d %H:%M:%S")}
        (results_dir / f"{t['name']}.{VISION_MODEL}.json").write_text(
            json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        preds[t["name"]] = data
        print(f"  done in {seconds}s ({calls} call(s))", file=sys.stderr)
    return preds, VISION_MODEL, errors


# ----------------------------------------------------------------------------- report

def evaluate(truths: list[dict], preds: dict[str, dict]) -> dict[str, Any]:
    pages = [score_page(t, preds[t["name"]]) for t in truths if t["name"] in preds]
    return {"pages": pages, "overall": summarise(pages)}


def _row(label: str, s: dict[str, Any], crop_has_grade: bool, seconds: Any) -> list[str]:
    a = s["accuracy"]
    return [
        label,
        f"{s['matched']}/{s['truth_rows']}",
        str(len(s["missing"])),
        str(len(s["extra"])),
        fmt_pct(*a["worker_no"]),
        fmt_pct(*a["present"]),
        fmt_pct(*a["kg"]),
        fmt_pct(*a["grade"]) if a["grade"][1] else ("not in file" if crop_has_grade else "-"),
        fmt_pct(*a["name"]),
        fmt_pct(s["flagged"], s["matched"]),
        str(len(s["wrong_but_confident"])),
        fmt_pct(len(s["expect_flag_hits"]), len(s["expect_flag_hits"]) + len(s["expect_flag_misses"])),
        f"{seconds} s" if seconds is not None else "-",
    ]


def _plain(v: Any) -> str:
    return str(v)


def render(report: dict[str, Any], title: str, markdown: bool) -> str:
    headers = ["Page", "Rows found", "Missing", "Extra", "worker_no", "present", "kg", "grade", "name",
               "Flagged", "Wrong+unflagged", "expect_flag caught", "Time"]
    rows = [_row(p["page"], p, p["crop"] == "cinnamon", p["seconds"]) for p in report["pages"]]
    o = report["overall"]
    any_cinnamon = any(p["crop"] == "cinnamon" for p in report["pages"])
    rows.append(_row("**Total**" if markdown else "TOTAL", o, any_cinnamon, o["seconds_total"]))
    out = [f"### {title}" if markdown else f"== {title} ==", "", render_table(headers, rows, markdown), ""]

    notes = []
    for p in report["pages"]:
        if p["flags_added_offline"]:
            notes.append(f"{p['page']}: file has no review flags; flags computed now with the app's "
                         f"flag_extraction_rows (crop={p['crop']}).")
        if p["crop"] == "cinnamon" and not p["grade_in_file"]:
            notes.append(f"{p['page']}: file has no grade field (older output format): grade is not scored, "
                         f"and the app's 'no grade' rule flags every present row.")
    if notes:
        out += ["Notes:" if not markdown else "**Notes:**", *[f"- {n}" for n in notes], ""]

    wbc = o["wrong_but_confident"]
    out.append(("**Wrong but not flagged (dangerous):**" if markdown else "Wrong but not flagged (dangerous):")
               + ("" if wbc else " none"))
    for w in wbc:
        diffs = ", ".join(f"{f}: truth \"{_plain(w['truth'][f])}\" got \"{_plain(w['got'][f])}\""
                          for f in w["fields"])
        out.append(f"- {w['page']} {w['worker_no']}: {diffs}")
    out.append("")
    misses = o["expect_flag_misses"]
    out.append(("**expect_flag rows NOT flagged:**" if markdown else "expect_flag rows NOT flagged:")
               + ("" if misses else " none"))
    for m in misses:
        out.append(f"- {m['page']} {m['worker_no']} ({m['case']})")
    hits = o["expect_flag_hits"]
    if hits:
        out.append("")
        out.append("**expect_flag rows flagged:**" if markdown else "expect_flag rows flagged:")
        for h in hits:
            out.append(f"- {h['page']} {h['worker_no']} ({h['case']}): {'; '.join(h['reasons'])}")
    out.append("")
    return "\n".join(out)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--live", action="store_true", help="call Gemini on each sample image (uses API quota)")
    ap.add_argument("--results", metavar="MODEL", help="re-score saved eval/results/<page>.<MODEL>.json files")
    ap.add_argument("--markdown", action="store_true", help="print Markdown tables")
    ap.add_argument("--json", metavar="PATH", help="also write the full report as JSON")
    ap.add_argument("--samples", default=str(SAMPLES_DIR), help=argparse.SUPPRESS)
    args = ap.parse_args(argv)

    samples = Path(args.samples)
    truths = [load_truth(p) for p in truth_files(samples)]
    errors: list[str] = []
    if args.live:
        preds, model, errors = run_live(truths, samples)
        title = f"Live run, model {model}"
    elif args.results:
        preds = load_result_predictions(truths, args.results)
        title = f"Saved live results, model {args.results}"
    else:
        preds = load_saved_predictions(truths, samples)
        title = "Saved extractions (samples/*.extract.json, 5 Dec model)"

    report = evaluate(truths, preds)
    print(render(report, title, args.markdown))
    if errors:
        print("Errors:")
        for e in errors:
            print(f"- {e}")
    if args.json:
        report["errors"] = errors
        Path(args.json).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
