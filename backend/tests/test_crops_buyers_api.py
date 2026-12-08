"""API tests for crops, cinnamon payroll and buyers."""

from datetime import date

from fastapi.testclient import TestClient
import pytest
from pydantic import ValidationError

from app.core.buyers_report import best_prices, summarise_buyer
from app.data.buyers import Buyer, Delivery, PricePoint
from app.main import app

client = TestClient(app)


def test_get_crops() -> None:
    body = client.get("/api/crops").json()
    assert {p["crop"] for p in body["profiles"]} == {"tea", "cinnamon"}
    assert any(p["crop"] == "cinnamon" for p in body["plots"])


def test_demo_cinnamon_payroll_piece_rate_and_share() -> None:
    piece = client.get("/api/demo/cinnamon/payroll").json()
    share = client.get("/api/demo/cinnamon/payroll?pay_model=share").json()
    assert piece["pay_model"] == "piece_rate" and share["pay_model"] == "share"
    assert len(piece["payslips"]) == 6
    assert piece["total_kg"] == share["total_kg"]
    assert isinstance(piece["total_gross_cents"], int)
    assert piece["needs_review_count"] == 0


def test_cinnamon_payroll_post_flags_unpriced_grade() -> None:
    body = client.post(
        "/api/cinnamon/payroll",
        json={
            "rules": {"pay_model": "piece_rate", "grade_rates_cents": {"C5": 70000}},
            "peelers": [
                {
                    "worker_no": "C1",
                    "name": "Test",
                    "entries": [
                        {"date": "1", "present": True, "grade": "C5", "kg": 2.0},
                        {"date": "2", "present": True, "grade": "M5", "kg": 1.0},
                    ],
                }
            ],
        },
    ).json()
    assert body["total_gross_cents"] == 140000
    assert body["needs_review_count"] == 1


def test_demo_buyers_report() -> None:
    body = client.get("/api/demo/buyers").json()
    assert len(body["buyers"]) == 3
    assert body["total_overdue_cents"] > 0
    assert {b["grade"] for b in body["best_prices"]} >= {"C5", "Alba"}
    cinnamon_only = client.get("/api/demo/buyers?crop=cinnamon").json()
    assert all(b["crop"] == "cinnamon" for b in cinnamon_only["buyers"])
    assert client.get("/api/demo/buyers?as_of=bad").status_code == 400


def _buyer(**kw) -> Buyer:
    base = dict(buyer_id="B", name="B", type="cinnamon_exporter", crop="cinnamon")
    base.update(kw)
    return Buyer(**base)


def test_overdue_only_after_due_date() -> None:
    buyer = _buyer(
        deliveries=[
            Delivery(date="2026-03-01", grade="C5", kg=1, price_cents_per_kg=100, amount_cents=100,
                     paid_cents=0, due_date="2026-03-31"),
            Delivery(date="2026-03-20", grade="C5", kg=1, price_cents_per_kg=100, amount_cents=100,
                     paid_cents=40, due_date="2026-04-30"),
        ]
    )
    summary = summarise_buyer(buyer, date(2026, 4, 15))
    assert summary.outstanding_cents == 160
    assert summary.overdue_cents == 100
    assert summary.overdue[0].days_overdue == 15


def test_best_price_and_change() -> None:
    a = _buyer(buyer_id="A", name="A", price_history=[
        PricePoint(month="2026-02", grade="C5", price_cents_per_kg=1000),
        PricePoint(month="2026-03", grade="C5", price_cents_per_kg=1100)])
    b = _buyer(buyer_id="B2", name="B2", price_history=[PricePoint(month="2026-03", grade="C5", price_cents_per_kg=1200)])
    assert summarise_buyer(a, date(2026, 4, 1)).price_change_pct == {"C5": 10.0}
    assert best_prices([a, b])[0].buyer_id == "B2"


def test_delivery_rejects_overpayment() -> None:
    with pytest.raises(ValidationError):
        Delivery(date="2026-03-01", grade="C5", kg=1.0, price_cents_per_kg=100,
                 amount_cents=100, paid_cents=150, due_date="2026-03-15")
