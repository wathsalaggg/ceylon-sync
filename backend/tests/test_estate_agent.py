"""Tests for /api/ask endpoint and estate agent orchestration via Google ADK Runner (mocked models)."""

from unittest.mock import AsyncMock, MagicMock
import pytest
from fastapi.testclient import TestClient
from google.genai import types

from app.ai.estate_agent import ask_estate_agent
from app.api.ask import get_agent_client
from app.main import app

client = TestClient(app)


def make_mock_adk_client(responses: list[types.GenerateContentResponse]) -> MagicMock:
    """Create a mock genai.Client with aio.models.generate_content returning prescribed responses."""
    mock_client = MagicMock()
    mock_client.vertexai = False
    mock_client.aio = MagicMock()
    mock_client.aio.models = MagicMock()
    mock_client.aio.models.generate_content = AsyncMock(side_effect=responses)
    return mock_client


def test_ask_empty_question_rejected() -> None:
    response = client.post("/api/ask", json={"question": "   "})
    assert response.status_code == 400
    assert "empty" in response.json()["detail"].lower()


def test_ask_direct_answer_no_tools() -> None:
    resp = types.GenerateContentResponse(
        candidates=[
            types.Candidate(
                content=types.Content(
                    role="model",
                    parts=[types.Part.from_text(text="Hello! I am your estate office assistant.")],
                ),
                finish_reason=types.FinishReason.STOP,
            )
        ]
    )
    mock_client = make_mock_adk_client([resp])
    app.dependency_overrides[get_agent_client] = lambda: mock_client

    try:
        response = client.post(
            "/api/ask",
            json={"question": "Hello who are you?", "lang": "en"},
        )
        assert response.status_code == 200
        data = response.json()
        assert "Hello" in data["answer"]
        assert len(data["tool_calls"]) == 0
    finally:
        app.dependency_overrides.clear()


def test_ask_tool_calling_top_pluckers() -> None:
    # Turn 1: model returns function call to top_pluckers
    part_call = types.Part.from_function_call(name="top_pluckers", args={"limit": 3})
    call_resp = types.GenerateContentResponse(
        candidates=[
            types.Candidate(
                content=types.Content(
                    role="model",
                    parts=[part_call],
                ),
                finish_reason=types.FinishReason.STOP,
            )
        ]
    )

    # Turn 2: model produces final answer using ADK tool execution result
    part_text = types.Part.from_text(text="The top plucker is Selvakumar with 653.4 kg.")
    final_resp = types.GenerateContentResponse(
        candidates=[
            types.Candidate(
                content=types.Content(
                    role="model",
                    parts=[part_text],
                ),
                finish_reason=types.FinishReason.STOP,
            )
        ]
    )

    mock_client = make_mock_adk_client([call_resp, final_resp])
    app.dependency_overrides[get_agent_client] = lambda: mock_client

    try:
        response = client.post(
            "/api/ask",
            json={"question": "Who plucked the most leaf this month?", "lang": "en"},
        )
        assert response.status_code == 200
        data = response.json()
        assert "Selvakumar" in data["answer"]
        assert len(data["tool_calls"]) == 1
        assert data["tool_calls"][0]["name"] == "top_pluckers"
        assert data["tool_calls"][0]["args"] == {"limit": 3}
        # Real estate_tools.top_pluckers executed and returned top 3 pluckers
        assert len(data["tool_calls"][0]["result"]) == 3
        assert data["tool_calls"][0]["result"][0]["worker_no"] == "W007"
        assert data["verified"] is True
        assert data["unverified_numbers"] == []
    finally:
        app.dependency_overrides.clear()


def test_ask_upstream_gemini_error() -> None:
    mock_client = MagicMock()
    mock_client.vertexai = False
    mock_client.aio = MagicMock()
    mock_client.aio.models = MagicMock()
    mock_client.aio.models.generate_content = AsyncMock(side_effect=RuntimeError("Vertex AI rate limit"))

    app.dependency_overrides[get_agent_client] = lambda: mock_client

    try:
        response = client.post(
            "/api/ask",
            json={"question": "How much total leaf was plucked?"},
        )
        assert response.status_code == 502
        assert "estate agent request failed" in response.json()["detail"].lower()
    finally:
        app.dependency_overrides.clear()


def test_ask_estate_agent_multi_turn_session() -> None:
    resp1 = types.GenerateContentResponse(
        candidates=[
            types.Candidate(
                content=types.Content(
                    role="model",
                    parts=[types.Part.from_text(text="Ceylon Sync Demo Estate has 12 registered workers.")],
                ),
                finish_reason=types.FinishReason.STOP,
            )
        ]
    )
    resp2 = types.GenerateContentResponse(
        candidates=[
            types.Candidate(
                content=types.Content(
                    role="model",
                    parts=[types.Part.from_text(text="Block A and Block B are active.")],
                ),
                finish_reason=types.FinishReason.STOP,
            )
        ]
    )

    mock_client = make_mock_adk_client([resp1, resp2])

    # Execute two turns with the same session_id
    session_id = "test_session_123"
    r1 = ask_estate_agent("How many workers?", client=mock_client, session_id=session_id)
    # No tool was called, so "12" cannot be checked: safe message instead, draft kept for debugging.
    assert r1.verified is False
    assert r1.unverified_numbers == ["12"]
    assert "12 registered workers" in (r1.unchecked_answer or "")
    assert "12" not in r1.answer

    r2 = ask_estate_agent("Which blocks?", client=mock_client, session_id=session_id)
    assert "Block A and Block B" in r2.answer
    assert r2.verified is True


