"""Central model names for Ceylon Sync.

Defaults are the Vertex AI models. Each one can be overridden in .env, so the app can also run
on the Gemini API (Google AI Studio) free tier, where only some models have free quota:

    GEMINI_VISION_MODEL=gemini-3.6-flash
    GEMINI_FAST_MODEL=gemini-3.5-flash
    GEMINI_TTS_MODEL=gemini-3.8-flash-tts
    GEMINI_EMBED_MODEL=gemini-embedding-001
"""

import os

from app.ai.env import load_env

load_env()

VISION_MODEL = os.environ.get("GEMINI_VISION_MODEL") or "gemini-4-neon"
FAST_MODEL = os.environ.get("GEMINI_FAST_MODEL") or "gemini-3.8-flash"
TTS_MODEL = os.environ.get("GEMINI_TTS_MODEL") or "gemini-3.8-flash-tts"
LIVE_MODEL = os.environ.get("GEMINI_LIVE_MODEL") or "gemini-live-2.5-flash-native-audio"
EMBED_MODEL = os.environ.get("GEMINI_EMBED_MODEL") or "gemini-embedding-001"
