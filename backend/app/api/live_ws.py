"""WebSocket endpoint proxying browser audio to Gemini Live API."""

import asyncio
import json
import os
from fastapi import APIRouter, Depends, WebSocket, WebSocketDisconnect
from google.genai import types

from app.ai.client import get_client
from app.ai.estate_agent import AGENT_INSTRUCTION, ESTATE_TOOL_FUNCTIONS, TOOL_REGISTRY
from app.ai.models import LIVE_MODEL

router = APIRouter(tags=["live-ws"])


def is_live_enabled() -> bool:
    """Return whether Gemini Live API WebSocket proxy is enabled."""
    return os.environ.get("LIVE_ENABLED", "false").lower() in ("true", "1", "yes")


def get_live_client():
    """Dependency provider for Gemini client."""
    return get_client()


@router.websocket("/ws/live")
async def websocket_live_proxy(
    websocket: WebSocket,
    client=Depends(get_live_client),
) -> None:
    """Proxy audio and events between frontend browser and Gemini Live API."""
    await websocket.accept()

    if not is_live_enabled():
        await websocket.send_json(
            {
                "type": "error",
                "message": "Gemini Live API is currently disabled (LIVE_ENABLED=false). Push-to-talk is the active demo path.",
                "fallback": "push-to-talk",
            }
        )
        await websocket.close()
        return

    config = types.LiveConnectConfig(
        response_modalities=["AUDIO"],
        system_instruction=types.Content(
            parts=[types.Part.from_text(text=AGENT_INSTRUCTION)]
        ),
        tools=ESTATE_TOOL_FUNCTIONS,
    )

    try:
        async with client.aio.live.connect(model=LIVE_MODEL, config=config) as session:
            await websocket.send_json({"type": "connected", "model": LIVE_MODEL})

            async def receive_from_browser():
                """Listen for incoming audio packets or control events from the browser."""
                try:
                    while True:
                        message = await websocket.receive()
                        if message.get("type") == "websocket.disconnect":
                            break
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
                            try:
                                data = json.loads(message["text"])
                            except json.JSONDecodeError:
                                continue
                            if isinstance(data, dict) and data.get("type") == "text":
                                await session.send(input=data.get("text", ""), end_of_turn=True)
                except (WebSocketDisconnect, asyncio.CancelledError):
                    pass

            async def send_to_browser():
                """Stream responses and tool calls from Gemini Live back to the browser."""
                try:
                    # session.receive() stops at the end of each model turn, so keep
                    # listening until a turn brings no messages (the session closed).
                    while True:
                        got_message = False
                        async for response in session.receive():
                            got_message = True
                            # Handle tool calls from Gemini Live
                            tool_call = getattr(response, "tool_call", None)
                            if tool_call and getattr(tool_call, "function_calls", None):
                                function_responses = []
                                for fc in tool_call.function_calls:
                                    fn = TOOL_REGISTRY.get(fc.name)
                                    args = (
                                        fc.args
                                        if isinstance(fc.args, dict)
                                        else dict(fc.args or {})
                                    )
                                    if fn is not None:
                                        try:
                                            result = fn(**args)
                                        except Exception as err:
                                            result = {"error": str(err)}
                                    else:
                                        result = {"error": f"Unknown tool: {fc.name}"}

                                    # Forward tool execution transparency to browser
                                    await websocket.send_json(
                                        {
                                            "type": "tool_call",
                                            "name": fc.name,
                                            "args": args,
                                            "result": result,
                                        }
                                    )

                                    function_responses.append(
                                        types.FunctionResponse(
                                            id=fc.id,
                                            name=fc.name,
                                            response={"result": result},
                                        )
                                    )

                                # Send tool responses back to Gemini Live
                                await session.send(
                                    input=types.LiveClientToolResponse(
                                        function_responses=function_responses
                                    )
                                )

                            # Handle audio and text server content
                            server_content = getattr(response, "server_content", None)
                            if server_content and getattr(server_content, "model_turn", None):
                                for part in server_content.model_turn.parts:
                                    if part.inline_data and part.inline_data.data:
                                        await websocket.send_bytes(part.inline_data.data)
                                    if part.text:
                                        await websocket.send_json(
                                            {"type": "text", "text": part.text}
                                        )
                        if not got_message:
                            break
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
            # Collect results so a failed or cancelled task never leaves an unretrieved exception.
            await asyncio.gather(*done, *pending, return_exceptions=True)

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
