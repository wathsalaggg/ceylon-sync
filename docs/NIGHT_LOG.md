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




