"""Tests for the cash book and money flow."""

from fastapi.testclient import TestClient

from app.core.cashbook import LedgerEntry, money_flow
from app.data.ledger import _month_end, build_demo_ledger
from app.main import app


def entry(direction: str, category: str, amount: int, crop: str | None = None, date: str = "2026-03-05") -> LedgerEntry:
    return LedgerEntry(date=date, direction=direction, category=category, crop=crop, description="t", amount_cents=amount)


def test_money_flow_totals_and_shares() -> None:
    flow = money_flow("2026-03", [
        entry("in", "tea factory", 1000, "tea"),
        entry("out", "wages", 600, "tea"),
        entry("out", "transport", 200),
        entry("in", "old", 999, date="2026-02-28"),
    ])
    assert flow.money_in_cents == 1000
    assert flow.money_out_cents == 800
    assert flow.left_over_cents == 200
    assert flow.money_out[0].category == "wages" and flow.money_out[0].share_pct == 75.0
    assert flow.by_crop_profit_cents == {"tea": 400}
    assert "wages" in flow.summary


def test_money_flow_can_be_negative() -> None:
    flow = money_flow("2026-03", [entry("out", "wages", 500)])
    assert flow.left_over_cents == -500


def test_demo_ledger_is_consistent() -> None:
    month, entries = build_demo_ledger()
    assert month == "2026-03"
    cats = {e.category for e in entries}
    assert {"tea factory", "cinnamon sales", "wages", "EPF/ETF", "advances", "fertiliser"} <= cats
    assert all(isinstance(e.amount_cents, int) and e.amount_cents >= 0 for e in entries)


def test_money_flow_endpoint() -> None:
    client = TestClient(app)
    flow = client.get("/api/demo/money-flow").json()
    assert flow["money_in_cents"] - flow["money_out_cents"] == flow["left_over_cents"]
    assert flow["receivable_cents"] > 0
    book = client.get("/api/demo/cashbook").json()
    assert len(book["entries"]) > 20


def test_month_end_uses_real_last_day() -> None:
    assert _month_end("2026-02") == "2026-02-28"
    assert _month_end("2028-02") == "2028-02-29"
    assert _month_end("2026-03") == "2026-03-31"
    assert _month_end("2026-04") == "2026-04-30"
