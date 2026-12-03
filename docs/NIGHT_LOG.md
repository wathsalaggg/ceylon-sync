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

