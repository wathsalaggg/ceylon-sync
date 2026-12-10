"""Build the human translation review sheet for the Sinhala and Tamil UI.

Reads the three locale files (read-only), checks them for missing keys,
untranslated (identical-to-English) values, placeholder mismatches and
wrong-script values, renders the deterministic spoken-payslip fallback text
for two demo workers, and writes:

    docs/TRANSLATION_REVIEW.md      (for GitHub / judges)
    docs/translation_review.html    (for a reviewer on a phone, or printed)

Standard library only. The spoken payslip section imports the backend app
(pydantic, google-genai are needed to import it), so run it with the backend
venv. It never calls Gemini: only the deterministic template is used.

    backend/.venv/bin/python backend/eval/make_translation_review.py

Re-run it whenever the locale files change; new keys are picked up
automatically, and keys that look recently added are flagged NEW.
"""

from __future__ import annotations

import datetime as _dt
import html
import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
LOCALES = REPO / "frontend" / "src" / "i18n" / "locales"
DOCS = REPO / "docs"
OUT_MD = DOCS / "TRANSLATION_REVIEW.md"
OUT_HTML = DOCS / "translation_review.html"
BACKEND = REPO / "backend"

LANGS = ("en", "si", "ta")

# Keys that are recently added and deserve a second look.
NEW_KEYS = {"app.photoCredit", "hero.cropsTitle", "features.liveDesc"}
# Any key whose own name (last part, e.g. "needsReview") contains one of these.
NEW_KEY_WORDS = ("verified", "review", "provisional", "timer", "saved", "audit")

# Values that may legitimately be the same in every language.
IDENTICAL_OK = {"languages.si", "languages.ta", "languages.en"}

# Demo workers for the spoken payslip samples: one Sinhala name, one Tamil name.
SAMPLE_WORKERS = ("W001", "W007")

PLACEHOLDER = re.compile(r"\{\{\s*([\w.]+)\s*\}\}")
SINHALA = re.compile(r"[\u0D80-\u0DFF]")
TAMIL = re.compile(r"[\u0B80-\u0BFF]")
LATIN_WORD = re.compile(r"[A-Za-z]{2,}")
MONEY_TEXT = re.compile(
    r"\b(pay\w*|wages?|money|rupees?|amount|salary|epf|etf|gross|net|advances?|loss|price|owes?|"
    r"income|costs?|earnings?|take.?home|allowance|rate|left over)\b",
    re.IGNORECASE,
)
MONEY_KEY = re.compile(r"pay|wage|money|rupee|amount|epf|etf|gross|net|advance|loss|price|owe|income|cost|"
                       r"allowance|rate|leftover", re.IGNORECASE)

# Priority groups, shown first. Each is (title, why, predicate on key).
PRIORITY_GROUPS = [
    (
        "1. First screen: choosing the language",
        "The very first thing every user sees.",
        lambda k: k.split(".")[0] in {"firstRun", "languages", "mode"},
    ),
    (
        "2. Simple mode (what older growers and workers use)",
        "Big buttons and spoken sentences. Most of these are read aloud.",
        lambda k: k.startswith("seeya."),
    ),
    (
        "3. Payslip and payroll words",
        "Workers hear and see these about their own pay.",
        lambda k: k.startswith("payroll.") or k.startswith("cinnamon."),
    ),
    (
        "4. Voice questions and answers",
        "The 'Talk to your estate' screen: what the assistant says and asks.",
        lambda k: k.startswith("talk."),
    ),
    (
        "5. Other strings about money",
        "Anything else that talks about rupees, pay, losses or prices.",
        None,  # filled in below: money words in key or English text
    ),
]


# --------------------------------------------------------------------------- data


def flatten(d: dict, prefix: str = "") -> dict[str, str]:
    """Flatten nested locale JSON into dotted keys, keeping file order."""
    out: dict[str, str] = {}
    for k, v in d.items():
        key = f"{prefix}.{k}" if prefix else k
        if isinstance(v, dict):
            out.update(flatten(v, key))
        elif isinstance(v, list):
            for i, item in enumerate(v):
                if isinstance(item, dict):
                    out.update(flatten(item, f"{key}.{i}"))
                else:
                    out[f"{key}.{i}"] = str(item)
        else:
            out[key] = "" if v is None else str(v)
    return out


def load_locales() -> dict[str, dict[str, str]]:
    data = {}
    for lang in LANGS:
        with open(LOCALES / f"{lang}.json", encoding="utf-8") as fh:  # read only
            data[lang] = flatten(json.load(fh))
    return data


def is_new(key: str) -> bool:
    leaf = key.split(".")[-1].lower()
    return key in NEW_KEYS or any(w in leaf for w in NEW_KEY_WORDS)


