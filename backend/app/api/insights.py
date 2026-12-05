"""Harvest analytics and forecast endpoints (deterministic)."""

from fastapi import APIRouter

from app.core.analytics import CinnamonHarvest, HarvestReport, cinnamon_harvest_report, tea_harvest_report
from app.core.forecast import MonthForecast, forecast_month
from app.data.cinnamon_loader import load_demo_cinnamon
from app.data.history import load_demo_history
from app.data.loader import load_demo_estate

router = APIRouter(prefix="/api", tags=["insights"])


@router.get("/demo/harvest/tea", response_model=HarvestReport, summary="Tea harvest by block, worker and day")
def demo_tea_harvest() -> HarvestReport:
    return tea_harvest_report(load_demo_estate())


@router.get("/demo/harvest/cinnamon", response_model=CinnamonHarvest, summary="Cinnamon harvest by grade and day")
def demo_cinnamon_harvest() -> CinnamonHarvest:
    return cinnamon_harvest_report(load_demo_cinnamon())


@router.get("/demo/forecast", response_model=MonthForecast, summary="Next month estimate with ranges")
def demo_forecast() -> MonthForecast:
    return forecast_month(load_demo_history())
