""""3 things to know this week": facts come from code, Gemini only writes the words.

1. Code computes candidate facts from the demo data (each with the exact numbers it may use).
2. The 3 most important facts are chosen by fixed priority rules.
3. Gemini (FAST_MODEL) rewrites them as short, friendly sentences in Sinhala, Tamil or English.
4. Code checks that every number in Gemini's text is one of the fact's numbers.
   If not, that insight falls back to the plain fact text, which code writes in si/ta/en.
"""

import json
import re

from pydantic import BaseModel, Field

from app.ai.client import get_client
from app.ai.models import FAST_MODEL
from app.core.analytics import tea_harvest_report
from app.core.buyers_report import best_prices, summarise_buyer
from app.core.cashbook import money_flow
from app.core.forecast import forecast_month
from app.core.money import to_display
from app.data.buyers import load_demo_buyers
from app.data.history import load_demo_history
from app.data.ledger import build_demo_ledger, demo_receivable_cents
from app.data.loader import load_demo_estate

LANG_NAMES = {"si": "Sinhala", "ta": "Tamil", "en": "simple English"}
DEMO_AS_OF = "2026-04-30"


class Fact(BaseModel):
    fact_id: str
    priority: int = Field(description="Lower = more important")
    text: str = Field(description="Plain English fact; the fallback wording")
    texts: dict[str, str] = Field(default_factory=dict, description="Code-written fallback wording by language")
    numbers: list[str] = Field(description="The only numbers the wording may contain")
    source: str = Field(description="Which tool/report the numbers came from")


class Insight(BaseModel):
    fact_id: str
    text: str
    source: str
    numbers: list[str]
    ai_written: bool = Field(description="False when the plain fact text was used")


class InsightsResponse(BaseModel):
    lang: str
    insights: list[Insight]


def _rs(cents: int) -> str:
    return to_display(cents)


def build_facts() -> list[Fact]:
    """Compute candidate facts deterministically from the demo data."""
    from datetime import date

    facts: list[Fact] = []
    as_of = date.fromisoformat(DEMO_AS_OF)
    buyers = load_demo_buyers().buyers
    for b in buyers:
        s = summarise_buyer(b, as_of)
        if s.overdue_cents:
            days = max(o.days_overdue for o in s.overdue)
            facts.append(Fact(
                fact_id=f"overdue-{b.buyer_id}", priority=1,
                text=f"{b.name} has not paid {_rs(s.overdue_cents)}, which is {days} days overdue.",
                texts={"si": f"{b.name} තවම {_rs(s.overdue_cents)} ගෙව්වේ නැහැ. දින {days}ක් පරක්කුයි.",
                       "ta": f"{b.name} இன்னும் {_rs(s.overdue_cents)} செலுத்தவில்லை. {days} நாட்கள் தாமதம்."},
                numbers=[_rs(s.overdue_cents), str(days)], source="buyers report"))

    harvest = tea_harvest_report(load_demo_estate())
    weak = next((x for x in harvest.blocks if x.block == harvest.weakest_block), None)
    if weak and weak.vs_estate_pct < 0:
        facts.append(Fact(
            fact_id="weak-block", priority=2,
            text=(f"Block {weak.block} picks {weak.kg_per_worker_day:g} kg per worker per day, "
                  f"{abs(weak.vs_estate_pct):g}% below the estate average of {harvest.kg_per_worker_day:g} kg."),
            texts={
                "si": (f"{weak.block} කොටසේ එක් වැඩකරුවෙක් දවසකට කිලෝ {weak.kg_per_worker_day:g} කඩනවා. "
                       f"ඒක ඉඩමේ සාමාන්‍යය වන කිලෝ {harvest.kg_per_worker_day:g}ට වඩා "
                       f"{abs(weak.vs_estate_pct):g}%ක් අඩුයි."),
                "ta": (f"{weak.block} பிரிவில் ஒரு தொழிலாளர் நாளொன்றுக்கு {weak.kg_per_worker_day:g} கிலோ பறிக்கிறார். "
                       f"இது தோட்டச் சராசரியான {harvest.kg_per_worker_day:g} கிலோவை விட "
                       f"{abs(weak.vs_estate_pct):g}% குறைவு."),
            },
            numbers=[weak.block, f"{weak.kg_per_worker_day:g}", f"{abs(weak.vs_estate_pct):g}",
                     f"{harvest.kg_per_worker_day:g}"],
            source="tea harvest report"))

    month, ledger = build_demo_ledger()
    flow = money_flow(month, ledger, demo_receivable_cents())
    facts.append(Fact(
        fact_id="left-over", priority=3,
        text=f"This month {_rs(flow.money_in_cents)} came in and {_rs(flow.left_over_cents)} is left over after all costs.",
        texts={"si": f"මේ මාසේ {_rs(flow.money_in_cents)} ලැබුණා. හැම වියදමක්ම ගෙවලා {_rs(flow.left_over_cents)} ඉතුරුයි.",
               "ta": f"இந்த மாதம் {_rs(flow.money_in_cents)} வந்தது. எல்லாச் செலவுகளுக்கும் பிறகு {_rs(flow.left_over_cents)} மீதம் உள்ளது."},
        numbers=[_rs(flow.money_in_cents), _rs(flow.left_over_cents)], source="cash book"))

    f = forecast_month(load_demo_history())
    lo, hi = int(f.left_over_cents.low), int(f.left_over_cents.high)
    facts.append(Fact(
        fact_id="forecast", priority=4,
        text=f"Next month you may have between {_rs(lo)} and {_rs(hi)} left over (an estimate).",
        texts={"si": f"ලබන මාසේ {_rs(lo)} සහ {_rs(hi)} අතර ඉතුරු වෙන්න පුළුවන් (ඇස්තමේන්තුවක්).",
               "ta": f"அடுத்த மாதம் {_rs(lo)} முதல் {_rs(hi)} வரை மீதம் இருக்கலாம் (மதிப்பீடு)."},
        numbers=[_rs(lo), _rs(hi)], source="forecast"))

    for bp in best_prices(buyers, crop="cinnamon"):
        if bp.grade == "C5":
            facts.append(Fact(
                fact_id="best-c5", priority=5,
                text=f"{bp.buyer_name} pays the most for C5 cinnamon: {bp.price_display} per kg.",
                texts={"si": f"C5 කුරුඳු කිලෝවකට වැඩිම මිල {bp.price_display} දෙන්නේ {bp.buyer_name}.",
                       "ta": f"C5 கறுவாவுக்கு கிலோவுக்கு அதிக விலை {bp.price_display} தருவது {bp.buyer_name}."},
                numbers=[bp.price_display, "5"], source="buyers price list"))
    return sorted(facts, key=lambda x: x.priority)


