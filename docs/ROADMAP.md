# Ceylon Sync roadmap (agent work queue)

Ceylon Sync is a voice-first AI office for small Sri Lankan **tea and cinnamon** growers.
Ceylon tea and Ceylon cinnamon are the island's two signature crops, which is why the product is called Ceylon Sync.

**Design rule for everything:** a 70-year-old grower with low digital literacy must be able to use it without help.
He speaks, taps big pictures, and listens. He never has to type.

## How the agent works through this file
- Work **top to bottom**. Do the first unticked `[ ]` item, then tick it `[x]` in the same commit as the work (or the last commit of the item).
- Make small commits and push after each one, following `.agents/rules/project-rules.md`.
- Unit tests mock every Gemini call. **Real Gemini calls: 0**, because a human runs the live evaluations separately.
- If an item fails 3 times, tick it as `[!]`, write the reason in `docs/NIGHT_LOG.md` and move on.
- After each item, add a short, honest entry to `docs/NIGHT_LOG.md`: what was done, the commits, and real known issues. Never write "None" unless you checked.
- Don't break what works. Before each commit, run backend `pytest`, frontend `npm run lint` and `npm run build`.
- AI reads, talks and writes words. **Code does all the maths** (integer cents). Forecasts are labelled as estimates.
- All demo data uses **fictional** names, places and buyers.

---

## P0: unfinished work from earlier (do first)
- [x] **ADK for real:** `backend/app/ai/estate_agent.py` declares `estate_adk_agent` but answers via `client.chats.create`. Run the agent through google-adk `Runner` (InMemoryRunner + session service) and collect tool calls from the event stream. Keep the `/api/ask` contract the same and update the tests.
- [ ] **Live API with tools:** `/ws/live` must declare the same estate tools in `LiveConnectConfig`, run tool calls on the server, send results back, and forward `tool_calls` to the browser. If it's unreliable, put it behind the `LIVE_ENABLED` flag (default off) so push-to-talk stays the demo path.
- [ ] **Factory check (Task I):** review and commit the untracked `backend/app/ai/factory_extract.py`, `backend/app/core/reconcile.py`, `backend/app/data/demo_factory_slips.json` and `backend/tests/test_reconcile.py`. Add `POST /api/factory/check`, `GET /api/demo/factory/check` and a frontend Factory screen.
- [ ] **Flag corrections, not just unreadable cells:** the first real test (`docs/EVALUATION.md`) read a smudged 17.5 and a crossed-out 15.5→19.5 correctly, but did not flag them. Add `has_correction: bool` (crossed out, overwritten, smudged) to the extraction schema and prompt, and set `needs_review` when it is true. A changed number on a wage record must always be confirmed by a person. Add a `grade` field for cinnamon rows. Tests.
- [ ] **Below-norm pay (Task K):** add `WageRules.below_norm_policy` = `"full" | "half" | "pro_rata"` (DEMO default `"half"`) to the engine, with tests.

## P1: two crops (tea + cinnamon)
- [ ] **Crop profiles:** add a `CropProfile` (`tea`, `cinnamon`) to settings. Each estate or land has crops, and each block or land plot has one crop.
- [ ] **Cinnamon pay models** (deterministic, configurable, DEMO values): (a) a per-kg piece rate by grade (Alba, C5, M5, H1, plus others configurable), and (b) a share-of-sale model where the peeler gets a configurable % of sale value (for example 50%). Use integer cents, with tests for both.
- [ ] **Cinnamon checkroll extraction:** a schema with `grade` per row, crop-aware prompts, and the same confidence flags. `POST /api/extract?crop=tea|cinnamon`.
- [ ] **Cinnamon demo data:** fictional peelers, one month of daily kg by grade, and 2 fictional buyers (a collector and an exporter) with grade prices.
- [ ] **Crop switch in the UI:** large tea and cinnamon picture buttons. Every screen respects the selected crop.

