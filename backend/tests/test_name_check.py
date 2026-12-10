"""Tests for the embedding name check (app/ai/name_check.py). Embedding client is mocked: no network."""

import json
import math
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest
from fastapi.testclient import TestClient

from app.ai import name_check as nc
from app.ai.extract import CheckrollRow, flag_extraction_rows
from app.ai.models import EMBED_MODEL
from app.api.extract import get_name_roster, get_vision_client
from app.main import app

ROSTER = {"W001": "කමල් පෙරේරා", "W002": "நிமல் சில்வா", "W005": "රංජිත් කුමාර"}

# Fake 2-D "embeddings": the angle decides the cosine similarity with the roster vector.
VECS = {
    "කමල් පෙරේරා": [1.0, 0.0],
    "Kamal Perera": [math.cos(0.3), math.sin(0.3)],  # cos 0.3 = 0.955: same person, other script
    "நிமல் சில்வா": [0.0, 1.0],
    "Nimal Silva": [math.sin(0.2), math.cos(0.2)],  # 0.98
    "රංජිත් කුමාර": [1.0, 1.0],
    "රොෂාන් කුමාර": [1.0, -0.2],  # cos with [1,1] = 0.555: misread
}


class FakeEmbedClient:
    def __init__(self, fail: Exception | None = None, vecs: dict | None = None) -> None:
        self.calls: list[list[str]] = []
        self.fail = fail
        self.vecs = vecs or VECS
        self.models = SimpleNamespace(embed_content=self.embed_content)

    def embed_content(self, model, contents, config=None):
        assert model == EMBED_MODEL
        self.calls.append(list(contents))
        if self.fail:
            raise self.fail
        return SimpleNamespace(embeddings=[SimpleNamespace(values=self.vecs[t]) for t in contents])


def rows(*pairs):
    return [SimpleNamespace(worker_no=w, name=n) for w, n in pairs]


@pytest.fixture
def cache(tmp_path):
    return nc.EmbeddingCache(tmp_path / "emb.json")


def test_cosine_similarity_maths() -> None:
    assert nc.cosine_similarity([1, 0], [1, 0]) == pytest.approx(1.0)
    assert nc.cosine_similarity([1, 0], [0, 1]) == pytest.approx(0.0)
    assert nc.cosine_similarity([1, 0], [-1, 0]) == pytest.approx(-1.0)
    assert nc.cosine_similarity([3, 4], [6, 8]) == pytest.approx(1.0)  # length does not matter
    assert nc.cosine_similarity([1, 1], [1, 0]) == pytest.approx(1 / math.sqrt(2))
    with pytest.raises(ValueError):
        nc.cosine_similarity([1, 0], [1, 0, 0])
    with pytest.raises(ValueError):
        nc.cosine_similarity([0, 0], [1, 0])


def test_threshold_flags_misread_but_not_other_script(cache) -> None:
    client = FakeEmbedClient()
    report = nc.check_names(
        rows(("W001", "Kamal Perera"), ("W002", "Nimal Silva"), ("W005", "රොෂාන් කුමාර")),
        ROSTER, client, threshold=0.79, cache=cache,
    )
    assert report.status == "done"
    ok1, ok2, bad = report.rows
    assert ok1.similarity == pytest.approx(0.9553, abs=1e-4) and ok1.reasons == []
    assert ok2.reasons == []
    assert bad.similarity == pytest.approx(0.5547, abs=1e-4)
    assert bad.reasons == [
        "Name 'රොෂාන් කුමාර' doesn't look like worker W005 on the roster ('රංජිත් කුමාර'). Check the name."
    ]
    # the threshold decides: lower it below 0.55 and the misread passes
    report2 = nc.check_names(rows(("W005", "රොෂාන් කුමාර")), ROSTER, FakeEmbedClient(), threshold=0.5, cache=cache)
    assert report2.rows[0].reasons == []


