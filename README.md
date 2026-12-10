# Ceylon Sync

**A voice-first AI estate office for small Sri Lankan tea and cinnamon growers, built with Gemini.**
Photograph the handwritten checkroll book, run payroll in seconds, let every worker hear their own payslip in Tamil or Sinhala, and ask your estate questions out loud.

> DevFest Sri Lanka 2026 · AI Kasthiram · Track 4: Future of Work · Team Zen
>
> 🌐 **Live demo:** https://ceylon-sync.pages.dev (front end on Cloudflare Pages, back end on Render; AI calls from public visitors are capped per day to protect the free Gemini quota. The free Render server sleeps when idle, so the first request can take up to a minute.)
>
> 🎬 **Demo video:** _link to be added_ · 🏗️ [Architecture](docs/ARCHITECTURE.md) · 🛡️ [Responsible AI](docs/RESPONSIBLE_AI.md) · 📊 [Evaluation](docs/EVALUATION.md)

![Ceylon Sync home](docs/screenshots/home.jpg)

## The problem

On small and medium tea estates and cinnamon lands, a kangani (field supervisor) writes each worker's attendance and kilograms (tea leaf, දළු, or cinnamon quills by grade) by hand in a paper checkroll book. Then:

- A clerk spends days each month working out wages, over-kilo pay, advances, EPF and ETF with a calculator.
- Many workers can't read their payslip, so they can't check it.
- Owners have no quick way to see whether the tea factory paid for every kilogram that left the estate.

The 2026 multi-part estate wage and electronic ETF payments make mistakes more costly. Existing estate software expects someone to type everything in, or to buy new hardware. **Ceylon Sync keeps the paper book people already use** and adds an AI office on top of it.

## What it does

