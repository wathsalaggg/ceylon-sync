"""Tea auction prices via Gemini + Google Search grounding (client mocked, no network)."""

from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.ai import market_prices as mp
from app.ai.client import GeminiNotConfiguredError
from app.api import market as market_api
from app.main import app

NOW = datetime(2026, 12, 10, 12, 0, tzinfo=timezone.utc)

GOOD_JSON = (
    '{"sale_date": "2 December 2026", "sale_number": "48", "high_grown_lkr_per_kg": 1250.5,'
    ' "medium_grown_lkr_per_kg": "Rs. 1,180.255", "low_grown_lkr_per_kg": 1490, "trend": "Prices rose a little."}'
)


def fake_response(text, chunks=(("Forbes & Walker", "https://example.com/report"),), queries=("colombo tea auction",)):
    meta = SimpleNamespace(
        grounding_chunks=[SimpleNamespace(web=SimpleNamespace(title=t, uri=u, domain=None)) for t, u in chunks],
        web_search_queries=list(queries),
    )
    return SimpleNamespace(text=text, candidates=[SimpleNamespace(grounding_metadata=meta)])


class FakeModels:
    def __init__(self, response=None, error=None):
        self.response, self.error, self.calls = response, error, []

    def generate_content(self, **kwargs):
        self.calls.append(kwargs)
        if self.error:
            raise self.error
        return self.response


class FakeClient:
    def __init__(self, response=None, error=None):
        self.models = FakeModels(response, error)


# ---------------------------------------------------------------- parsing


def test_parse_fenced_plain_and_garbage() -> None:
    assert mp.parse_json_text(f"Here you go:\n```json\n{GOOD_JSON}\n```\nThanks")["sale_number"] == "48"
    assert mp.parse_json_text(f"```\n{GOOD_JSON}\n```")["sale_number"] == "48"
    assert mp.parse_json_text(f"Results: {GOOD_JSON} (source: web)")["sale_number"] == "48"
    assert mp.parse_json_text(GOOD_JSON)["low_grown_lkr_per_kg"] == 1490
    assert mp.parse_json_text("no prices today {not json} [1,2]") is None
    assert mp.parse_json_text("") is None
    assert mp.parse_json_text(None) is None


def test_rupees_to_cents_uses_decimal_half_up() -> None:
    assert mp.rupees_to_cents(1250.5) == 125050
    assert mp.rupees_to_cents("Rs. 1,180.255") == 118026
    assert mp.rupees_to_cents("1180.245") == 118025
    assert mp.rupees_to_cents(1490) == 149000
    assert mp.rupees_to_cents(None) is None
    assert mp.rupees_to_cents("n/a") is None
    assert mp.rupees_to_cents(True) is None
    assert mp.rupees_to_cents(3) is None  # implausible: rejected, not shown
    assert mp.rupees_to_cents(10_000_000) is None


def test_build_result_with_sources() -> None:
    r = mp.build_result(fake_response(f"```json\n{GOOD_JSON}\n```"), "en", NOW, model="m")
    assert r.available is True
    assert r.sale_date == "2 December 2026" and r.sale_number == "48"
    assert {p.elevation: p.avg_cents_per_kg for p in r.prices} == {"high": 125050, "medium": 118026, "low": 149000}
    assert r.sources[0].uri == "https://example.com/report"
    assert r.search_queries == ["colombo tea auction"]
    assert r.used_in_payroll is False and "out of date" in r.disclaimer


def test_no_sources_means_no_numbers() -> None:
    r = mp.build_result(fake_response(GOOD_JSON, chunks=()), "si", NOW)
    assert r.available is False and r.reason == "no_sources" and r.prices == []
    missing_meta = SimpleNamespace(text=GOOD_JSON, candidates=[SimpleNamespace(grounding_metadata=None)])
    assert mp.build_result(missing_meta, "en", NOW).reason == "no_sources"
    assert mp.build_result(SimpleNamespace(text=GOOD_JSON, candidates=[]), "en", NOW).reason == "no_sources"


