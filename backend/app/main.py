"""Main FastAPI application entrypoint for Ceylon Sync."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.ask import router as ask_router
from app.api.ask_voice import router as ask_voice_router
from app.api.buyers import router as buyers_router
from app.api.crops import router as crops_router
from app.api.extract import router as extract_router
from app.api.factory import router as factory_router
from app.api.insights import router as insights_router
from app.api.live_ws import router as live_ws_router
from app.api.money import router as money_router
from app.api.payroll import router as payroll_router
from app.api.payslip_audio import router as audio_router
from app.api.speak import router as speak_router

app = FastAPI(
    title="Ceylon Sync API",
    description="Voice-first AI office for Sri Lankan tea and cinnamon growers",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(extract_router)
app.include_router(payroll_router)
app.include_router(audio_router)
app.include_router(ask_router)
app.include_router(ask_voice_router)
app.include_router(live_ws_router)
app.include_router(factory_router)
app.include_router(crops_router)
app.include_router(buyers_router)
app.include_router(money_router)
app.include_router(insights_router)
app.include_router(speak_router)


@app.get("/health")
def health_check() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok"}
