# Ceylon Sync — Unattended Overnight Development Log

Started: Friday, December 4, 2026

---

## Task A: Wage Engine (Deterministic, No AI)
- **Status:** Completed
- **What was done:**
  - Implemented `backend/app/core/money.py` providing integer-cents money arithmetic and formatting:
    - `from_rupees_str`: parses currency strings (e.g. "Rs 1,750.00", "1750", "2,500.50", Sinhala/Tamil rupee prefixes) into integer cents using Decimal quantization.
    - `to_display`: formats integer cents to standard rupee display strings ("Rs 1,750.00", "-Rs 50.00").
    - `percent_of`: exact statutory percentages with round-half-up, strictly avoiding floating-point math.
  - Implemented `backend/app/core/wages.py`:
    - `WageRules` Pydantic model with per-estate configurable daily rate, plucking norm, over-kilo rate, attendance allowance, and EPF/ETF percentages.
    - `DailyEntry` model for daily attendance and plucked leaf weights.
    - `compute_payslip`: calculates basic pay, over-kilo incentives, attendance allowances, gross earnings, statutory EPF (8% employee, 12% employer on basic pay), ETF (3%), advance deduction (with non-negative net safeguard and carried-forward tracking), and plain-English breakdown explanations.
  - Configured `backend/app/core/demo_rules.py` with `DEMO_WAGE_RULES` marked `# DEMO VALUES - configure per estate`.
  - Added comprehensive test suites `backend/tests/test_money.py` and `backend/tests/test_wages.py` covering rounding, zero days, absent days, null kg, exact norms, over-kilo tiers, and advance deficits.
  - Updated `docs/DECISIONS.md` recording ADR-007.
- **Commits:**
  - `82bb881 feat(backend): add integer-cents money helper functions and tests`
  - `f134ff5 feat(backend): implement deterministic wage calculation engine and demo rules`
  - `be12a7b docs: record wage engine ADR-007 and update night log for Task A`
- **Open issues / Notes:** None. 22 unit tests passing cleanly.

---

## Task B: Extraction API
- **Status:** Completed
- **What was done:**
  - Moved checkroll extraction logic and models (`CheckrollRow`, `CheckrollExtraction`, `process_image_bytes`, `process_image`) into `backend/app/ai/extract.py`.
  - Refactored `backend/scripts/feasibility_extract.py` to import from `app.ai.extract`, maintaining full backward compatibility with the CLI tool.
  - Implemented human-in-the-loop flagging logic in `compute_needs_review` and `flag_extraction_rows`:
    - Flags rows where `confidence < 0.85`.
    - Flags rows where plucked `kg` is outside 0.0 to 60.0 kg.
    - Flags rows where worker is marked present but `kg` is null or missing.
  - Implemented `POST /api/extract` multipart file upload endpoint in `backend/app/api/extract.py`:
    - Validates image types (JPEG, PNG, WEBP, HEIC) rejecting invalid formats with 400.
    - Validates file size rejecting empty files (400) and files exceeding 10 MB (413).
    - Integrated with Gemini Vision through dependency injection (`get_vision_client`) for testability.
  - Added comprehensive test suite `backend/tests/test_extract_api.py` with mocked Gemini responses covering all review flags, validation errors, and upstream error handling.
- **Commits:**
  - `97625cb refactor(backend): move checkroll extraction logic to app.ai.extract`
  - `9ff0c99 feat(backend): add POST /api/extract endpoint with review flagging and file validation`
- **Open issues / Notes:** None. All 27 tests passing.

---

## Task C: Payroll API & Demo Estate Data
- **Status:** Completed
- **What was done:**
  - Created `backend/app/data/demo_estate.json` with 12 clearly fictional workers (Sinhala and Tamil names) covering 31 days in March 2026, daily attendance, green leaf kilograms, and cash advance amounts.
  - Implemented `backend/app/data/loader.py` with `WorkerDemoData` and `DemoEstateData` Pydantic models, `load_demo_estate()`, and `compute_demo_payroll()`.
  - Added unit test suite `backend/tests/test_demo_estate.py` verifying fictional Sinhala and Tamil worker names and monthly payroll computation.
  - Implemented `backend/app/api/payroll.py` providing:
    - `POST /api/payroll`: accepts confirmed checkroll rows, optional wage rules, and advances, grouping by worker and returning calculated payslips and estate-wide summary metrics.
    - `GET /api/demo/payroll`: serves precomputed demo estate payroll for the 12 fictional workers.
  - Added test suite `backend/tests/test_payroll_api.py` testing demo payroll, multi-worker confirmed payroll calculation, and empty payload rejection.
