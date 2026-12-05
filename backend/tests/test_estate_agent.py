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
    assert "12 registered workers" in r1.answer

    r2 = ask_estate_agent("Which blocks?", client=mock_client, session_id=session_id)
    assert "Block A and Block B" in r2.answer
