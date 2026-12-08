"""Fictional demo buyers (tea factory, cinnamon collector and exporter) and deliveries."""

import json
from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, Field, model_validator

_DEFAULT_PATH = Path(__file__).resolve().parent / "demo_buyers.json"

BuyerType = Literal["tea_factory", "cinnamon_collector", "cinnamon_exporter"]


class PricePoint(BaseModel):
    month: str = Field(description="YYYY-MM")
    grade: str
    price_cents_per_kg: int = Field(ge=0)


class Delivery(BaseModel):
    date: str
    grade: str
    kg: float = Field(ge=0.0)
    price_cents_per_kg: int = Field(ge=0)
    amount_cents: int = Field(ge=0)
    paid_cents: int = Field(default=0, ge=0)
    due_date: str

    @model_validator(mode="after")
    def _paid_not_more_than_amount(self) -> "Delivery":
        if self.paid_cents > self.amount_cents:
            raise ValueError("paid_cents cannot be more than amount_cents")
        return self


class Buyer(BaseModel):
    buyer_id: str
    name: str
    type: BuyerType
    crop: Literal["tea", "cinnamon"]
    phone: str | None = None
    payment_terms_days: int = Field(default=0, ge=0)
    price_history: list[PricePoint] = Field(default_factory=list)
    deliveries: list[Delivery] = Field(default_factory=list)
    deliveries_source: str | None = Field(
        default=None, description="Deliveries kept in another file (tea factory slips)"
    )


class BuyersData(BaseModel):
    buyers: list[Buyer] = Field(default_factory=list)


@lru_cache(maxsize=1)
def load_demo_buyers(file_path: Path | None = None) -> BuyersData:
    """Load and validate the demo buyers dataset."""
    path = file_path or _DEFAULT_PATH
    if not path.is_file():
        raise FileNotFoundError(f"Demo buyers file not found at: {path}")
    return BuyersData.model_validate(json.loads(path.read_text(encoding="utf-8")))
