# Submission draft: AI Kasthiram form

Copy each answer into https://hack.devfest.lk/submit/. Each field shows the form's character limit; every answer fits, with room for the [TEAM] parts.
Fill in the parts marked **[TEAM]** before submitting.

---

## Overview

**Project name**
Ceylon Sync

**One-line pitch**
<!-- pitch -->
A voice-first AI estate office that turns a tea or cinnamon estate's handwritten checkroll into checked payroll, and lets every worker hear their own payslip in Tamil or Sinhala.
<!-- /pitch -->

**Track**
Future of Work

---

## Problem and impact

**The problem and who it affects** (limit 1500)
<!-- problem -->
Our own family runs a tea and cinnamon smallholding in Sri Lanka. We do the checkroll and payroll work ourselves, so we know these problems first-hand. [TEAM: how many workers you have, and how long payroll takes by hand each month.]

Small and medium tea estates and cinnamon lands still run on a paper checkroll. Every day a kangani (field supervisor) writes each plucker's attendance and kilos of green leaf by hand. At the end of the month a clerk spends days with a calculator working out day pay, over-kilo pay, allowances, advances, EPF (8% / 12%) and ETF (3%). Mistakes are easy, and the 2026 multi-part estate wage and electronic ETF payments make them more costly.

The people this hurts most are the pluckers, many of them Tamil-speaking women, who often can't read their printed payslip and so can't check it. Owners have a second problem: no quick way to see whether the tea factory paid for every kilo that left the estate. Cinnamon growers face the same paperwork, with pay by grade.

Existing estate software expects someone to type everything in or to buy new devices, which small estates and older owners don't do. So the paper book stays, and the time, errors and mistrust stay with it.

We built Ceylon Sync to fix the problems we face ourselves. Our family members are our first users.
<!-- /problem -->

**Impact in your track** (limit 1000)
<!-- impact -->
Ceylon Sync turns the clerk's monthly calculator work into a photo, a quick check and one click. Our own family, who run a tea and cinnamon smallholding, are the first users.

How we measure it:
- Time: the app has a built-in photo-to-payroll timer. [TEAM: X minutes by hand vs Y seconds with Ceylon Sync, timed on your own pages]. Gemini reads a page in about 11 seconds, and payroll for 12 workers is instant.
- Steps saved: no retyping. The paper book stays, and only flagged rows need a person.
- Accuracy: 22 of 22 handwritten rows read correctly in our test, and the impossible 63 kg entry was flagged.
- Money recovered: in the demo, the factory check finds 83.5 kg that was never paid for, worth Rs 15,030 in one month.
- Trust: every worker can hear their payslip in their own language, so disputes can be settled on the spot.

On our own land we will track payroll hours each month, corrections after payday, and unpaid factory kilos found.
<!-- /impact -->

---

## Solution and Google AI

**What you built** (limit 2000)
<!-- built -->
Ceylon Sync is a web app (React + FastAPI) in Sinhala, Tamil and English, with a simple mode for older growers and a full mode for clerks.

Main flow:
1. Snap the book. The clerk photographs a handwritten checkroll page. Gemini reads every row (worker, present, kg, cinnamon grade) with a confidence score. Rows below 0.85 confidence, crossed-out numbers, missing kg and impossible weights are highlighted, and a person confirms them.
2. Payroll. Tested code (not the AI) calculates day pay, over-kilo pay, allowances, advances, EPF and ETF in integer cents for tea pluckers, and pay by grade for cinnamon peelers.
3. Spoken payslips. Each worker presses play and hears their own pay explained in Tamil or Sinhala. Code checks that the spoken amounts match the payslip.
4. Talk to your estate. The owner holds the mic and asks, in Sinhala, Tamil, Singlish or English, "who plucked the most this month?" or "how much will I earn next month?". An ADK agent answers using data tools and shows which tools it used, then reads the answer aloud.
5. Factory check. Photograph the factory payment slip; Ceylon Sync compares delivered and accepted kilos day by day and shows the unpaid kilos and the money lost.
6. Business view. A cash book, money in / out / left over, buyers and overdue payments, harvest by block and worker, a forecast shown as a range, and "3 things to know this week" written by Gemini only from real numbers.

Simple mode opens with four big photo buttons (Photo of the book, Pay, Ask, How is my business) and a speak button on every screen, so a grower who rarely uses a phone can use it alone.
<!-- /built -->