## P2: "Seeya mode" (grandpa mode), a simple mode for elders (default for new users)
- [ ] **Home with 4 giant picture buttons:** 📷 Photo of the book · 💰 Pay · 🗣️ Ask · 📈 How is my business. Each has a big icon plus a one-word label.
- [ ] **Every screen speaks:** a 🔊 button reads the screen aloud in Sinhala or Tamil. Use cached TTS audio files (generated later by a human, so put placeholder hooks with a clear TODO). Use the browser `speechSynthesis` as fallback.
- [ ] **One action per screen**, with large ✓ / ✗ confirmation, no small text, minimum font 20px, high contrast, tap targets at least 56px, and correct rendering at 360px width.
- [ ] **No typing needed anywhere:** voice or tap for everything. The keyboard stays optional.
- [ ] **Sinhala is the default language**, chosen once on the first screen with big flags or words. An "Advanced mode" toggle shows the full screens.
- [ ] **PWA:** installable, works offline for viewing the last data, and queues photos while offline.
- [ ] `docs/USABILITY_TEST.md`: a 5-task test script for an elder user (what to ask, what to observe, success criteria), with an empty results table for humans to fill in.

## P3: money flow and business view
- [ ] **Cash book:** a ledger of income (factory and buyer payments) and expenses (wages, advances, fertiliser, transport, other). Integer cents, an API and tests. Fictional demo entries.
- [ ] **Money flow screen:** a picture of "money in → money out → left over" this month (a simple flow chart or stacked bars), with a spoken one-line summary whose numbers come from code.
- [ ] **Buyers:** a directory (tea factory, cinnamon collector, exporter), price history per kg and grade, deliveries, payments due or overdue, and underpayments from the factory check.
- [ ] **Harvest analytics:** daily kg by worker and by block (tea) or plot and grade (cinnamon), trends, best and weakest blocks, and an attendance calendar.
- [ ] **Work hours:** optional time-in and time-out on checkroll rows (extract them if the page has them), hours per worker, and a flag for very long days.

## P4: predictions and insights (estimates, clearly labelled)
- [ ] **Deterministic forecasts:** next 4 weeks of harvest kg, income, wage bill and cash balance, using a moving average plus simple seasonality. Show ranges, not single numbers, and give their tests.
- [ ] **"3 things to know this week":** Gemini writes 3 short insights **only from tool numbers** (for example "Block B yield down 18% vs last month"). Each insight shows which numbers it came from, and code checks that every number in the text exists in the tool output.
- [ ] **Agent tools for all of the above** (cash flow, buyers, forecasts, cinnamon), so the owner can ask by voice: "How much will I earn next month?" or "Which buyer pays best for C5?"

## P5: evaluation and submission quality
- [ ] **`backend/eval/eval_extraction.py`:** compares `<image>.extract.json` with `backend/samples/<name>.truth.json` (the format is already there). It reports per-field accuracy (worker_no, name, present, kg, grade), % flagged, **% wrong-but-confident** (confidence ≥ 0.85 and wrong) and whether every `expect_flag` row was flagged.
- [ ] **`backend/eval/eval_agent.py`:** 20 questions (si, ta, Singlish/Tanglish, English, including cinnamon and money questions) with the expected tool and numbers from the demo data. Mocked by default, with a `--live` flag for a human to run.
- [ ] **`docs/EVALUATION.md`:** method plus empty results tables (a human fills them in from the live runs).
- [ ] **`docs/RESPONSIBLE_AI.md`:** human-in-the-loop, AI never calculates, consent (Sri Lanka PDPA), data minimisation, limitations (handwriting, dialects), bias checks across Sinhala and Tamil, and what is not automated.
- [ ] **Consent screen + settings screen + audit trail** (Task J): source image, AI value and confirmed value for every confirmed row.
- [ ] **Deploy readiness (Task M), no deploying:** backend Dockerfile (port 8080), `.dockerignore`, `firebase.json` with an `/api` rewrite to Cloud Run, and `docs/DEPLOY.md`.
- [ ] **`docs/ARCHITECTURE.md`** with a mermaid diagram, and **`docs/DEMO_SCRIPT.md`**, a 3-minute video script: the problem → the grandpa snaps the book → review → pay plus spoken payslip → asks by voice → money flow and forecast → factory or buyer check → Responsible AI.
- [ ] **README:** an updated feature table (built vs planned), tea plus cinnamon, Seeya mode, screenshots placeholders, and how to run.

## P6: keep improving (loop until time is up)
- [ ] Raise test coverage on untested paths, fix bugs found, check accessibility, proofread si/ta/en strings, and list doubtful translations in `docs/TRANSLATION_REVIEW.md`.
- [ ] Performance: cache results by file hash and record endpoint timings in NIGHT_LOG.
- [ ] Refactor for readability without changing behaviour. Tests stay green.
