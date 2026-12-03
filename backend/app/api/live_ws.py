"""WebSocket endpoint proxying browser audio to Gemini Live API."""

import asyncio
import json
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from google.genai import types

from app.ai.client import get_client
from app.ai.estate_agent import ESTATE_TOOL_FUNCTIONS
from app.ai.models import LIVE_MODEL

router = APIRouter(tags=["live-ws"])


@router.websocket("/ws/live")
async def websocket_live_proxy(websocket: WebSocket) -> None:
    """Proxy audio and events between frontend browser and Gemini Live API."""
    await websocket.accept()

    try:
        client = get_client()
    except Exception as exc:
        await websocket.send_json(
            {
                "type": "error",
                "message": f"Failed to initialize Vertex AI client: {exc}",
                "fallback": "push-to-talk",
            }
        )
        await websocket.close()
        return

    config = types.LiveConnectConfig(
        response_modalities=["AUDIO"],
    )

    try:
        async with client.aio.live.connect(model=LIVE_MODEL, config=config) as session:
            await websocket.send_json({"type": "connected", "model": LIVE_MODEL})

            async def receive_from_browser():
                """Listen for incoming audio packets or control events from the browser."""
                try:
                    while True:
                        message = await websocket.receive()
                        if "bytes" in message and message["bytes"]:
                            await session.send(
                                input=types.LiveClientRealtimeInput(
                                    media_chunks=[
                                        types.Blob(
                                            data=message["bytes"],
                                            mime_type="audio/pcm;rate=16000",
                                        )
                                    ]
                                )
                            )
                        elif "text" in message and message["text"]:
                            data = json.loads(message["text"])
                            if data.get("type") == "text":
                                await session.send(input=data.get("text", ""), end_of_turn=True)
                except (WebSocketDisconnect, asyncio.CancelledError):
                    pass

            async def send_to_browser():
                """Stream responses from Gemini Live back to the browser."""
                try:
                    async for response in session.receive():
                        server_content = response.server_content
                        if server_content and server_content.model_turn:
                            for part in server_content.model_turn.parts:
                                if part.inline_data and part.inline_data.data:
                                    await websocket.send_bytes(part.inline_data.data)
                                if part.text:
                                    await websocket.send_json(
                                        {"type": "text", "text": part.text}
                                    )
                except (WebSocketDisconnect, asyncio.CancelledError):
                    pass

            browser_task = asyncio.create_task(receive_from_browser())
            gemini_task = asyncio.create_task(send_to_browser())

            done, pending = await asyncio.wait(
                [browser_task, gemini_task],
                return_when=asyncio.FIRST_COMPLETED,
            )
            for task in pending:
                task.cancel()

    except Exception as exc:
        try:
            await websocket.send_json(
                {
                    "type": "error",
                    "message": f"Gemini Live session error: {exc}",
                    "fallback": "push-to-talk",
                }
            )
            await websocket.close()
        except Exception:
            pass
