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

## Automated evaluation (10 Dec 2026)

Two scripts now do the checking for us, so anyone can repeat it. Every number below was printed by these scripts.

### How to run

From `backend/`:

```bash
# Checkroll reading (extraction)
.venv/bin/python eval/eval_extraction.py                         # score the saved 5 Dec outputs (no internet)
.venv/bin/python eval/eval_extraction.py --live                  # read the 3 sample pages with Gemini now (3 calls)
.venv/bin/python eval/eval_extraction.py --results gemini-3.6-flash   # re-score a saved live run (no internet)
#   add --markdown for Markdown tables, --json PATH for the full report

# "Talk to your estate" agent
.venv/bin/python eval/eval_agent.py                  # check the 21 questions against the tools (no internet)
.venv/bin/python eval/eval_agent.py --live --limit 12   # ask the real agent (about 2 Gemini calls per question)
.venv/bin/python eval/eval_agent.py --rescore --limit 12  # re-score eval/results/agent_live.json (no internet)
```

- Ground truth: `backend/samples/<page>.truth.json`, checked by hand. A name of `null` means "not checked yet" and is left out of the name score.
- Rows are matched by worker number. "Flagged" means the app asks a person to check the row.
- **Wrong but not flagged** = a field is wrong AND the app did not ask a person to check it. This is the dangerous case.
- **expect_flag** rows are traps we put on the page on purpose (a smudge, a crossed-out number, an impossible 63 kg). The app must flag all of them.
- Live outputs are saved in `backend/eval/results/`, so they can be scored again without the internet.
- Tests: `backend/tests/test_eval_scripts.py` runs the offline scoring (no internet).

### Extraction: saved outputs from 5 Dec (older model)

| Page | Rows found | worker_no | present | kg | grade | name | Flagged | Wrong + not flagged | Traps caught |
|---|---|---|---|---|---|---|---|---|---|
| cinnamon_page1 | 6/6 | 6/6 | 6/6 | 6/6 | not in file | 6/6 | 5/6 | 0 | n/a |
| tea_page1 | 8/8 | 8/8 | 8/8 | 8/8 | - | 8/8 | 0/8 | 0 | n/a |
| tea_page2 | 8/8 | 8/8 | 8/8 | 8/8 | - | 2/2 | 2/8 | 0 | 1/3 |
| **Total** | **22/22** | **22/22** | **22/22** | **22/22** | not in file | **16/16** | 7/22 (32%) | **0** | **1/3** |

- No missing rows and no invented rows.
- These saved files are from an older output format: they have no review flags, no `has_correction` and no grade. The script adds the flags with the app's own rule function (`flag_extraction_rows`), so the "Flagged" column shows what today's rules would do with those readings.
- Because there is no grade in the old cinnamon file, today's "no grade" rule flags 5 of the 6 cinnamon rows. That is why "Flagged" is high on that page.
- Traps missed: **W011** (smudged kg) and **W014** (crossed-out 15.5 → 19.5). The old format had no way to report a correction. Only **W016** (63 kg) was caught, by the 0–60 kg range rule.

### Extraction: live run today on the free Gemini API (`gemini-3.6-flash`)

The same 3 pages, sent through the same code the `/api/extract` route uses, one Gemini call per page (no retries were needed).

| Page | Rows found | worker_no | present | kg | grade | name | Flagged | Wrong + not flagged | Traps caught | Time |
|---|---|---|---|---|---|---|---|---|---|---|
| cinnamon_page1 | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 | 1/6 | 0/6 | 5 | n/a | 14.4 s |
| tea_page1 | 8/8 | 8/8 | 8/8 | 8/8 | - | 5/8 | 0/8 | 3 | n/a | 9.6 s |
| tea_page2 | 8/8 | 8/8 | 8/8 | 8/8 | - | 2/2 | 3/8 | 0 | 3/3 | 11.5 s |
| **Total** | **22/22** | **22/22** | **22/22** | **22/22** | **6/6** | **8/16 (50%)** | 3/22 (14%) | **8** | **3/3** | 35.5 s (about 12 s a page) |

**What is good**
- Every number that decides pay was right: worker number, present/absent and kg are 22/22, and all 6 cinnamon grades are right.
- All 3 traps were flagged: W011 smudge and W014 correction ("handwritten correction detected"), and W016 63 kg ("outside normal daily range"). On 5 Dec only 1 of 3 was caught. (In the single-page re-run earlier today W011 was not flagged, so this can change from run to run.)
- Only 3 of 22 rows went to a person, so the checking work stays small.

**Wrong but not flagged (all 8 are names)**

