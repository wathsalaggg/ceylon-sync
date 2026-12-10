# Evaluation

## Checkroll extraction: first real test (5 Dec 2026)

**Setup:** 3 handwritten pages written by the team with fictional names, photographed on a phone.
Model: `gemini-4-neon` via Vertex AI, with a strict JSON schema. Ground truth is in `backend/samples/*.truth.json`.

| Page | Script | Conditions | Rows | worker_no | present | kg | Time |
|---|---|---|---|---|---|---|---|
| tea_page1 | Sinhala | neat, flat | 8 | 8/8 | 8/8 | 8/8 | 28.7 s |
| tea_page2 | Tamil | fast handwriting, photo at an angle, 1 smudge, 1 crossed-out number, 1 impossible value (63 kg) | 8 | 8/8 | 8/8 | 8/8 | 84.6 s |
| cinnamon_page1 | Sinhala | cinnamon grades (C5/H1/Alba/M5), 1 absent, a crossed-out stray word | 6 | 6/6 | 6/6 | 6/6 | 24.4 s |
| **Total** | | | **22** | **22/22** | **22/22** | **22/22** | |

**Safety checks**
- The impossible 63 kg value was **flagged** for review (outside 0–60 kg).
- A smudged value (17.5) and a crossed-out correction (15.5 → 19.5) were **read correctly but not flagged**. Corrections on a wage record should always be confirmed by a person, so this is being fixed (see the roadmap).
- A crossed-out stray word on the cinnamon page was correctly ignored (no invented row).

**Names:** Sinhala names were read as written (page 1: 8/8 after correcting the truth file to what was actually written; cinnamon: 6/6). On the Tamil page, W011–W016 were written differently from the planned list and nobody on the team reads Tamil, so those 6 names are **not verified** and are left out of the name score. A Tamil reader must check them before any Tamil name accuracy is claimed.

**Limitations:** 22 rows written by 2 people is a small test. Real kangani handwriting, faded pencil and torn pages still need testing.

## Live re-run on the free Gemini API (10 Dec 2026)

**Setup:** the hardest page (`tea_page2`: Tamil, fast handwriting, photo at an angle, 1 smudge, 1 crossed-out number, 1 impossible value), sent through the real app (`POST /api/extract`), using the Gemini API free tier with `gemini-3.6-flash`.

| Page | Rows | present + kg correct | Time | Flagged for a person |
|---|---|---|---|---|
| tea_page2 | 8 | **8/8** | **11.3 s** (was 84.6 s) | W014 crossed-out 15.5 → 19.5 ✅ · W016 impossible 63 kg ✅ |

- **Fixed since 5 Dec:** the crossed-out correction is now flagged, because the reader marks `has_correction` and any correction goes to a person.
- **Still missed:** the smudged 17.5 kg (W011) was read correctly but not flagged. A person won't be asked to check it.
- In the same run, these also worked live on the free tier:
  - Sinhala speech (`/api/speak`, 3 s);
  - a Tamil spoken payslip (`/api/payslip/W001/audio`, 29 s);
  - the ADK agent answering "Who plucked the most this month?" with the `top_pluckers` tool;
  - the three weekly insights, all written by Gemini and all passing the number check.
