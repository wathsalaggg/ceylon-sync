"""Deterministic buyer reports: what each buyer owes, overdue payments and best prices.

All money is integer cents. Dates are ISO strings (YYYY-MM-DD).
"""

from collections import defaultdict
from datetime import date

from pydantic import BaseModel, Field

from app.core.money import to_display
from app.data.buyers import Buyer


class OverdueDelivery(BaseModel):
    date: str
    grade: str
    kg: float
    outstanding_cents: int = Field(ge=0)
    due_date: str
    days_overdue: int = Field(ge=0)


class BuyerSummary(BaseModel):
    buyer_id: str
    name: str
    type: str
    crop: str
    delivered_kg: float = Field(ge=0.0)
    delivered_value_cents: int = Field(ge=0)
    paid_cents: int = Field(ge=0)
    outstanding_cents: int = Field(ge=0)
    overdue_cents: int = Field(ge=0)
    overdue: list[OverdueDelivery] = Field(default_factory=list)
    latest_prices_cents: dict[str, int] = Field(default_factory=dict)
    price_change_pct: dict[str, float] = Field(
        default_factory=dict, description="Latest month vs previous month, by grade"
    )
    outstanding_display: str = ""


class BestPrice(BaseModel):
    grade: str
    buyer_id: str
    buyer_name: str
    price_cents_per_kg: int
    price_display: str


def _latest_and_change(buyer: Buyer) -> tuple[dict[str, int], dict[str, float]]:
    by_grade: dict[str, list[tuple[str, int]]] = defaultdict(list)
    for point in buyer.price_history:
        by_grade[point.grade].append((point.month, point.price_cents_per_kg))
    latest: dict[str, int] = {}
    change: dict[str, float] = {}
    for grade, points in by_grade.items():
        points.sort()
        latest[grade] = points[-1][1]
        if len(points) >= 2 and points[-2][1] > 0:
            change[grade] = round((points[-1][1] - points[-2][1]) * 100 / points[-2][1], 1)
    return latest, change


def summarise_buyer(buyer: Buyer, as_of: date) -> BuyerSummary:
    """Summarise deliveries, payments and overdue amounts for one buyer as of a date."""
    delivered_kg = 0.0
    value = paid = overdue_total = 0
    overdue: list[OverdueDelivery] = []
    for d in buyer.deliveries:
        delivered_kg += d.kg
        value += d.amount_cents
        paid += d.paid_cents
        outstanding = d.amount_cents - d.paid_cents
        due = date.fromisoformat(d.due_date)
        if outstanding > 0 and due < as_of:
            overdue_total += outstanding
            overdue.append(
                OverdueDelivery(
                    date=d.date,
                    grade=d.grade,
                    kg=d.kg,
                    outstanding_cents=outstanding,
                    due_date=d.due_date,
                    days_overdue=(as_of - due).days,
                )
            )
    latest, change = _latest_and_change(buyer)
    outstanding_total = value - paid
    return BuyerSummary(
        buyer_id=buyer.buyer_id,
        name=buyer.name,
        type=buyer.type,
        crop=buyer.crop,
        delivered_kg=round(delivered_kg, 2),
        delivered_value_cents=value,
        paid_cents=paid,
        outstanding_cents=outstanding_total,
        overdue_cents=overdue_total,
        overdue=overdue,
        latest_prices_cents=latest,
        price_change_pct=change,
        outstanding_display=to_display(outstanding_total),
    )


def best_prices(buyers: list[Buyer], crop: str | None = None) -> list[BestPrice]:
    """For each grade, the buyer currently offering the highest price per kg."""
    best: dict[str, BestPrice] = {}
    for buyer in buyers:
        if crop and buyer.crop != crop:
            continue
        latest, _ = _latest_and_change(buyer)
        for grade, price in latest.items():
            if grade not in best or price > best[grade].price_cents_per_kg:
                best[grade] = BestPrice(
                    grade=grade,
                    buyer_id=buyer.buyer_id,
                    buyer_name=buyer.name,
                    price_cents_per_kg=price,
                    price_display=to_display(price),
                )
    return [best[g] for g in sorted(best)]
