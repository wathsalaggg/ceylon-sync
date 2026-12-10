"""Spoken payslip audio endpoint."""

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, Field

from app.ai.client import get_client
from app.ai.payslip_voice import get_or_generate_spoken_payslip
from app.core.demo_rules import DEMO_WAGE_RULES
from app.core.wages import Payslip, compute_payslip
from app.data.loader import load_demo_estate

router = APIRouter(prefix="/api", tags=["payslip-audio"])


def get_voice_client():
    """Dependency provider for Gemini client."""
    return get_client()


@router.post(
    "/payslip/{worker_no}/audio",
    summary="Generate or retrieve spoken audio payslip in Tamil or Sinhala",
    responses={
        200: {
            "content": {"audio/wav": {}},
            "description": "24kHz 16-bit mono WAV spoken payslip audio",
        }
    },
)
@router.get(
    "/payslip/{worker_no}/audio",
    summary="Retrieve spoken audio payslip in Tamil or Sinhala (GET for media players)",
    responses={
        200: {
            "content": {"audio/wav": {}},
            "description": "24kHz 16-bit mono WAV spoken payslip audio",
        }
    },
)
def get_worker_payslip_audio(
    worker_no: str,
    lang: str = Query("ta", pattern="^(ta|si)$", description="Language code: 'ta' or 'si'"),
    client=Depends(get_voice_client),
) -> Response:
    """Generate or retrieve cached spoken payslip audio for an estate worker."""
    estate_data = load_demo_estate()
    worker = next((w for w in estate_data.workers if w.worker_no.lower() == worker_no.lower()), None)

    if not worker:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Worker with ID '{worker_no}' not found in estate records.",
        )

    payslip = compute_payslip(
        daily_entries=worker.entries,
        rules=DEMO_WAGE_RULES,
        advances_cents=worker.advances_cents,
        worker_no=worker.worker_no,
        worker_name=worker.name,
    )

    try:
        wav_bytes = get_or_generate_spoken_payslip(
            payslip=payslip,
            lang=lang,
            client=client,
            use_cache=True,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Audio generation failed: {exc}",
        ) from exc

    return Response(
        content=wav_bytes,
        media_type="audio/wav",
        headers={
            "Content-Disposition": f'inline; filename="payslip_{worker_no}_{lang}.wav"',
        },
    )


class SpeakPayslipRequest(BaseModel):
    """A payslip already computed by the wage engine (POST /api/payroll), to be read aloud."""

    payslip: Payslip = Field(description="The payslip exactly as shown on screen")
    lang: Literal["ta", "si"] = Field(default="ta", description="Language code: 'ta' or 'si'")


@router.post(
    "/payslip/audio",
    summary="Speak the payslip that is on screen (photo-based or demo) in Tamil or Sinhala",
    responses={200: {"content": {"audio/wav": {}}, "description": "24kHz 16-bit mono WAV"}},
)
def speak_payslip(payload: SpeakPayslipRequest, client=Depends(get_voice_client)) -> Response:
    """Read aloud the payslip the worker is looking at, so the voice and the screen always match.

    The amounts come from the wage engine; Gemini only words them, and the wording is checked
    against these amounts (with a fixed template as fallback) before it is spoken.
    """
    payslip = payload.payslip
    try:
        wav_bytes = get_or_generate_spoken_payslip(
            payslip=payslip, lang=payload.lang, client=client, use_cache=True
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Audio generation failed: {exc}",
        ) from exc

    worker_no = payslip.worker_no or "worker"
    return Response(
        content=wav_bytes,
        media_type="audio/wav",
        headers={"Content-Disposition": f'inline; filename="payslip_{worker_no}_{payload.lang}.wav"'},
    )