def placeholders(text: str | None) -> list[str]:
    return sorted(PLACEHOLDER.findall(text or ""))


def find_problems(loc: dict[str, dict[str, str]], keys: list[str]) -> dict[str, list]:
    en = loc["en"]
    probs: dict[str, list] = {"missing": [], "extra": [], "identical": [], "placeholder": [], "script": []}
    for lang in ("si", "ta"):
        tr = loc[lang]
        for k in keys:
            if k not in tr or not tr[k].strip():
                probs["missing"].append((k, lang, "missing" if k not in tr else "empty"))
                continue
            if k not in IDENTICAL_OK and tr[k].strip() == en.get(k, "").strip() and LATIN_WORD.search(tr[k]):
                probs["identical"].append((k, lang, tr[k]))
            if placeholders(en.get(k)) != placeholders(tr[k]):
                probs["placeholder"].append(
                    (k, lang, ", ".join(placeholders(en.get(k))) or "none", ", ".join(placeholders(tr[k])) or "none")
                )
            if k not in IDENTICAL_OK:
                wrong = TAMIL if lang == "si" else SINHALA
                if wrong.search(tr[k]):
                    probs["script"].append((k, lang, "Tamil letters in Sinhala" if lang == "si" else "Sinhala letters in Tamil"))
        for k in tr:
            if k not in en:
                probs["extra"].append((k, lang))
    return probs


def ordered_sections(keys: list[str], en: dict[str, str]) -> list[tuple[str, str, list[str]]]:
    used: set[str] = set()
    sections = []
    for title, why, pred in PRIORITY_GROUPS:
        if pred is None:
            sel = [k for k in keys if k not in used and (MONEY_KEY.search(k.split(".")[-1]) or MONEY_TEXT.search(en.get(k, "")))]
        else:
            sel = [k for k in keys if k not in used and pred(k)]
        used.update(sel)
        if sel:
            sections.append((title, why, sel))
    rest: dict[str, list[str]] = {}
    for k in keys:
        if k not in used:
            rest.setdefault(k.split(".")[0], []).append(k)
    for i, (top, ks) in enumerate(rest.items(), start=1):
        sections.append((f"Other screens: {top}", "", ks))
    return sections


# ----------------------------------------------------------------- payslip samples


def payslip_samples() -> tuple[list[dict], str | None]:
    """Render the deterministic spoken payslip text for the sample workers."""
    sys.path.insert(0, str(BACKEND))
    try:
        from app.ai.payslip_voice import get_deterministic_explanation, verify_explanation_amounts
        from app.core.demo_rules import DEMO_WAGE_RULES
        from app.core.wages import compute_payslip
        from app.data.loader import load_demo_estate
    except Exception as exc:  # e.g. run with a Python that lacks the backend packages
        return [], f"Could not import the backend ({exc}). Run with backend/.venv/bin/python."

    estate = load_demo_estate()
    workers = {w.worker_no: w for w in estate.workers}
    chosen = [workers[n] for n in SAMPLE_WORKERS if n in workers] or list(estate.workers)[:2]
    samples = []
    for w in chosen:
        p = compute_payslip(
            daily_entries=w.entries,
            rules=DEMO_WAGE_RULES,
            advances_cents=w.advances_cents,
            worker_no=w.worker_no,
            worker_name=w.name,
        )

        def rs(cents: int) -> str:
            whole = f"Rs. {cents // 100:,}"
            return whole if cents % 100 == 0 else f"{whole}.{cents % 100:02d} (spoken: {cents // 100:,})"

        amounts = [
            ("Days worked", str(p.days_present)),
            ("Tea leaf plucked", f"{p.total_kg:.1f} kg"),
            ("Basic wage", rs(p.basic_pay)),
            ("Over-kilo pay (extra leaf)", rs(p.over_kilo_pay) if p.over_kilo_pay else "0 (not said)"),
            ("Attendance allowance", rs(p.allowances) if p.allowances else "0 (not said)"),
            ("Gross (total before deductions)", rs(p.gross)),
            ("EPF taken from worker (8%)", rs(p.epf_employee)),
            ("Advance taken back", rs(p.advance_deducted) if p.advance_deducted else "0 (not said)"),
            ("Take-home (net) pay", rs(p.net)),
        ]
        if p.advance_carried_forward:
            amounts.append(("Advance carried to next month (NOT spoken)", rs(p.advance_carried_forward)))
        texts = {}
        for lang in ("si", "ta"):
            t = get_deterministic_explanation(p, lang)
            texts[lang] = (t, verify_explanation_amounts(t, p))
        samples.append({"worker_no": w.worker_no, "name": w.name, "amounts": amounts, "texts": texts})
    return samples, None


