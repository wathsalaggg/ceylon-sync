"""Cash book and money-flow endpoints."""

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.cashbook import LedgerEntry, MoneyFlow, money_flow
from app.data.ledger import build_demo_ledger, demo_receivable_cents

router = APIRouter(prefix="/api", tags=["money"])


class LedgerResponse(BaseModel):
    month: str
    entries: list[LedgerEntry]


@router.get("/demo/cashbook", response_model=LedgerResponse, summary="Demo cash book (all money in and out)")
def demo_cashbook() -> LedgerResponse:
    month, entries = build_demo_ledger()
    return LedgerResponse(month=month, entries=entries)


@router.get("/demo/money-flow", response_model=MoneyFlow, summary="Money in, money out, left over")
def demo_money_flow() -> MoneyFlow:
    month, entries = build_demo_ledger()
    return money_flow(month, entries, receivable_cents=demo_receivable_cents())