def _turn(part: types.Part) -> types.GenerateContentResponse:
    return types.GenerateContentResponse(
        candidates=[
            types.Candidate(
                content=types.Content(role="model", parts=[part]),
                finish_reason=types.FinishReason.STOP,
            )
        ]
    )


@pytest.mark.parametrize("lang, marker", [("en", "could not check"), ("ta", "சரிபார்க்க"), ("si", "පරීක්ෂා")])
def test_ask_invented_number_replaced_with_safe_message(lang: str, marker: str) -> None:
    mock_client = make_mock_adk_client(
        [
            _turn(types.Part.from_function_call(name="payroll_summary", args={})),
            _turn(types.Part.from_text(text="Gross pay is Rs 455,187.00 and net pay is Rs 999,999.00.")),
        ]
    )
    app.dependency_overrides[get_agent_client] = lambda: mock_client
    try:
        response = client.post("/api/ask", json={"question": "What is the payroll?", "lang": lang})
        assert response.status_code == 200
        data = response.json()
        assert data["verified"] is False
        assert data["unverified_numbers"] == ["999,999.00"]
        assert marker in data["answer"]
        assert "999" not in data["answer"]
        assert "455,187.00" in data["unchecked_answer"]
        assert data["tool_calls"][0]["name"] == "payroll_summary"
    finally:
        app.dependency_overrides.clear()


def test_ask_cents_amount_spoken_in_rupees_is_verified() -> None:
    mock_client = make_mock_adk_client(
        [
            _turn(types.Part.from_function_call(name="advances_due", args={})),
            _turn(types.Part.from_text(text="W007 owes Rs 6,000 in advances.")),
        ]
    )
    app.dependency_overrides[get_agent_client] = lambda: mock_client
    try:
        data = client.post("/api/ask", json={"question": "Who owes advances?"}).json()
        assert data["verified"] is True
        assert data["answer"] == "W007 owes Rs 6,000 in advances."
        assert data["unchecked_answer"] is None
    finally:
        app.dependency_overrides.clear()


def test_chat_fallback_records_afc_tool_calls_and_verifies() -> None:
    """If the ADK runner fails, the chat fallback still reports tool calls, so numbers can be checked."""
    from app.ai.estate_agent import _tool_records_from_afc_history
    from app.ai.estate_tools import top_pluckers

    history = [
        types.Content(role="user", parts=[types.Part.from_text(text="top?")]),
        types.Content(role="model", parts=[types.Part.from_function_call(name="top_pluckers", args={"limit": 1})]),
        types.Content(
            role="user",
            parts=[types.Part.from_function_response(name="top_pluckers", response={"result": top_pluckers(1)})],
        ),
    ]
    records = _tool_records_from_afc_history(history)
    assert [r.name for r in records] == ["top_pluckers"]
    assert records[0].args == {"limit": 1}
    assert _tool_records_from_afc_history(MagicMock()) == []

    mock_client = MagicMock()
    mock_client.vertexai = False
    mock_client.aio.models.generate_content = AsyncMock(side_effect=RuntimeError("503 UNAVAILABLE"))
    chat_resp = MagicMock()
    chat_resp.text = "W007 plucked 653.4 kg."
    chat_resp.automatic_function_calling_history = history
    mock_client.chats.create.return_value.send_message.return_value = chat_resp

    r = ask_estate_agent("Who is the top plucker?", lang="en", client=mock_client)
    assert r.verified is True
    assert r.answer == "W007 plucked 653.4 kg."
    assert r.tool_calls[0].name == "top_pluckers"


def test_chat_fallback_reads_tool_calls_from_chat_history() -> None:
    from app.ai.estate_tools import advances_due

    history = [
        types.Content(role="model", parts=[types.Part.from_function_call(name="advances_due", args={})]),
        types.Content(
            role="user",
            parts=[types.Part.from_function_response(name="advances_due", response={"result": advances_due()})],
        ),
    ]
    mock_client = MagicMock()
    mock_client.vertexai = False
    mock_client.aio.models.generate_content = AsyncMock(side_effect=RuntimeError("503 UNAVAILABLE"))
    chat = mock_client.chats.create.return_value
    chat_resp = MagicMock()
    chat_resp.text = "W007 owes Rs 6,000.00."
    chat_resp.automatic_function_calling_history = None
    chat.send_message.return_value = chat_resp
    chat.get_history.return_value = history

    r = ask_estate_agent("Who owes advances?", lang="en", client=mock_client)
    assert r.verified is True
    assert [tc.name for tc in r.tool_calls] == ["advances_due"]


def test_real_client_is_replaced_by_a_fresh_one_per_question() -> None:
    """ADK runs every question in a new event loop, so a shared client must not be reused."""
    from unittest.mock import patch as _patch

    from google import genai as _genai

    from app.ai import estate_agent as ea

    shared = _genai.Client(api_key="test-key-not-real", vertexai=False)
    fresh = object()
    seen = []

    def fake_construct(model, client):
        seen.append(client)
        raise RuntimeError("stop after model construction")

    with _patch.object(ea, "build_client", return_value=fresh), _patch.object(
        ea.Gemini, "model_construct", side_effect=fake_construct
    ):
        try:
            ea.ask_estate_agent("Who plucked the most?", client=shared)
        except RuntimeError:
            pass
    assert seen and seen[0] is fresh
