"""Tests for '3 things to know this week' (Gemini mocked)."""

import json

import pytest
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.ai.weekly_insights import build_facts, numbers_are_grounded, write_insights
from app.main import app


def test_facts_are_prioritised_and_have_numbers() -> None:
    facts = build_facts()
    assert facts[0].fact_id.startswith("overdue")
    assert all(f.numbers for f in facts)
    assert [f.priority for f in facts] == sorted(f.priority for f in facts)


def test_grounding_check() -> None:
    assert numbers_are_grounded("Owes Rs 190,250.00 for 9 days", ["Rs 190,250.00", "9"])
    assert numbers_are_grounded("ගෙවිය යුතුයි රු. 190,250.00", ["Rs 190,250.00"])
    assert not numbers_are_grounded("Owes Rs 190,000", ["Rs 190,250.00"])
    assert numbers_are_grounded("No numbers here", [])


def test_without_ai_uses_fact_text() -> None:
    r = write_insights(lang="en", use_ai=False)
    assert len(r.insights) == 3
    assert not any(i.ai_written for i in r.insights)


def _client_returning(texts: dict[str, str]) -> MagicMock:
    client = MagicMock()
    client.models.generate_content.return_value.text = json.dumps(
        {"insights": [{"fact_id": k, "text": v} for k, v in texts.items()]}, ensure_ascii=False
    )
    return client


def test_ai_text_kept_only_when_numbers_match() -> None:
    facts = build_facts()[:3]
    good = facts[0]
    texts = {good.fact_id: f"Please remind them: {' and '.join(good.numbers)}.",
             facts[1].fact_id: "Made-up number 12345 here."}
    r = write_insights(lang="si", use_ai=True, client=_client_returning(texts))
    by_id = {i.fact_id: i for i in r.insights}
    assert by_id[good.fact_id].ai_written is True
    assert by_id[facts[1].fact_id].ai_written is False
    assert by_id[facts[1].fact_id].text == facts[1].texts["si"]


def test_ai_failure_falls_back() -> None:
    client = MagicMock()
    client.models.generate_content.side_effect = RuntimeError("boom")
    r = write_insights(lang="ta", use_ai=True, client=client)
    assert len(r.insights) == 3 and not any(i.ai_written for i in r.insights)


def test_insights_endpoint_without_ai() -> None:
    body = TestClient(app).get("/api/demo/insights?ai=false&lang=en").json()
    assert len(body["insights"]) == 3
    assert TestClient(app).get("/api/demo/insights?lang=fr").status_code == 422


@pytest.mark.parametrize("lang", ["si", "ta"])
def test_fallback_is_in_the_chosen_language_with_exact_numbers(lang: str) -> None:


    result = write_insights(lang=lang, use_ai=False)
    facts = {f.fact_id: f for f in build_facts()}
    assert len(result.insights) == 3
    for item in result.insights:
        fact = facts[item.fact_id]
        assert item.text == fact.texts[lang]
        assert item.text != fact.text
        assert numbers_are_grounded(item.text, fact.numbers)


def test_every_fact_has_sinhala_and_tamil_fallback() -> None:


    for fact in build_facts():
        assert set(fact.texts) == {"si", "ta"}, fact.fact_id
        assert numbers_are_grounded(fact.texts["si"], fact.numbers)
        assert numbers_are_grounded(fact.texts["ta"], fact.numbers)
