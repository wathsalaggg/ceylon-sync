"""Main FastAPI application entrypoint for Ceylon Sync."""

import os

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.ai.client import GeminiNotConfiguredError
from app.public_cap import PublicAICapMiddleware

from app.api.ask import router as ask_router
from app.api.ask_voice import router as ask_voice_router
from app.api.buyers import router as buyers_router
from app.api.crops import router as crops_router
from app.api.extract import router as extract_router
from app.api.factory import router as factory_router
from app.api.insights import router as insights_router
from app.api.live_ws import router as live_ws_router
from app.api.market import router as market_router
from app.api.money import router as money_router
from app.api.payroll import router as payroll_router
from app.api.payslip_audio import router as audio_router
from app.api.samples import router as samples_router
from app.api.speak import router as speak_router

app = FastAPI(
    title="Ceylon Sync API",
    description="Voice-first AI office for Sri Lankan tea and cinnamon growers",
    version="0.1.0",
)

# The frontend reaches /api through the Vite proxy (and a Firebase rewrite when deployed),
# so only local dev origins need CORS. Override with a comma-separated CORS_ORIGINS.
_DEFAULT_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173"
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", _DEFAULT_ORIGINS).split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Visitors of the public site share a free Gemini quota: cap their AI calls per day.
app.add_middleware(PublicAICapMiddleware)



@app.exception_handler(GeminiNotConfiguredError)
async def gemini_not_configured(_request: Request, exc: GeminiNotConfiguredError) -> JSONResponse:
    """AI features need Google Cloud set up; say so with a 503 instead of a bare 500."""
    return JSONResponse(status_code=503, content={"detail": "AI service is not configured on this server."})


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
app.include_router(samples_router)
app.include_router(market_router)


@app.get("/health")
def health_check() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok"}
