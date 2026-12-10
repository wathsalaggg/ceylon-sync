"""Tea market prices from the web (Gemini + Google Search grounding). Information only."""

from typing import Literal

from fastapi import APIRouter, HTTPException, status

from app.ai import market_prices
from app.ai.client import GeminiNotConfiguredError, get_client

router = APIRouter(prefix="/api/market", tags=["market"])


def get_market_client():
    return get_client()


@router.get(
    "/tea-prices",
    response_model=market_prices.TeaPrices,
    summary="Latest Colombo Tea Auction averages from Google Search (cached 12 h; never used in payroll)",
)
def tea_prices(lang: Literal["en", "si", "ta"] = "en") -> market_prices.TeaPrices:
    try:
        return market_prices.get_tea_prices(lang, client_factory=lambda: get_market_client())
    except GeminiNotConfiguredError as exc:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Market prices need Gemini, which is not configured on this server.",
        ) from exc
    except Exception as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, detail=f"Could not fetch market prices: {exc}") from exc
