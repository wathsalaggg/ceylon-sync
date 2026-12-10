# Demo video script (3:00 max)

**Rules from the organisers:** 3 minutes or less, showing the **real prototype in use**, uploaded to YouTube or Google Drive and viewable by anyone with the link. Judges score "Presentation and clarity" on this video, and "Working prototype" on whether it works end to end in it.

**Before recording**
- Make sure `.env` has a working Gemini API key (free tier is enough) so Gemini vision and voice work live, not with demo data. Free models can be busy: test one photo just before recording.
- Restart the back end and front end. Clear the browser's site data so the first-run language screen shows.
- Have the handwritten Tamil page (`backend/samples/tea_page2.jpg`) printed or on paper, plus a phone to photograph it.
- Screen at 1920×1080 at most, with browser zoom so text is easy to read. Record the voice-over separately if the room is noisy.
- Time one checkroll page done by hand with a calculator before you record, and use that real number in scene 7.

| Time | Scene | On screen | Say (voice-over) |
|---|---|---|---|
| 0:00–0:15 | **The problem** | Photo of a paper checkroll book, then the home page | "On Sri Lankan tea estates, every worker's kilos are written by hand in a checkroll book. A clerk then spends days with a calculator working out wages and EPF. Many workers can't read their payslip, and owners can't easily check that the factory paid for every kilo." |
| 0:15–0:25 | **Meet Ceylon Sync** | First-run language screen → pick සිංහල → simple-mode home | "Ceylon Sync keeps the paper book and adds an AI office on top. It starts in Sinhala or Tamil, with big buttons for older growers." |
| 0:25–1:00 | **Snap the book** | Full mode → Snap & Review → upload the handwritten Tamil page → rows appear with confidence bars → point at the amber flagged rows (impossible 63 kg, crossed-out number) → fix one → Confirm | "I photograph a handwritten Tamil page. Gemini reads every row and scores how sure it is. Anything unclear, crossed out or impossible, like 63 kilos in a day, is flagged. A person checks those before anything is paid." |
| 1:00–1:30 | **Payroll + spoken payslip** | Payroll → net pay card and register → open one breakdown → press Play Payslip (Tamil) and let 5–8 s of audio play | "Payroll is calculated by tested code in integer cents, not by the AI: day pay, over-kilo, advances, EPF and ETF. Then each worker can hear their own payslip in Tamil or Sinhala. Gemini writes the words, and code checks every amount it says." |
| 1:30–2:00 | **Talk to your estate** | Talk to Estate → press the mic → ask in Sinhala "මේ මාසේ වැඩියෙන්ම දළු නෙළුවේ කවුද?" (who plucked the most this month?) → answer plays → point at the tool-call chips | "The owner can just ask. A Google ADK agent answers using our data tools, not guesses. You can see exactly which tools it used." |
| 2:00–2:25 | **Factory check + business** | Factory Check → Load demo slips → red discrepancy banner (83.5 kg, Rs 15,030) → Business → money flow, "3 things to know", forecast range | "Snap the factory slip, and Ceylon Sync finds the kilos that were never paid for: here, over 15,000 rupees. The business view shows money in and out, a forecast with a range, and three insights Gemini can only write from real numbers." |
| 2:25–2:40 | **Cinnamon + simple mode** | Cinnamon screen with grades → switch to simple mode on a phone-sized window → press the speak button | "It works for cinnamon peelers paid by grade too, and the simple mode reads every screen aloud." |
| 2:40–2:55 | **Impact + responsible AI** | Architecture diagram, then a title card with the time saved | "One checkroll page took us [X minutes] by hand, and [Y seconds] with Ceylon Sync. The AI reads and talks; code does the maths; people confirm anything unsure." |
| 2:55–3:00 | **Close** | Logo + team name + repo URL | "Ceylon Sync, by Team Zen. Built with Gemini and ADK." |

**Check before uploading**
- Under 3:00 (aim for 2:50).
- Every Gemini step in the video is real, not demo data. If one isn't (for example the payslip after a photo-based payroll), say so on screen.
- No real worker names, faces without consent, API keys or `.env` contents on screen.
- YouTube "Unlisted" or Drive "Anyone with the link can view". Open the link in a private window to check.
