"""Loader for the fictional demo cinnamon land."""

import json
from functools import lru_cache
from pathlib import Path

from pydantic import BaseModel, Field

from app.core.cinnamon import CinnamonEntry, CinnamonPayslip, CinnamonRules, compute_cinnamon_payslip

_DEFAULT_PATH = Path(__file__).resolve().parent / "demo_cinnamon.json"


class PeelerDemoData(BaseModel):
    worker_no: str
    name: str
    advances_cents: int = Field(default=0, ge=0)
    entries: list[CinnamonEntry] = Field(default_factory=list)


class DemoCinnamonLand(BaseModel):
    land_id: str
    land_name: str
    crop: str = "cinnamon"
    month: str
    rules: CinnamonRules
    peelers: list[PeelerDemoData] = Field(default_factory=list)


@lru_cache(maxsize=1)
def load_demo_cinnamon(file_path: Path | None = None) -> DemoCinnamonLand:
    """Load and validate the demo cinnamon dataset."""
    path = file_path or _DEFAULT_PATH
    if not path.is_file():
        raise FileNotFoundError(f"Demo cinnamon data file not found at: {path}")
    return DemoCinnamonLand.model_validate(json.loads(path.read_text(encoding="utf-8")))


def compute_demo_cinnamon_payroll(
    rules: CinnamonRules | None = None,
    land: DemoCinnamonLand | None = None,
) -> list[CinnamonPayslip]:
    """Compute payslips for every peeler on the demo cinnamon land."""
    data = land or load_demo_cinnamon()
    actual_rules = rules or data.rules
    return [
        compute_cinnamon_payslip(
            p.entries, actual_rules, p.advances_cents, worker_no=p.worker_no, worker_name=p.name
        )
        for p in data.peelers
    ]
