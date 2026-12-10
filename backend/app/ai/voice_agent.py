"""Voice pipeline for 'Talk to your estate' (audio transcription -> agent -> TTS)."""

import base64
from typing import Any
from google.genai import types
from pydantic import BaseModel, Field

from app.ai.client import get_client
from app.ai.estate_agent import AskEstateResponse, ToolCallRecord, ask_estate_agent
from app.ai.models import FAST_MODEL
from app.ai.payslip_voice import generate_tts_wav


class AskVoiceResponse(BaseModel):
    """Result of spoken question containing transcript, agent answer, tool audit, and audio."""

    transcript: str = Field(description="Transcribed spoken question")
    answer: str = Field(description="Estate agent's grounded answer")
    tool_calls: list[ToolCallRecord] = Field(
        default_factory=list,
        description="List of tool executions used to derive the answer",
    )
    verified: bool = Field(
        default=True,
        description="True when every number in the answer was found in the tool results",
    )
    unverified_numbers: list[str] = Field(default_factory=list)
    unchecked_answer: str | None = Field(
        default=None, description="Debug only: unchecked draft. Never spoken."
    )
    audio_b64: str = Field(description="Base64 encoded 24kHz WAV speech audio of the answer")


def transcribe_audio_bytes(
    audio_bytes: bytes,
    mime_type: str = "audio/webm",
    client=None,
) -> str:
    """Transcribe spoken audio in Sinhala, Tamil, English, or Singlish into text using FAST_MODEL."""
    if not audio_bytes:
        raise ValueError("Audio bytes cannot be empty")

    if client is None:
        client = get_client()

    audio_part = types.Part.from_bytes(
        data=audio_bytes,
        mime_type=mime_type,
    )

    prompt = (
        "You are an accurate multilingual speech-to-text transcriber for a Sri Lankan tea or cinnamon estate. "
        "Transcribe the attached spoken audio into text. The speaker may speak in Sinhala (සිංහල), "
        "Tamil (தமிழ்), English, or Singlish/Tanglish. "
        "CRITICAL: Output ONLY the exact transcription text, without commentary, labels, or formatting."
    )

    response = client.models.generate_content(
        model=FAST_MODEL,
        contents=[audio_part, prompt],
    )

    return response.text.strip() if response.text else ""


def ask_estate_voice(
    audio_bytes: bytes,
    mime_type: str = "audio/webm",
    lang: str | None = None,
    client=None,
) -> AskVoiceResponse:
    """Full voice loop: transcribe audio -> query estate agent -> synthesize spoken audio."""
    if client is None:
        client = get_client()

    # 1. Transcribe spoken audio
    transcript = transcribe_audio_bytes(audio_bytes=audio_bytes, mime_type=mime_type, client=client)
    if not transcript:
        transcript = "Hello"

    # 2. Query estate agent with grounded tools
    agent_response: AskEstateResponse = ask_estate_agent(
        question=transcript,
        lang=lang,
        client=client,
    )

    # 3. Generate spoken audio of the answer. ask_estate_agent has already swapped an
    #    answer that failed the number check for the safe message, so that is what is spoken.
    wav_bytes = generate_tts_wav(agent_response.answer, client=client)
    audio_b64 = base64.b64encode(wav_bytes).decode("ascii")

    return AskVoiceResponse(
        transcript=transcript,
        answer=agent_response.answer,
        tool_calls=agent_response.tool_calls,
        verified=agent_response.verified,
        unverified_numbers=agent_response.unverified_numbers,
        unchecked_answer=agent_response.unchecked_answer,
        audio_b64=audio_b64,
    )