_NUM = re.compile(r"\d[\d,]*(?:\.\d+)?")


def _norm(n: str) -> str:
    n = n.replace(",", "")
    return n.rstrip("0").rstrip(".") if "." in n else n


def numbers_are_grounded(text: str, allowed: list[str]) -> bool:
    """True if every number in text appears in one of the allowed number strings."""
    allowed_nums = {_norm(m) for a in allowed for m in _NUM.findall(a)}
    return all(_norm(m) in allowed_nums for m in _NUM.findall(text))


def write_insights(lang: str = "en", use_ai: bool = True, client=None, limit: int = 3) -> InsightsResponse:
    """Return the top facts as friendly sentences, verified against the computed numbers."""
    if lang not in LANG_NAMES:
        raise ValueError(f"Unsupported language '{lang}'")
    facts = build_facts()[:limit]
    written: dict[str, str] = {}
    if use_ai and facts:
        try:
            client = client or get_client()
            prompt = (
                f"Rewrite each fact below as ONE short, warm sentence in {LANG_NAMES[lang]} for an elderly "
                "Sri Lankan tea and cinnamon grower. Keep every number EXACTLY as written (same digits, "
                "commas and 'Rs'). Do not add, round or calculate any number. Return JSON: "
                '{"insights":[{"fact_id":"...","text":"..."}]}\n\n'
                + json.dumps([{"fact_id": f.fact_id, "fact": f.text} for f in facts], ensure_ascii=False)
            )
            response = client.models.generate_content(
                model=FAST_MODEL, contents=prompt, config={"response_mime_type": "application/json", "temperature": 0.2}
            )
            for item in json.loads(response.text or "{}").get("insights", []):
                written[str(item.get("fact_id"))] = str(item.get("text", ""))
        except Exception:
            written = {}
    insights: list[Insight] = []
    for f in facts:
        text = written.get(f.fact_id, "")
        ok = bool(text) and numbers_are_grounded(text, f.numbers)
        fallback = f.texts.get(lang, f.text)
        insights.append(Insight(fact_id=f.fact_id, text=text if ok else fallback, source=f.source,
                                numbers=f.numbers, ai_written=ok))
    return InsightsResponse(lang=lang, insights=insights)