| Page | Row | Written on the page | Read by the model |
|---|---|---|---|
| cinnamon_page1 | C001 | ගුණපාල සිරිවර්ධන | ගුණපාල සිරීවර්ධන |
| cinnamon_page1 | C002 | ධර්මදාස විජේසිංහ | ධර්මදාස වික්‍රමසිංහ |
| cinnamon_page1 | C003 | සෝමලතා ගමගේ | හේමලතා ගමගේ |
| cinnamon_page1 | C004 | ජයන්ත මුණසිංහ | ජයන්ත මුතුසිංහ |
| cinnamon_page1 | C005 | පියසේන වීරසිංහ | ජයසේන වික්‍රමසිංහ |
| tea_page1 | W005 | රංජිත් කුමාර | රොෂාන් කුමාර |
| tea_page1 | W006 | ප්‍රියංකා දිසානායක | ශ්‍රියාංකා දිසානායක |
| tea_page1 | W007 | අජිත් රත්නායක | අජිත් සේනානායක |

- The free model read Sinhala names much worse than the 5 Dec model (8/16 against 16/16), and it gave these wrong rows a confidence of 0.95, so the confidence rule did not catch them.
- Why this is less dangerous than it looks: pay is linked by **worker number**, and all worker numbers and kg were right. But a wrong name on screen can confuse the person checking. A simple fix: show the name from the worker list for that worker number, and flag the row when the read name does not match it.

**Traps not flagged:** none in the live run.

### Agent: "Talk to your estate"

**Question set (offline check passed):** 21 questions: 9 English, 4 Sinhala, 3 Tamil, 3 Singlish, 2 Tanglish, covering tea, cinnamon, money, buyers and the forecast. For each question the script lists the right tool(s) and the key number(s), and it gets those numbers by calling the same tool functions on the demo data (for example W001 = 580.1 kg, tea net pay = Rs 392,849, Alba best price = Rs 4,700 per kg, tea forecast 4,805.8 to 6,314 kg). The offline check confirms that every expected tool is registered with the agent and returns those numbers.

**Live run (`gemini-3.5-flash`, free tier): stopped early.** We planned 12 of the 21 questions (to stay inside our ~30-call budget).

| # | Language | Question | Tool called | Right tool | Number in answer | Number check (`verified`) | Time |
|---|---|---|---|---|---|---|---|
| q01 | English | How many kg of tea leaf did worker W001 pluck this month? | worker_totals | yes | yes (580.1) | yes | 4.3 s |
| q02 | Sinhala | මේ මාසේ මුළු දළු කිලෝ ගණන කීයද? | (error) | no | no | - | - |

- q01 was fully right: right tool, right number, and it passed the new number check.
- q02 failed with `RuntimeError: Event loop is closed`. It was the second question in the same Python process, so the cached Gemini client may not survive between agent runs. This needs checking in the server too (it also reuses one cached client). The script now has `--fresh-client` to test around it.
- q03 then got **429 RESOURCE_EXHAUSTED**: the free tier allows **20 requests per day** for `gemini-3.5-flash` on this project, and that day's quota was already used. We stopped there, as planned.
- So today we have **1 of 2 agent questions right**. That is far too few to claim an agent accuracy. The full run is one command (above) once the daily quota resets.

### Limitations (please read)

- **Very small test:** 3 pages, 22 rows, written by 2 people. Real kangani handwriting, faded pencil, rain-damaged and torn pages are not tested yet.
- **Tamil names are not checked:** 6 Tamil names (W011–W016) were written differently from the plan, and no one on the team reads Tamil, so they are left out of the name score. Name accuracy above is for 16 rows only (14 Sinhala-script, 2 Tamil).
- **Results change between runs:** the model does not give exactly the same answer every time (for example W011 was flagged in this run but not in the earlier run today). One run per page is not enough to give a reliable percentage.
- **The two model runs are not a fair side-by-side:** the 5 Dec files were made with an older model and an older output format (no grade, no correction field).
- **Agent:** only 2 live questions so far, because of the free-tier daily limit. The answer check looks for the key number in the reply; it allows rounding to the decimals shown (for example 5,560 for 5,559.9).

## Name check with Gemini embeddings (10 Dec 2026)

**Why:** in the live run above Gemini read every worker number right but misread 8 of 16 names at 0.95 confidence, so no flag fired. Pay is linked by worker number, so a name that does not match the worker list for that number is a reason to show the row to a person.

