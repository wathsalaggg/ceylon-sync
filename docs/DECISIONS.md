# Architectural Decision Log — Ceylon Sync

## ADR-001: Integer Cents for All Monetary Values
- **Decision:** Represent all Sri Lankan Rupee amounts as integer cents (e.g., Rs 1,750.00 → `175000`). Never use `float` for money.
- **Rationale:** Eliminates IEEE-754 rounding drift in payroll, EPF (8% / 12%), ETF (3%), and multi-part wage totals.

## ADR-002: Strict Separation Between AI and Financial Math
- **Decision:** AI models only read (vision OCR), talk (voice/TTS), and phrase responses. Every calculation of wages, over-kilo pay, deductions, EPF, ETF, and totals lives exclusively in deterministic, unit-tested code under `backend/app/core/`.
- **Rationale:** Guarantees auditable, reproducible payroll numbers and prevents LLM arithmetic hallucinations.

## ADR-003: Confidence Threshold (`< 0.85`) for Human Confirmation
- **Decision:** Every extracted checkroll row/cell carries a `confidence` score in `[0.0, 1.0]`. Any extraction below `0.85` (or with missing/suspicious values) is explicitly flagged for human review before persisting.
- **Rationale:** Handwritten checkrolls in Sinhala, Tamil, and English vary widely in legibility; enforcing human-in-the-loop review protects worker pay accuracy.

## ADR-004: Per-Estate Wage Configuration
- **Decision:** Store daily rates, plucked-kg norms, over-kilo rates, and allowances as per-estate configuration rather than hardcoded constants.
- **Rationale:** Sri Lankan tea estate wage terms vary by estate category, collective agreements, and statutory updates.

## ADR-005: Application Stack (`FastAPI` + `google-genai` + `google-adk` / `Vite` + `React` + `TypeScript`)
- **Decision:**
  - Backend: Python (`>=3.12`), FastAPI, Pydantic v2, `google-genai`, `google-adk`, `pytest`.
  - Frontend: Vite, React, strict TypeScript, Tailwind CSS, `i18next` (`si`, `ta`, `en`), and bundled Noto Sans / Sinhala / Tamil fonts via `@fontsource`.
- **Rationale:** Fast iteration with strong schema validation (Pydantic + strict TS), first-class Gemini SDK & ADK support, and reliable offline-capable script rendering for Sinhala and Tamil.

## ADR-006: Browser Security via Backend Ephemeral Tokens
- **Decision:** Keep `GEMINI_API_KEY` exclusively in backend environment variables (`.env` via `python-dotenv`, never exposed to the browser or committed to git). Mint short-lived ephemeral tokens on the backend for browser-side Gemini Live API sessions.
- **Rationale:** Prevents credential leakage while enabling low-latency real-time voice interaction.

## ADR-007: Wage Engine Written From Spec During the Hackathon
- **Decision:** Wage engine written during the hackathon from a written spec; wage rules are per-estate config. Write the deterministic wage and money engine from scratch during the hackathon from a written spec of the wage rules (day rate, kg norm, over-kilo rate, allowances, EPF 8%/12%, ETF 3%). No code is reused from other repositories.
- **Rationale:** Keeps the whole codebase hackathon-original, and wage rules stay per-estate configuration rather than hardcoded logic.

## ADR-008: Gemini Access via Vertex AI and Application Default Credentials (ADC)
- **Decision:** Access Gemini models exclusively through Vertex AI (`vertexai=True` in `google-genai`) using Google Cloud Application Default Credentials (`gcloud auth application-default login`). No API keys are stored in code or repository configurations. Centralize all model identifiers in `backend/app/ai/models.py`.
- **Rationale:** Ensures enterprise-grade security, leverages existing Google Cloud project quotas and event access without leaking API keys, and prevents stale model deprecation by maintaining a single source of truth for model identifiers.
