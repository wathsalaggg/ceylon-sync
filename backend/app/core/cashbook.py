"""Cash book and money-flow summary, built deterministically from the demo records.

Money in:  tea factory payments, cinnamon buyer payments (only what was actually paid).
Money out: cash advances, net wages, EPF/ETF remittance, and other expenses.
All money is integer cents.
"""

from collections import defaultdict
from typing import Literal

from pydantic import BaseModel, Field

from app.core.money import to_display

Direction = Literal["in", "out"]


class LedgerEntry(BaseModel):
    date: str
    direction: Direction
    category: str
    crop: str | None = None
    description: str
    amount_cents: int = Field(ge=0)


class FlowLine(BaseModel):
    category: str
    amount_cents: int = Field(ge=0)
    amount_display: str
    share_pct: float = Field(ge=0.0, description="Share of total money in (or out)")


class MoneyFlow(BaseModel):
    month: str
    money_in_cents: int
    money_out_cents: int
    left_over_cents: int = Field(description="Money in minus money out (can be negative)")
    money_in: list[FlowLine]
    money_out: list[FlowLine]
    by_crop_profit_cents: dict[str, int] = Field(
        default_factory=dict, description="Money in minus money out per crop (shared costs excluded)"
    )
    receivable_cents: int = Field(default=0, ge=0, description="Owed by buyers but not yet paid")
    summary: str = Field(description="One plain sentence; every number comes from code")


def _lines(totals: dict[str, int]) -> list[FlowLine]:
    grand = sum(totals.values())
    return [
        FlowLine(
            category=cat,
            amount_cents=amt,
            amount_display=to_display(amt),
            share_pct=round(amt * 100 / grand, 1) if grand else 0.0,
        )
        for cat, amt in sorted(totals.items(), key=lambda kv: -kv[1])
    ]


def money_flow(month: str, entries: list[LedgerEntry], receivable_cents: int = 0) -> MoneyFlow:
    """Summarise a month's ledger into money in, money out and what is left over."""
    in_totals: dict[str, int] = defaultdict(int)
    out_totals: dict[str, int] = defaultdict(int)
    crop_net: dict[str, int] = defaultdict(int)
    for e in entries:
        if not e.date.startswith(month):
            continue
        if e.direction == "in":
            in_totals[e.category] += e.amount_cents
            if e.crop:
                crop_net[e.crop] += e.amount_cents
        else:
            out_totals[e.category] += e.amount_cents
            if e.crop:
                crop_net[e.crop] -= e.amount_cents
    money_in = sum(in_totals.values())
    money_out = sum(out_totals.values())
    left = money_in - money_out
    biggest_out = max(out_totals.items(), key=lambda kv: kv[1])[0] if out_totals else "nothing"
    summary = (
        f"In {month}, {to_display(money_in)} came in and {to_display(money_out)} went out, "
        f"so {to_display(left)} is left over. The biggest cost was {biggest_out}."
    )
    if receivable_cents:
        summary += f" Buyers still owe {to_display(receivable_cents)}."
    return MoneyFlow(
        month=month,
        money_in_cents=money_in,
        money_out_cents=money_out,
        left_over_cents=left,
        money_in=_lines(in_totals),
        money_out=_lines(out_totals),
        by_crop_profit_cents=dict(crop_net),
        receivable_cents=receivable_cents,
        summary=summary,
    )
