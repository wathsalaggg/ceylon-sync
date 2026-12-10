# Demo video script (3:00 max)

**Rules from the organisers:** 3 minutes or less, showing the **real prototype in use**, uploaded to YouTube or Google Drive and viewable by anyone with the link. Judges score "Presentation and clarity" on this video, and "Working prototype" on whether it works end to end in it.

**Before recording**
- **Quota:** the free Gemini API allows about 20 requests per model per day. Don't rehearse with live calls; one full take uses roughly 10–15. If a model runs out, photo reading and wording switch to Gemma on their own (slower: about a minute per page). If speech fails, switch `GEMINI_TTS_MODEL` in `.env` and restart the back end.
- Restart the back end and front end. Clear the browser's site data so the first-run language screen shows.
- Have the handwritten Tamil page (`backend/samples/tea_page2.jpg`) printed or on paper, plus a phone to photograph it.
- **Time one checkroll page done by hand** (calculator, stopwatch) before you record. After confirming the page in the app, type those minutes into the "By hand, one page takes" box: the app then shows the time saved on screen.
- Press **Check latest prices** on the Business screen once before recording, so the tea auction prices are cached and appear instantly.
- Screen at 1920×1080 at most, with browser zoom so text is easy to read. Record the voice-over separately if the room is noisy.

| Time | Scene | On screen | Say (voice-over) |
|---|---|---|---|
| 0:00–0:15 | **The problem** | Photo of a paper checkroll book, then the home page | "On Sri Lankan tea estates, every worker's kilos are written by hand in a checkroll book. A clerk then spends days with a calculator working out wages and EPF. Many workers can't read their payslip, and owners can't easily check that the factory paid for every kilo." |
| 0:15–0:25 | **Meet Ceylon Sync** | First-run language screen → pick සිංහල → simple-mode home | "Ceylon Sync keeps the paper book and adds an AI office on top. It starts in Sinhala or Tamil, with big buttons for older growers." |
| 0:25–0:55 | **Snap the book** | Full mode → Snap & Review → upload the handwritten Tamil page → rows with confidence bars → point at the amber flagged rows (impossible 63 kg, crossed-out number) and their reasons → fix one → Confirm | "I photograph a handwritten Tamil page. Gemini reads every row and scores how sure it is. Anything unclear, crossed out or impossible, like 63 kilos in a day, is flagged, and a person checks it before anything is paid." |
| 0:55–1:15 | **Time saved + audit trail** | The card at the top of Payroll: "Photo to payroll in …", rows checked, values changed, **time saved vs by hand**, the change you made (old → new), the Download audit trail button | "From photo to payroll took [Y seconds]; by hand it takes us [X minutes]. And every value a person changed is kept next to what the AI read, as an audit trail." |
| 1:15–1:35 | **Payroll + spoken payslip** | Net pay card and register → press Play Payslip (Tamil) and let 5–8 s play | "The wages, EPF and ETF are calculated by tested code in integer cents, not by the AI. Each worker hears their own payslip in Tamil or Sinhala, and code checks every amount Gemini says." |
| 1:35–2:00 | **Talk to your estate** | Talk to Estate → mic → ask in Sinhala "මේ මාසේ වැඩියෙන්ම දළු නෙළුවේ කවුද?" (who plucked the most this month?) → answer plays → point at the tool chips and the green **"Checked against your records"** badge | "The owner can just ask. A Google ADK agent answers from our data tools, and code checks every number in the answer against those tools before it is spoken. If a number can't be checked, it says so instead of guessing." |
| 2:00–2:25 | **Factory check + business** | Factory Check → Load demo slips → red banner (83.5 kg, Rs 15,030) → amber note "2 slip rows need checking: the loss figure is provisional" → Business → money flow, "3 things to know", **tea auction prices with source links** | "Ceylon Sync finds kilos the factory never paid for: over 15,000 rupees here, marked provisional until unclear slip rows are checked. The business view shows money in and out, insights Gemini can only write from real numbers, and this week's tea auction prices from Google Search, with sources." |
| 2:25–2:40 | **Cinnamon + simple mode** | Cinnamon screen with grades → simple mode on a phone-sized window → press the speak button | "It works for cinnamon peelers paid by grade too, and the simple mode reads every screen aloud." |
| 2:40–2:55 | **How it stays honest** | Architecture diagram | "Gemini reads and talks, Gemma steps in when Gemini is busy, embeddings check names against the roster, and code does every rupee of maths. People confirm anything unsure." |
| 2:55–3:00 | **Close** | Logo + team name + repo URL | "Ceylon Sync, by Team Zen. Built with Gemini, Gemma and ADK." |

**Check before uploading**
- Under 3:00 (aim for 2:50).
- Every Gemini step in the video is real, not demo data. The factory, business and cinnamon screens use a fictional demo estate: say "demo estate" once.
- If Gemma answered instead of Gemini in a take, that's fine; don't claim the speed you saw from Gemini.
- Only mention the name check (embeddings) and tea prices if they're merged and working when you record.
- No real worker names, faces without consent, API keys or `.env` contents on screen.
- YouTube "Unlisted" or Drive "Anyone with the link can view". Open the link in a private window to check.