# ------------------------------------------------------------ review instructions

HOWTO_EN = [
    "Aim for 15 minutes. Start at the top: the first sections matter most. Stop when time is up and note where you stopped.",
    "Read only the column for your language (Sinhala or Tamil). English is there so you know the meaning.",
    "Imagine an older estate worker or small grower reading or hearing each line. Ask yourself:",
    "Does it mean the same as the English? (wrong meaning)",
    "Would a person say it like this? (unnatural or bookish wording)",
    "Is it polite enough for an older worker, but not stiff or official? (formality)",
    "In the spoken payslips: do the words say exactly the numbers in the amounts table? (wrong numbers)",
    "Would people normally use the English word here, Singlish or Tanglish (for example EPF, kilo, app)? Say so; that is fine.",
    "How to mark: if a line is fine, tick OK (or write OK). If not, write the better wording in Fix. Write '?' if you are unsure.",
    "Lines marked NEW were added recently: please always check them.",
    "When done, fill in the results table at the end (or send the team a photo / the copied notes).",
]

HOWTO_SI = [
    "විනාඩි 15ක් පමණ ගත කරන්න. උඩ සිට පටන් ගන්න: මුල් කොටස් වඩාත් වැදගත්. කාලය ඉවර වූ විට නැවතුණු තැන සටහන් කරන්න.",
    "ඔබේ භාෂාවේ තීරුව (සිංහල) පමණක් කියවන්න. තේරුම දැනගැනීමට ඉංග්‍රීසි දී ඇත.",
    "වයසක වතු සේවකයෙක් හෝ කුඩා වතු හිමියෙක් මේ පේළිය කියවනවා හෝ අහනවා යැයි සිතන්න. මෙසේ අසන්න:",
    "ඉංග්‍රීසියේ තේරුමම දෙනවාද? (වැරදි තේරුම)",
    "සාමාන්‍ය කෙනෙක් මෙහෙම කියනවාද? (අස්වාභාවික හෝ පොත් භාෂාව)",
    "වයසක සේවකයෙකුට ප්‍රමාණවත් ගෞරවයක් තිබේද, නමුත් ඕනෑවට වඩා නිල භාෂාවක් නොවේද? (ගෞරවය)",
    "කථන වැටුප් පත්‍රිකාවල: වචනවලින් කියන ගණන් මුදල් වගුවේ ඇති ගණන්මද? (වැරදි ගණන්)",
    "මෙතැනට ඉංග්‍රීසි වචනය (Singlish, උදා: EPF, කිලෝ, app) සාමාන්‍යයෙන් භාවිතා කරනවා නම් එය සටහන් කරන්න; එය හොඳයි.",
    "ලකුණු කරන හැටි: පේළිය හරි නම් OK ලකුණු කරන්න. නැත්නම් Fix තීරුවේ හොඳ වචන ලියන්න. විශ්වාස නැත්නම් '?' ලියන්න.",
    "NEW ලෙස සලකුණු කළ පේළි අලුතින් එකතු කළ ඒවා: ඒවා අනිවාර්යයෙන් බලන්න.",
    "අවසානයේ ප්‍රතිඵල වගුව පුරවන්න (නැත්නම් කණ්ඩායමට ඡායාරූපයක් / පිටපත් කළ සටහන් යවන්න).",
]

HOWTO_TA = [
    "சுமார் 15 நிமிடங்கள் செலவிடுங்கள். மேலிருந்து தொடங்குங்கள்: முதல் பகுதிகளே மிக முக்கியம். நேரம் முடிந்ததும் எங்கே நிறுத்தினீர்கள் என்று குறியுங்கள்.",
    "உங்கள் மொழியின் நிரலை (தமிழ்) மட்டும் வாசியுங்கள். பொருளைப் புரிந்துகொள்ள ஆங்கிலம் கொடுக்கப்பட்டுள்ளது.",
    "வயதான தோட்டத் தொழிலாளி அல்லது சிறு தோட்ட உரிமையாளர் இந்த வரியை வாசிப்பதாக அல்லது கேட்பதாக நினையுங்கள். உங்களையே கேளுங்கள்:",
    "ஆங்கிலத்தின் அதே பொருளைத் தருகிறதா? (தவறான பொருள்)",
    "சாதாரணமாக ஒருவர் இப்படிப் பேசுவாரா? (இயற்கையற்ற அல்லது புத்தக நடை)",
    "வயதான தொழிலாளிக்குப் போதிய மரியாதையுடன் இருக்கிறதா, ஆனால் மிகவும் அலுவலக நடையாக இல்லையா? (மரியாதை)",
    "பேசும் சம்பளச் சீட்டுகளில்: சொற்கள் தொகை அட்டவணையில் உள்ள அதே எண்களைச் சொல்கின்றனவா? (தவறான எண்கள்)",
    "இங்கே மக்கள் வழக்கமாக ஆங்கிலச் சொல்லைப் பயன்படுத்துவார்களானால் (Tanglish, உதா: EPF, கிலோ, app) குறிப்பிடுங்கள்; அது பரவாயில்லை.",
    "குறிக்கும் முறை: வரி சரியானால் OK எனக் குறியுங்கள். இல்லையெனில் Fix நிரலில் சிறந்த சொற்களை எழுதுங்கள். உறுதியில்லையெனில் '?' எழுதுங்கள்.",
    "NEW எனக் குறிக்கப்பட்ட வரிகள் புதிதாகச் சேர்க்கப்பட்டவை: அவற்றை எப்போதும் பாருங்கள்.",
    "முடிந்ததும் கடைசியில் உள்ள முடிவுகள் அட்டவணையை நிரப்புங்கள் (அல்லது குழுவுக்குப் புகைப்படம் / நகலெடுத்த குறிப்புகளை அனுப்புங்கள்).",
]