- **Commits:**
  - `bcb89bf feat(backend): add fictional 12-worker demo estate dataset and loader`
  - `35cadf4 feat(backend): add /api/payroll and /api/demo/payroll endpoints`
  - `b213a6c docs: update night log for Task C completion`
  - `7337cbc chore: add .cache/ and backend/.cache/ to .gitignore`
- **Open issues / Notes:** None. All 32 tests passing.

---

## Task D: Spoken Payslip
- **Status:** Completed
- **What was done:**
  - Implemented `backend/app/ai/payslip_voice.py`:
    - `FAST_MODEL` generates warm, respectful explanations in Sinhala or Tamil strictly from computed payslip numbers without calculating or altering figures.
    - `verify_explanation_amounts`: verifies every computed financial figure (basic wage, gross, EPF, advance, net, over-kilo pay, allowances) is present in the generated speech text; falls back to deterministic multilingual templates if any number is omitted or mismatched.
    - `ensure_wav`: encapsulates raw 16-bit mono PCM into standard 24kHz RIFF/WAV format.
    - `get_or_generate_spoken_payslip`: generates speech via `TTS_MODEL` and caches WAV audio on disk in `backend/.cache/`.
  - Implemented `POST /api/payslip/{worker_no}/audio?lang=ta|si` (and GET for HTML5 player compatibility) in `backend/app/api/payslip_audio.py`.
  - Added test suite `backend/tests/test_payslip_voice.py` mocking both Gemini models, verifying amount validation, deterministic fallback, WAV header creation, caching, and error handling.
  - Performed 1 live test call against Vertex AI models, successfully generating and caching a real 2.2MB spoken payslip in `backend/.cache/`.
- **Commits:**
  - `1166c35 feat(backend): implement spoken payslip generation and audio API endpoint`
  - `32434d8 docs: update night log for Task D completion`
- **Open issues / Notes:** None. All 38 backend tests passing.

---

## Task E: Frontend: Review & Payroll Screens
- **Status:** Completed
- **What was done:**
  - Configured Vite reverse proxy in `frontend/vite.config.ts` mapping `/api` -> `http://localhost:8000`.
  - Added comprehensive i18n support in `frontend/src/i18n/locales/en.json`, `si.json`, and `ta.json` with zero hardcoded UI strings across all screens.
  - Implemented `Navigation` component with three primary views (`Home`, `Snap & Review`, `Payroll`) and live multilingual language switching between Sinhala, Tamil, and English.
  - Built `SnapReview` screen:
    - Checkroll photo upload and sample data loader.
    - Editable checkroll table for worker ID, name, date, attendance, and plucked leaf kilograms.
    - Yellow highlighted cells for rows requiring human review (`needs_review`) with rich tooltips detailing audit reasons (confidence < 0.85, null leaf while present, or out-of-range kg).
    - "Confirm All & Send to Payroll" action strictly disabled until every flagged cell is reviewed and confirmed.
    - Posts confirmed rows to `/api/payroll` and transitions directly to the computed payroll view.
  - Built `PayrollView` screen:
    - Summary cards showing aggregate metrics: total workers, days worked, plucked leaf (kg), gross earnings, EPF employee (8%), advances, and net payable.
    - Detailed payslip table with money amounts formatted from integer cents using `formatRupees`.
    - "Play Payslip" button with Tamil/Sinhala language toggle invoking the backend TTS audio endpoint (`POST /api/payslip/{worker_no}/audio`).
    - Itemized breakdown modal displaying line-by-line wage calculations.
    - "Load Demo Estate Payroll" button calling `GET /api/demo/payroll`.
  - Verified with `npm run lint` (0 errors) and `npm run build` (successful production bundle).
- **Commits:**
  - `6344d48 feat(frontend): add vite proxy, types, money formatting, and multilingual locales`
  - `fadb211 feat(frontend): implement Snap & Review and Payroll screens with audio playback`
- **Open issues / Notes:** None. Frontend builds and lints cleanly.

---

