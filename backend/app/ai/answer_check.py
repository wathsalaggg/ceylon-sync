"""Number check for 'Talk to your estate' answers.

The AI reads and talks; code does the maths. This module is the code side of
that rule for the estate agent: every number the agent says must be found in
the results of the tools it called (or in the user's own question). Anything
else is treated as possibly invented, and the answer is not shown as checked.

Pure functions only: no model calls, no I/O.
"""

import re
from typing import Any, Iterable

from pydantic import BaseModel, Field

# A number: digits with optional thousands commas and an optional decimal part.
# ASCII digits only, so Sinhala/Tamil letters around a number are ignored.
_NUM = re.compile(r"[0-9][0-9,]*(?:\.[0-9]+)?")

# Rupee prefixes glued to a number ("Rs.1,234", "LKR500"), made safe before the ID rule.
_CURRENCY = re.compile(r"(?i)(?<![A-Za-z])(rs|lkr)\.?\s*(?=[0-9])")

# Codes such as W007, C004, EST-DEMO-01, block "A1": letters right before the digits.
_ID = re.compile(r"(?<![A-Za-z0-9])[A-Za-z]{1,5}(?:-[A-Za-z]{1,5})*-?[0-9]+(?:-[0-9]+)*")

# Numbered-list markers at the start of a line ("1. ", "2) ").
_LIST_MARKER = re.compile(r"(?m)^\s*[0-9]{1,2}[.)](?=\s)")


class AnswerCheck(BaseModel):
    """Result of checking the numbers in an agent answer."""

    verified: bool = Field(description="True when every number in the answer was found in the tool results")
    numbers: list[str] = Field(default_factory=list, description="Numbers found in the answer, as written")
    unverified_numbers: list[str] = Field(
        default_factory=list, description="Numbers in the answer not found in any tool result"
    )


def normalise_number(raw: str) -> str:
    """'1,234.50' -> '1234.5', '653.40' -> '653.4', '5708.0' -> '5708', '03' -> '3'."""
    n = raw.replace(",", "").strip()
    if "." in n:
        n = n.rstrip("0").rstrip(".")
    if "." in n:
        whole, frac = n.split(".", 1)
        return f"{whole.lstrip('0') or '0'}.{frac}"
    return n.lstrip("0") or "0"


def _clean_text(text: str) -> str:
    text = _CURRENCY.sub("Rs ", text)
    text = _ID.sub(" ", text)
    return text


def extract_numbers(text: str) -> list[str]:
    """Numbers as written in free text, skipping worker/estate codes and list markers."""
    if not text:
        return []
    cleaned = _LIST_MARKER.sub(" ", _clean_text(text))
    out: list[str] = []
    for m in _NUM.findall(cleaned):
        m = m.rstrip(",")
        if m:
            out.append(m)
    return out


def _number_forms(value: float) -> set[str]:
    """Normalised spellings a speaker may use for one numeric value."""
    v = abs(value)
    forms = {normalise_number(repr(float(v)) if isinstance(v, float) else str(v))}
    forms.add(normalise_number(f"{v:.2f}"))
    forms.add(normalise_number(f"{v:.1f}"))
    forms.add(normalise_number(f"{round(v):d}"))
    return forms


def _cents_forms(cents: int) -> set[str]:
    """Rupee spellings of a cents amount: whole rupees (floor and rounded) or rupees.cents."""
    c = abs(cents)
    return {
        normalise_number(str(c // 100)),
        normalise_number(str(round(c / 100))),
        normalise_number(f"{c // 100}.{c % 100:02d}"),
    }


def _string_forms(text: str) -> set[str]:
    forms: set[str] = set()
    for raw in _NUM.findall(_clean_text(text)):
        raw = raw.rstrip(",")
        if not raw:
            continue
        forms.add(normalise_number(raw))
        try:
            forms |= _number_forms(float(raw.replace(",", "")))
        except ValueError:
            pass
    return forms


def allowed_numbers(values: Iterable[Any]) -> set[str]:
    """Every normalised number form found anywhere inside the given tool results/args."""
    allowed: set[str] = set()

    def walk(obj: Any, key: str = "") -> None:
        if isinstance(obj, bool) or obj is None:
            return
        if isinstance(obj, int):
            allowed.update(_number_forms(obj))
            if key.endswith("cents"):
                allowed.update(_cents_forms(obj))
        elif isinstance(obj, float):
            allowed.update(_number_forms(obj))
        elif isinstance(obj, str):
            allowed.update(_string_forms(obj))
        elif isinstance(obj, dict):
            for k, v in obj.items():
                walk(v, str(k))
                if isinstance(k, str):
                    allowed.update(_string_forms(k))
        elif isinstance(obj, (list, tuple, set)):
            for item in obj:
                walk(item, key)
        else:
            allowed.update(_string_forms(str(obj)))

    for v in values:
        walk(v)
    return allowed


def check_answer_numbers(
    answer: str,
    tool_results: list[Any],
    question: str = "",
    tool_args: list[Any] | None = None,
    extra_allowed: Iterable[str] = (),
) -> AnswerCheck:
    """Check every number in the answer against the tool results.

    - Numbers inside codes like W007 and numbered-list markers are skipped.
    - Numbers the user wrote in the question are allowed (echoing them is not inventing).
    - Tool arguments (e.g. limit=3) are allowed: they are what code was asked for.
    - extra_allowed: fixed rule numbers the caller vouches for (e.g. EPF 8%), used only
      when tools were called.
    - With no tool results at all, any number in the answer makes it unverified.
    """
    numbers = extract_numbers(answer)
    if not numbers:
        return AnswerCheck(verified=True, numbers=[], unverified_numbers=[])

    allowed = {normalise_number(n) for n in extract_numbers(question)}
    if tool_results:
        allowed |= allowed_numbers(tool_results)
        allowed |= allowed_numbers(tool_args or [])
        allowed |= {normalise_number(n) for n in extra_allowed}

    unverified: list[str] = []
    for n in numbers:
        if normalise_number(n) not in allowed and n not in unverified:
            unverified.append(n)

    return AnswerCheck(
        verified=not unverified,
        numbers=numbers,
        unverified_numbers=unverified,
    )


SAFE_MESSAGES = {
    "en": (
        "I could not check this answer against your estate records. "
        "Please ask again, or look at the figures on the screen."
    ),
    "si": (
        "මෙම පිළිතුර ඔබේ වත්තේ වාර්තා සමඟ පරීක්ෂා කිරීමට නොහැකි විය. "
        "කරුණාකර නැවත අසන්න, නැතහොත් තිරයේ ඇති සංඛ්‍යා බලන්න."
    ),
    "ta": (
        "இந்தப் பதிலை உங்கள் தோட்டப் பதிவுகளுடன் சரிபார்க்க முடியவில்லை. "
        "தயவுசெய்து மீண்டும் கேளுங்கள், அல்லது திரையில் உள்ள எண்களைப் பாருங்கள்."
    ),
}


def safe_message(lang: str | None) -> str:
    """Short, number-free message used in place of an answer that failed the check."""
    code = (lang or "en").strip().lower()[:2]
    return SAFE_MESSAGES.get(code, SAFE_MESSAGES["en"])