HOWTO_NOTE = (
    "The Sinhala and Tamil instructions below were machine-written and have not been checked by a native "
    "speaker. Please check them too (they are rows I-SI and I-TA in the sheet)."
)

RESULT_COLUMNS = ["Reviewer name", "Language", "Date", "Strings checked", "Problems found", "Fixed? (commit / who)"]


# ------------------------------------------------------------------- build rows


def build(loc):
    en = loc["en"]
    keys = list(en.keys())
    probs = find_problems(loc, keys)
    sections = ordered_sections(keys, en)
    numbered = []
    n = 0
    for title, why, ks in sections:
        rows = []
        for k in ks:
            n += 1
            rows.append({
                "id": f"S{n:03d}",
                "key": k,
                "en": en.get(k, ""),
                "si": loc["si"].get(k),
                "ta": loc["ta"].get(k),
                "new": is_new(k),
            })
        numbered.append((title, why, rows))
    samples, sample_err = payslip_samples()
    return keys, probs, numbered, samples, sample_err


def problem_lines(probs) -> list[str]:
    lines = []
    for k, lang, what in probs["missing"]:
        lines.append(f"MISSING ({lang}): `{k}` is {what} in {lang}.json; users will see English.")
    for k, lang in probs["extra"]:
        lines.append(f"EXTRA ({lang}): `{k}` is in {lang}.json but not in en.json (unused or misspelt key?).")
    for k, a, b in [(k, lang, v) for k, lang, v in probs["identical"]]:
        lines.append(f"SAME AS ENGLISH ({a}): `{k}` = \"{b}\" (not translated?)")
    for k, lang, e, t in probs["placeholder"]:
        lines.append(f"PLACEHOLDER ({lang}): `{k}` English has {{{{{e}}}}}, {lang} has {{{{{t}}}}}; a name or number will be lost or shown raw.")
    for k, lang, what in probs["script"]:
        lines.append(f"WRONG SCRIPT ({lang}): `{k}` has {what}.")
    return lines


# ------------------------------------------------------------------- markdown


def md_cell(s: str | None) -> str:
    if s is None:
        return "**(missing)**"
    return s.replace("|", "\\|").replace("\n", " ")


