"""More agent tools: cinnamon, money flow, buyers, blocks and forecasts.

Every number comes from deterministic code. The agent only reads these results.
"""

from datetime import date
from typing import Any

from app.core.analytics import cinnamon_harvest_report, tea_harvest_report
from app.core.buyers_report import best_prices, summarise_buyer
from app.core.cashbook import money_flow
from app.core.forecast import forecast_month
from app.core.money import to_display
from app.data.buyers import load_demo_buyers
from app.data.cinnamon_loader import compute_demo_cinnamon_payroll, load_demo_cinnamon
from app.data.history import load_demo_history
from app.data.ledger import build_demo_ledger, demo_receivable_cents
from app.data.loader import load_demo_estate

DEMO_AS_OF = "2026-04-30"


def cinnamon_summary(pay_model: str = "piece_rate") -> dict[str, Any]:
    """Cinnamon land this month: kg by grade, total pay to peelers and the top peeler.

    Args:
        pay_model: "piece_rate" (pay per kg by grade) or "share" (peeler gets a % of sale value).
    """
    if pay_model not in ("piece_rate", "share"):
        return {"error": "pay_model must be 'piece_rate' or 'share'"}
    land = load_demo_cinnamon()
    rules = land.rules.model_copy(update={"pay_model": pay_model})
    slips = compute_demo_cinnamon_payroll(rules=rules, land=land)
    harvest = cinnamon_harvest_report(land)
    top = max(slips, key=lambda s: s.total_kg)
    gross = sum(s.gross for s in slips)
    net = sum(s.net for s in slips)
    return {
        "month": land.month,
        "pay_model": pay_model,
        "peelers": len(slips),
        "total_kg": harvest.total_kg,
        "kg_by_grade": harvest.kg_by_grade,
        "total_pay_gross_display": to_display(gross),
        "total_pay_net_display": to_display(net),
        "top_peeler": {"worker_no": top.worker_no, "name": top.worker_name, "kg": round(top.total_kg, 1)},
    }


def money_flow_summary() -> dict[str, Any]:
    """This month's money: how much came in, went out, is left over, and what buyers still owe."""
    month, ledger = build_demo_ledger()
    flow = money_flow(month, ledger, demo_receivable_cents())
    return {
        "month": flow.month,
        "money_in_display": to_display(flow.money_in_cents),
        "money_out_display": to_display(flow.money_out_cents),
        "left_over_display": to_display(flow.left_over_cents),
        "money_in_by_category": {line.category: line.amount_display for line in flow.money_in},
        "money_out_by_category": {line.category: line.amount_display for line in flow.money_out},
        "buyers_still_owe_display": to_display(flow.receivable_cents),
    }


def buyers_summary(crop: str = "") -> dict[str, Any]:
    """Buyers: what each owes, overdue payments, and which buyer pays the best price per grade.

    Args:
        crop: "tea", "cinnamon", or "" for all buyers.
    """
    as_of = date.fromisoformat(DEMO_AS_OF)
    buyers = [b for b in load_demo_buyers().buyers if not crop or b.crop == crop]
    rows = []
    for b in buyers:
        s = summarise_buyer(b, as_of)
        rows.append({
            "name": s.name,
            "crop": s.crop,
            "owes_display": to_display(s.outstanding_cents),
            "overdue_display": to_display(s.overdue_cents),
            "days_overdue": max((o.days_overdue for o in s.overdue), default=0),
            "latest_prices": {g: to_display(p) for g, p in s.latest_prices_cents.items()},
            "price_change_pct": s.price_change_pct,
        })
    return {
        "as_of": DEMO_AS_OF,
        "buyers": rows,
        "best_price_by_grade": {bp.grade: f"{bp.buyer_name}: {bp.price_display} per kg" for bp in best_prices(buyers)},
    }


def harvest_by_block() -> dict[str, Any]:
    """Tea harvest by field block: kg per worker per day, best and weakest block, first vs second half of month."""
    r = tea_harvest_report(load_demo_estate())
    return {
        "month": r.month,
        "estate_kg_per_worker_day": r.kg_per_worker_day,
        "blocks": [
            {"block": b.block, "total_kg": b.total_kg, "kg_per_worker_day": b.kg_per_worker_day,
             "vs_estate_pct": b.vs_estate_pct}
            for b in r.blocks
        ],
        "best_block": r.best_block,
        "weakest_block": r.weakest_block,
        "second_half_vs_first_half_pct": r.half_change_pct,
    }


def next_month_forecast() -> dict[str, Any]:
    """ESTIMATE for next month: tea kg, cinnamon kg, income, costs and money left over, each as a range."""
    f = forecast_month(load_demo_history())

    def money(s) -> dict[str, str]:
        return {"low": to_display(int(s.low)), "likely": to_display(int(s.point)), "high": to_display(int(s.high))}

    return {
        "month": f.month,
        "is_estimate": True,
        "tea_kg": {"low": f.tea_kg.low, "likely": f.tea_kg.point, "high": f.tea_kg.high},
        "cinnamon_kg": {"low": f.cinnamon_kg.low, "likely": f.cinnamon_kg.point, "high": f.cinnamon_kg.high},
        "income": money(f.income_cents),
        "costs": money(f.costs_cents),
        "left_over": money(f.left_over_cents),
        "method": f.tea_kg.method,
    }