## Task F: Estate Analysis Tool Functions
- **Status:** Completed
- **What was done:**
  - Implemented pure analytical functions in `backend/app/ai/estate_tools.py` over estate dataset:
    - `worker_totals`: returns attendance, plucked kilograms, average daily yield, and advances for any worker ID (case-insensitive).
    - `top_pluckers`: ranks workers descending by total plucked green leaf weight.
    - `block_yield`: aggregates estate-wide harvest statistics, plucker participation, daily harvest distribution, and best harvest day.
    - `payroll_summary`: computes estate-wide financial metrics (basic pay, over-kilo pay, attendance allowances, gross earnings, EPF 8%/12%, ETF 3%, advances, net payable) in integer cents with formatted rupee strings.
    - `advances_due`: lists workers with active cash advances ordered from highest to lowest.
  - Added comprehensive test suite `backend/tests/test_estate_tools.py` covering all 5 analytical functions.
- **Commits:**
  - `8484870 feat(backend): implement estate analytical tools for ADK agent integration`
- **Open issues / Notes:** None. All 45 backend tests passing.

---

## Task G: 'Ask your estate' Agent
- **Status:** Completed
- **What was done:**
  - Implemented `backend/app/ai/estate_agent.py` configuring a Google ADK Agent (`google-adk`) using `FAST_MODEL` via Vertex AI, with `estate_tools` (`worker_totals`, `top_pluckers`, `block_yield`, `payroll_summary`, `advances_due`) registered as function calling tools.
  - Enforced strict prompt instructions: answers provided in user's language (Sinhala, Tamil, English, Singlish/Tanglish); all numbers must originate from tool results; models are prohibited from inventing financial or yield figures.
  - Implemented `POST /api/ask {question, lang?}` in `backend/app/api/ask.py`, returning `{answer, tool_calls:[{name,args,result}]}` for complete audit transparency in the UI.
  - Added comprehensive test suite `backend/tests/test_estate_agent.py` mocking Gemini chat sessions, tool invocations, direct answers, validation errors, and upstream errors.
  - Executed 3 live smoke questions against Vertex AI models and logged grounded responses:
    1. **Sinhala:** "මේ මාසයේ වැඩිපුරම තේ දළු නෙළුවේ කවුද?"
       - Tool called: `top_pluckers`
       - Answer: Identified செல்வகுமார் ராமசாமி (W007) with 653.4 kg (26 days, 25.13 kg/day average), followed by චමිල ජයවර්ධන (W004) with 628.9 kg.
    2. **Tamil:** "இந்த மாதம் அதிக முன்பணம் பெற்ற தொழிலாளி யார்?"
       - Tool called: `advances_due`
       - Answer: Identified செல்வகுமார் ராமசாமி (W007) with advance of Rs 6,000.00.
    3. **Singlish:** "Me mase estate eke total gross earnings and net payable kiyada?"
       - Tool called: `payroll_summary`
       - Answer: Returned Total Gross Earnings Rs 490,962.00 and Total Net Payable Rs 425,762.00.
- **Commits:**
  - `f96ca3b feat(backend): implement ADK estate agent and /api/ask endpoint with tool transparency`
  - `dca510e docs: update night log with Task G smoke test results`
- **Open issues / Notes:** None. 49 backend unit tests passing. Real calls budget used so far: ~4 calls.

---

## Task H: Voice for 'Talk to your estate'
- **Status:** Completed (H1 push-to-talk completed; H2 live model discovery & WebSocket proxy established)
- **What was done:**
  - **H1 (Push-to-Talk Pipeline):**
    - Implemented `backend/app/ai/voice_agent.py`:
      - `transcribe_audio_bytes`: multilingual audio transcription using `FAST_MODEL` (supports Sinhala, Tamil, English, and Singlish).
      - `ask_estate_voice`: transcribes audio -> invokes `ask_estate_agent` with grounded tools -> synthesizes spoken WAV response via `generate_tts_wav` -> returns `{transcript, answer, tool_calls, audio_b64}`.
    - Implemented `POST /api/ask/voice` endpoint in `backend/app/api/ask_voice.py` with 10MB size limits and audio validation.
    - Added unit test suite `backend/tests/test_ask_voice.py` mocking transcription, chat agent, and TTS generation.
  - **H2 (Gemini Live Exploration):**
    - Inspected available Vertex AI models with `client.models.list()`; identified `publishers/google/models/gemini-live-2.5-flash-native-audio` and added `LIVE_MODEL` to `backend/app/ai/models.py`.
    - Implemented `/ws/live` WebSocket endpoint in `backend/app/api/live_ws.py` using `client.aio.live.connect` with fallback reporting.
  - **Frontend "Talk" Screen:**
    - Built `TalkView` in `frontend/src/components/TalkView.tsx` with prominent push-to-talk microphone button (`MediaRecorder` browser API).
    - Alternative text query input and quick clickable operational questions.
    - Live audio playback of synthesized answer with replay controls.
    - Ground-truth transparency audit cards showing every tool executed with arguments and raw outputs ("Numbers came from:").
    - Full multilingual i18n support across all labels, placeholders, tooltips, and feedback messages.
