"""The public site's AI calls are capped per day; local use is never capped."""

import os
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.public_cap import CAP, is_ai_route

PUBLIC = {"CF-Connecting-IP": "203.0.113.7"}


@pytest.fixture(autouse=True)
def _fresh_cap():
    CAP.reset()
    yield
    CAP.reset()


def test_ai_routes_are_recognised() -> None:
    assert is_ai_route("POST", "/api/extract")
    assert is_ai_route("GET", "/api/payslip/W001/audio")
    assert is_ai_route("GET", "/api/demo/insights")
    assert not is_ai_route("GET", "/api/demo/payroll")
    assert not is_ai_route("POST", "/api/payroll")


def test_public_visitor_is_capped_per_ip() -> None:
    client = TestClient(app)
    with patch.dict(os.environ, {"PUBLIC_AI_PER_IP_CAP": "2", "PUBLIC_AI_DAILY_CAP": "100"}):
        # Empty questions are rejected by the route itself (400) but still count as AI calls.
        codes = [client.post("/api/ask", json={"question": " "}, headers=PUBLIC).status_code for _ in range(3)]
    assert codes[:2] != [429, 429]
    assert codes[2] == 429


def test_daily_cap_covers_all_visitors() -> None:
    client = TestClient(app)
    with patch.dict(os.environ, {"PUBLIC_AI_PER_IP_CAP": "100", "PUBLIC_AI_DAILY_CAP": "2"}):
        for i in range(2):
            client.post("/api/ask", json={"question": " "}, headers={"CF-Connecting-IP": f"198.51.100.{i}"})
        res = client.post("/api/ask", json={"question": " "}, headers={"CF-Connecting-IP": "198.51.100.9"})
    assert res.status_code == 429
    assert "limit" in res.json()["detail"]


def test_local_use_is_never_capped() -> None:
    client = TestClient(app)
    with patch.dict(os.environ, {"PUBLIC_AI_PER_IP_CAP": "0", "PUBLIC_AI_DAILY_CAP": "0"}):
        res = client.post("/api/ask", json={"question": " "})
    assert res.status_code != 429


def test_non_ai_routes_are_never_capped() -> None:
    client = TestClient(app)
    with patch.dict(os.environ, {"PUBLIC_AI_PER_IP_CAP": "0", "PUBLIC_AI_DAILY_CAP": "0"}):
        res = client.get("/api/demo/payroll", headers=PUBLIC)
    assert res.status_code == 200


def test_public_mode_caps_requests_without_cloudflare_headers() -> None:
    """On Render there may be no Cloudflare header: PUBLIC_MODE still applies the cap."""
    client = TestClient(app)
    env = {"PUBLIC_MODE": "true", "PUBLIC_AI_PER_IP_CAP": "1", "PUBLIC_AI_DAILY_CAP": "100"}
    with patch.dict(os.environ, env):
        first = client.post("/api/ask", json={"question": " "}, headers={"X-Visitor-Ip": "192.0.2.5"})
        second = client.post("/api/ask", json={"question": " "}, headers={"X-Visitor-Ip": "192.0.2.5"})
    assert first.status_code != 429
    assert second.status_code == 429
