"""Builds the demo cash-book ledger from the other fictional demo datasets."""

import calendar
import json
from functools import lru_cache
from pathlib import Path

from app.core.cashbook import LedgerEntry
from app.data.buyers import load_demo_buyers
from app.data.cinnamon_loader import compute_demo_cinnamon_payroll, load_demo_cinnamon
from app.data.loader import compute_demo_payroll, load_demo_estate, load_demo_factory_slips

_EXPENSES_PATH = Path(__file__).resolve().parent / "demo_expenses.json"


def _month_end(month: str) -> str:
    """Return the last calendar day of a YYYY-MM month as YYYY-MM-DD."""
    year, mon = (int(part) for part in month.split("-"))
    return f"{month}-{calendar.monthrange(year, mon)[1]:02d}"


@lru_cache(maxsize=1)
def build_demo_ledger() -> tuple[str, list[LedgerEntry]]:
    """Return (month, ledger entries) for the demo month."""
    estate = load_demo_estate()
    month = estate.month
    pay_day = _month_end(month)
    advance_day = f"{month}-10"
    entries: list[LedgerEntry] = []

    for slip in load_demo_factory_slips()["slips"]:
        entries.append(LedgerEntry(date=slip["date"], direction="in", category="tea factory", crop="tea",
                                   description=f"Factory slip {slip['slip_no']}", amount_cents=slip["amount_cents"]))
    for buyer in load_demo_buyers().buyers:
        for d in buyer.deliveries:
            if d.paid_cents:
                entries.append(LedgerEntry(date=d.date, direction="in", category="cinnamon sales", crop=buyer.crop,
                                           description=f"{buyer.name}: {d.kg:g} kg {d.grade}", amount_cents=d.paid_cents))

    tea_slips = compute_demo_payroll()
    cin_land = load_demo_cinnamon()
    cin_slips = compute_demo_cinnamon_payroll(land=cin_land)
    for crop, slips in (("tea", tea_slips), ("cinnamon", cin_slips)):
        advances = sum(s.advance_deducted for s in slips)
        if advances:
            entries.append(LedgerEntry(date=advance_day, direction="out", category="advances", crop=crop,
                                       description=f"Cash advances to {crop} workers", amount_cents=advances))
        net = sum(s.net for s in slips)
        entries.append(LedgerEntry(date=pay_day, direction="out", category="wages", crop=crop,
                                   description=f"Net wages, {crop}", amount_cents=net))
        statutory = sum(s.epf_employee + s.epf_employer + s.etf for s in slips)
        if statutory:
            entries.append(LedgerEntry(date=pay_day, direction="out", category="EPF/ETF", crop=crop,
                                       description=f"EPF and ETF remittance, {crop}", amount_cents=statutory))

    for raw in json.loads(_EXPENSES_PATH.read_text(encoding="utf-8"))["entries"]:
        entries.append(LedgerEntry(**raw))
    entries.sort(key=lambda e: (e.date, e.direction))
    return month, entries


def demo_receivable_cents() -> int:
    """What cinnamon buyers still owe for demo deliveries."""
    return sum(d.amount_cents - d.paid_cents for b in load_demo_buyers().buyers for d in b.deliveries)