- **Commits:**
  - `01f9334 feat(backend): implement voice agent, /api/ask/voice endpoint, and /ws/live proxy`
  - `63d8122 feat(frontend): implement Talk screen with push-to-talk mic, live audio playback, and tool transparency`
- **Open issues / Notes:** None. 52 backend unit tests pass; frontend lints and builds with 0 errors.

---

## Overnight Development Summary

### 1. Tasks Completed
- **Task A: Wage Engine (Deterministic, No AI)**
  - Built from scratch in `backend/app/core/money.py`, `wages.py`, `demo_rules.py`.
  - Integer cents only, Decimal ROUND_HALF_UP, non-negative net with carried-forward advances.
  - Unit tested edge cases: rounding, zero days, absent days, null kg, exact norms, over-kilo, advance deficits.
  - Recorded ADR-007 in `docs/DECISIONS.md`.
- **Task B: Extraction API**
  - Moved checkroll extraction into `backend/app/ai/extract.py`.
  - Maintained full CLI backward compatibility in `backend/scripts/feasibility_extract.py`.
  - Implemented human-in-the-loop review flagging (<0.85 confidence, kg outside 0–60, null kg while present).
  - Implemented `POST /api/extract` multipart endpoint with 10MB size limit and file type validation.
  - Mocked test suite covering all review flagging rules.
- **Task C: Payroll API & Demo Estate Data**
  - Created `backend/app/data/demo_estate.json` with 12 fictional Sinhala & Tamil workers and 1 month of daily checkroll records.
  - Built Pydantic dataset loader `backend/app/data/loader.py`.
  - Implemented `POST /api/payroll` and `GET /api/demo/payroll`.
  - Unit tests verifying fictional names, payroll calculations, and validation.
- **Task D: Spoken Payslip**
  - Implemented `backend/app/ai/payslip_voice.py` using `FAST_MODEL` for natural Sinhala and Tamil phrasing from computed numbers only.
  - Strict verification of financial amount strings with automatic deterministic template fallback.
  - Converted speech to standard 24kHz 16-bit mono WAV and cached in `backend/.cache/` (.gitignored).
  - Implemented `POST /api/payslip/{worker_no}/audio?lang=ta|si`.
  - Mocked tests for text verification, header creation, and caching. Performed 1 real Vertex AI live call generating a verified 2.2MB audio sample.
- **Task E: Frontend Review & Payroll Screens**
  - Configured Vite reverse proxy `/api` -> `http://localhost:8000`.
  - Fully internationalized UI (`si`, `ta`, `en`) with zero hardcoded strings.
  - Navigation bar with live multilingual switcher.
  - Snap & Review screen with checkroll photo upload, sample data loader, editable table, yellow highlighted cells with tooltips, and gated "Confirm All" button.
  - Payroll screen with summary cards, table with integer-cents formatted currency, "Play Payslip" button with Tamil/Sinhala audio playback, and itemized breakdown modal.
  - Passed `npm run lint` (0 errors) and `npm run build`.
- **Task F: Estate Analytical Tools**
  - Pure functions in `backend/app/ai/estate_tools.py` (`worker_totals`, `top_pluckers`, `block_yield`, `payroll_summary`, `advances_due`) ready for Google ADK agent integration.
  - Full unit test coverage in `backend/tests/test_estate_tools.py`.

