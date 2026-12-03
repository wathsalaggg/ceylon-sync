# Ceylon Sync

**Voice-first AI estate office for Sri Lankan tea estates, built with Gemini.**
Photograph the paper checkroll book, run payroll, let every worker hear their payslip in Tamil or Sinhala, and ask your estate questions by voice.

> Status: **in development** for DevFest Sri Lanka 2026, AI Kasthiram (Track 4: Future of Work).
> Features below marked ⏳ are planned and not built yet.

## The problem

On small and medium tea estates, a kangani (field supervisor) writes each worker's daily attendance and plucked kilograms (දළු) by hand in a paper checkroll book. Then:

- A clerk spends days each month working out wages, advances and EPF/ETF with a calculator.
- Workers often can't read or check their payslips.
- Owners have no easy way to check that the tea factory paid for every kilogram delivered.

The 2026 multi-part estate wage and mandatory electronic ETF payments make mistakes more costly. Existing estate software expects people to type data in or buy new hardware. Ceylon Sync keeps the paper book people already use.

## What it does

| | Feature | Status |
|---|---|---|
| 📸 | **Snap the book.** Gemini vision reads a handwritten Sinhala/Tamil checkroll page into structured rows. Every cell has a confidence score, and unclear cells are highlighted for a person to confirm. | ⏳ |
| 🧮 | **Payroll.** A deterministic, unit-tested wage engine works out day rate, over-kilo pay, allowances, advances, EPF (8% / 12%) and ETF (3%) in integer cents. | ⏳ |
| 🔊 | **Spoken payslips.** Each worker hears their own pay explained in Tamil or Sinhala using Gemini text-to-speech. | ⏳ |
| 🗣️ | **Talk to your estate.** The owner asks in Sinhala, Tamil or Singlish ("who plucked the most this month?"). A Gemini Live API and ADK agent answers using backend tools, so the numbers come from data and not from the model. | ⏳ |
| 🏭 | **Factory check.** Photograph the factory payment slip, and Ceylon Sync flags kilograms that weren't paid for. | ⏳ |

## Responsible AI

- **The AI reads and talks; code does the maths.** Wages, EPF, ETF and totals come only from deterministic, tested code.
- **People confirm.** Low-confidence extractions (below 0.85) must be confirmed before they're saved.
- **Nothing irreversible without explicit confirmation**, and the app never handles passwords.
- **Privacy:** minimal worker data, consent screens in line with Sri Lanka's PDPA, and secrets kept out of the repo.
- **Fairness:** workers can hear and understand their own pay in their own language.

## Tech stack

| Part | Choice |
|---|---|
| AI | Gemini API (vision, structured output, TTS), Gemini Live API, Agent Development Kit (ADK) |
| Backend | Python 3.12, FastAPI, pydantic, pytest |
| Frontend | React, Vite, TypeScript, Tailwind CSS, i18next (සිංහල / தமிழ் / English), Noto Sans fonts |
| Data and hosting | Supabase (Postgres), Google Cloud Run, Firebase Hosting (planned) |

## Project layout (planned)

```
backend/    FastAPI app, wage engine (app/core), Gemini integrations (app/ai), scripts, tests
frontend/   React app with Sinhala, Tamil and English UI
docs/       Project brief and decision log
```

## Running it locally

### 1. Prerequisites & Google Cloud ADC Authentication
- Python 3.12+
- Node.js 20+ & npm
- Google Cloud CLI (`gcloud`) authenticated for Application Default Credentials (ADC):
  ```bash
  gcloud auth application-default login
  ```

### 2. Environment Configuration
Copy `.env.example` to `.env` in the repository root and set your project ID (never commit `.env`):
```bash
cp .env.example .env
```
Ensure `.env` contains:
```ini
GOOGLE_GENAI_USE_VERTEXAI=true
GOOGLE_CLOUD_PROJECT=your-gcp-project-id
GOOGLE_CLOUD_LOCATION=global
```

### 3. Backend Setup & Run
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Run test suite
pytest

# Start FastAPI server
uvicorn app.main:app --reload
```
The health check is accessible at `http://127.0.0.1:8000/health`.

### 4. Feasibility Extraction (Checkroll Vision)
Place checkroll photos in `backend/samples/` and run:
```bash
cd backend
source .venv/bin/activate
python scripts/feasibility_extract.py samples/checkroll1.jpg [samples/checkroll2.jpg ...]
```
The output JSON will be printed with summary statistics and saved as `<image>.extract.json`.

### 5. Frontend Setup & Run
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. The hello page supports dynamic switching between Sinhala (සිංහල), Tamil (தமிழ்), and English. Build for production with:
```bash
npm run build
```

## How it is built

- **AI tools used during development:** Google Antigravity, Gemini, Claude Code. The full list will be in the hackathon submission.
- **Code from before the event:** the wage and money logic will be ported from the author's earlier open-source project [agra-pwa](https://github.com/wathsalaggg/agra-pwa). Everything AI-related is built during the hackathon.

## Team

Team **Zen**: Wathsala Gamarachchi and Dilsara Gamarachchi.

## License

[MIT](LICENSE)
