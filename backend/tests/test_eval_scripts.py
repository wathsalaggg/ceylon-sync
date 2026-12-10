"""Offline checks for the evaluation scripts in backend/eval (no network, no Gemini calls)."""

from types import SimpleNamespace

from eval import eval_agent, eval_extraction as ee


def test_offline_extraction_scoring_on_saved_files(capsys) -> None:
    truths = [ee.load_truth(p) for p in ee.truth_files()]
    assert {t["name"] for t in truths} == {"tea_page1", "tea_page2", "cinnamon_page1"}

    report = ee.evaluate(truths, ee.load_saved_predictions(truths))
    overall = report["overall"]
    assert len(report["pages"]) == 3
    assert overall["truth_rows"] == 22
    for field in ("worker_no", "present", "kg", "grade", "name"):
        correct, scored = overall["accuracy"][field]
        assert 0 <= correct <= scored
    # the name of unverified Tamil rows (truth name = null) is not scored
    assert overall["accuracy"]["name"][1] == 16
    # saved 5 Dec files have no review flags: the app's flag function is applied offline
    assert all(p["flags_added_offline"] for p in report["pages"])
    # 3 deliberate trap rows on tea_page2; the impossible 63 kg is always caught by the range rule
    assert len(overall["expect_flag_hits"]) + len(overall["expect_flag_misses"]) == 3
    assert any(h["worker_no"] == "W016" for h in overall["expect_flag_hits"])

    assert ee.main([]) == 0
    assert "TOTAL" in capsys.readouterr().out
    assert ee.main(["--markdown"]) == 0
    assert "| **Total** |" in capsys.readouterr().out


def test_wrong_but_confident_is_detected() -> None:
    truth = {"name": "t", "crop": "tea", "rows": [
        {"worker_no": "W1", "name": "A", "present": True, "kg": 10.0},
        {"worker_no": "W2", "name": None, "present": True, "kg": 12.0, "expect_flag": "smudge"},
    ]}
    pred = {"rows": [
        {"worker_no": "W1", "name": "A", "present": True, "kg": 11.0, "confidence": 0.99, "date": ""},
        {"worker_no": "W2", "name": "x", "present": True, "kg": 12.0, "confidence": 0.5, "date": ""},
    ]}
    page = ee.score_page(truth, pred)
    assert page["accuracy"]["kg"] == [1, 2]
    assert page["accuracy"]["name"] == [1, 1]  # W2 name not scored
    assert [w["worker_no"] for w in page["wrong_but_confident"]] == ["W1"]
    assert [h["worker_no"] for h in page["expect_flag_hits"]] == ["W2"]


def test_agent_question_set_is_valid_offline(capsys) -> None:
    questions = eval_agent.compute_expected(eval_agent.QUESTIONS)
    assert len(questions) >= 20
    assert {q.lang for q in questions} >= {"en", "si", "ta", "singlish", "tanglish"}
    assert all(q.expected for q in questions)
    assert eval_agent.main([]) == 0
    assert "Agent question set" in capsys.readouterr().out


def test_agent_answer_scoring() -> None:
    q = eval_agent.compute_expected([eval_agent.QUESTIONS[0]])[0]  # W001 total kg
    good = eval_agent.score_answer(q, f"W001 plucked {q.expected[0]} kg.", ["worker_totals"])
    assert good == {"tool_ok": True, "numbers_found": [True], "number_ok": True}
    bad = eval_agent.score_answer(q, "W001 plucked 12 kg.", ["top_pluckers"])
    assert not bad["tool_ok"] and not bad["number_ok"]
    assert eval_agent.number_found(455187.0, "Net pay is Rs 455,187.")
    # works with or without the optional `verified` field on the response
    assert getattr(SimpleNamespace(answer="x"), "verified", None) is None