### 2. Complete Commit List Tonight
1. `8484870` - feat(backend): implement estate analytical tools for ADK agent integration
2. `d5e50fb` - docs: update night log for Task E completion
3. `fadb211` - feat(frontend): implement Snap & Review and Payroll screens with audio playback
4. `6344d48` - feat(frontend): add vite proxy, types, money formatting, and multilingual locales
5. `32434d8` - docs: update night log for Task D completion
6. `1166c35` - feat(backend): implement spoken payslip generation and audio API endpoint
7. `7337cbc` - chore: add .cache/ and backend/.cache/ to .gitignore
8. `b213a6c` - docs: update night log for Task C completion
9. `35cadf4` - feat(backend): add /api/payroll and /api/demo/payroll endpoints
10. `bcb89bf` - feat(backend): add fictional 12-worker demo estate dataset and loader
11. `606b0f7` - docs: update night log for Task B completion
12. `9ff0c99` - feat(backend): add POST /api/extract endpoint with review flagging and file validation
13. `97625cb` - refactor(backend): move checkroll extraction logic to app.ai.extract
14. `be12a7b` - docs: record wage engine ADR-007 and update night log for Task A
15. `f134ff5` - feat(backend): implement deterministic wage calculation engine and demo rules
16. `82bb881` - feat(backend): add integer-cents money helper functions and tests

### 3. Known Issues
- None.
- All 45 backend unit tests pass (`pytest`).
- Frontend builds cleanly (`npm run build`) and passes linter with zero errors (`npm run lint`).
- Only 1 real Gemini API call was executed tonight (credit budget preserved: 1 of max 10 calls used).

### 4. What to Do Next
1. **Google ADK Agent & Gemini Live:** Wire `backend/app/ai/estate_tools.py` into a Google ADK agent with a WebSocket endpoint for real-time Sinhala/Tamil conversational queries ("Talk to Your Estate").
2. **Factory Payment Slip Check:** Build the factory slip vision OCR model to cross-reference total green leaf delivered to the factory against plucked weights.
3. **End-to-End Demo Video:** Record the DevFest demonstration showcasing checkroll photo snap -> human-in-the-loop review -> instant payroll computation -> Tamil/Sinhala spoken payslip audio playback.

---

## Task P0.1: ADK for real (Runner + InMemorySessionService)
- **Status:** Completed
- **What was done:**
  - Migrated `ask_estate_agent` in `backend/app/ai/estate_agent.py` from raw `client.chats.create` to Google ADK `Runner` configured with `InMemorySessionService`.
  - Registered `estate_adk_agent` with ADK runner, supporting automated tool dispatch, tool response collection, and transparency auditing from the event stream (`get_function_calls()`, `get_function_responses()`, and final response text parts).
  - Maintained full contract compatibility for `POST /api/ask` and `POST /api/ask/voice`.
  - Added support for multi-turn sessions via `session_id`.
  - Updated `backend/tests/test_estate_agent.py` to test ADK Runner execution, tool calling transparency, error handling, and multi-turn session persistence.
- **Commits:** `57a3477 feat(ai): run estate agent through google-adk Runner and event stream`
- **Known Issues:** None. 56 backend tests pass (`pytest`), frontend passes lint and build. Zero real Gemini calls used.

---

## Task P0.2: Live API with Estate Tools (/ws/live)
- **Status:** Completed
- **What was done:**
  - Configured `types.LiveConnectConfig` in `backend/app/api/live_ws.py` with `tools=ESTATE_TOOL_FUNCTIONS` and estate system instructions.
  - Implemented server-side tool execution dispatch for `tool_call` events arriving over the bidirectional live stream, returning `LiveClientToolResponse` with ground-truth function results.
  - Forwarded `{type: "tool_call", name, args, result}` transparency records to the client browser over WebSocket for UI audit display.
  - Placed the WebSocket proxy behind `LIVE_ENABLED` environment flag (defaulting to off) with automatic fallback message guiding clients to Push-to-Talk.
  - Created unit test suite in `backend/tests/test_live_ws.py` testing default disabled fallback and active tool-calling dispatch.
- **Commits:** `4d579f2 feat(ai): wire estate tools into Live API WebSocket proxy and add tests`
- **Known Issues:** None. All 58 backend tests pass (`pytest`), frontend passes lint and build. Zero real Gemini calls used.

---

