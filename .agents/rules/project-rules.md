---
trigger: always_on
---

# PROJECT RULES — Ceylon Sync (always follow)

## GIT
- Commit after EVERY small, working change, even a single file or a one-line fix. Never batch many changes into one commit.
- Use Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`. Keep messages short and specific, e.g. `feat(backend): add /extract endpoint schema`.
- Run tests or a quick check before each commit. Never commit broken code.
- Push to `origin main` after every commit.
- NEVER commit `.env`, API keys, tokens, credentials, or real people's personal data. Check `git status` before each commit.

## SECURITY
- Read `GEMINI_API_KEY` only from environment (`.env` via `python-dotenv`). Never hardcode it, never print it, never send it to the browser.
- For browser-side Gemini Live access, use short-lived ephemeral tokens minted by the backend.

## CODE
- Money is always integer cents (Rs 1,750.00 = 175000). Never floats for money.
- The AI NEVER calculates wages, EPF, ETF or totals. Only deterministic code in `backend/app/core/` does math. AI only reads (vision), talks (voice) and writes wording.
- Wage rules (daily rate, kg norm, over-kilo rate, allowances) are per-estate settings, never hardcoded.
- Every AI extraction carries a confidence score; anything below `0.85` is flagged for human confirmation.
- All UI text goes through i18n (`si`, `ta`, `en`). No hardcoded UI strings.
- Write small, readable functions with type hints (Python) and strict TypeScript.

## WORKFLOW
- Always propose a short plan first and wait for my approval before big changes.
- After finishing, summarise what changed and list the commits made.
- If something is unclear or risky, ask instead of guessing.