def render_md(keys, probs, sections, samples, sample_err, today) -> str:
    total_rows = sum(len(r) for _, _, r in sections)
    new_count = sum(1 for _, _, rows in sections for r in rows if r["new"])
    out = [
        "# Translation review sheet (Sinhala and Tamil)",
        "",
        f"Generated {today} by `backend/eval/make_translation_review.py` from "
        "`frontend/src/i18n/locales/{en,si,ta}.json`. Do not edit by hand; re-run the script:",
        "",
        "```",
        "backend/.venv/bin/python backend/eval/make_translation_review.py",
        "```",
        "",
        "A phone-friendly and printable copy is in `docs/translation_review.html` (open it in any browser; "
        "on a phone the OK / Fix boxes can be filled in and copied into a message).",
        "",
        "This is how we check the quality of the language output: automatic checks (below) catch missing, "
        "untranslated and broken strings; a native Sinhala speaker and a native Tamil speaker then read every "
        "string, most important first, and check that the spoken payslips say the right numbers.",
        "",
        "## How to review",
        "",
    ]
    out.append(f"- {HOWTO_EN[0]}")
    out.append(f"- {HOWTO_EN[1]}")
    out.append(f"- {HOWTO_EN[2]}")
    for line in HOWTO_EN[3:8]:
        out.append(f"  - {line}")
    for line in HOWTO_EN[8:]:
        out.append(f"- {line}")
    out += ["", f"> {HOWTO_NOTE}", ""]
    for code, label, lines in (("I-SI", "සිංහල උපදෙස් (Sinhala instructions, NEEDS CHECK)", HOWTO_SI),
                               ("I-TA", "தமிழ் அறிவுறுத்தல்கள் (Tamil instructions, NEEDS CHECK)", HOWTO_TA)):
        out += [f"### {code}: {label}", ""]
        out += [f"{i}. {l}" for i, l in enumerate(lines, 1)]
        out += ["", "OK? ____  Fix: ________________________________", ""]

    out += ["## Automatic checks (problems first)", ""]
    out += [
        "| Check | Count |",
        "|---|---|",
        f"| English keys (rows in this sheet) | {len(keys)} |",
        f"| Missing or empty in si / ta | {sum(1 for p in probs['missing'] if p[1]=='si')} / {sum(1 for p in probs['missing'] if p[1]=='ta')} |",
        f"| Same as English in si / ta (likely untranslated) | {sum(1 for p in probs['identical'] if p[1]=='si')} / {sum(1 for p in probs['identical'] if p[1]=='ta')} |",
        f"| Placeholder ({{{{name}}}}) mismatches in si / ta | {sum(1 for p in probs['placeholder'] if p[1]=='si')} / {sum(1 for p in probs['placeholder'] if p[1]=='ta')} |",
        f"| Wrong script (Tamil in si, Sinhala in ta) | {len(probs['script'])} |",
        f"| Keys in si / ta but not in en | {len(probs['extra'])} |",
        f"| Rows flagged NEW (recently added) | {new_count} |",
        "",
    ]
    lines = problem_lines(probs)
    out += ([f"- {l}" for l in lines] if lines else ["No automatic problems found."]) + [""]
    out += [
        "Note: \"same as English\" ignores the language names (they are meant to be the same everywhere). "
        "Brand names such as EPF/ETF inside a translated sentence are not counted.",
        "",
    ]

    def table(rows):
        t = ["| # | Key | English | සිංහල | தமிழ் | OK? | Fix |", "|---|---|---|---|---|---|---|"]
        for r in rows:
            flag = " **NEW**" if r["new"] else ""
            t.append(f"| {r['id']}{flag} | `{r['key']}` | {md_cell(r['en'])} | {md_cell(r['si'])} | {md_cell(r['ta'])} |  |  |")
        return t

    first_rest = next((i for i, (t, _, _) in enumerate(sections) if t.startswith("Other screens")), len(sections))
    out += ["## Most important strings (check these first)", ""]
    for title, why, rows in sections[:first_rest]:
        out += [f"### {title}", ""] + ([why, ""] if why else []) + table(rows) + [""]

    out += ["## Spoken payslip samples (check the numbers)", ""]
    out += [
        "When Gemini's wording fails the number check, the app speaks these fixed templates "
        "(`get_deterministic_explanation` in `backend/app/ai/payslip_voice.py`). The amounts on the left were "
        "computed by the payroll code. Check that the sentence says every amount, the same number, and nothing "
        "else; and that it sounds right when read aloud. 'Machine check' is the app's own automatic number check. "
        "Worker names are spoken in the script they are stored in, so a Tamil name can appear inside a Sinhala "
        "sentence (and the other way round): say if that would confuse the listener.",
        "",
    ]
    if sample_err:
        out += [f"Payslip samples skipped: {sample_err}", ""]
    for j, s in enumerate(samples, 1):
        out += [f"### P{j}: {s['name']} ({s['worker_no']})", "", "| Amount | Computed |", "|---|---|"]
        out += [f"| {a} | {v} |" for a, v in s["amounts"]] + [""]
        for lang, label in (("si", "සිංහල (Sinhala)"), ("ta", "தமிழ் (Tamil)")):
            text, ok = s["texts"][lang]
            out += [
                f"**P{j}-{lang.upper()} {label}** (machine check: {'all amounts present' if ok else 'FAILED'})",
                "",
                f"> {text}",
                "",
                "Numbers right? ____  Sounds natural? ____  Fix: ______________________________",
                "",
            ]

    out += ["## All other strings, by screen", ""]
    for title, why, rows in sections[first_rest:]:
        out += [f"### {title}", ""] + table(rows) + [""]

    out += [
        "## Results (filled in by the team after the review)",
        "",
        "Not yet reviewed. Fill in one row per reviewer; do not fill in until a real review has been done.",
        "",
        "| " + " | ".join(RESULT_COLUMNS) + " |",
        "|" + "---|" * len(RESULT_COLUMNS),
        "|" + "  |" * len(RESULT_COLUMNS),
        "|" + "  |" * len(RESULT_COLUMNS),
        "",
        f"Total strings in sheet: {total_rows} UI strings + {len(samples) * 2} spoken payslip samples + 2 instruction blocks.",
        "",
    ]
    return "\n".join(out)


