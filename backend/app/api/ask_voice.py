"""API endpoint for voice interaction with the estate agent."""

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.concurrency import run_in_threadpool

from app.ai.client import get_client
from app.ai.voice_agent import AskVoiceResponse, ask_estate_voice

router = APIRouter(prefix="/api", tags=["ask-voice"])

MAX_AUDIO_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB limit


def get_voice_agent_client():
    """Dependency provider for Gemini client."""
    return get_client()


@router.post(
    "/ask/voice",
    response_model=AskVoiceResponse,
    summary="Push-to-talk voice query: transcribes audio, queries estate agent, returns spoken answer",
)
async def ask_voice(
    file: UploadFile = File(..., description="Recorded spoken audio (WebM, WAV, OGG, MP4)"),
    lang: str | None = Query(None, description="Preferred response language ('si', 'ta', 'en')"),
    client=Depends(get_voice_agent_client),
) -> AskVoiceResponse:
    """Accepts spoken audio, transcribes it via FAST_MODEL, queries the estate agent,

    and returns transcription, answer text, tool audit, and base64 WAV audio.
    """
    try:
        content = await file.read(MAX_AUDIO_SIZE_BYTES + 1)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to read audio file: {exc}",
        ) from exc

    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded audio file is empty.",
        )

    if len(content) > MAX_AUDIO_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Audio file size exceeds 10 MB limit.",
        )

    mime_type = file.content_type or "audio/webm"
    if not mime_type.startswith("audio/") and not mime_type.startswith("video/webm"):
        mime_type = "audio/webm"

    try:
        return await run_in_threadpool(
            ask_estate_voice,
            audio_bytes=content,
            mime_type=mime_type,
            lang=lang,
            client=client,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Voice agent processing failed: {exc}",
        ) from exc
