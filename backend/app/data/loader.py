"""Loader and validation models for Ceylon Sync demo estate data."""

import json
from functools import lru_cache
from pathlib import Path
from pydantic import BaseModel, Field

from app.core.demo_rules import DEMO_WAGE_RULES
from app.core.wages import DailyEntry, Payslip, WageRules, compute_payslip

_DEFAULT_DATA_PATH = Path(__file__).resolve().parent / "demo_estate.json"


class WorkerDemoData(BaseModel):
    """Fictional estate worker profile and monthly checkroll history."""

    worker_no: str = Field(description="Worker badge / ID number")
    name: str = Field(description="Fictional worker name (Sinhala or Tamil)")
    advances_cents: int = Field(
        default=0, ge=0, description="Cash advances taken in integer cents"
    )
    block: str | None = Field(default=None, description="Field block the worker plucks in")
    entries: list[DailyEntry] = Field(
        default_factory=list,
        description="Daily checkroll entries for the month",
    )


class DemoEstateData(BaseModel):
    """Demo tea estate checkroll dataset."""

    estate_id: str = Field(description="Estate identifier")
    estate_name: str = Field(description="Estate name")
    month: str = Field(description="Reporting month in YYYY-MM format")
    workers: list[WorkerDemoData] = Field(
        default_factory=list,
        description="List of estate worker records",
    )


@lru_cache(maxsize=1)
def load_demo_estate(file_path: Path | None = None) -> DemoEstateData:
    """Load and validate the demo estate dataset from JSON.

    Args:
        file_path: Optional path to JSON file; defaults to app/data/demo_estate.json.

    Returns:
        Validated DemoEstateData instance.
    """
    path = file_path or _DEFAULT_DATA_PATH
    if not path.is_file():
        raise FileNotFoundError(f"Demo estate data file not found at: {path}")

    raw_text = path.read_text(encoding="utf-8")
    data = json.loads(raw_text)
    return DemoEstateData.model_validate(data)


def compute_demo_payroll(
    rules: WageRules | None = None,
    estate_data: DemoEstateData | None = None,
) -> list[Payslip]:
    """Calculate payslips for all workers in the demo estate dataset.

    Args:
        rules: Estate wage rules; defaults to DEMO_WAGE_RULES.
        estate_data: Loaded demo estate data; defaults to load_demo_estate().

    Returns:
        List of computed Payslip objects.
    """
    actual_rules = rules or DEMO_WAGE_RULES
    data = estate_data or load_demo_estate()

    payslips: list[Payslip] = []
    for worker in data.workers:
        payslip = compute_payslip(
            daily_entries=worker.entries,
            rules=actual_rules,
            advances_cents=worker.advances_cents,
            worker_no=worker.worker_no,
            worker_name=worker.name,
        )
        payslips.append(payslip)

    return payslips


_DEFAULT_FACTORY_DATA_PATH = Path(__file__).resolve().parent / "demo_factory_slips.json"


@lru_cache(maxsize=1)
def load_demo_factory_slips(file_path: Path | None = None) -> dict:
    """Load and validate demo factory payment slips dataset."""
    path = file_path or _DEFAULT_FACTORY_DATA_PATH
    if not path.is_file():
        raise FileNotFoundError(f"Demo factory slips file not found at: {path}")

    raw_text = path.read_text(encoding="utf-8")
    return json.loads(raw_text)


def get_demo_estate_totals_by_date(
    estate_data: DemoEstateData | None = None,
) -> dict[str, float]:
    """Calculate daily total plucked green leaf kilograms for the demo estate."""
    data = estate_data or load_demo_estate()
    totals: dict[str, float] = {}
    for worker in data.workers:
        for entry in worker.entries:
            if entry.present and entry.kg is not None and entry.kg > 0:
                totals[entry.date] = round(totals.get(entry.date, 0.0) + entry.kg, 2)
    return totals