# ----------------------------------------------------------------------- html

CSS = """
:root{--ink:#1c2a22;--muted:#5b6b62;--line:#cfd8d2;--bg:#fbfaf6;--accent:#1f6b45;--warn:#a5341b;--new:#8a5a00}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,
"Noto Sans Sinhala","Iskoola Pota","Noto Sans Tamil","Latha",sans-serif}
main{max-width:1100px;margin:0 auto;padding:16px;overflow-wrap:anywhere}
h1{font-size:1.5rem;margin:.4em 0}h2{font-size:1.25rem;margin:1.6em 0 .4em;border-bottom:2px solid var(--accent);padding-bottom:.2em}
h3{font-size:1.05rem;margin:1.2em 0 .3em}
.muted{color:var(--muted);font-size:.9rem}
.note{border-left:4px solid var(--new);background:#fff6e0;padding:8px 12px;margin:8px 0}
.prob{border-left:4px solid var(--warn);background:#fdeeea;padding:6px 12px;margin:4px 0;font-size:.95rem}
code{font-size:.85em;background:#eef2ef;padding:1px 4px;border-radius:3px;word-break:break-all}
table{border-collapse:collapse;width:100%;margin:6px 0}
th,td{border:1px solid var(--line);padding:6px 8px;vertical-align:top;text-align:left}
th{background:#e7efe9;font-size:.9rem}
td.si,td.ta{font-size:1.1rem}
.tag{display:inline-block;background:var(--new);color:#fff;border-radius:3px;padding:0 5px;font-size:.75rem;font-weight:700;margin-left:4px}
.missing{color:var(--warn);font-weight:700}
.ok input{width:28px;height:28px}
.fix input,.fix textarea{width:100%;min-width:120px;font:inherit;padding:4px;border:1px solid var(--line);border-radius:4px}
blockquote{margin:8px 0;padding:10px 14px;background:#fff;border:1px solid var(--line);border-radius:6px;font-size:1.15rem}
mark{background:#ffe48a;padding:0 2px}
.bar{position:sticky;top:0;background:var(--bg);padding:8px 0;border-bottom:1px solid var(--line);z-index:2;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.bar button{font:inherit;padding:6px 12px;border-radius:6px;border:1px solid var(--accent);background:var(--accent);color:#fff}
.bar label{font-size:.95rem}
body.only-si .col-ta,body.only-ta .col-si{display:none}
@media (max-width:700px){
  .sheet thead{display:none}
  .sheet tr{display:block;border:1px solid var(--line);border-radius:8px;margin:10px 0;background:#fff}
  .sheet td{display:block;border:0;border-bottom:1px dashed var(--line)}
  .sheet td::before{content:attr(data-l);display:block;font-size:.75rem;color:var(--muted)}
  .sheet td.key{font-size:.8rem}
}
@media print{
  .bar,.screen-only{display:none}
  body{font-size:12px;background:#fff}
  main{max-width:none;padding:0}
  tr,blockquote{page-break-inside:avoid}
  .fix input,.fix textarea{border:0;border-bottom:1px solid #999;border-radius:0}
  .ok input{width:16px;height:16px}
}
"""

JS = """
const KEY='ceylon-sync-translation-review';
const store=JSON.parse(localStorage.getItem(KEY)||'{}');
document.querySelectorAll('[data-id]').forEach(el=>{
  const id=el.dataset.id;
  if(store[id]!==undefined){ if(el.type==='checkbox') el.checked=store[id]; else el.value=store[id]; }
  el.addEventListener('input',()=>{ store[id]=el.type==='checkbox'?el.checked:el.value; localStorage.setItem(KEY,JSON.stringify(store)); count(); });
});
function count(){
  const ok=Object.entries(store).filter(([k,v])=>k.endsWith(':ok')&&v).length;
  const fx=Object.entries(store).filter(([k,v])=>k.endsWith(':fix')&&v.trim()).length;
  document.getElementById('count').textContent=ok+' OK, '+fx+' fixes';
}
count();
function lang(v){document.body.className=v?'only-'+v:'';}
document.getElementById('lang').addEventListener('change',e=>lang(e.target.value));
document.getElementById('copy').addEventListener('click',()=>{
  const who=document.getElementById('who').value||'(no name)';
  const l=document.getElementById('lang').value||'both';
  const lines=['Translation review by '+who+' ('+l+'), '+new Date().toISOString().slice(0,10)];
  const ids=[...new Set(Object.keys(store).map(k=>k.split(':')[0]))].sort();
  let ok=0;
  ids.forEach(id=>{ if(store[id+':ok']) ok++; const f=(store[id+':fix']||'').trim(); if(f) lines.push(id+': '+f); });
  lines.push(ok+' marked OK, '+(lines.length-1)+' fixes.');
  const text=lines.join('\\n');
  (navigator.clipboard?navigator.clipboard.writeText(text):Promise.reject()).then(
    ()=>alert('Copied. Paste it into a message to the team.'),
    ()=>prompt('Copy this text:',text));
});
"""