| | Feature | Status |
|---|---|---|
| 📸 | **Snap the book.** Gemini reads a handwritten Sinhala or Tamil checkroll page into rows (worker, present, kg, cinnamon grade). Each row gets a confidence score. Rows with low confidence, crossed-out numbers or impossible values are highlighted, and a person must confirm them before payroll. | ✅ Built (3 real test pages: 22/22 kg and attendance values right, 3/3 trap rows flagged, see [Evaluation](docs/EVALUATION.md)) |
| 🧮 | **Payroll in integer cents.** A deterministic wage engine (no AI) works out day pay, over-kilo pay, allowances, advances, EPF 8% / 12% and ETF 3%. | ✅ Built and unit-tested |
| 🔊 | **Spoken payslips.** Each worker hears their own pay explained in Tamil or Sinhala (Gemini text-to-speech). The spoken text is checked against the computed amounts; if it doesn't match, a fixed template is used instead. | ✅ Built |
| 🗣️ | **Talk to your estate.** The owner asks by voice in Sinhala, Tamil, Singlish or English ("who plucked the most this month?"). An ADK agent answers by calling 10 data tools, so the numbers come from code, not from the model. Every number in the answer is checked against the tool results; if one isn't there, a safe message is used instead. The app shows the tools used and whether the answer was checked. | ✅ Built (push-to-talk). A Gemini Live API real-time path is built but off by default. |
| 🏭 | **Factory check.** Photograph the factory payment slip. Ceylon Sync compares what the estate delivered with what the factory accepted and shows the unpaid kilograms and the money lost. Hard-to-read slip rows are flagged, and the loss is marked provisional until a person checks them. | ✅ Built |
| 🌿 | **Tea and cinnamon.** Cinnamon peelers are paid by grade (Alba, C5, H1, M5…); the cinnamon engine and screens handle grades and unpriced grades. | ✅ Built |
| 💰 | **Business view.** Cash book, "money in → money out → left over", buyers and overdue payments, harvest by block and worker, and a next-month forecast shown as a range. | ✅ Built (fictional demo data) |
| 💡 | **3 things to know this week.** Gemini writes three short insights, but only from numbers the tools returned. Code checks every number in the text. | ✅ Built |
| 🔤 | **Name check.** Gemini embeddings compare each name read from the page with the worker roster, across Sinhala, Tamil and English spellings. A different worker under the same number is flagged. Small one-letter misreads usually aren't caught (1 of 8 in our test, see [Evaluation](docs/EVALUATION.md)). Turn off with `NAME_CHECK=off`. | ✅ Built |
| 📈 | **Tea auction prices.** Gemini with Google Search grounding finds the latest Colombo Tea Auction averages by elevation, always with source links, labelled "information only, not used in payroll". | ✅ Built (needs a paid Gemini key: Search grounding isn't in the free tier) |
| 👵 | **Simple mode for elders.** The default: four big photo buttons, a language chosen once on the first screen, and every screen can be read aloud. | ✅ Built |
| ⏱️ | **Time saved and audit trail.** After a page is confirmed, the app shows the real time from photo to payroll, how many rows a person checked or changed, a comparison with your own by-hand timing, and a CSV audit trail (AI value, confidence, flag reasons, confirmed value). | ✅ Built |
| 📱 | Offline PWA, consent and settings screens, cloud deployment | ⏳ Next (see [What's next](#whats-next)) |

### Screenshots

| Snap & Review | Payroll |
|---|---|
| ![Snap and review](docs/screenshots/snap.jpg) | ![Payroll](docs/screenshots/payroll.jpg) |
| **Factory Check** | **Talk to your estate** |
| ![Factory check](docs/screenshots/factory.jpg) | ![Talk to estate](docs/screenshots/talk.jpg) |
| **Business** | **Cinnamon** |
| ![Business](docs/screenshots/business.jpg) | ![Cinnamon](docs/screenshots/cinnamon.jpg) |

<p align="center"><img src="docs/screenshots/simple-home.jpg" alt="Simple mode on a phone" width="300"></p>

## How Google AI is used

| Google AI product | What it does in Ceylon Sync |
|---|---|
| **Gemini API** (Google AI Studio, or Vertex AI), vision + structured output (free: `gemini-3-flash-preview`; `gemini-4-neon` on Vertex AI) | Reads handwritten checkroll pages and factory slips into a strict JSON schema, with a confidence and a "has correction" mark for each row |
| **Agent Development Kit (ADK)** | The "Talk to your estate" agent. It has 10 tools (worker totals, top pluckers, block yield, payroll, advances, cinnamon, money flow, buyers, harvest, forecast) and is told never to invent a number |
| **Gemini** (free: `gemini-3.5-flash-lite`; `gemini-3.8-flash` on Vertex AI) | Transcribes spoken questions, writes payslip explanations and weekly insights from computed facts |
| **Gemini text-to-speech** (`gemini-3.8-flash-tts`) | Speaks payslips, answers and UI text in Sinhala and Tamil |
| **Gemma** (`gemma-4-31b-it`) | Backup model: when a Gemini model is out of quota or busy, photo reading and wording fall back to Gemma automatically (`backend/app/ai/fallback.py`). Tested live on the Tamil page: 8/8 values right, slower (67 s) |
| **Gemini embeddings** (`gemini-embedding-001`) | Name check: compares names read from the page with the worker roster across scripts (`backend/app/ai/name_check.py`) |
| **Google Search grounding** (Gemini API tool) | Tea auction prices with source links (`backend/app/ai/market_prices.py`); needs a paid key |
| **Google AI Studio** | The Gemini API key and free tier the demo runs on come from AI Studio |
| **Gemini Live API** (`gemini-live-2.5-flash-native-audio`) | Real-time voice over a WebSocket proxy (`/ws/live`), off by default (`LIVE_ENABLED=false`) |

All model names live in [`backend/app/ai/models.py`](backend/app/ai/models.py) and can be changed in `.env`. The demo runs on the **Gemini API free tier** with an AI Studio key; Vertex AI is supported for production.

## Architecture

![Architecture](docs/architecture.png)

**The AI reads and talks; code does the maths; people confirm.** More detail in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Responsible AI (short version)

- **No AI maths.** Wages, EPF, ETF, totals and forecasts come only from tested code in `backend/app/core`, in integer cents.
- **People confirm.** Confidence below 0.85, crossed-out numbers, missing kg for a present worker and impossible weights are all flagged for a person.
- **Numbers in AI text are checked.** Spoken payslips and weekly insights may only use numbers the code produced.
- **Privacy.** Demo data is fictional; the API key stays on the server; no secrets in the browser or the repo. On the free tier Google may use requests to improve its products, so a real estate should use a paid key or Vertex AI.

Full write-up, including known limitations: [docs/RESPONSIBLE_AI.md](docs/RESPONSIBLE_AI.md).

## Tech stack

| Part | Choice |
|---|---|
| AI | Gemini API / Vertex AI (vision, structured output, TTS), Agent Development Kit, Gemini Live API |
| Back end | Python 3.12, FastAPI, pydantic v2, pytest (238 tests) |
| Front end | React 19, Vite, TypeScript (strict), Tailwind CSS v4, i18next (සිංහල / தமிழ் / English), Plus Jakarta Sans + Noto Sans Sinhala / Tamil |
| Data | Fictional demo estate (tea and cinnamon) in JSON |

## Project layout

```
backend/
  app/core/   deterministic engine: wages, cinnamon, factory reconcile, cash book, analytics, forecast (no AI)
  app/ai/     Gemini vision, ADK agent and tools, payslip voice, weekly insights, model names
  app/api/    FastAPI routes (HTTP + WebSocket)
  app/data/   fictional demo estate data
  samples/    handwritten test pages with ground truth
  tests/      pytest suite
frontend/     React app (simple mode + full mode), si / ta / en
docs/         architecture, responsible AI, evaluation, decisions, demo script
```

## Running it locally

### 1. Prerequisites
- [uv](https://docs.astral.sh/uv/) (it installs Python 3.12+ if needed), Node.js 20+
- A free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey). No billing needed.
- (Optional) Vertex AI instead: a Google Cloud project with billing on, and `gcloud auth application-default login`.

### 2. Configuration
```bash
cp .env.example .env     # never commit .env
```
Set your key. Free models have a small daily quota (about 20 requests per model), so if one returns 429, switch to another Flash model in `.env`:
```ini
GOOGLE_GENAI_USE_VERTEXAI=false
GEMINI_API_KEY=your-ai-studio-key
GEMINI_VISION_MODEL=gemini-3-flash-preview
GEMINI_FAST_MODEL=gemini-3.5-flash-lite
GEMINI_TTS_MODEL=gemini-3.8-flash-tts
```
For Vertex AI instead, set `GOOGLE_GENAI_USE_VERTEXAI=true` and `GOOGLE_CLOUD_PROJECT`, and remove the `GEMINI_*_MODEL` lines. `LIVE_ENABLED=true` turns on the Gemini Live API WebSocket.

### 3. Back end
```bash
cd backend
uv sync                     # creates backend/.venv from pyproject.toml + uv.lock
uv run pytest               # no network needed
uv run uvicorn app.main:app --reload
```
Health check: http://127.0.0.1:8000/health · API docs: http://127.0.0.1:8000/docs

### 4. Front end
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 and choose a language. The app opens in **simple mode**; press **Full mode** to see every screen. Payroll, Cinnamon, Business and Factory Check have "Load demo" buttons, so you can look around without a key. Reading photos, voice and the agent need the Gemini key.

### 5. Try the checkroll reader on the sample pages
```bash
cd backend
uv run python scripts/feasibility_extract.py samples/tea_page1.jpg samples/tea_page2.jpg samples/cinnamon_page1.jpg
```
Each result is saved as `<image>.extract.json` next to the photo, and can be compared with `<name>.truth.json`.

## Live deployment

- **Front end:** Cloudflare Pages project `ceylon-sync`, built from this repo (`frontend/`, `npm run build` → `dist`). Publish the latest `main` with `scripts/deploy.sh` (uses a Pages deploy hook kept in `.env`).
- **`/api`:** a Pages Function (`frontend/functions/api/[[path]].js`) forwards requests to the back end at `BACKEND_URL`.
- **Back end:** Render free web service `ceylon-sync-api` (https://ceylon-sync-api.onrender.com), defined in `render.yaml`. The Gemini key is set in Render's dashboard, never in the repo. `scripts/serve-public.sh` (local back end + Cloudflare tunnel) is the fallback.
- **Quota guard:** visitors coming through Cloudflare get a daily cap on AI calls (`PUBLIC_AI_DAILY_CAP`, default 60, and `PUBLIC_AI_PER_IP_CAP`, default 15). Local use isn't capped (`backend/app/public_cap.py`).

## What's next

- Test with real kangani handwriting on several estates, and have Tamil and Sinhala readers check every name and spoken payslip.
- Offline phone app (PWA) that queues photos when there's no signal.
- Consent screen, per-estate settings, and keeping the page photo with the audit trail.
- Deploy on Cloud Run + Firebase Hosting, and send payslips as SMS or WhatsApp voice notes.
- More crops (rubber, coconut) and export to EPF/ETF filing formats.

## How it was built

- **AI tools used while building:** Google Antigravity, Gemini CLI, Gemini on Vertex AI, Claude Code. They helped write code, tests and docs; the team wrote the wage rules spec, reviewed the changes and tested the app.
- All code in this repository was written during the hackathon. The wage engine was written from a written spec of the wage rules (see [docs/DECISIONS.md](docs/DECISIONS.md)).
- Photos: [Unsplash](https://unsplash.com/license), credited in [`frontend/public/photos/CREDITS.md`](frontend/public/photos/CREDITS.md).

## Team

Team **Zen**: Wathsala Gamarachchi, Dilsara Gamarachchi and Kasun Vithanage.

## License

[MIT](LICENSE)
