"""Read any short UI text aloud with Gemini TTS, cached on disk by text hash.

Used by "Seeya mode" so elderly users can listen to every screen. Each unique
(language, text) pair is generated once and then served from backend/.cache/speak/.
"""

import hashlib
from pathlib import Path
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, StringConstraints

from app.ai.client import get_client
from app.ai.payslip_voice import generate_tts_wav

router = APIRouter(prefix="/api", tags=["speak"])

CACHE_DIR = Path(__file__).resolve().parents[2] / ".cache" / "speak"
MAX_CHARS = 400


class SpeakRequest(BaseModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=MAX_CHARS)]
    lang: Literal["si", "ta", "en"] = "si"


def get_tts_client():
    return get_client()


def cache_path(text: str, lang: str, cache_dir: Path = CACHE_DIR) -> Path:
    digest = hashlib.sha256(f"{lang}\n{text.strip()}".encode("utf-8")).hexdigest()[:32]
    return cache_dir / f"{lang}-{digest}.wav"


@router.post("/speak", summary="Speak a short text in si/ta/en (cached Gemini TTS)")
def speak(request: SpeakRequest, client=Depends(get_tts_client)) -> Response:
    path = cache_path(request.text, request.lang, CACHE_DIR)
    if path.is_file():
        audio = path.read_bytes()
    else:
        try:
            audio = generate_tts_wav(request.text.strip(), client=client)
        except Exception as exc:
            raise HTTPException(status.HTTP_502_BAD_GATEWAY, detail=f"Text-to-speech failed: {exc}") from exc
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(audio)
    return Response(content=audio, media_type="audio/wav", headers={"Cache-Control": "public, max-age=86400"})
