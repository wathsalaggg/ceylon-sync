"""Tests for /api/ask endpoint and estate agent orchestration (mocked models)."""

from unittest.mock import MagicMock
import pytest
from fastapi.testclient import TestClient

from app.api.ask import get_agent_client
from app.main import app

client = TestClient(app)


def test_ask_empty_question_rejected() -> None:
    response = client.post("/api/ask", json={"question": "   "})
    assert response.status_code == 400
    assert "empty" in response.json()["detail"].lower()


def test_ask_direct_answer_no_tools() -> None:
    mock_client = MagicMock()
    mock_chat = MagicMock()
    mock_response = MagicMock()
    mock_response.text = "Hello! I am your estate office assistant."
    mock_chat.send_message.return_value = mock_response
    mock_chat.get_history.return_value = []
    mock_client.chats.create.return_value = mock_chat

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
    mock_client = MagicMock()
    mock_chat = MagicMock()

    # Create fake chat history with tool call and tool response
    part_call = MagicMock()
    part_call.function_call.name = "top_pluckers"
    part_call.function_call.args = {"limit": 3}
    part_call.function_response = None
    part_call.text = None

    part_resp = MagicMock()
    part_resp.function_call = None
    part_resp.function_response.name = "top_pluckers"
    part_resp.function_response.response = {
        "result": [
            {"rank": 1, "worker_no": "W007", "name": "Selvakumar", "total_kg": 653.4},
            {"rank": 2, "worker_no": "W004", "name": "Chamila", "total_kg": 628.9},
            {"rank": 3, "worker_no": "W001", "name": "Kumara", "total_kg": 580.1},
        ]
    }
    part_resp.text = None

    msg_call = MagicMock()
    msg_call.parts = [part_call]
    msg_resp = MagicMock()
    msg_resp.parts = [part_resp]

    mock_chat.get_history.return_value = [msg_call, msg_resp]

    final_resp = MagicMock()
    final_resp.text = "The top plucker is Selvakumar with 653.4 kg."
    mock_chat.send_message.return_value = final_resp

    mock_client.chats.create.return_value = mock_chat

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
        assert len(data["tool_calls"][0]["result"]) == 3
    finally:
        app.dependency_overrides.clear()


def test_ask_upstream_gemini_error() -> None:
    mock_client = MagicMock()
    mock_client.chats.create.side_effect = RuntimeError("Vertex AI rate limit")
    mock_client.models.generate_content.side_effect = RuntimeError("Vertex AI rate limit")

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
