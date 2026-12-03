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
  - `feat(backend): add deterministic wage engine, demo rules, and tests`
- **Open issues / Notes:** None. 22 unit tests passing cleanly.
