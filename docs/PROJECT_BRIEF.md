# Ceylon Sync — Project Brief

## Overview
**Ceylon Sync** is a voice-first AI estate office for small and medium Sri Lankan tea estates, built with Gemini for **DevFest Sri Lanka 2026 — AI Kasthiram (Track 4: Future of Work)**.

- **Team:** Team Zen — Wathsala Gamarachchi & Dilsara Gamarachchi
- **License:** MIT
- **Repository:** `https://github.com/wathsalaggg/ceylon-sync`

## Problem Statement
On small and medium Sri Lankan tea estates, a *kangani* (field supervisor) records daily worker attendance and plucked green-leaf kilograms (දළු) by hand in a paper checkroll book:
- Clerks spend days each month manually computing multi-part wages, cash advances, and statutory EPF/ETF with a calculator.
- Estate workers frequently cannot read or independently verify their printed payslips.
- Estate owners lack a fast way to reconcile total plucked weight against tea factory payment slips.
- 2026 multi-part estate wage structures and mandatory electronic ETF filing raise the cost of calculation mistakes.
- Existing estate software requires manual re-typing or expensive field hardware. **Ceylon Sync** keeps the existing paper checkroll workflow and adds an AI-powered office layer on top.

## Core Features
1. **Snap the book (Checkroll Vision Extraction):** Photograph a handwritten Sinhala, Tamil, or English checkroll page. Gemini vision extracts structured rows (`worker_no`, `name`, `date`, `kg`, `present`, `confidence`, `raw_text`). Any cell with `confidence < 0.85` is flagged for mandatory human confirmation before saving.
2. **Deterministic Payroll Engine:** Unit-tested deterministic code in `backend/app/core/` calculates daily rates, kg norms, over-kilo incentives, allowances, advances, EPF (8% employee / 12% employer), and ETF (3%) using integer cents only. Wage rules are configured per estate, never hardcoded.
3. **Spoken Payslips:** Workers hear their payslip breakdown explained in Tamil or Sinhala using Gemini text-to-speech.
4. **Talk to Your Estate:** Owners ask operational questions by voice in Sinhala, Tamil, or Singlish (e.g., *"who plucked the most this month?"*). A Gemini Live API + Google ADK agent answers by calling backend data tools—never hallucinating financial numbers.
5. **Factory Payment Check:** Photograph a tea factory payment slip to reconcile delivered kilograms and flag unpaid discrepancies.

## Architecture & Tech Stack
- **AI Layer:** Gemini API (`google-genai` for vision, structured JSON output, and TTS), Gemini Live API (ephemeral tokens minted by backend), Google Agent Development Kit (`google-adk`).
- **Backend (`backend/`):** Python (>=3.12), FastAPI, Pydantic v2, Uvicorn, pytest, httpx.
  - `backend/app/core/` — Deterministic payroll & money logic (integer cents).
  - `backend/app/ai/` — Gemini vision, voice/TTS, Live ephemeral tokens, ADK agent tools.
  - `backend/app/api/` — HTTP and WebSocket routes.
  - `backend/scripts/` — Standalone feasibility and utility scripts.
- **Frontend (`frontend/`):** React, Vite, strict TypeScript, Tailwind CSS, `i18next` / `react-i18next` (`si`, `ta`, `en`), Noto Sans / Noto Sans Sinhala / Noto Sans Tamil.
- **Data & Hosting (planned):** Supabase (Postgres), Google Cloud Run, Firebase Hosting.

## Non-Negotiable Engineering & Responsible AI Guardrails
- **AI reads and talks; code does the math:** AI models never compute wages, EPF, ETF, or financial totals.
- **Integer cents only:** Store and calculate all currency as integers (e.g., Rs 1,750.00 = `175000`). Never use floating-point numbers for money.
- **Human-in-the-loop confirmation:** Extractions with `confidence < 0.85` are flagged and require explicit human review; no irreversible action happens without confirmation.
- **Per-estate configuration:** Daily rates, kg norms, over-kilo rates, and allowances live in per-estate settings, never hardcoded constants.
- **Multilingual-first UI:** All user-facing strings go through `i18next` (`si`, `ta`, `en`); zero hardcoded UI text.
- **Security & Privacy:** `GEMINI_API_KEY` is loaded strictly from `.env` on the backend—never committed, printed, or sent to the browser. Browser Gemini Live sessions use short-lived backend-minted ephemeral tokens. Worker data is minimized with consent flows aligned with Sri Lanka's PDPA.

## Hackathon Disclosure
- **Pre-existing code:** Core wage and money math will be ported from the author's earlier open-source project `agra-pwa` (`https://github.com/wathsalaggg/agra-pwa`).
- **New hackathon work:** All Gemini vision, structured extraction, TTS, Gemini Live API, ADK tooling, backend API, and multilingual UI are built during the hackathon.
