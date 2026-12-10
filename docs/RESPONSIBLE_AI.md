# Responsible AI

Ceylon Sync handles people's wages. A wrong number means a worker is paid too little, so the design starts from one rule: **the AI reads and talks, code does the maths, and people confirm.**

## What could go wrong, and what we do about it

| Risk | Safeguard in the code today |
|---|---|
| **Gemini misreads handwriting** (wrong kg, wrong worker) | Every row has a confidence score. Rows below 0.85 are flagged, and so are crossed-out, overwritten or smudged numbers, a missing kg for a present worker, and kg outside the crop's normal daily range. A person must check flagged rows before payroll. (`backend/app/ai/extract.py`) |
| **The AI gets the maths wrong** | The AI never calculates. Wages, over-kilo pay, advances, EPF, ETF, totals, factory shortages and forecasts are deterministic Python in `backend/app/core`, in integer cents, with unit tests. |
| **A spoken payslip says a different amount from the real one** | The text Gemini writes is checked against the computed payslip. If any amount is missing or different, a fixed template is spoken instead. (`verify_explanation_amounts` in `payslip_voice.py`) |
| **The AI invents facts in insights** | Code picks the facts and their exact numbers. Gemini only rewords them, and code rejects text containing any other number. (`weekly_insights.py`) |
| **The agent makes up an answer** | The ADK agent must answer from its 10 data tools, and the screen shows which tools it called, so the owner can see where an answer came from. |
| **Workers can't check their own pay** | Payslips are spoken in Tamil or Sinhala, so workers who can't read can still hear and question them. |
| **Elders and people new to phones are left out** | Simple mode is the default: four big buttons, Sinhala first, and everything can be read aloud. A usability test script is in [USABILITY_TEST.md](USABILITY_TEST.md). |
| **A wrong number in a spoken answer** | Every number in the agent's answer must appear in what its tools returned (or in the question). If one doesn't, the answer is replaced by a short safe message in the user's language, and the screen shows whether the answer was checked. (`answer_check.py`) |
| **Factory slip misread** | Factory slip rows are flagged like checkroll rows (confidence below 0.85, corrections, missing or impossible kg, accepted more than delivered, unreadable date), and the money lost is marked *provisional* until a person checks them. |
| **No record of what a person changed** | After confirming a page, an audit trail shows every value the person changed against what the AI read, and downloads as a CSV with the AI's confidence and flag reasons. |
| **Leaked secrets** | The Gemini API key (or Vertex AI credentials) stays on the server. No keys are in the code, the repo or the browser; `.env` is git-ignored. |

## Privacy

- All demo data (names, kg, pay) is **fictional**. The handwritten test pages were written by the team with made-up names.
- Checkroll photos are sent to Gemini only to read them. The prototype does not save them. Generated speech (UI text and payslips) is cached on the server so it isn't generated twice.
- We only ask for what payroll needs: worker number, name, attendance, kg, grade and advances. No ID numbers, phone numbers or addresses.
- For a real estate: a consent screen in line with Sri Lanka's Personal Data Protection Act (PDPA), a retention limit for photos, and access only for the owner and clerk.

## Fairness and language

- Sinhala and Tamil are both first-class: the UI, speech and handwriting reading work in both.
- Tamil-speaking estate workers are a large share of tea workers, so Tamil quality matters as much as Sinhala. **No one on the team reads Tamil**, so Tamil names and spoken Tamil payslips have not been checked by a native speaker yet. This is the first thing we would fix with a real estate.
- The 0.85 confidence threshold and flag rules are the same for both scripts. We will compare flag rates and errors between Sinhala and Tamil pages as we collect more of them.

## Known limitations (being honest)

- **Small test.** Handwriting reading was tested on 3 pages and 22 rows written by 2 people ([EVALUATION.md](EVALUATION.md)). Real kangani handwriting, faded pencil and torn pages are not tested yet.
- **Speed.** Reading one page took 24–85 seconds with the first model, and 10–14 seconds with the free Gemini Flash models (10 Dec).
- **Free tier.** The demo runs on the free Gemini API. On the free tier Google may use requests to improve its products, and quota is limited, so we only send fictional data. A real estate should use a paid key or Vertex AI.
- **Names can be misread with high confidence.** In the live evaluation, 8 of 16 checked names (all Sinhala) were read wrongly while the AI reported 0.95 confidence, so the confidence rule did not catch them. Pay is linked by worker number, which was right every time, but names still need a person's eye.
- **The answer check is practical, not perfect.** It catches invented numbers, but a number can pass if it happens to match an unrelated tool value, and numbers written as words aren't checked. A correct answer with a number the model worked out itself is replaced by the safe message.
- **Factory slip losses with unreadable rows.** A slip row with no usable date or kg is left out, so that day counts as 0 kg from the factory and the loss can look bigger. The loss is marked provisional and the rows are listed until a person checks them.
- **Wage rules need an expert check.** The rules follow a written spec. Details such as which pay counts toward the EPF/ETF base, and whether a blank kg means 0 kg or "not recorded", should be confirmed with an estate accountant before real use.
- **Not built yet:** offline use, and the consent and settings screens. The audit trail records the AI's value, its confidence and the confirmed value for every row, but not the photo itself.
- **Forecasts are estimates.** They use a moving average plus simple seasonality and are shown as ranges, not promises.

## What a person always decides

- Which flagged rows are correct, before payroll runs.
- Paying wages and advances. Ceylon Sync calculates and explains; it never moves money.
- Acting on a factory shortage or an overdue buyer payment.
