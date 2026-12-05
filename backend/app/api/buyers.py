"""Buyer endpoints: who owes what, overdue payments and best prices by grade."""

from datetime import date

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

from app.core.buyers_report import BestPrice, BuyerSummary, best_prices, summarise_buyer
from app.data.buyers import load_demo_buyers

router = APIRouter(prefix="/api", tags=["buyers"])

DEMO_AS_OF = "2026-04-30"


class BuyersResponse(BaseModel):
    as_of: str
    buyers: list[BuyerSummary]
    best_prices: list[BestPrice]
    total_outstanding_cents: int
    total_overdue_cents: int


@router.get("/demo/buyers", response_model=BuyersResponse, summary="Demo buyers report")
def demo_buyers(
    as_of: str = Query(DEMO_AS_OF, description="Report date (YYYY-MM-DD) used to decide what is overdue"),
    crop: str | None = Query(None, description="Only buyers for this crop: tea or cinnamon"),
) -> BuyersResponse:
    try:
        as_of_date = date.fromisoformat(as_of)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="as_of must be YYYY-MM-DD") from exc
    buyers = [b for b in load_demo_buyers().buyers if crop is None or b.crop == crop]
    summaries = [summarise_buyer(b, as_of_date) for b in buyers]
    return BuyersResponse(
        as_of=as_of,
        buyers=summaries,
        best_prices=best_prices(buyers),
        total_outstanding_cents=sum(s.outstanding_cents for s in summaries),
        total_overdue_cents=sum(s.overdue_cents for s in summaries),
    )
