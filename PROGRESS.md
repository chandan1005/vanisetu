# VANISETU – Progress

## One line
Voice consultation prototype: patient and doctor speak different languages; confirm risky details before translating, teach-back, save. Solo, Round 2, Healthcare access.

## Rules
- Starts with no keys (Home shows "AI key not set"). No .env needed (`frontend/.env.example` documents this).
- No diagnosis or advice. Original words always shown with "AI translation".
- Fictional data only: "Sample Government PHC, Bengaluru (demo)", "Dr. Demo".
- 6 screens only. No backend, database, maps, login, real WhatsApp, real calls.

## Status – code (done)
- [x] Docker + nginx, one command, no keys
- [x] Home with patient/doctor language picker (11 languages) + key and live-translation status
- [x] Scripted demo lines (mockAI.ts) – work offline
- [x] Live translation via Chrome built-in Translator (translator.ts), with timeouts and clear fallback
- [x] Live safety check: dose/frequency/time/food/duration/warning chips → confirm → translate (safety.ts)
- [x] Mic in each person's language + type/dictate field (Wispr Flow)
- [x] Read-aloud in the listener's language
- [x] Teach-back: scripted and live (fact comparison, "Missed" list)
- [x] Summary + save, My Consultations, Details + replay, demo reset
- [x] test-mock.ts: 14 checks pass
- [x] README (Wispr Flow section, architecture, limits), docs/how-it-works.md, test plan, demo script, Wispr log, prompts log

## Pending – submission
- [ ] Copy new files into repo, delete Placeholder.tsx, rebuild, commit, push
- [ ] Run docs/test-plan.md T01–T22 (laptop Chrome + phone)
- [ ] Check live translation in your Chrome for your demo languages (T08–T12, T15–T16)
- [ ] Fill docs/wispr-flow-log.md and docs/prompts-used.md with real usage only
- [ ] Friend test: clone repo, docker compose up
- [ ] Pitch deck PDF (text, 4 required points)
- [ ] Record video (docs/demo-script.md), upload Unlisted
- [ ] Optional: live link (Vercel/Netlify)
- [ ] Submit once (deadline 30 Nov 11:59 PM; aim 29 Nov)

## Fixes (27 Nov evening)
- [x] "Requires a user gesture" error: language packs now start downloading on button taps; added "Prepare languages" panel with progress
- [x] Direct pair not supported → translates through English automatically
- [x] Demo lines now shown and read in the listener's chosen language when ready (English otherwise)
- [x] Failed live sentences are labelled "live", not "demo"

- [x] Listening could stay stuck: added ■ Stop listening, auto-stop after a pause or 12 s
- [x] One big "Tap and speak" button with automatic turns (patient → doctor → patient); patient never chooses a language

