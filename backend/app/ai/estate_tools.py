"""Pure analytical functions over estate data.

These functions provide ground-truth data tools for operational queries
(e.g., top pluckers, harvest yields, payroll summaries, and cash advances)
to be registered with Google ADK agents without LLM arithmetic hallucination.
"""

from typing import Any
from app.core.money import to_display
from app.core.wages import WageRules
from app.data.loader import DemoEstateData, compute_demo_payroll, load_demo_estate


def worker_totals(
    worker_no: str,
    estate_data: DemoEstateData | None = None,
) -> dict[str, Any]:
    """Calculate attendance, total harvest weight, and advances for a specific worker."""
    data = estate_data or load_demo_estate()
    worker = next(
        (w for w in data.workers if w.worker_no.lower() == worker_no.strip().lower()),
        None,
    )

    if not worker:
        return {"error": f"Worker '{worker_no}' not found in estate records"}

    days_present = 0
    total_kg = 0.0

    for entry in worker.entries:
        if entry.present:
            days_present += 1
            if entry.kg is not None:
                total_kg += entry.kg

    total_kg = round(total_kg, 2)
    avg_kg = round(total_kg / days_present, 2) if days_present > 0 else 0.0

    return {
        "worker_no": worker.worker_no,
        "name": worker.name,
        "days_present": days_present,
        "total_kg": total_kg,
        "avg_kg_per_day": avg_kg,
        "advances_cents": worker.advances_cents,
        "advances_display": to_display(worker.advances_cents),
    }


def top_pluckers(
    limit: int = 5,
    estate_data: DemoEstateData | None = None,
) -> list[dict[str, Any]]:
    """Return top-ranked workers by total green leaf kilograms plucked."""
    data = estate_data or load_demo_estate()
    results = []

    for worker in data.workers:
        days = sum(1 for e in worker.entries if e.present)
        total_kg = sum(e.kg for e in worker.entries if e.present and e.kg is not None)
        total_kg = round(total_kg, 2)
        avg = round(total_kg / days, 2) if days > 0 else 0.0

        results.append(
            {
                "worker_no": worker.worker_no,
                "name": worker.name,
                "total_kg": total_kg,
                "days_present": days,
                "avg_kg_per_day": avg,
            }
        )

    # Sort descending by total plucked weight
    results.sort(key=lambda r: r["total_kg"], reverse=True)

    # Add ranking
    top_list = results[:limit]
    for idx, item in enumerate(top_list, start=1):
        item["rank"] = idx

    return top_list


def block_yield(
    estate_data: DemoEstateData | None = None,
) -> dict[str, Any]:
    """Calculate overall estate green-leaf yields and daily harvest distribution."""
    data = estate_data or load_demo_estate()

    daily_kg: dict[str, float] = {}
    total_kg = 0.0
    active_pluckers = 0

    for worker in data.workers:
        worker_leaf = 0.0
        for entry in worker.entries:
            if entry.present and entry.kg is not None:
                total_kg += entry.kg
                worker_leaf += entry.kg
                daily_kg[entry.date] = round(daily_kg.get(entry.date, 0.0) + entry.kg, 2)
        if worker_leaf > 0:
            active_pluckers += 1

    total_kg = round(total_kg, 2)
    worker_count = len(data.workers)
    avg_per_worker = round(total_kg / worker_count, 2) if worker_count > 0 else 0.0

    # Determine highest single-day harvest
    best_date = None
    best_kg = 0.0
    for d, k in daily_kg.items():
        if k > best_kg:
            best_kg = k
            best_date = d

    return {
        "estate_id": data.estate_id,
        "estate_name": data.estate_name,
        "month": data.month,
        "total_leaf_kg": total_kg,
        "total_workers": worker_count,
        "active_pluckers": active_pluckers,
        "avg_yield_per_worker_kg": avg_per_worker,
        "days_recorded": len(daily_kg),
        "best_day": {
            "date": best_date,
            "harvest_kg": best_kg,
        },
    }


def payroll_summary(
    estate_data: DemoEstateData | None = None,
    rules: WageRules | None = None,
) -> dict[str, Any]:
    """Calculate estate-wide payroll statistics in integer cents and formatted currency."""
    payslips = compute_demo_payroll(rules=rules, estate_data=estate_data)

    total_basic = sum(p.basic_pay for p in payslips)
    total_over_kilo = sum(p.over_kilo_pay for p in payslips)
    total_allowances = sum(p.allowances for p in payslips)
    total_gross = sum(p.gross for p in payslips)
    total_epf_emp = sum(p.epf_employee for p in payslips)
    total_epf_empr = sum(p.epf_employer for p in payslips)
    total_etf = sum(p.etf for p in payslips)
    total_advances = sum(p.advance_deducted for p in payslips)
    total_net = sum(p.net for p in payslips)

    return {
        "worker_count": len(payslips),
        "total_days_worked": sum(p.days_present for p in payslips),
        "total_leaf_kg": round(sum(p.total_kg for p in payslips), 2),
        "basic_pay_cents": total_basic,
        "basic_pay_display": to_display(total_basic),
        "over_kilo_pay_cents": total_over_kilo,
        "over_kilo_pay_display": to_display(total_over_kilo),
        "allowances_cents": total_allowances,
        "allowances_display": to_display(total_allowances),
        "gross_cents": total_gross,
        "gross_display": to_display(total_gross),
        "epf_employee_cents": total_epf_emp,
        "epf_employee_display": to_display(total_epf_emp),
        "epf_employer_cents": total_epf_empr,
        "epf_employer_display": to_display(total_epf_empr),
        "etf_cents": total_etf,
        "etf_display": to_display(total_etf),
        "advances_deducted_cents": total_advances,
        "advances_deducted_display": to_display(total_advances),
        "net_payable_cents": total_net,
        "net_payable_display": to_display(total_net),
    }


def advances_due(
    estate_data: DemoEstateData | None = None,
) -> list[dict[str, Any]]:
    """Return all workers who have active cash advances, sorted highest first."""
    data = estate_data or load_demo_estate()
    results = []

    for worker in data.workers:
        if worker.advances_cents > 0:
            results.append(
                {
                    "worker_no": worker.worker_no,
                    "name": worker.name,
                    "advances_cents": worker.advances_cents,
                    "advances_display": to_display(worker.advances_cents),
                }
            )

    results.sort(key=lambda r: r["advances_cents"], reverse=True)
    return results