def test_sources_are_deduplicated_and_web_only() -> None:
    resp = fake_response(GOOD_JSON, chunks=(("a", "https://x.lk/1"), ("a again", "https://x.lk/1"), ("bad", "javascript:alert(1)")))
    sources, _ = mp.extract_sources(resp)
    assert [s.uri for s in sources] == ["https://x.lk/1"]


def test_garbage_or_empty_prices_are_not_available() -> None:
    assert mp.build_result(fake_response("Sorry, I could not find it."), "en", NOW).reason == "unreadable_answer"
    empty = '{"sale_date": null, "high_grown_lkr_per_kg": null, "medium_grown_lkr_per_kg": null, "low_grown_lkr_per_kg": null}'
    assert mp.build_result(fake_response(empty), "en", NOW).reason == "no_prices_found"


# ---------------------------------------------------------------- caching


def test_second_call_uses_cache(tmp_path) -> None:
    client = FakeClient(fake_response(GOOD_JSON))
    first = mp.get_tea_prices("ta", lambda: client, cache_dir=tmp_path, now=NOW)
    second = mp.get_tea_prices("ta", lambda: client, cache_dir=tmp_path, now=NOW + timedelta(hours=11))
    assert first.cached is False and second.cached is True
    assert second.prices == first.prices
    assert len(client.models.calls) == 1
    call = client.models.calls[0]
    assert call["config"].tools[0].google_search is not None
    assert "Tamil" in call["contents"]
    # Other languages have their own cache entry; old entries expire after 12 hours.
    mp.get_tea_prices("en", lambda: client, cache_dir=tmp_path, now=NOW)
    mp.get_tea_prices("ta", lambda: client, cache_dir=tmp_path, now=NOW + timedelta(hours=13))
    assert len(client.models.calls) == 3


def test_cache_hit_needs_no_client(tmp_path) -> None:
    mp.get_tea_prices("si", lambda: FakeClient(fake_response(GOOD_JSON)), cache_dir=tmp_path, now=NOW)

    def not_configured():
        raise GeminiNotConfiguredError("nope")

    assert mp.get_tea_prices("si", not_configured, cache_dir=tmp_path, now=NOW).cached is True


def test_fallback_wrapper_is_bypassed(tmp_path) -> None:
    inner = FakeClient(fake_response(GOOD_JSON))
    wrapper = SimpleNamespace(inner=inner, models=None)
    assert mp.get_tea_prices("en", lambda: wrapper, cache_dir=tmp_path, now=NOW).available
    assert len(inner.models.calls) == 1


def test_errors_are_not_cached(tmp_path) -> None:
    bad = FakeClient(error=RuntimeError("429 quota"))
    try:
        mp.get_tea_prices("en", lambda: bad, cache_dir=tmp_path, now=NOW)
    except RuntimeError:
        pass
    assert not list(tmp_path.iterdir())


# ---------------------------------------------------------------- route


def _get(tmp_path, client_factory, lang="en"):
    with patch.object(mp, "CACHE_DIR", tmp_path), patch.object(market_api, "get_market_client", client_factory):
        return TestClient(app).get(f"/api/market/tea-prices?lang={lang}")


def test_route_200(tmp_path) -> None:
    r = _get(tmp_path, lambda: FakeClient(fake_response(GOOD_JSON)), lang="si")
    assert r.status_code == 200
    body = r.json()
    assert body["available"] is True and body["lang"] == "si" and body["cached"] is False
    assert body["prices"][0] == {"elevation": "high", "avg_cents_per_kg": 125050}
    assert body["sources"] and body["fetched_at"] and body["used_in_payroll"] is False


def test_route_503_when_not_configured(tmp_path) -> None:
    def not_configured():
        raise GeminiNotConfiguredError("no key")

    r = _get(tmp_path, not_configured)
    assert r.status_code == 503
    assert "not configured" in r.json()["detail"]


def test_route_502_on_gemini_error(tmp_path) -> None:
    r = _get(tmp_path, lambda: FakeClient(error=RuntimeError("503 overloaded")))
    assert r.status_code == 502


def test_route_rejects_unknown_language(tmp_path) -> None:
    assert _get(tmp_path, lambda: FakeClient(fake_response(GOOD_JSON)), lang="fr").status_code == 422