- [x] Automatic language detection (Indian scripts offline + Chrome Language Detector) and automatic speaker detection (doctor's language = doctor, other = patient)
- [x] Patient language defaults to "Detect automatically"; switches when the patient changes language; replies in that language
- [x] "Prepare … and translate" retry button when a new language pack needs a tap

## Fixes from Claude in Chrome test report
- [x] Step 6 FAIL: teach-back now accepts everyday wording ("morning and night", "two times", "both together") and answers in other languages (translated first)
- [x] "Prepare languages" button no longer shown mid-page: replaced by a small collapsible "Translation ready ✓ / Preparing translation…" line
- [x] Replay buttons show "🔊 Playing…" with the text and a ■ Stop button; voice stops when leaving the page
- [x] "Mismatch" badge renamed "Needs re-explaining" with a one-line explanation (Summary, My Consultations, Details)
- [x] "Send as patient / doctor" are now full-size buttons
- [x] Home: technical "AI key not set" moved into "About this demo"; plain wording on the main screen

## Final polish
- [x] Summary and Details: Understanding status, Communication risk (Low/Medium/High), "x of y details repeated correctly", "Why VANISETU flagged this" (patient said / expected / missed / reason), timeline of every step
- [x] My Consultations cards: "Consultation #001", facility, date (27 Nov 2026), language pair, communication risk, understanding
- [x] Patient language / doctor language / translation pair shown on Summary
- [x] docs/pitch-slide-text.md with the "Why not Google Translate?" slide
- [x] Feature freeze: no more features before submission (no login, backend, GPS, WhatsApp, calls, dashboards)

## Fixes from the 10-reviewer audit (28 Nov)
- [x] Language-neutral text box placeholder (no Kannada example in Hindi sessions)
- [x] Safety check options now state dose AND frequency AND food: "1 tablet, two times a day (after food)" / "2 tablets together, once a day (after food)"; question addressed to the doctor
- [x] "Add 3 sample consultations" (Low / Medium / High risk) on My Consultations
- [x] PROTOTYPE banner on every screen (scripted sample lines, browser translation, fictional data, not for real care)
- [x] "Skip to summary" replaced by "Finish without checking understanding" (only after a conversation); saving a Mismatch or Not checked record needs a tick-box acknowledgement
- [x] One "Send" button (auto-detect); manual speaker choice tucked into a small "Choose the speaker yourself" section; Send disabled when empty
- [x] Demo lines in a separate yellow DEMO LINES panel
- [x] Communication risk now includes a "Next step" for the doctor
- [x] Urgent words banner + audio alert (chest pain, breathing difficulty, fainting, seizure, heavy bleeding, allergic swelling) – flags only, no triage
- [x] Prescription shorthand spelled out before translating (OD, BD, TDS, QID, SOS, HS); insulin "units" vs "ml" detected
- [x] "Play instruction to the patient" button on Teach-back (audio first)
- [x] Step indicator: Speak → Safety check → Teach-back → Summary
- [x] docs/judge-qa.md with honest answers (no unverified statistics)
- [ ] Not done on purpose (too big for Round 2): backend, patient IDs, multi-medicine teach-back, semantic AI teach-back, real WhatsApp/SMS

## Fixes from Round 2 live review (28 Nov)
- [x] CRITICAL: teach-back too lenient. Now every key detail is required (dose, frequency, food timing, duration, warnings) in demo and live mode; "morning and night" alone → Mismatch (Missed: 1 tablet, after food); wrong dose caught
- [x] "Yes / haan / ok / हाँ जी" alone never passes; message asks for the instructions in the patient's own words
- [x] After 3 failed tries: suggests interpreter, family member or written instructions
- [x] Six realistic sample consultations (Kannada, Odia, Hindi insulin, Telugu, Tamil urgent, Hindi "yes only") auto-load on first visit to My Consultations
- [x] Urgent signs extended (arm pain/numbness, sudden severe headache, vision problems, stroke signs, sick infant) + "call 108" hint; urgent flags saved and shown in history, summary and details
- [x] Notice when voice input isn't available (non-Chrome browsers)
- [x] PROTOTYPE banner now stays visible while scrolling

## End-user voice redesign (29 Nov)
- [x] Doctor → patient translation never falls back to English silently; "Prepare … and translate" retry instead
- [x] Natural listening: waits for speech, live words, ends after ~2.5 s silence; asks "Shall I translate or say more?" aloud in the speaker's language; voice or button answer
- [x] No Patient/Doctor switch buttons: names asked once (Home), speaker confirmed on the card ("This was Dr. Demo, not Ravi"); doctor language auto-detected too
- [x] Reply voice matches speaker gender (pitch estimate; best effort, depends on installed voices)
- [x] Patient language defaults to Hindi; switches automatically
- [x] Everything auto-saved: resume card on Home, summary saves itself, new consultation saves the old one
- [x] "Doctor confirmed: …" shown on bubbles; back-translation check warns if a number may have changed
- [x] Wording: "🎤 Speak in Hindi", "Verify Patient Understanding", "Try a sample consultation", "Understanding verified / Clarification needed / Patient did not understand", instruction verification checklist (Dose / How often / Food timing / Duration)
- [x] Supported languages listed on Home; sample consultations show patient names

## Voice-first evolution (29 Nov)
- [x] Voice welcome: tap a greeting in your language → spoken questions: name → "Are you the doctor?" → start or previous conversations
- [x] "Patient" shown as "User" in the interface; "Healthcare professional" in manual set-up; user language "Detect automatically" in manual set-up
- [x] 2-minute sample consultation (17 lines) played in the chosen languages, saved like a real one
- [x] Voice commands: "end/stop/finish" ends and saves; "share" → "coming soon"
- [x] Idle 60 s → "Are you still talking?"; 120 s → saved, session ended
- [x] Summary in the user's language + "read aloud" + closing line (saved; ask for full conversation; say stop)
- [x] My Conversations: auto names (Fever consultation, General conversation…), non-medical label, search by text or voice ("yesterday fever"), View / Continue / Delete / Share (soon)
- [x] Unsupported scripts (Urdu, Chinese…) → spoken list of supported languages
- [x] "Safety check" renamed "Quick check with the doctor"; teach-back kept ("Verify Understanding")
- [x] Notice when no voice for a language is installed on the device
- [x] README rewritten; AI_HANDOFF.md updated (kept out of GitHub via .gitignore)

## Voice-first UX pass (29 Nov, evening)
- [x] Home no longer shows an unfinished conversation (only via My Conversations / voice)
- [x] Startup greets aloud in all languages and listens automatically; "Tap anywhere to start" only when the browser blocks sound
- [x] Language detected from the first words; then name → doctor? → start/previous
- [x] Listening: waits up to 20 s, keeps going through pauses (restarts Chrome's early stops), "Still listening…" hint, ends after 8 s silence
- [x] Sample consultation written in Hindi/Kannada/Telugu/Tamil (offline); others translated; never English by mistake; ends on Summary automatically
- [x] My Conversations: in-app "Delete permanently?" confirmation; "Share summary (coming soon)"; voice search opens a single match
- [x] Save before close (pagehide / tab hidden / end / idle); close prompt "I have not heard anyone for a while…"
- [x] Replay in original languages (summary + instructions in user's language; full conversation line by line)
- [x] Slower speech rate for elderly listeners; more conversation names (Diabetes follow-up, Blood pressure check, Stomach pain…)

## Voice UX fixes (30 Nov)
- [x] Home flow: Language → Name (optional, "Continue without name") → Doctor? → Start / My Conversations (link on every step); no resume card
- [x] Greeting spoken once; then only questions in the chosen language
- [x] Language detection: say the language name ("Kannada", "कन्नड़") at the greeting; then the chosen language's recogniser is used (kn-IN, ta-IN, te-IN…)
- [x] Listening: 15 s silence before finishing in conversations (hint after 4 s); short answers on Home finish after 3 s
- [x] Button: "🎤 Speak in Kannada" (detected language)
- [x] Sample player: Play / Pause (exact position) / Resume / Stop
- [x] Search by name, title, symptoms, native words (+ English translation); voice search in the chosen language
- [x] Saved records store title, user name, both languages; replay uses original-language voices
- [x] End of session asks "Would you like to save this conversation?" (Save / Don't save, voice or tap); safety copy on app close marked "not confirmed"
- [x] Pronunciation: "Vaani Setu" in every language

## Streamlined flow + voice fallbacks (30 Nov)
- [x] Home: Language → Start Consultation / My Conversations (name/role screens removed)
- [x] "Speaking as: User (Guest) · Add name · I am the doctor" strip at the top of the consultation
- [x] Consultation always uses the Home language (localStorage vanisetu.lang) for listening (kn-IN, te-IN…)
- [x] TTS fallback: utterance.lang = voice actually used; no native voice → Devanagari transliteration read by Hindi voice → else English meaning by English voice; safety timer so onEnd never hangs
- [x] Mobile app frame: top bar + bottom navigation (Home · Consult · My Conversations), max width 430 px
- [x] Build passes, 27/27 checks

## QA audit follow-up (30 Nov)
- [x] Expected answer stored on the record when the doctor confirms (shown in history before teach-back)
- [x] Clear note when a language has no voice on the device (Hindi-voice reading or English meaning)
- [x] Summary card never near-empty ("Problem: not described yet", "No medicine instructions were given")
- [x] Step bar marked as progress only (not buttons)
- Audit items already fixed or not bugs: teach-back reads expectedUnderstanding/liveFacts (works); "kn" → "kn-IN" via languages.ts; #typed has a <label>; sample is written in kn/te/ta/hi; Share stays "coming soon" by decision

## Post-fix QA follow-up (30 Nov)
- [x] My Conversations cards: View / Continue / Delete only (no disabled Share button); sharing shown once as "Coming next" note
- [x] /teachback opened directly loads the latest saved conversation with a confirmed instruction (adds samples on a fresh browser) – no dead end
- [x] Summary: note when the device has no voice for the user's language (Hindi voice reading or English meaning)

## Hands-free voice + language fixes (30 Nov)
- [x] "Kannada" heard as "Canada"/"कनाडा" now maps to Kannada (plus variants for Telugu, Tamil, Odia, Bengali…)
- [x] Home: one short female welcome → say your language → start
- [x] Consultation card in English + user's language (Kannada, Hindi, Telugu, Tamil, Marathi, Bengali…)
- [x] Hands-free: auto-translate after ~6 s pause (no confirm question), then listen to the doctor, then the user…
- [x] Clarification only when recognition confidence is low, asked once in the same language
- [x] Saying a language name ("Telugu") switches that person's language and listening
- [x] Better voices preferred (Natural/Online/Google); native voices at a natural pace
- [x] Sample narration: user speaks → VANISETU translates → doctor speaks → VANISETU translates, with "Now:" caption; user male voice, doctor female voice
- [x] Build + 27/27 checks; browser tests: Canada→Kannada, hands-free loop kn→en→kn, clarify, switch to Telugu, narration order

## Native-language summary + voices (30 Nov)
- [x] Summary opens with the user's own language: "ನಿಮ್ಮ ಸಾರಾಂಶ / Your summary", "What you told the doctor" (their own words), "What the doctor told you" (in their language); English record "For the doctor" below
- [x] Summary text built from what was said + written phrases (hi/kn/te/ta/mr/bn) – works offline, no English mixed in
- [x] Details replay uses the same native summary
- [x] Only real symptom lines recorded as symptoms (not "Hello doctor")
- [x] Voice check panel: ✅ natural voice / ⚠️ Hindi-voice fallback per language, with ▶ Test
- [x] "For you · ನಿಮಗಾಗಿ" label on translations for the user
- [x] Tap overlay can't loop; top bar "📂 My Conversations" on one line
- [x] Removed unused components/Placeholder.tsx

## Native voices, all-language texts, notebook fixes (30 Nov)
- [x] Voice choice: exact locale + "Online (Natural)" / Google voices first (e.g. Microsoft Sapna – Kannada in Edge); waits for the voice list before the greeting
- [x] Better fallback re-writing for Hindi voice (short e/o, Tamil ழ/ற/ன, Malayalam chillu)
- [x] Written screen texts, prompts and the full sample consultation for Marathi, Bengali, Malayalam, Gujarati, Punjabi, Odia (offline, no English substitution)
- [x] "User speaks" language switch on the consultation card (mic follows it at once)
- [x] No overlapping voices: speech stops on every page change; no voice while saving; greeting once per visit
- [x] Step bar caption explains Speak / Doctor check / Verify / Summary; sample says the doctor lines are scripted, VANISETU never advises
- [x] Conversation names in the user's language on My Conversations; search in any language finds them (ಜ್ವರ / बुखार → fever)
- [x] UI polish: teal gradient top bar, soft cards, pulsing mic while listening; voice check shows the voice name

## Final pre-submission pass (30 Nov)
- [x] docker-compose port 3000:80 (app at http://localhost:3000), docs updated
- [x] README rewritten: run, judge tour, how it works, Wispr Flow use, dependencies + fallbacks, hackathon checklist, limits
- [x] Unknown URLs redirect to Home (no blank page)
- [x] Route sweep (Chrome-like and Firefox-like browsers): no console errors, no blank screens, bottom bar never covers the last button
- [x] Decided NOT to add the unofficial Google translate_tts audio endpoint (undocumented, may be blocked, would send patient words to a third party)
- FEATURE FREEZE: only bug fixes from here

## Voice flow fixes + icon (30 Nov)
- [x] Saying "start" in Kannada (ಶುರು / ಸ್ಟಾರ್ಟ್ / ಪ್ರಾರಂಭ…) and in every language now starts; if not understood, VANISETU asks once more
- [x] Hands-free loop: if nobody speaks for ~12 s it listens for the other person (user ↔ doctor), up to ~1 minute; unclear speech while waiting for the doctor → asks the user to repeat in their language; "🧑 User speaks / 🩺 Doctor speaks" buttons while listening
- [x] My Conversations starts empty; "Add sample conversations" adds them on request (teach-back offers the same button)
- [x] Opening Consult directly: user says their language → "Doctor, the user's language seems to be Kannada. Is that right?" → yes/no by voice or tap
- [x] New VANISETU icon (two speech bubbles joined by a bridge) as favicon, app icon, header and home logo

## Responsive + bilingual + hands-free by default (30 Nov)
- [x] Responsive layout: phone = app (top bar + bottom nav); tablet/laptop = website (header with Home · Consult · My Conversations, wide content)
- [x] Home step 2 and key consultation buttons in the chosen language + English (ಪ್ರಾರಂಭಿಸೋಣವೇ? / Shall we start?)
- [x] "Start" understood loosely: start conversation, ಸ್ಟಾರ್ಟ್ ಕಾನ್ವರ್ಸೇಷನ್, ಸಮಾಲೋಚನೆ ಶುರು ಮಾಡಿ, स्टार्ट करो…
- [x] Consultation starts listening automatically (invites the user in their language); sample consultation takes over from live listening

## Last session
Added language picker, live on-device translation, live safety check and live teach-back, Wispr Flow docs. Scripted and live flows tested end to end.
