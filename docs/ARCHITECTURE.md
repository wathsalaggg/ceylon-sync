# Architecture

![Architecture diagram](architecture.png)

(The diagram's source is [`architecture.html`](architecture.html); open it in a browser and screenshot it to regenerate the PNG.)

## The one rule

**The AI reads and talks. Code does the maths. People confirm.**

Gemini turns handwriting into rows and numbers into speech. Every amount of money, every total and every forecast comes from deterministic code in `backend/app/core`, in integer cents, covered by pytest. Anything the AI is unsure about goes to a person before it can reach payroll.

## Flow

```mermaid
flowchart LR
    subgraph People
        K[Kangani / clerk]
        O[Estate owner]
        W[Worker]
    end

    subgraph Web["React web app (si / ta / en)"]
        S[Simple mode<br/>4 big buttons]
        F[Full mode<br/>Snap · Payroll · Cinnamon<br/>Business · Factory · Talk]
    end

    subgraph API["FastAPI back end"]
        EX["/api/extract"]
        FC["/api/factory/check"]
        PR["/api/payroll"]
        PA["/api/payslip/{n}/audio"]
        AV["/api/ask · /api/ask/voice · /ws/live"]
        BZ["/api/demo/* money · buyers<br/>harvest · forecast · insights"]
        SP["/api/speak (cached)"]
        G{{"Guards<br/>conf < 0.85 · corrections<br/>impossible kg · number checks"}}
        CORE[["app/core (no AI)<br/>wages · cinnamon · reconcile<br/>cashbook · analytics · forecast"]]
    end

    subgraph Google["Google AI: Gemini API or Vertex AI"]
        VIS[Gemini vision<br/>structured JSON]
        ADK[ADK agent<br/>10 tools]
        FL[Gemini flash<br/>transcribe · explain]
        TTS[Gemini TTS<br/>Sinhala · Tamil]
        LIVE[Gemini Live API]
    end

    K -- photo --> S & F
    O -- voice --> S & F
    S & F --> EX & FC & PR & AV & BZ & SP
    EX --> VIS --> G
    FC --> VIS
    G -- person confirms --> PR
    PR --> CORE
    FC --> CORE
    BZ --> CORE
    PA --> FL --> G
    PA --> TTS --> W
    AV --> ADK -- tool calls --> CORE
    AV --> FL
    AV --> LIVE
    SP --> TTS
```

## Main flows

### 1. Snap the book → payroll
1. The clerk photographs a checkroll page (Snap & Review, or "Photo of the book" in simple mode).
2. `POST /api/extract` sends it to **Gemini vision** with a strict JSON schema: worker number, name, present, kg, cinnamon grade, confidence, raw text, and `has_correction`.
3. `app/ai/extract.py` flags a row for review when:
   - confidence is below 0.85,
   - the number was crossed out, overwritten or smudged,
   - the worker is present but kg is missing,
   - kg is outside the crop's daily range (0–60 kg for tea),
   - a cinnamon row has no grade or an unknown one.
4. A person checks the flagged rows, then confirms.
5. `POST /api/payroll` runs the **wage engine** (`app/core/wages.py`, or `cinnamon.py` for cinnamon): day pay, over-kilo pay, allowances, advances, EPF 8% / 12%, ETF 3%, all in integer cents.

### 2. Spoken payslip
1. `/api/payslip/{worker_no}/audio` builds the payslip in code.
2. **Gemini flash** writes a short explanation in Tamil or Sinhala, using only those amounts.
3. `verify_explanation_amounts` checks every amount in the text against the payslip. If anything is missing or different, a fixed template is used instead.
4. **Gemini TTS** turns the text into audio (24 kHz WAV).

### 3. Talk to your estate
1. Push-to-talk: the browser records audio and sends it to `/api/ask/voice`.
2. Gemini transcribes it; the **ADK agent** answers using 10 tools that read the demo estate through `app/core`: worker totals, top pluckers, block yield, payroll summary, advances due, cinnamon summary, money flow, buyers, harvest by block, next-month forecast.
3. The answer is spoken with Gemini TTS, and the screen shows which tools were called.
4. `/ws/live` is a **Gemini Live API** proxy for real-time conversation, using the same instructions and tools. It is off unless `LIVE_ENABLED=true`.

### 4. Factory check
`/api/factory/check` reads the factory payment slip with Gemini vision. `app/core/reconcile.py` compares each day's estate kg with the factory's accepted kg (±0.5 kg allowed for moisture), and reports shortage days, missing kg and the money lost.

### 5. Business view and weekly insights
The cash book, money flow, buyers, harvest analytics and forecast (moving average plus simple seasonality, shown as a range) are pure code. For "3 things to know this week", code picks candidate facts with their exact numbers. Gemini only rewords them, and code rejects any text that contains a number not in the fact.

## Code map

| Folder | What's in it |
|---|---|
| `backend/app/core/` | `wages.py`, `cinnamon.py`, `reconcile.py`, `cashbook.py`, `money.py`, `analytics.py`, `forecast.py`, `buyers_report.py`, `crops.py`: no AI, integer cents |
| `backend/app/ai/` | `extract.py`, `factory_extract.py` (vision), `estate_agent.py` (ADK), `estate_tools.py` + `business_tools.py` (agent tools), `payslip_voice.py`, `voice_agent.py`, `weekly_insights.py`, `models.py` (model names), `client.py` |
| `backend/app/api/` | FastAPI routes (HTTP and the `/ws/live` WebSocket) |
| `backend/app/data/` | Fictional demo estate: workers, harvest history, cinnamon, buyers, expenses, factory slips |
| `backend/tests/` | 238 pytest tests; Gemini calls are mocked, so they run offline |
| `frontend/src/` | React 19 + Vite + TypeScript; `components/` (full mode), `components/seeya/` (simple mode), `i18n/locales/{si,ta,en}.json` |

## Security and configuration

- Gemini is reached through the **Gemini API with an AI Studio key** (the free tier, used for the demo) or **Vertex AI with Application Default Credentials**, chosen in `.env` (`backend/app/ai/client.py`). The key stays on the server: never in the code, the repo or the browser.
- Model names can be changed in `.env` (`GEMINI_VISION_MODEL`, `GEMINI_FAST_MODEL`, `GEMINI_TTS_MODEL`), because only some models have free quota.
- `.env` is git-ignored; `.env.example` lists the settings.
- CORS origins can be restricted with `CORS_ORIGINS`.
- Design decisions are recorded in [DECISIONS.md](DECISIONS.md).
