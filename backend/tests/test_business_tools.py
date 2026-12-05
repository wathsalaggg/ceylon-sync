"""Tests for the extra agent tools (all deterministic)."""

from app.ai.business_tools import (
    buyers_summary,
    cinnamon_summary,
    harvest_by_block,
    money_flow_summary,
    next_month_forecast,
)
from app.ai.estate_agent import ESTATE_TOOL_FUNCTIONS, TOOL_REGISTRY


def test_new_tools_are_registered_with_the_agent() -> None:
    for name in ("cinnamon_summary", "money_flow_summary", "buyers_summary", "harvest_by_block", "next_month_forecast"):
        assert name in TOOL_REGISTRY
    assert all(fn.__doc__ for fn in ESTATE_TOOL_FUNCTIONS), "ADK needs a docstring per tool"


def test_cinnamon_summary_models() -> None:
    piece = cinnamon_summary()
    share = cinnamon_summary("share")
    assert piece["total_kg"] == share["total_kg"]
    assert piece["total_pay_gross_display"].startswith("Rs ")
    assert "error" in cinnamon_summary("bad")


def test_money_flow_summary() -> None:
    m = money_flow_summary()
    assert m["left_over_display"].startswith("Rs ")
    assert "wages" in m["money_out_by_category"]


def test_buyers_summary_filter_and_best_price() -> None:
    assert all(b["crop"] == "cinnamon" for b in buyers_summary("cinnamon")["buyers"])
    assert "C5" in buyers_summary()["best_price_by_grade"]


def test_harvest_and_forecast() -> None:
    h = harvest_by_block()
    assert h["best_block"] != h["weakest_block"]
    f = next_month_forecast()
    assert f["is_estimate"] is True
    assert f["tea_kg"]["low"] <= f["tea_kg"]["likely"] <= f["tea_kg"]["high"]