**How it works** (`backend/app/ai/name_check.py`): after extraction, the name read for each row and the roster name for the same worker number are embedded with `gemini-embedding-001`, in **one batched call per page**. Code (not the AI) computes the cosine similarity. Below the threshold the row gets the reason *"Name 'X' doesn't look like worker W005 on the roster ('Y'). Check the name."* A worker number that is not on the roster gets *"Worker number W099 not on the roster. Check the number."* (no AI needed). Exact matches skip the AI. Roster embeddings are cached in memory and in `backend/.cache/name_embeddings.json`. If the embedding call fails (quota, network), extraction still succeeds, the response says `name_check: "skipped"` and the review screen shows a short note. `NAME_CHECK=off` turns it off; `NAME_CHECK_THRESHOLD` overrides the threshold.

**The sample pages are not the demo estate's workers.** The 3 sample pages use the same numbers as the demo roster but mostly for different people (W001 on tea_page1 is කමල් පෙරේරා; on the demo roster W001 is කුමාර බණ්ඩාර; W013 to W016 are not on the demo roster at all). Only the cinnamon page matches the demo cinnamon roster (C001 to C006, same names). So for tuning we used the pages' **truth files as the roster** (16 named rows; the 6 unverified Tamil names are left out, as above).

**Measured cosine similarities** (`gemini-embedding-001`, no task type; saved in `backend/eval/results/name_check_similarity.json`, re-print with `.venv/bin/python eval/eval_name_check.py`):

| Pair group | Must be | Pairs | Min | Median | Max |
|---|---|---|---|---|---|
| Same person, other script (roster name vs English spelling, or Tamil script for a Sinhala name and Sinhala script for a Tamil name) | above | 32 | **0.815** | 0.896 | 0.945 |
| Different worker (roster name vs another worker's name, same script and English) | below | 240 | 0.548 | 0.651 | **0.770** |
| Misread by Gemini (read name vs roster name, same number) | below | 8 | 0.716 | 0.902 | 0.992 |

**Chosen threshold: 0.79**, the middle of the gap between "different worker" (max 0.770) and "same person, other script" (min 0.815). On this data it never flags a correct cross-script spelling and always flags a different worker's name.

**What it catches and what it misses**

| Row | Written | Read | Similarity | Flagged at 0.79 |
|---|---|---|---|---|
| W005 | රංජිත් කුමාර | රොෂාන් කුමාර | 0.716 | **yes** |
| C005 | පියසේන වීරසිංහ | ජයසේන වික්‍රමසිංහ | 0.807 | no |
| W006 | ප්‍රියංකා දිසානායක | ශ්‍රියාංකා දිසානායක | 0.829 | no |
| C003 | සෝමලතා ගමගේ | හේමලතා ගමගේ | 0.879 | no |
| W007 | අජිත් රත්නායක | අජිත් සේනානායක | 0.902 | no |
| C004 | ජයන්ත මුණසිංහ | ජයන්ත මුතුසිංහ | 0.921 | no |
| C002 | ධර්මදාස විජේසිංහ | ධර්මදාස වික්‍රමසිංහ | 0.936 | no |
| C001 | ගුණපාල සිරිවර්ධන | ගුණපාල සිරීවර්ධන | 0.992 | no |

- It catches **1 of the 8** misreads. Embeddings see "same first name, similar surname" as the same person, which is what makes cross-script matching work, so it cannot also catch one-letter or one-word misreads. C001 differs by one vowel sign and is arguably a spelling variant.
- What it does catch well: a **wrong person** under a worker number (a different worker's name, or a wrong number). Every one of the 240 different-worker pairs scored at or below 0.770.

**Tried and not used**
- `task_type=SEMANTIC_SIMILARITY`: all scores move up and the gap shrinks to 0.903 → 0.915; every misread scores above 0.88. Worse.
- Minimum similarity over each name part (first name, surname) separately: single words written in another script score as low as 0.717, so the groups overlap. Worse.

**Limits (please read)**
- Small test: 16 roster names, 8 misreads, cross-script spellings written by the team (not by estate clerks). The threshold should be checked again on real pages and real rosters.
- **Demo warning:** with the demo roster, uploading tea_page1 or tea_page2 flags nearly every row, because those pages are different people under the same numbers (see the `demo_roster_same_no` pairs in the JSON: 0.575 to 0.720 for different people). The cinnamon page matches its roster. Set `NAME_CHECK=off` in `.env` if that is not wanted in a demo.
- Free tier quota counts **every name in the batch** as a request: 100 per minute for `gemini-embedding-001`. One page (16 rows plus roster names the first time) is about 30; several pages in one minute can hit the limit, and then the name check is skipped (the page still loads).
- Live calls for this experiment: 4 embedding calls (plus 1 that got 429 for the per-minute limit), 0 text/vision calls.