NUM_RE = re.compile(r"\d[\d,]*(?:\.\d+)?")


def h(s) -> str:
    return html.escape(s or "")


def render_html(keys, probs, sections, samples, sample_err, today) -> str:
    e = []
    e.append("<!DOCTYPE html><html lang='en'><head><meta charset='utf-8'>"
             "<meta name='viewport' content='width=device-width,initial-scale=1'>"
             "<title>Ceylon Sync translation review</title>"
             f"<style>{CSS}</style></head><body><main>")
    e.append("<h1>Translation review: සිංහල / தமிழ்</h1>")
    e.append(f"<p class='muted'>Ceylon Sync. Generated {today} from the app's language files by "
             "<code>backend/eval/make_translation_review.py</code>. Your ticks and fixes are saved in this browser only; "
             "use <b>Copy my notes</b> to send them to the team.</p>")
    e.append("<div class='bar screen-only'><label>My language <select id='lang'><option value=''>Both</option>"
             "<option value='si'>සිංහල</option><option value='ta'>தமிழ்</option></select></label>"
             "<label>Name <input id='who' size='10'></label>"
             "<button id='copy' type='button'>Copy my notes</button><span id='count' class='muted'></span></div>")

    def okfix(rid: str, multiline: bool = False) -> str:
        fix = (f"<textarea rows='2' data-id='{rid}:fix'></textarea>" if multiline
               else f"<input data-id='{rid}:fix' aria-label='Fix {rid}'>")
        return (f"<td class='ok' data-l='OK?'><input type='checkbox' data-id='{rid}:ok' aria-label='OK {rid}'></td>"
                f"<td class='fix' data-l='Fix'>{fix}</td>")

    e.append("<h2>How to review</h2><ul>")
    for i, line in enumerate(HOWTO_EN):
        if i == 3:
            e.append("<ul>")
        e.append(f"<li>{h(line)}</li>")
        if i == 7:
            e.append("</ul>")
    e.append("</ul>")
    e.append(f"<p class='note'>{h(HOWTO_NOTE)}</p>")
    for code, cls, label, lines in (("I-SI", "col-si", "සිංහල උපදෙස් (NEEDS CHECK)", HOWTO_SI),
                                    ("I-TA", "col-ta", "தமிழ் அறிவுறுத்தல்கள் (NEEDS CHECK)", HOWTO_TA)):
        e.append(f"<div class='{cls}'><h3>{code}: {h(label)}</h3><ol>")
        e += [f"<li>{h(l)}</li>" for l in lines]
        e.append(f"</ol><table class='sheet'><tr>{okfix(code, True)}</tr></table></div>")

    e.append("<h2>Automatic checks (problems first)</h2>")
    count = lambda kind, lang: sum(1 for p in probs[kind] if p[1] == lang)
    new_count = sum(1 for _, _, rows in sections for r in rows if r["new"])
    e.append("<table><tr><th>Check</th><th>si</th><th>ta</th></tr>"
             f"<tr><td>English keys (rows)</td><td colspan='2'>{len(keys)}</td></tr>"
             f"<tr><td>Missing or empty</td><td>{count('missing','si')}</td><td>{count('missing','ta')}</td></tr>"
             f"<tr><td>Same as English (likely untranslated)</td><td>{count('identical','si')}</td><td>{count('identical','ta')}</td></tr>"
             f"<tr><td>Placeholder mismatch ({{{{name}}}})</td><td>{count('placeholder','si')}</td><td>{count('placeholder','ta')}</td></tr>"
             f"<tr><td>Wrong script</td><td>{count('script','si')}</td><td>{count('script','ta')}</td></tr>"
             f"<tr><td>Extra keys not in English</td><td>{count('extra','si')}</td><td>{count('extra','ta')}</td></tr>"
             f"<tr><td>Rows flagged NEW</td><td colspan='2'>{new_count}</td></tr></table>")
    lines = problem_lines(probs)
    if lines:
        e += [f"<div class='prob'>{h(l).replace('`', '')}</div>" for l in lines]
    else:
        e.append("<p>No automatic problems found.</p>")

    def table(rows):
        t = ["<table class='sheet'><thead><tr><th>#</th><th>English</th><th class='col-si'>සිංහල</th>"
             "<th class='col-ta'>தமிழ்</th><th>OK?</th><th>Fix</th></tr></thead><tbody>"]
        for r in rows:
            tag = "<span class='tag'>NEW</span>" if r["new"] else ""

            def cell(lang):
                v = r[lang]
                return "<span class='missing'>(missing)</span>" if v is None else h(v)

            t.append(f"<tr><td class='key' data-l='#'><b>{r['id']}</b>{tag}<br><code>{h(r['key'])}</code></td>"
                     f"<td data-l='English'>{h(r['en'])}</td>"
                     f"<td class='si col-si' data-l='සිංහල' lang='si'>{cell('si')}</td>"
                     f"<td class='ta col-ta' data-l='தமிழ்' lang='ta'>{cell('ta')}</td>{okfix(r['id'])}</tr>")
        t.append("</tbody></table>")
        return t

    first_rest = next((i for i, (t, _, _) in enumerate(sections) if t.startswith("Other screens")), len(sections))
    e.append("<h2>Most important strings (check these first)</h2>")
    for title, why, rows in sections[:first_rest]:
        e.append(f"<h3>{h(title)}</h3>" + (f"<p class='muted'>{h(why)}</p>" if why else ""))
        e += table(rows)

    e.append("<h2>Spoken payslip samples (check the numbers)</h2>")
    e.append("<p>The app speaks these fixed sentences when the AI wording fails its number check. The amounts were "
             "computed by the payroll code. Numbers in the sentence are <mark>highlighted</mark>: check that each one "
             "matches the table, nothing is missing, and it sounds right read aloud. Names are spoken in the script they "
             "are stored in, so a Tamil name can appear inside a Sinhala sentence: say if that would confuse the listener.</p>")
    if sample_err:
        e.append(f"<p class='prob'>Payslip samples skipped: {h(sample_err)}</p>")
    for j, s in enumerate(samples, 1):
        e.append(f"<h3>P{j}: {h(s['name'])} ({h(s['worker_no'])})</h3><table><tr><th>Amount</th><th>Computed</th></tr>")
        e += [f"<tr><td>{h(a)}</td><td><b>{h(v)}</b></td></tr>" for a, v in s["amounts"]]
        e.append("</table>")
        for lang, label in (("si", "සිංහල"), ("ta", "தமிழ்")):
            text, ok = s["texts"][lang]
            marked = NUM_RE.sub(lambda m: f"<mark>{m.group(0)}</mark>", h(text))
            rid = f"P{j}-{lang.upper()}"
            e.append(f"<div class='col-{lang}'><p><b>{rid} {label}</b> <span class='muted'>(machine check: "
                     f"{'all amounts present' if ok else 'FAILED'})</span></p>"
                     f"<blockquote lang='{lang}'>{marked}</blockquote>"
                     f"<table class='sheet'><tr>{okfix(rid, True)}</tr></table></div>")

    e.append("<h2>All other strings, by screen</h2>")
    for title, why, rows in sections[first_rest:]:
        e.append(f"<h3>{h(title)}</h3>")
        e += table(rows)

    e.append("<h2>Results (filled in by the team after the review)</h2>")
    e.append("<p class='muted'>Not yet reviewed. One row per reviewer.</p><table><tr>"
             + "".join(f"<th>{h(c)}</th>" for c in RESULT_COLUMNS) + "</tr>"
             + ("<tr>" + "<td>&nbsp;</td>" * len(RESULT_COLUMNS) + "</tr>") * 3 + "</table>")
    e.append(f"</main><script>{JS}</script></body></html>")
    return "\n".join(e)


# ----------------------------------------------------------------------- main


def main() -> int:
    loc = load_locales()
    keys, probs, sections, samples, sample_err = build(loc)
    today = _dt.date.today().isoformat()
    DOCS.mkdir(exist_ok=True)
    OUT_MD.write_text(render_md(keys, probs, sections, samples, sample_err, today), encoding="utf-8")
    OUT_HTML.write_text(render_html(keys, probs, sections, samples, sample_err, today), encoding="utf-8")
    count = lambda kind: len(probs[kind])
    print(f"Keys: {len(keys)}  missing: {count('missing')}  same-as-English: {count('identical')}  "
          f"placeholder: {count('placeholder')}  wrong-script: {count('script')}  extra: {count('extra')}")
    print(f"NEW-flagged rows: {sum(1 for _, _, rows in sections for r in rows if r['new'])}")
    if sample_err:
        print("WARNING:", sample_err)
    else:
        for s in samples:
            print(f"Payslip {s['worker_no']}: " + ", ".join(f"{l}={'ok' if s['texts'][l][1] else 'FAILED'}" for l in s["texts"]))
    print(f"Wrote {OUT_MD.relative_to(REPO)} and {OUT_HTML.relative_to(REPO)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
