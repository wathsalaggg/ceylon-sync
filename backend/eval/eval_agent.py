"""Evaluate the "Talk to your estate" agent (app.ai.estate_agent.ask_estate_agent).

Usage (from backend/):
    .venv/bin/python eval/eval_agent.py                 # offline: check the question set against the tools
    .venv/bin/python eval/eval_agent.py --live          # ask the real agent (uses Gemini quota)
    .venv/bin/python eval/eval_agent.py --live --limit 10
    .venv/bin/python eval/eval_agent.py --markdown

Each question lists the tool(s) the agent should call and the key number(s) that must appear in the
answer. The expected numbers are NOT typed in by hand: they are read from the same tool functions
the agent uses (app/ai/estate_tools.py, app/ai/business_tools.py), run on the demo data.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from eval.common import RESULTS_DIR, QuotaExhausted, fmt_pct, render_table, with_retries

from app.ai import business_tools as bt  # noqa: E402
from app.ai import estate_tools as et  # noqa: E402

TOOLS: dict[str, Callable[..., Any]] = {
    "worker_totals": et.worker_totals,
    "top_pluckers": et.top_pluckers,
    "block_yield": et.block_yield,
    "payroll_summary": et.payroll_summary,
    "advances_due": et.advances_due,
    "cinnamon_summary": bt.cinnamon_summary,
    "money_flow_summary": bt.money_flow_summary,
    "buyers_summary": bt.buyers_summary,
    "harvest_by_block": bt.harvest_by_block,
    "next_month_forecast": bt.next_month_forecast,
}

_NUM = re.compile(r"\d[\d,]*(?:\.\d+)?")


def money(text: str) -> float:
    """'Rs 1,234.50' -> 1234.5"""
    m = _NUM.search(text)
    if not m:
        raise ValueError(f"no number in {text!r}")
    return float(m.group(0).replace(",", ""))


@dataclass
class Question:
    qid: str
    lang: str  # en, si, ta, singlish, tanglish
    topic: str  # tea, cinnamon, money, buyers, forecast
    text: str
    tools: list[list[str]]  # each group: at least one of these tools must be called
    # (tool, kwargs, getter): getter turns the tool result into the key number
    numbers: list[tuple[str, dict[str, Any], Callable[[Any], float]]]
    expected: list[float] = field(default_factory=list)


def _best_price(grade: str) -> Callable[[dict], float]:
    return lambda r: money(r["best_price_by_grade"][grade].split(":", 1)[1])


def _block(name: str, key: str) -> Callable[[dict], float]:
    return lambda r: next(b[key] for b in r["blocks"] if b["block"] == name)


QUESTIONS: list[Question] = [
    Question("q01", "en", "tea", "How many kg of tea leaf did worker W001 pluck this month?",
             [["worker_totals"]], [("worker_totals", {"worker_no": "W001"}, lambda r: r["total_kg"])]),
    Question("q02", "si", "tea", "මේ මාසේ මුළු දළු කිලෝ ගණන කීයද?",
             [["block_yield", "payroll_summary"]], [("block_yield", {}, lambda r: r["total_leaf_kg"])]),
    Question("q03", "ta", "money", "இந்த மாதம் தொழிலாளர்களுக்கு கையில் கொடுக்க வேண்டிய நிகர சம்பளம் (net pay) எவ்வளவு?",
             [["payroll_summary"]], [("payroll_summary", {}, lambda r: money(r["net_payable_display"]))]),
    Question("q04", "singlish", "money", "W007ta advance eka kiyada thiyenne?",
             [["worker_totals", "advances_due"]],
             [("worker_totals", {"worker_no": "W007"}, lambda r: money(r["advances_display"]))]),
    Question("q05", "en", "cinnamon", "How many kg of Alba cinnamon did we make this month?",
             [["cinnamon_summary"]], [("cinnamon_summary", {}, lambda r: r["kg_by_grade"]["Alba"])]),
    Question("q06", "tanglish", "buyers", "Alba grade-ku best price kudukkura buyer yaaru? evlo per kg?",
             [["buyers_summary"]], [("buyers_summary", {}, _best_price("Alba"))]),
    Question("q07", "en", "forecast", "How much tea leaf do you expect next month?",
             [["next_month_forecast"]],
             [("next_month_forecast", {}, lambda r: r["tea_kg"]["low"]),
              ("next_month_forecast", {}, lambda r: r["tea_kg"]["high"])]),
    Question("q08", "si", "cinnamon", "කුරුඳු ඉඩමේ මේ මාසේ මුළු කුරුඳු කිලෝ කීයද?",
             [["cinnamon_summary"]], [("cinnamon_summary", {}, lambda r: r["total_kg"])]),
    Question("q09", "en", "buyers", "Which buyer is late paying us, and how much is overdue?",
             [["buyers_summary"]],
             [("buyers_summary", {}, lambda r: max(money(b["overdue_display"]) for b in r["buyers"]))]),
    Question("q10", "ta", "tea", "எந்த தேயிலை பிரிவு (block) மிகக் குறைவாக விளைந்தது? அதன் மொத்த கிலோ எவ்வளவு?",
             [["harvest_by_block"]], [("harvest_by_block", {}, _block("C", "total_kg"))]),
    Question("q11", "en", "money", "How much money came in this month, and how much is left over?",
             [["money_flow_summary"]],
             [("money_flow_summary", {}, lambda r: money(r["money_in_display"])),
              ("money_flow_summary", {}, lambda r: money(r["left_over_display"]))]),
    Question("q12", "singlish", "tea", "Me masa wadima dalu kadapu kenage kilo ganan kiyada?",
             [["top_pluckers"]], [("top_pluckers", {"limit": 1}, lambda r: r[0]["total_kg"])]),
    Question("q13", "si", "forecast", "ලබන මාසේ වියදම් ඔක්කොම අඩු කළාම ඉතුරු වෙන සල්ලි කීයක් වෙයිද?",
             [["next_month_forecast"]],
             [("next_month_forecast", {}, lambda r: money(r["left_over"]["low"])),
              ("next_month_forecast", {}, lambda r: money(r["left_over"]["high"]))]),
    Question("q14", "en", "money", "What is the total employer EPF contribution for the tea workers this month?",
             [["payroll_summary"]], [("payroll_summary", {}, lambda r: money(r["epf_employer_display"]))]),
    Question("q15", "tanglish", "cinnamon", "Cinnamon peelers-ku indha maasam total gross salary evlo?",
             [["cinnamon_summary"]], [("cinnamon_summary", {}, lambda r: money(r["total_pay_gross_display"]))]),
    Question("q16", "en", "tea", "Which worker has the biggest cash advance, and how much is it?",
             [["advances_due"]], [("advances_due", {}, lambda r: money(r[0]["advances_display"]))]),
    Question("q17", "si", "buyers", "ගැනුම්කරුවන් අපිට තව කීයක් ගෙවන්න තියෙනවද?",
             [["money_flow_summary", "buyers_summary"]],
             [("money_flow_summary", {}, lambda r: money(r["buyers_still_owe_display"]))]),
    Question("q18", "ta", "tea", "W004 இந்த மாதம் எத்தனை நாள் வேலைக்கு வந்தார்?",
             [["worker_totals"]], [("worker_totals", {"worker_no": "W004"}, lambda r: r["days_present"])]),
    Question("q19", "en", "tea", "What was our best tea harvest day this month and how many kg?",
             [["block_yield"]], [("block_yield", {}, lambda r: r["best_day"]["harvest_kg"])]),
    Question("q20", "singlish", "money", "Tea factory eken me masaye kiyada salli awe?",
             [["money_flow_summary"]],
             [("money_flow_summary", {}, lambda r: money(r["money_in_by_category"]["tea factory"]))]),
    Question("q21", "en", "cinnamon", "Who was the top cinnamon peeler this month and how many kg?",
             [["cinnamon_summary"]], [("cinnamon_summary", {}, lambda r: r["top_peeler"]["kg"])]),
]


# ----------------------------------------------------------------------------- offline validation

def compute_expected(questions: list[Question] = QUESTIONS) -> list[Question]:
    """Fill q.expected by calling the real tool functions. Raises if a tool is missing or fails."""
    from app.ai.estate_agent import TOOL_REGISTRY

    for q in questions:
        for group in q.tools:
            for name in group:
                if name not in TOOL_REGISTRY:
                    raise AssertionError(f"{q.qid}: tool {name!r} is not registered with the agent")
        q.expected = []
        for tool, kwargs, getter in q.numbers:
            result = TOOLS[tool](**kwargs)
            if isinstance(result, dict) and "error" in result:
                raise AssertionError(f"{q.qid}: {tool} returned error {result['error']}")
            value = float(getter(result))
            q.expected.append(value)
    return questions


# ----------------------------------------------------------------------------- scoring

def numbers_in(text: str) -> list[str]:
    return [m.group(0).replace(",", "") for m in _NUM.finditer(text or "")]


def number_found(expected: float, answer: str) -> bool:
    """True if the answer contains the expected number. Commas are ignored, and the answer may round
    to the number of decimals it shows (455,187 matches 455,187.00; 5,560 matches 5,559.9)."""
    for tok in numbers_in(answer):
        try:
            val = float(tok)
        except ValueError:
            continue
        decimals = len(tok.split(".", 1)[1]) if "." in tok else 0
        if abs(val - expected) < 1e-6:
            return True
        if round(expected, decimals) == val:
            return True
    return False


def score_answer(q: Question, answer: str, called: list[str]) -> dict[str, Any]:
    tool_ok = all(any(t in called for t in group) for group in q.tools)
    found = [number_found(v, answer) for v in q.expected]
    return {"tool_ok": tool_ok, "numbers_found": found, "number_ok": all(found)}


def run_live(questions: list[Question], out_path: Path, fresh_client: bool = False) -> tuple[list[dict[str, Any]], str | None]:
    from app.ai.client import get_client
    from app.ai.estate_agent import ask_estate_agent
    from app.ai.models import FAST_MODEL

    records: list[dict[str, Any]] = []
    stopped: str | None = None
    for q in questions:
        print(f"[live] {q.qid} ({q.lang}) {q.text}", file=sys.stderr)
        if fresh_client:  # work around "Event loop is closed" when the cached client is reused
            get_client.cache_clear()
        start = time.perf_counter()
        try:
            resp, attempts = with_retries(lambda: ask_estate_agent(q.text), log=lambda m: print(m, file=sys.stderr))
        except QuotaExhausted as exc:
            stopped = f"{q.qid}: {exc}"
            print(f"  stopping: {exc}", file=sys.stderr)
            break
        except Exception as exc:  # noqa: BLE001
            records.append({"qid": q.qid, "lang": q.lang, "topic": q.topic, "question": q.text,
                            "expected_tools": q.tools, "expected_numbers": q.expected,
                            "error": f"{type(exc).__name__}: {str(exc)[:300]}", "tool_ok": False,
                            "number_ok": False, "model": FAST_MODEL})
            print(f"  error: {records[-1]['error']}", file=sys.stderr)
            continue
        seconds = round(time.perf_counter() - start, 1)
        answer = getattr(resp, "answer", "") or ""
        calls = getattr(resp, "tool_calls", None) or []
        called = [getattr(c, "name", None) or (c.get("name") if isinstance(c, dict) else str(c)) for c in calls]
        rec = {
            "qid": q.qid, "lang": q.lang, "topic": q.topic, "question": q.text, "model": FAST_MODEL,
            "expected_tools": q.tools, "called_tools": called,
            "expected_numbers": q.expected, "answer": answer, "seconds": seconds, "attempts": attempts,
            # fields added by the number-check change (if present)
            "verified": getattr(resp, "verified", None),
            "unverified_numbers": getattr(resp, "unverified_numbers", None),
            "unchecked_answer": getattr(resp, "unchecked_answer", None),
        }
        rec.update(score_answer(q, answer, called))
        if rec["unchecked_answer"]:  # the draft the number check replaced: was the key number in it?
            rec["number_ok_in_draft"] = score_answer(q, rec["unchecked_answer"], called)["number_ok"]
        records.append(rec)
        print(f"  tools={called} tool_ok={rec['tool_ok']} number_ok={rec['number_ok']} "
              f"verified={rec['verified']} ({seconds}s)", file=sys.stderr)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps({"records": records, "stopped": stopped}, ensure_ascii=False, indent=2),
                            encoding="utf-8")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps({"records": records, "stopped": stopped,
                                    "asked": len(records), "planned": len(questions)},
                                   ensure_ascii=False, indent=2), encoding="utf-8")
    return records, stopped


def summarise_live(records: list[dict[str, Any]]) -> dict[str, Any]:
    n = len(records)
    verified = [r["verified"] for r in records if r.get("verified") is not None]
    by_lang: dict[str, list[int]] = {}
    for r in records:
        s = by_lang.setdefault(r["lang"], [0, 0, 0])
        s[0] += int(r.get("tool_ok", False))
        s[1] += int(r.get("number_ok", False))
        s[2] += 1
    return {
        "asked": n,
        "errors": sum(1 for r in records if r.get("error")),
        "tool_ok": sum(1 for r in records if r.get("tool_ok")),
        "number_ok": sum(1 for r in records if r.get("number_ok")),
        "both_ok": sum(1 for r in records if r.get("tool_ok") and r.get("number_ok")),
        "verified_field": bool(verified),
        "verified_true": sum(1 for v in verified if v),
        "verified_n": len(verified),
        "by_lang": by_lang,
        "seconds": [r["seconds"] for r in records if r.get("seconds") is not None],
    }


def _fmt_num(v: float) -> str:
    return f"{v:,.2f}".rstrip("0").rstrip(".")


def render_offline(questions: list[Question], markdown: bool) -> str:
    rows = [[q.qid, q.lang, q.topic, q.text, " + ".join("/".join(g) for g in q.tools),
             ", ".join(_fmt_num(v) for v in q.expected)] for q in questions]
    title = f"Agent question set ({len(questions)} questions, expected values from the tools)"
    return "\n".join([f"### {title}" if markdown else f"== {title} ==", "",
                      render_table(["#", "Lang", "Topic", "Question", "Expected tool", "Key number(s)"],
                                   rows, markdown), "",
                      "All expected tools are registered with the agent and returned the numbers above.", ""])


def render_live(records: list[dict[str, Any]], planned: int, stopped: str | None, markdown: bool) -> str:
    s = summarise_live(records)
    rows = []
    for r in records:
        rows.append([r["qid"], r["lang"], r["topic"],
                     ", ".join(r.get("called_tools") or []) or ("ERROR" if r.get("error") else "(none)"),
                     "yes" if r.get("tool_ok") else "no",
                     "yes" if r.get("number_ok") else "no",
                     "-" if r.get("verified") is None else ("yes" if r["verified"] else "no"),
                     f"{r['seconds']} s" if r.get("seconds") is not None else "-"])
    out = [("### " if markdown else "== ") + f"Live agent run ({s['asked']} of {planned} questions asked)"
           + ("" if markdown else " =="), "",
           render_table(["#", "Lang", "Topic", "Tools called", "Right tool", "Number in answer", "Verified", "Time"],
                        rows, markdown), "",
           f"- Right tool: {fmt_pct(s['tool_ok'], s['asked'])}",
           f"- Expected number(s) in the answer: {fmt_pct(s['number_ok'], s['asked'])}",
           f"- Both right: {fmt_pct(s['both_ok'], s['asked'])}",
           f"- Errors: {s['errors']}"]
    if s["verified_field"]:
        out.append(f"- Number check passed (verified=true): {fmt_pct(s['verified_true'], s['verified_n'])}")
    else:
        out.append("- The response has no `verified` field (number check not present in this version).")
    for lang, (t, nok, n) in sorted(s["by_lang"].items()):
        out.append(f"- {lang}: right tool {t}/{n}, number {nok}/{n}")
    if s["seconds"]:
        out.append(f"- Median time per question: {sorted(s['seconds'])[len(s['seconds']) // 2]} s")
    if stopped:
        out.append(f"- STOPPED EARLY: {stopped}")
    misses = [r for r in records if not (r.get("tool_ok") and r.get("number_ok"))]
    if misses:
        out += ["", "**Misses:**" if markdown else "Misses:"]
        for r in misses:
            ans = (r.get("answer") or r.get("error") or "").replace("\n", " ")
            out.append(f"- {r['qid']} ({r['lang']}): expected {r.get('expected_numbers')} via {r.get('expected_tools')}; "
                       f"called {r.get('called_tools')}; answer: {ans[:220]}")
    out.append("")
    return "\n".join(out)


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--live", action="store_true", help="ask the real agent (uses Gemini quota)")
    ap.add_argument("--limit", type=int, default=None, help="only the first N questions (live)")
    ap.add_argument("--only", default="", help="comma-separated question ids, e.g. q01,q05")
    ap.add_argument("--markdown", action="store_true")
    ap.add_argument("--fresh-client", action="store_true",
                    help="new Gemini client per question (the cached one gave 'Event loop is closed' on question 2)")
    ap.add_argument("--rescore", action="store_true", help="re-score eval/results/agent_live.json without calling Gemini")
    ap.add_argument("--out", default=str(RESULTS_DIR / "agent_live.json"))
    args = ap.parse_args(argv)

    questions = compute_expected(QUESTIONS)
    if args.only:
        wanted = {x.strip() for x in args.only.split(",") if x.strip()}
        questions = [q for q in questions if q.qid in wanted]
    if args.limit:
        questions = questions[: args.limit]

    print(render_offline(questions, args.markdown))
    if args.rescore:
        saved = json.loads(Path(args.out).read_text(encoding="utf-8"))
        by_id = {q.qid: q for q in QUESTIONS}
        records = saved["records"]
        for r in records:
            if not r.get("error") and r["qid"] in by_id:
                r.update(score_answer(by_id[r["qid"]], r.get("answer", ""), r.get("called_tools", [])))
        print(render_live(records, saved.get("planned", len(records)), saved.get("stopped"), args.markdown))
    elif args.live:
        records, stopped = run_live(questions, Path(args.out), fresh_client=args.fresh_client)
        print(render_live(records, len(questions), stopped, args.markdown))
    return 0


if __name__ == "__main__":
    sys.exit(main())
