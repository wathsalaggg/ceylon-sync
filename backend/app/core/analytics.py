"""Deterministic harvest analytics for tea blocks and cinnamon grades."""

from collections import defaultdict
from statistics import mean

from pydantic import BaseModel, Field

from app.data.cinnamon_loader import DemoCinnamonLand
from app.data.loader import DemoEstateData


class BlockStats(BaseModel):
    block: str
    workers: int
    worker_days: int
    total_kg: float
    kg_per_worker_day: float
    vs_estate_pct: float = Field(description="kg per worker-day compared with the estate average, in %")


class WorkerStats(BaseModel):
    worker_no: str
    name: str
    block: str | None
    days_present: int
    days_absent: int
    total_kg: float
    kg_per_day: float


class HarvestReport(BaseModel):
    month: str
    total_kg: float
    kg_per_worker_day: float
    daily_kg: dict[str, float]
    blocks: list[BlockStats]
    best_block: str | None
    weakest_block: str | None
    workers: list[WorkerStats]
    attendance: dict[str, dict[str, bool]] = Field(description="worker_no -> date -> present")
    first_half_kg: float
    second_half_kg: float
    half_change_pct: float = Field(description="Second half of the month vs first half, in %")


class CinnamonHarvest(BaseModel):
    month: str
    total_kg: float
    kg_by_grade: dict[str, float]
    grade_share_pct: dict[str, float]
    daily_kg: dict[str, float]


def tea_harvest_report(data: DemoEstateData) -> HarvestReport:
    """Block, worker and daily harvest statistics for a tea estate month."""
    daily: dict[str, float] = defaultdict(float)
    block_kg: dict[str, float] = defaultdict(float)
    block_days: dict[str, int] = defaultdict(int)
    block_workers: dict[str, int] = defaultdict(int)
    workers: list[WorkerStats] = []
    attendance: dict[str, dict[str, bool]] = {}
    for w in data.workers:
        block = w.block or "-"
        block_workers[block] += 1
        present = [e for e in w.entries if e.present]
        kg = sum(e.kg or 0.0 for e in present)
        for e in present:
            if e.kg:
                daily[e.date] += e.kg
        block_kg[block] += kg
        block_days[block] += len(present)
        attendance[w.worker_no] = {e.date: e.present for e in w.entries}
        workers.append(WorkerStats(
            worker_no=w.worker_no, name=w.name, block=w.block, days_present=len(present),
            days_absent=len(w.entries) - len(present), total_kg=round(kg, 1),
            kg_per_day=round(kg / len(present), 2) if present else 0.0))
    total = sum(block_kg.values())
    total_days = sum(block_days.values())
    avg = total / total_days if total_days else 0.0
    blocks = [
        BlockStats(
            block=b, workers=block_workers[b], worker_days=block_days[b], total_kg=round(block_kg[b], 1),
            kg_per_worker_day=round(block_kg[b] / block_days[b], 2) if block_days[b] else 0.0,
            vs_estate_pct=round((block_kg[b] / block_days[b] - avg) * 100 / avg, 1) if block_days[b] and avg else 0.0,
        )
        for b in sorted(block_kg)
    ]
    ranked = sorted(blocks, key=lambda s: s.kg_per_worker_day)
    dates = sorted(daily)
    half = len(dates) // 2
    first = sum(daily[d] for d in dates[:half])
    second = sum(daily[d] for d in dates[half:])
    return HarvestReport(
        month=data.month,
        total_kg=round(total, 1),
        kg_per_worker_day=round(avg, 2),
        daily_kg={d: round(daily[d], 1) for d in dates},
        blocks=blocks,
        best_block=ranked[-1].block if ranked else None,
        weakest_block=ranked[0].block if ranked else None,
        workers=sorted(workers, key=lambda s: -s.total_kg),
        attendance=attendance,
        first_half_kg=round(first, 1),
        second_half_kg=round(second, 1),
        half_change_pct=_half_change_pct(first, half, second, len(dates) - half),
    )


def _half_change_pct(first_kg: float, first_days: int, second_kg: float, second_days: int) -> float:
    """% change in kg per harvest day from the first half of the month to the second.

    Compares daily averages, so an odd number of harvest days doesn't favour the longer half.
    """
    if not first_days or not second_days or not first_kg:
        return 0.0
    first_avg = first_kg / first_days
    return round((second_kg / second_days - first_avg) * 100 / first_avg, 1)


def cinnamon_harvest_report(land: DemoCinnamonLand) -> CinnamonHarvest:
    """Kg by grade and by day for a cinnamon land month."""
    by_grade: dict[str, float] = defaultdict(float)
    daily: dict[str, float] = defaultdict(float)
    for p in land.peelers:
        for e in p.entries:
            if e.present and e.kg:
                by_grade[e.grade or "UNGRADED"] += e.kg
                daily[e.date] += e.kg
    total = sum(by_grade.values())
    return CinnamonHarvest(
        month=land.month,
        total_kg=round(total, 1),
        kg_by_grade={g: round(v, 1) for g, v in sorted(by_grade.items())},
        grade_share_pct={g: round(v * 100 / total, 1) for g, v in sorted(by_grade.items())} if total else {},
        daily_kg={d: round(daily[d], 1) for d in sorted(daily)},
    )


def mean_or_zero(values: list[float]) -> float:
    return mean(values) if values else 0.0