## Task P0.3: Factory Payment Slip Reconcile (Task I)
- **Status:** Completed
- **What was done:**
  - Reviewed and integrated:
    - `backend/app/ai/factory_extract.py`: Gemini Vision extraction for factory leaf delivery receipts (`FactorySlipExtraction`, `FactorySlipItem`).
    - `backend/app/core/reconcile.py`: Deterministic harvest-to-factory reconciliation engine calculating leaf shortages and financial losses in integer cents (`DailyReconciliation`, `ReconciliationReport`).
    - `backend/app/data/demo_factory_slips.json`: 26 daily leaf acceptance records for Pedro Valley Tea Processing Factory.
    - `backend/app/data/loader.py`: Added `load_demo_factory_slips` and `get_demo_estate_totals_by_date`.
    - `backend/app/api/factory.py`: Implemented `GET /api/demo/factory/check` and `POST /api/factory/check` (supporting image upload or JSON slip records).
    - Mounted `factory_router` in `backend/app/main.py`.
    - Tested engine and endpoints in `backend/tests/test_reconcile.py` and `backend/tests/test_factory_api.py`.
  - Built frontend Factory screen:
    - `frontend/src/types/index.ts`: Added `DailyReconciliation` and `ReconciliationReport` interfaces.
    - `frontend/src/components/FactoryView.tsx`: Comprehensive delivery reconciliation audit view with shortage discrepancy banner, 5 metric cards, and daily comparison table.
    - Updated navigation and App router with `factory` tab.
    - Added full multilingual i18n support (`en`, `si`, `ta`) across all factory strings.
- **Commits:** `55a8eb3 feat: implement factory slip extraction and reconciliation with frontend screen`
- **Known Issues:** None. All 63 backend tests pass (`pytest`), frontend passes lint and build. Zero real Gemini calls used.

---

## Task P0.4: Flag Corrections & Cinnamon Grade Schema
- **Status:** Completed
- **What was done:**
  - Added `has_correction: bool = False` and `grade: str | None = None` to `CheckrollRow` and `ExtractedRow` in `backend/app/ai/extract.py`.
  - Updated Gemini Vision OCR prompt (`PROMPT_TEXT`) to instruct the model to detect smudged, crossed-out, altered, or overwritten numbers and set `has_correction: true`, and extract cinnamon/tea quality grades into `grade`.
  - Updated `compute_needs_review` to enforce that any row with `has_correction=True` triggers `needs_review=True` with audit reason `"Handwritten correction detected (crossed out, overwritten, or smudged value)"`.
  - Updated `frontend/src/types/index.ts` with `has_correction` and `grade` attributes.
  - Updated `frontend/src/components/SnapReview.tsx` to display visual correction indicators (`✏️`) and grade badges (`Alba`, `C5`, etc.) with multilingual i18n support in `en.json`, `si.json`, and `ta.json`.
  - Updated test suites in `backend/tests/test_extract_api.py` and `backend/tests/test_feasibility_extract.py` to validate smudged/crossed-out correction flagging and grade preservation.
- **Commits:** `95d8090 feat(ai): flag smudged and corrected cells for human review and add grade field`
- **Known Issues:** None. All 64 backend tests pass (`pytest`), frontend passes lint and build. Zero real Gemini calls used.

---

## Task P0.5: Below-Norm Pay Policy Engine (Task K)
- **Status:** Completed
- **What was done:**
  - Added `BelowNormPolicy = Literal["full", "half", "pro_rata"]` to `backend/app/core/wages.py`.
  - Added `WageRules.below_norm_policy` with default `"half"`.
  - Configured `DEMO_WAGE_RULES` in `backend/app/core/demo_rules.py` with `below_norm_policy="half"`.
  - Implemented deterministic wage calculation in `compute_payslip` for days below plucking norm:
    - `"full"`: Plucker receives full daily basic wage.
    - `"half"`: Plucker receives half-day basic wage (`daily_rate_cents // 2`).
    - `"pro_rata"`: Plucker receives proportional basic wage (`kg / kg_norm * daily_rate_cents`).
  - Added `below_norm_days` counter and audit descriptions to `Payslip.breakdown`.
  - Added unit test suite in `backend/tests/test_wages.py` verifying `"full"`, `"half"`, `"pro_rata"`, and zero-kg plucking scenarios.
- **Commits:** `c3642d8 feat(core): add below-norm pay policies (full, half, pro_rata) to wage engine`
- **Known Issues:** None. All 68 backend tests pass (`pytest`), frontend passes lint and build. Zero real Gemini calls used.










