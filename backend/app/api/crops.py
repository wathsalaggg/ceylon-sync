"""Crop profiles and cinnamon payroll endpoints."""

from typing import Literal

from fastapi import APIRouter, Query
from pydantic import BaseModel, Field

from app.core.cinnamon import CinnamonEntry, CinnamonPayslip, CinnamonRules, compute_cinnamon_payslip
from app.core.crops import CROP_PROFILES, DEMO_PLOTS, CropProfile, Plot
from app.data.cinnamon_loader import compute_demo_cinnamon_payroll, load_demo_cinnamon

router = APIRouter(prefix="/api", tags=["crops"])


class CropsResponse(BaseModel):
    profiles: list[CropProfile]
    plots: list[Plot]


class CinnamonPayrollResponse(BaseModel):
    land_name: str | None = None
    month: str | None = None
    pay_model: str
    rules: CinnamonRules
    payslips: list[CinnamonPayslip]
    total_kg: float
    total_gross_cents: int
    total_net_cents: int
    needs_review_count: int = Field(description="Payslips with grades that have no rate set")


class PeelerInput(BaseModel):
    worker_no: str
    name: str
    advances_cents: int = Field(default=0, ge=0)
    entries: list[CinnamonEntry]


class CinnamonPayrollRequest(BaseModel):
    peelers: list[PeelerInput]
    rules: CinnamonRules


def _summarise(
    payslips: list[CinnamonPayslip], rules: CinnamonRules, land_name: str | None, month: str | None
) -> CinnamonPayrollResponse:
    return CinnamonPayrollResponse(
        land_name=land_name,
        month=month,
        pay_model=rules.pay_model,
        rules=rules,
        payslips=payslips,
        total_kg=round(sum(p.total_kg for p in payslips), 2),
        total_gross_cents=sum(p.gross for p in payslips),
        total_net_cents=sum(p.net for p in payslips),
        needs_review_count=sum(1 for p in payslips if p.unpriced_grades),
    )


@router.get("/crops", response_model=CropsResponse, summary="Supported crops and demo plots")
def get_crops() -> CropsResponse:
    return CropsResponse(profiles=list(CROP_PROFILES.values()), plots=DEMO_PLOTS)


@router.get(
    "/demo/cinnamon/payroll",
    response_model=CinnamonPayrollResponse,
    summary="Payroll for the fictional demo cinnamon land",
)
def demo_cinnamon_payroll(
    pay_model: Literal["piece_rate", "share"] | None = Query(None, description="Override the land's pay model"),
) -> CinnamonPayrollResponse:
    land = load_demo_cinnamon()
    rules = land.rules if pay_model is None else land.rules.model_copy(update={"pay_model": pay_model})
    return _summarise(compute_demo_cinnamon_payroll(rules=rules, land=land), rules, land.land_name, land.month)


@router.post(
    "/cinnamon/payroll",
    response_model=CinnamonPayrollResponse,
    summary="Payroll for confirmed cinnamon peeling records",
)
def cinnamon_payroll(request: CinnamonPayrollRequest) -> CinnamonPayrollResponse:
    payslips = [
        compute_cinnamon_payslip(p.entries, request.rules, p.advances_cents, p.worker_no, p.name)
        for p in request.peelers
    ]
    return _summarise(payslips, request.rules, None, None)
