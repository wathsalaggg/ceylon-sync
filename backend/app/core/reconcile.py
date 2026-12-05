"""Deterministic harvest-to-factory reconciliation engine.

Compares daily green leaf harvest weights recorded on the estate
against weights accepted by the tea processing factory.
Calculates missing kilograms and estimated revenue losses strictly in integer cents.
"""

from decimal import Decimal, ROUND_HALF_UP
from typing import Any
from pydantic import BaseModel, Field

from app.core.money import to_display


class DailyReconciliation(BaseModel):
    """Reconciliation result for a single delivery date."""

    date: str = Field(description="Delivery date (YYYY-MM-DD)")
    estate_kg: float = Field(ge=0.0, description="Total leaf plucked on estate in kilograms")
    factory_kg: float = Field(ge=0.0, description="Leaf weight accepted by factory in kilograms")
    difference_kg: float = Field(description="Weight difference (estate_kg - factory_kg)")
    missing_kg: float = Field(ge=0.0, description="Unpaid leaf shortage in kilograms")
    rate_cents: int = Field(ge=0, description="Factory payment rate in integer cents per kg")
    estimated_loss_cents: int = Field(
        ge=0, description="Estimated underpayment / financial loss in integer cents"
    )
    is_discrepancy: bool = Field(
        default=False, description="Whether this day has an actionable shortage"
    )
    status: str = Field(description="'matched' | 'shortage' | 'excess'")


class ReconciliationReport(BaseModel):
    """Full estate-to-factory delivery audit report."""

    factory_name: str = Field(description="Name of tea processing factory")
    month: str = Field(description="Reporting month (YYYY-MM)")
    total_estate_kg: float = Field(ge=0.0, description="Total kilograms plucked on estate")
    total_factory_kg: float = Field(ge=0.0, description="Total kilograms accepted by factory")
    total_missing_kg: float = Field(ge=0.0, description="Total missing leaf kilograms")
    total_estimated_underpayment_cents: int = Field(
        ge=0, description="Total financial loss / underpayment in integer cents"
    )
    total_estimated_underpayment_display: str = Field(
        description="Formatted underpayment in rupees (e.g. 'Rs 15,030.00')"
    )
    total_delivery_days: int = Field(ge=0, description="Number of days compared")
    discrepancy_count: int = Field(ge=0, description="Number of days with leaf shortages")
    records: list[DailyReconciliation] = Field(
        default_factory=list,
        description="Daily breakdown of harvest vs factory acceptance",
    )


def reconcile_estate_and_factory(
    estate_totals_by_date: dict[str, float],
    factory_records: list[dict[str, Any]],
    default_rate_cents: int = 18000,
    factory_name: str = "Pedro Valley Tea Processing Factory",
    month: str = "2026-03",
    tolerance_kg: float = 0.5,
) -> ReconciliationReport:
    """Compare estate plucked totals against factory acceptance records deterministically."""
    # Index factory records by date
    factory_by_date: dict[str, dict[str, Any]] = {}
    for r in factory_records:
        factory_by_date[r["date"]] = r

    # Union of all active harvest and slip dates
    all_dates = sorted(set(estate_totals_by_date.keys()) | set(factory_by_date.keys()))

    records: list[DailyReconciliation] = []
    total_estate_dec = Decimal("0")
    total_factory_dec = Decimal("0")
    total_missing_dec = Decimal("0")
    total_loss_cents = 0
    discrepancy_count = 0

    rate_dec = Decimal(str(default_rate_cents))

    for date_str in all_dates:
        estate_val = estate_totals_by_date.get(date_str, 0.0)
        fac_rec = factory_by_date.get(date_str)
        fac_val = float(fac_rec["kg_accepted"]) if fac_rec else 0.0

        custom_rate = (
            int(fac_rec.get("rate_cents", default_rate_cents))
            if fac_rec
            else default_rate_cents
        )
        day_rate_dec = Decimal(str(custom_rate))

        e_dec = Decimal(str(round(estate_val, 2)))
        f_dec = Decimal(str(round(fac_val, 2)))
        diff_dec = e_dec - f_dec

        total_estate_dec += e_dec
        total_factory_dec += f_dec

        diff_float = float(diff_dec)
        missing_dec = max(Decimal("0"), diff_dec)
        missing_float = float(missing_dec)

        is_shortage = missing_float > tolerance_kg

        if is_shortage:
            day_loss = int(
                (missing_dec * day_rate_dec).quantize(Decimal("1"), rounding=ROUND_HALF_UP)
            )
            status = "shortage"
            discrepancy_count += 1
            total_missing_dec += missing_dec
            total_loss_cents += day_loss
        elif diff_float < -tolerance_kg:
            day_loss = 0
            status = "excess"
        else:
            day_loss = 0
            status = "matched"

        records.append(
            DailyReconciliation(
                date=date_str,
                estate_kg=float(e_dec),
                factory_kg=float(f_dec),
                difference_kg=round(diff_float, 2),
                missing_kg=round(missing_float, 2),
                rate_cents=custom_rate,
                estimated_loss_cents=day_loss,
                is_discrepancy=is_shortage,
                status=status,
            )
        )

    total_estate_float = float(total_estate_dec)
    total_factory_float = float(total_factory_dec)
    total_missing_float = float(total_missing_dec)

    return ReconciliationReport(
        factory_name=factory_name,
        month=month,
        total_estate_kg=round(total_estate_float, 2),
        total_factory_kg=round(total_factory_float, 2),
        total_missing_kg=round(total_missing_float, 2),
        total_estimated_underpayment_cents=total_loss_cents,
        total_estimated_underpayment_display=to_display(total_loss_cents),
        total_delivery_days=len(records),
        discrepancy_count=discrepancy_count,
        records=records,
    )