def test_default_threshold_is_the_measured_one() -> None:
    saved = json.loads((nc.Path(__file__).resolve().parents[1] / "eval/results/name_check_similarity.json").read_text())
    s = saved["summary"]
    assert saved["threshold"] == nc.NAME_MATCH_THRESHOLD == 0.79
    # the threshold sits between unrelated workers and the same person in another script
    assert s["other_worker"]["max"] < nc.NAME_MATCH_THRESHOLD < s["same_person_other_script"]["min"]


def test_one_batched_call_per_page_and_exact_match_skips_ai(cache) -> None:
    client = FakeEmbedClient()
    report = nc.check_names(
        rows(("W001", "Kamal Perera"), ("W002", "Nimal Silva"), ("W005", "රංජිත් කුමාර"), ("W001", "Kamal Perera")),
        ROSTER, client, cache=cache,
    )
    assert report.embed_calls == 1 and len(client.calls) == 1
    # extracted + roster names together, each once; the exact match (W005) is not sent
    assert sorted(client.calls[0]) == sorted(["Kamal Perera", "Nimal Silva", "කමල් පෙරේරා", "நிமல் சில்வா"])
    assert report.rows[2].similarity == 1.0 and report.rows[2].reasons == []


def test_roster_embeddings_are_cached_in_memory_and_on_disk(tmp_path) -> None:
    path = tmp_path / "emb.json"
    cache = nc.EmbeddingCache(path)
    nc.check_names(rows(("W001", "Kamal Perera")), ROSTER, FakeEmbedClient(), cache=cache)
    assert path.is_file()

    client = FakeEmbedClient()
    nc.check_names(rows(("W001", "Kamal Perera")), ROSTER, client, cache=cache)
    assert client.calls == [["Kamal Perera"]]  # roster name not embedded again

    fresh = nc.EmbeddingCache(path)  # e.g. after a server restart
    client = FakeEmbedClient()
    nc.check_names(rows(("W001", "Kamal Perera")), ROSTER, client, cache=fresh)
    assert client.calls == [["Kamal Perera"]]


def test_missing_worker_no_and_blank_name(cache) -> None:
    client = FakeEmbedClient()
    report = nc.check_names(rows(("W099", "Kamal Perera"), ("W001", ""), ("w001", "  ")), ROSTER, client, cache=cache)
    missing, blank, blank2 = report.rows
    assert missing.reasons == ["Worker number W099 not on the roster. Check the number."]
    assert blank.reasons == [] and blank2.reasons == []
    assert blank2.roster_name == "කමල් පෙරේරා"  # worker numbers match case-insensitively
    assert client.calls == []  # nothing to compare: no embedding call
    assert report.status == "done"


@pytest.mark.parametrize("error", [RuntimeError("429 RESOURCE_EXHAUSTED"), ConnectionError("network down")])
def test_fail_safe_when_embedding_errors(cache, error, caplog) -> None:
    report = nc.check_names(
        rows(("W005", "රොෂාන් කුමාර"), ("W099", "x")), ROSTER, FakeEmbedClient(fail=error), cache=cache
    )
    assert report.status == "skipped"
    assert report.rows[0].reasons == [] and report.rows[0].similarity is None
    assert report.rows[1].reasons  # the roster number check needs no AI and still runs
    assert "Name check skipped" in caplog.text


def test_fail_safe_on_bad_embedding_response(cache) -> None:
    client = MagicMock()  # embed_content returns a MagicMock: no usable vectors
    report = nc.check_names(rows(("W005", "රොෂාන් කුමාර")), ROSTER, client, cache=cache)
    assert report.status == "skipped"
    assert report.rows[0].reasons == []


