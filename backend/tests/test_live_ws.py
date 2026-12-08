"""Tests for /ws/live WebSocket proxy endpoint (mocked Gemini Live)."""

import asyncio
from unittest.mock import AsyncMock, MagicMock
import pytest
from fastapi.testclient import TestClient
from google.genai import types

from app.api.live_ws import get_live_client
from app.main import app

client = TestClient(app)


def test_live_ws_disabled_by_default(monkeypatch: pytest.MonkeyPatch) -> None:
    """When LIVE_ENABLED is false (default), /ws/live should report fallback to push-to-talk."""
    monkeypatch.delenv("LIVE_ENABLED", raising=False)

    with client.websocket_connect("/ws/live") as ws:
        msg = ws.receive_json()
        assert msg["type"] == "error"
        assert "LIVE_ENABLED=false" in msg["message"]
        assert msg["fallback"] == "push-to-talk"


def test_live_ws_tool_call_execution(monkeypatch: pytest.MonkeyPatch) -> None:
    """When LIVE_ENABLED is true, tool_call from Gemini Live executes on server and replies with tool response."""
    monkeypatch.setenv("LIVE_ENABLED", "true")

    mock_client = MagicMock()
    mock_session = MagicMock()

    # Simulate server messages from Gemini Live:
    # 1. A tool call to top_pluckers(limit=2)
    # 2. Text response
    mock_tool_call = MagicMock()
    fc = MagicMock()
    fc.id = "call_abc123"
    fc.name = "top_pluckers"
    fc.args = {"limit": 2}
    mock_tool_call.function_calls = [fc]

    resp1 = MagicMock()
    resp1.tool_call = mock_tool_call
    resp1.server_content = None

    part_text = MagicMock()
    part_text.inline_data = None
    part_text.text = "Selvakumar is top plucker."
    model_turn = MagicMock()
    model_turn.parts = [part_text]
    server_content = MagicMock()
    server_content.model_turn = model_turn

    resp2 = MagicMock()
    resp2.tool_call = None
    resp2.server_content = server_content

    async def mock_receive():
        yield resp1
        yield resp2
        # Keep open briefly then finish
        await asyncio.sleep(0.01)

    mock_session.receive = mock_receive
    mock_session.send = AsyncMock()

    # Setup async context manager for client.aio.live.connect
    mock_live = MagicMock()
    mock_live.connect = MagicMock()
    mock_live.connect.return_value.__aenter__ = AsyncMock(return_value=mock_session)
    mock_live.connect.return_value.__aexit__ = AsyncMock(return_value=None)
    mock_client.aio.live = mock_live

    app.dependency_overrides[get_live_client] = lambda: mock_client

    try:
        with client.websocket_connect("/ws/live") as ws:
            # First message is connection confirmation
            connected = ws.receive_json()
            assert connected["type"] == "connected"

            # Second message is tool_call transparency forwarded to browser
            tool_msg = ws.receive_json()
            assert tool_msg["type"] == "tool_call"
            assert tool_msg["name"] == "top_pluckers"
            assert tool_msg["args"] == {"limit": 2}
            assert len(tool_msg["result"]) == 2

            # Third message is text response
            text_msg = ws.receive_json()
            assert text_msg["type"] == "text"
            assert "Selvakumar" in text_msg["text"]

            # Verify tool response was sent back to live session
            assert mock_session.send.call_count >= 1
            call_kwargs = mock_session.send.call_args.kwargs
            assert "input" in call_kwargs
            tool_resp = call_kwargs["input"]
            assert isinstance(tool_resp, types.LiveClientToolResponse)
            assert len(tool_resp.function_responses) == 1
            assert tool_resp.function_responses[0].name == "top_pluckers"
            assert tool_resp.function_responses[0].id == "call_abc123"
    finally:
        app.dependency_overrides.clear()


def _text_response(text: str) -> MagicMock:
    part = MagicMock()
    part.inline_data = None
    part.text = text
    resp = MagicMock()
    resp.tool_call = None
    resp.server_content.model_turn.parts = [part]
    return resp


def test_live_ws_keeps_listening_after_first_turn(monkeypatch: pytest.MonkeyPatch) -> None:
    """session.receive() ends after each model turn; the proxy must keep going for the next turn."""
    monkeypatch.setenv("LIVE_ENABLED", "true")
    turns = [[_text_response("first answer")], [_text_response("second answer")]]

    async def mock_receive():
        for resp in turns.pop(0) if turns else []:
            yield resp

    mock_session = MagicMock()
    mock_session.receive = mock_receive
    mock_session.send = AsyncMock()
    mock_client = MagicMock()
    mock_client.aio.live.connect.return_value.__aenter__ = AsyncMock(return_value=mock_session)
    mock_client.aio.live.connect.return_value.__aexit__ = AsyncMock(return_value=None)
    app.dependency_overrides[get_live_client] = lambda: mock_client
    try:
        with client.websocket_connect("/ws/live") as ws:
            assert ws.receive_json()["type"] == "connected"
            assert ws.receive_json()["text"] == "first answer"
            assert ws.receive_json()["text"] == "second answer"
    finally:
        app.dependency_overrides.clear()