**Google AI products used** (tick these: each one does real work in the code)
- **Gemini API**: reads checkroll photos and factory slips, words payslips and insights, answers questions.
- **Google AI Studio**: the Gemini API key and free tier the demo runs on come from AI Studio. [TEAM: add "prompts were tested there" only if you did.]
- **Vertex AI**: the app runs on Vertex AI too (`GOOGLE_GENAI_USE_VERTEXAI=true`); our first evaluation on 5 Dec ran on Vertex AI with gemini-4-neon.
- **Gemma**: backup model. When a Gemini model is out of quota or busy, photo reading and wording fall back to gemma-4-31b-it automatically (tested live: 8/8 values right).
- **Agent Development Kit (ADK)**: the "Talk to your estate" agent with 10 tools.
- **Gemini Live API**: real-time voice proxy (`/ws/live`), built with automated tests, off by default (push-to-talk is the demo path).
- **Speech-to-Text / Text-to-Speech**: done with Gemini (Gemini transcribes spoken questions; Gemini TTS speaks payslips and answers in Sinhala and Tamil).
- **Add → "Gemini Embeddings"**: compares each name read from the page with the worker roster across Sinhala, Tamil and English spellings (gemini-embedding-001). Tuned on our test pages: it always tells a different worker from the same name in another script, but caught only 1 of 8 small misreads. Built but off in the live demo: our sample pages use different people than the demo roster.
- (Also built, under Gemini API: tea auction prices with **Google Search grounding** and source links. Built and tested but not live: grounding needs a paid key, so it is off in the demo and not shown in the video.)

**How you use Google AI** (limit 1500)
<!-- howai -->
Gemini API, vision + structured output (free Flash models; gemini-4-neon on Vertex AI): reads handwritten Sinhala and Tamil checkroll pages and factory slips into a strict JSON schema, with a confidence and a "has correction" mark per row.

Gemma (gemma-4-31b-it): automatic backup when a Gemini model is out of quota or busy (tested live: 8/8 values right on the Tamil page).

ADK: the "Talk to your estate" agent with 10 tools.

Gemini Flash: transcribes spoken questions, words payslips and weekly insights from facts computed by code.

Gemini TTS: speaks payslips, answers and UI text in Sinhala and Tamil.

Gemini embeddings: checks names read from the page against the worker roster across scripts (built; off in the live demo).

Gemini Live API: real-time voice proxy (built, off by default). Google Search grounding: tea auction prices with sources (built; needs a paid key).

How we check: the AI never calculates. Code checks every number in spoken payslips, insights and agent answers against computed values, with safe fallbacks. Scripts score extraction against ground truth: 22/22 kg and attendance values, 3/3 trap rows flagged (docs/EVALUATION.md).
<!-- /howai -->

**Architecture** (limit 1500)
<!-- arch -->
- Interface: React 19 + Vite + TypeScript, Tailwind, i18next (si / ta / en). Simple mode and full mode.
- Back end: Python 3.12 FastAPI. Routes for extract, payroll, payslip audio, factory check, ask (text, voice and a Live API WebSocket), speak, and business data.
- Deterministic engine (app/core, no AI): wages, cinnamon pay, factory reconciliation, cash book, analytics and forecast, in integer cents, with 238 pytest tests.
- AI layer (app/ai): Gemini vision extraction with flag rules, an ADK agent with 10 tools, payslip voice with amount checks, weekly insights with number checks, Gemini TTS.
- Guards between AI and money: confidence < 0.85, corrections, missing or impossible kg go to a person; numbers in AI text must match code output.
- Data: a fictional demo estate (tea and cinnamon) in JSON.
- Gemini via the Gemini API (AI Studio key, free tier) or Vertex AI, chosen in .env; the key stays on the server, never in the browser or repo.
Diagram: docs/architecture.png.
<!-- /arch -->

**Other tools and services** (tick)
- Next.js / React (React + Vite)
- Python
- Runs locally
- Add: FastAPI, Tailwind CSS, i18next

**Architecture diagram**
Upload `docs/architecture.png`.

---

## What's new

**What makes it different** (limit 1000)
<!-- different -->
Today, estates do payroll by hand or buy software that needs every number typed in, often in English.

Ceylon Sync is different:
1. It speaks to workers, not just owners. Each plucker hears their own payslip in Tamil or Sinhala.
2. The AI never does money maths. Gemini reads and talks; tested code calculates. Every number the AI says in payslips, insights and agent answers is checked by code.
3. It keeps the paper book. A phone photo is the only new step.
4. It checks the factory, so owners find kilos they were never paid for.
5. It is built for elders: Sinhala-first, a simple mode with big buttons, and Podi, a tea-bud guide who walks through every screen and speaks in Sinhala, Tamil or English.
6. It keeps working on the free quota: if Gemini is busy, Gemma takes over automatically.
<!-- /different -->