def test_apply_name_check_keeps_existing_flags(cache) -> None:
    raw = [
        CheckrollRow(worker_no="W005", name="රොෂාන් කුමාර", date="1", kg=16.0, confidence=0.95),
        CheckrollRow(worker_no="W001", name="Kamal Perera", date="1", kg=None, confidence=0.95),
        CheckrollRow(worker_no="W002", name="Nimal Silva", date="1", kg=20.0, confidence=0.95),
    ]
    resp = flag_extraction_rows(raw)
    assert resp.flagged_count == 1 and resp.name_check == "skipped"
    resp = nc.apply_name_check(resp, ROSTER, FakeEmbedClient(), cache=cache)
    assert resp.name_check == "done"
    assert resp.flagged_count == 2
    assert resp.rows[0].needs_review and "doesn't look like worker W005" in resp.rows[0].review_reasons[0]
    assert resp.rows[1].review_reasons == ["Worker marked present but plucked kg is missing or unreadable"]
    assert not resp.rows[2].needs_review

    none = nc.apply_name_check(flag_extraction_rows(raw), None, FakeEmbedClient())
    assert none.name_check == "skipped" and none.flagged_count == 1


def test_roster_for_crop(monkeypatch) -> None:
    monkeypatch.delenv("NAME_CHECK", raising=False)
    tea = nc.roster_for_crop("tea")
    cin = nc.roster_for_crop("cinnamon")
    assert tea["W001"] == "කුමාර බණ්ඩාර" and len(tea) == 12
    assert cin["C001"] == "ගුණපාල සිරිවර්ධන" and len(cin) == 6
    monkeypatch.setenv("NAME_CHECK", "off")
    assert nc.roster_for_crop("tea") is None


# --- API -------------------------------------------------------------------

PAGE = {
    "rows": [
        {"worker_no": "W001", "name": "Kamal Perera", "date": "2026-12-01", "kg": 18.5, "present": True, "confidence": 0.95},
        {"worker_no": "W005", "name": "රොෂාන් කුමාර", "date": "2026-12-01", "kg": 16.0, "present": True, "confidence": 0.95},
        {"worker_no": "W077", "name": "", "date": "2026-12-01", "kg": 12.0, "present": True, "confidence": 0.95},
    ]
}


def _post(client_mock, tmp_path, monkeypatch):
    monkeypatch.setattr(nc, "_default_cache", nc.EmbeddingCache(tmp_path / "emb.json"))
    app.dependency_overrides[get_vision_client] = lambda: client_mock
    app.dependency_overrides[get_name_roster] = lambda: ROSTER
    try:
        return TestClient(app).post(
            "/api/extract", files={"file": ("page.jpg", b"\xff\xd8\xff" + b"0" * 50, "image/jpeg")}
        )
    finally:
        app.dependency_overrides.clear()


def _vision_and_embed_client(fail: Exception | None = None):
    fake = FakeEmbedClient(fail=fail)
    mock = MagicMock()
    mock.models.generate_content.return_value = SimpleNamespace(text=json.dumps(PAGE))
    mock.models.embed_content.side_effect = fake.embed_content
    return mock, fake


def test_api_adds_name_reasons(tmp_path, monkeypatch) -> None:
    mock, fake = _vision_and_embed_client()
    res = _post(mock, tmp_path, monkeypatch)
    assert res.status_code == 200
    data = res.json()
    assert data["name_check"] == "done"
    assert len(fake.calls) == 1
    ok, bad, missing = data["rows"]
    assert ok["needs_review"] is False
    assert bad["needs_review"] is True and "doesn't look like worker W005" in bad["review_reasons"][0]
    assert missing["review_reasons"] == ["Worker number W077 not on the roster. Check the number."]
    assert data["flagged_count"] == 2


def test_api_still_succeeds_when_embedding_fails(tmp_path, monkeypatch) -> None:
    mock, _ = _vision_and_embed_client(fail=RuntimeError("429 RESOURCE_EXHAUSTED"))
    res = _post(mock, tmp_path, monkeypatch)
    assert res.status_code == 200
    data = res.json()
    assert data["name_check"] == "skipped"
    assert data["rows"][1]["needs_review"] is False
    assert data["flagged_count"] == 1  # only the roster-number check (no AI needed)


def test_eval_script_reprints_saved_numbers_offline(capsys) -> None:
    from eval import eval_name_check

    assert eval_name_check.main([]) == 0
    out = capsys.readouterr().out
    assert "threshold=0.79" in out and "misread" in out
    roster, misreads = eval_name_check.load_roster_and_misreads()
    assert len(roster) == 16 and len(misreads) == 8
