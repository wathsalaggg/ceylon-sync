"""Tests for /api/payroll and /api/demo/payroll endpoints."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_get_demo_payroll() -> None:
    """Verify demo payroll returns all 12 fictional workers and aggregate figures."""
    response = client.get("/api/demo/payroll")
    assert response.status_code == 200
    data = response.json()

    assert data["worker_count"] == 12
    assert len(data["payslips"]) == 12
    assert data["total_days_present"] > 0
    assert data["total_kg"] > 0
    assert data["total_basic_pay_cents"] > 0
    assert data["total_gross_cents"] > 0
    assert data["total_epf_employee_cents"] > 0
    assert data["total_epf_employer_cents"] > 0
    assert data["total_etf_cents"] > 0
    assert data["total_net_cents"] > 0

    first_worker = data["payslips"][0]
    assert first_worker["worker_no"] == "W001"
    assert first_worker["worker_name"] == "කුමාර බණ්ඩාර"
    assert first_worker["net"] > 0
    assert len(first_worker["breakdown"]) >= 9


def test_post_payroll_confirmed_rows() -> None:
    """Verify calculating payroll from confirmed checkroll rows."""
    payload = {
        "rows": [
            {
                "worker_no": "W001",
                "name": "සුනිල් පෙරේරා",
                "date": "2026-03-01",
                "kg": 20.0,
                "present": True,
            },
            {
                "worker_no": "W001",
                "name": "සුනිල් පෙරේරා",
                "date": "2026-03-02",
                "kg": 22.0,
                "present": True,
            },
            {
                "worker_no": "W002",
                "name": "කමලා",
                "date": "2026-03-01",
                "kg": 18.0,
                "present": True,
            },
        ],
        "rules": {
            "daily_rate_cents": 150000,
            "kg_norm": 18.0,
            "over_kilo_rate_cents": 7500,
            "attendance_allowance_cents": 10000,
            "epf_employee_pct": 8.0,
            "epf_employer_pct": 12.0,
            "etf_pct": 3.0,
        },
        "advances": {
            "W001": 50000,
        },
    }

    response = client.post("/api/payroll", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["worker_count"] == 2
    assert len(data["payslips"]) == 2

    # Check W001
    w001 = next(p for p in data["payslips"] if p["worker_no"] == "W001")
    assert w001["days_present"] == 2
    assert w001["total_kg"] == 42.0
    # Day 1: 20-18=2 kg over; Day 2: 22-18=4 kg over -> 6 kg over * 7500 = 45000 cents
    assert w001["over_kilo_pay"] == 45000
    assert w001["basic_pay"] == 2 * 150000  # 300000 cents
    assert w001["allowances"] == 2 * 10000  # 20000 cents
    assert w001["gross"] == 300000 + 45000 + 20000  # 365000 cents
    # EPF employee: 300000 * 8% = 24000 cents
    assert w001["epf_employee"] == 24000
    # Advance: 50000 cents deducted
    assert w001["advance_deducted"] == 50000
    # Net: 365000 - 24000 - 50000 = 291000 cents
    assert w001["net"] == 291000

    # Check W002
    w002 = next(p for p in data["payslips"] if p["worker_no"] == "W002")
    assert w002["days_present"] == 1
    assert w002["total_kg"] == 18.0
    assert w002["over_kilo_pay"] == 0
    assert w002["advances"] == 0


def test_post_payroll_empty_rows_rejected() -> None:
    """Empty rows list should return 400 Bad Request."""
    response = client.post("/api/payroll", json={"rows": []})
    assert response.status_code == 400
    assert "empty" in response.json()["detail"].lower()


def test_post_payroll_negative_inputs_return_422() -> None:
    row = {"worker_no": "W1", "name": "A", "date": "2026-03-01", "kg": 20.0, "present": True}
    bad_kg = client.post("/api/payroll", json={"rows": [{**row, "kg": -5.0}]})
    assert bad_kg.status_code == 422
    bad_advance = client.post("/api/payroll", json={"rows": [row], "advances": {"W1": -100}})
    assert bad_advance.status_code == 422


def test_post_cinnamon_payroll_negative_rate_returns_422() -> None:
    payload = {
        "peelers": [{"worker_no": "P1", "name": "B", "entries": [{"date": "2026-03-01", "kg": 2.0, "grade": "C5"}]}],
        "rules": {"pay_model": "piece_rate", "grade_rates_cents": {"C5": -100}},
    }
    assert client.post("/api/cinnamon/payroll", json=payload).status_code == 422