---

## Working prototype

**Demo video**
[TEAM: YouTube (Unlisted) or Google Drive link, "anyone with the link can view", 3:00 or less. Script: docs/DEMO_SCRIPT.md]

**Code repository**
https://github.com/wathsalaggg/ceylon-sync

**Live link**
https://ceylon-sync.pages.dev
[Front end on Cloudflare Pages, back end on Render (free: the first request after idle can take up to a minute). AI calls from visitors are capped per day.]

**What works today** (limit 1000)
<!-- works -->
Live at https://ceylon-sync.pages.dev (free Gemini API, daily AI cap):
- Snap & Review gallery: tap one of our three handwritten checkroll pages and Gemini reads it live. If the free quota is busy, Gemini's saved reading from our 10 Dec test is shown, labelled as saved.
- Own photo → rows with confidence → flagged rows confirmed → payroll (tea and cinnamon), with a timer and CSV audit trail.
- Spoken payslips in Tamil or Sinhala, amounts checked.
- Voice or typed questions to the ADK agent, numbers checked.
- Factory check, cash book, buyers, harvest, forecast, insights.
- Simple and full mode in si/ta/en, Podi guided tour; 238 back-end tests pass.

Off or limited:
- Business, factory and buyer screens use a fictional demo estate.
- Live API built but off; push-to-talk used.
- Tea auction prices (Search grounding): built and tested, needs a paid key.
- Embeddings name check built but off: sample pages use other people than the demo roster.
- No offline mode or consent screen.
<!-- /works -->

---

## Responsible AI and what's next

**Risks and safeguards** (limit 1000)
<!-- risks -->
Wrong numbers mean underpaid workers, so the AI never calculates: wages, EPF, ETF and totals are tested code in integer cents. Misreads: low confidence (<0.85), crossed-out numbers, missing kg or impossible weights go to a person, on checkroll pages and factory slips. Code checks every number in spoken payslips, insights and agent answers; if one isn't in the tool results, a safe message is used. An audit trail keeps the AI value and the confirmed value.

Privacy: demo data is fictional; photos aren't saved; keys stay on the server. On the free tier Google may use requests, so real estates need a paid key or Vertex AI, plus PDPA consent.

Limits: only 22 test rows; Sinhala names misread at 0.95 confidence (pay is linked by worker number, which was right); Sinhala and Tamil text checked by Sinhala and Tamil speakers in our family and team, small fixes ongoing; wage rules need an accountant.
<!-- /risks -->

**What's next** (limit 1000)
<!-- next -->
1. Pilot with 2–3 small tea and cinnamon estates: test real kangani handwriting, measure payroll time saved with the built-in timer, and have Tamil and Sinhala speakers check names and spoken payslips.
2. A PDPA consent screen, per-estate wage settings, and keep the page photo with the audit trail.
3. An offline phone app that queues photos where there's no signal, deployed on Cloud Run and Firebase Hosting.
4. Send each worker their payslip as an SMS or WhatsApp voice note.
5. Turn on the Live API for hands-free questions in the field.
6. Add rubber and coconut, and export EPF/ETF filing files.
Small estates can be reached through smallholder societies and tea factories, which already deal with thousands of growers.
<!-- /next -->

---

## Bonus points

**Did your team claim the Gemini credits from Google?**
Yes. [TEAM: attach the screenshot of the claim from the dashboard link, or of the credit.]

**Did your team use Google Antigravity to build it?**
Yes. [TEAM: attach a screenshot of the ceylon-sync project open in Antigravity.]

---

## How you built it

**AI tools used to build it** (limit 1000)
<!-- tools -->
- Google Antigravity: agent-first coding for the back end and front end.
- Gemini CLI: coding help, tests and debugging.
- Gemini (Gemini API and Vertex AI): the AI inside the product, and testing prompts and schemas.
- Claude Code (Anthropic): coding help, a QA pass with fixes, the UI redesign, tests and documentation.
All changes were reviewed and run by the team. We wrote the wage rules spec and the handwritten test pages ourselves, and the wage engine was written from that spec with unit tests. Photos in the UI are free-licence Unsplash photos, credited in the repo.
[TEAM: add any other tool you used, for example ChatGPT or an image generator.]
<!-- /tools -->
