# How VANISETU works – every flow

## Flow 0 – Voice welcome (Language → Start)
1. One short welcome in a **female voice**: "Welcome to VANISETU. Please say your language, for example Kannada, Tamil or Hindi, and I will translate for you." Then it listens. Language names are matched even when the listener mishears them ("Canada"/"कनाडा" → Kannada, "तेलुगू" → Telugu, "उड़ीसा" → Odia…). Greeting buttons are a one-tap fallback.
2. "Shall we start a consultation, or see your previous conversations?" → Start Consultation / My Conversations.
3. Top of the consultation: "Speaking as: User (Guest) · Add name · I am the doctor" (optional).

## Flow 1 – Start
1. **Home**: the doctor sets up once: patient name (optional), patient language (default **Hindi**; switches automatically), doctor name and doctor language (default English).
2. The Home screen shows two status lines:
   - "AI key not set: using scripted demo lines" (Round 2 rule: no keys).
   - "Live translation: available" (recent desktop Chrome) or "not available" (other browsers).
3. Tap **Start Consultation**. A new consultation is created with the fictional facility "Sample Government PHC, Bengaluru (demo)" and "Dr. Demo". If live translation is available, language packs start downloading in the background.

## Before a live demo – Prepare languages
Chrome downloads a translation language pack only after a tap. On the Consultation screen, tap **Prepare languages** and wait until every pair shows **ready** (for example "kn → te: ready"). Start Consultation and every speak/send button also start the download, but the first sentence may fail with "language pack is still downloading" until it finishes. Do this once per language pair on the demo laptop before recording.

## Flow 2 – Demo lines (scripted, always works)
Use this for the recorded video and as the backup on stage.
The demo lines themselves are fixed: a Hindi patient sentence and an English doctor sentence. Their meaning is written in English. If languages are prepared, VANISETU shows and reads that meaning in the listener's chosen language; if not, it shows English. For a demo that matches the lines exactly, choose Hindi (patient) and English (doctor).
1. **Patient: Hold to speak** → status Listening → Understanding → Speaking → bubble "Mujhe teen din se bukhar hai" with AI translation "I have had fever for three days". It is read aloud.
2. **Doctor: Hold to speak** → "Take two tablets after food" contains a dose, so **no translation yet** → **Safety check** popup: "1 tablet, two times a day (after food)" / "2 tablets together, once a day (after food)" / Repeat.
3. Choose **1 tablet, two times a day (after food)** → "AI translation (confirmed): Take one tablet two times a day, after food" + "Confirmed: 1 tablet, two times a day (after food)". Read aloud to the patient.
4. **Repeat** closes the popup without translating (doctor speaks again).

## Flow 3 – Hands-free conversation (real users)
1. The card is shown **in English and in the user's language** (e.g. "🎤 ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ / Speak in Kannada – tell the doctor how you are feeling, I will translate").
2. Tap **🎤 Speak in Kannada** once. VANISETU listens in the user's language; words appear live. After **about 7 seconds of silence** it translates **by itself** and reads it aloud for the doctor – no "shall I translate?" question, no typing.
3. During each handoff, the consultation screen shows whether it is the user's or doctor's turn and the language expected for that turn. VANISETU alternates turns automatically; the cue identifies the expected speaker, not the person's voice.
4. Then it **listens to the doctor automatically** (doctor's language), translates the reply into the user's language and reads it aloud, then listens to the user again – a hands-free loop.
5. It only asks something when needed: if it did not understand clearly (low recognition confidence), it says in the same language: "Sorry, I did not understand clearly. Please say it again. If you speak another language, say its name." – once – then listens again.
6. **Another language:** a confidently detected sentence in another supported language is translated from that source language for the other person. For a user who selected Kannada, the doctor receives the doctor's-language translation and the user also sees a Kannada translation; Kannada remains the user's preferred language. Saying a language name on its own ("Telugu", "ತೆಲುಗು", "తెలుగు") or using the selector changes the preferred listening language. The browser microphone listens in one selected locale at a time, so it may not recognize speech in a different language; typed/dictated text can still be detected and translated.
6. Doctor instructions with doses still pause for the **Quick check with the doctor** (one tap), then the loop continues.
7. **✓ Done – translate now** finishes early; **■ Stop listening** pauses the loop. Say "end" to finish (save / don't save).
8. Voices: the greeting is female; translations use a voice matching the speaker (male/female from voice pitch). Natural/Online voices are preferred. Without a native voice, the Hindi voice reads the text in Devanagari letters (sounds less native) – install a native voice for the best sound (see README).

## Flow 4 – Teach-back
1. **Check understanding** (enabled after a confirmed instruction) → shows the instruction in the patient's language.
2. **Ask patient to repeat** → the instruction is read aloud.
3. The patient answers by **mic**, by typing/dictating, or (demo) **Patient: Hold to speak**.
   - Every key detail must be repeated: **dose, how often, food timing, duration and warnings**. "Morning and night" counts as two times a day, but on its own it misses the dose and food timing, so it is a **Mismatch** (Missed: 1 tablet, after food).
   - Answers like "yes", "haan", "ok" or "हाँ जी" never count. VANISETU says: *"The patient only said yes. Ask them to say the instructions in their own words."*
   - After 3 failed tries it suggests a human interpreter, a family member, or writing the instructions down.
   - Demo answers: "One tablet at night" → Mismatch; then "One tablet in the morning and one at night, after food" → **✓ Understood**.
   - Live: the answer is translated to English and compared with the confirmed facts. Missing facts are listed under **Missed**. "Morning and night" counts as "2 times a day".
4. **Explain again** reads the instruction again → patient repeats → **✓ Understood**.
5. **Continue to Summary**.

## Status words shown to users
- **Understood ✓** – the patient repeated the instructions correctly.
- **Needs re-explaining** – the last answer did not match; explain again before the patient leaves.
- **Not checked** – teach-back was skipped.

## Communication risk (shown on Summary, Details and history)
- 🟢 **Low** – understood the first time.
- 🟡 **Medium** – understood after re-explaining, or teach-back skipped.
- 🔴 **High** – last answer still did not match.
It describes understanding only, never a medical assessment. "Why VANISETU flagged this" shows what the patient said, what was expected, what was missed and the reason.

## Flow 5 – Summary and save
Facility, doctor, date/time, language pair, symptoms, confirmed instructions, Understanding status (Verified / Mismatch / Not checked), last answer and attempts. **Save consultation** → "Saved ✓ as C001" → **View My Consultations**.

## Sample consultations (for judges)
On the first visit, **My Consultations** shows six fictional sample consultations covering every outcome:
1. Kannada fever, understood first time → 🟢 Low
2. Odia stomach pain, frequency wrong then understood → 🟡 Medium
3. Hindi insulin, patient says "10 ml" instead of "10 units" → 🔴 High
4. Telugu cough syrup with "do not drive" warning, teach-back skipped → 🟡 Not checked
5. Tamil chest pain → ⚠ Urgent words flagged
6. Hindi fever, patient first says only "हाँ जी" → rejected, then understood → 🟡 Medium
"Demo reset: delete all" clears them; "Add 6 sample consultations" brings them back. Native-language lines are sample text: have a native speaker check them before a public demo.

## Flow 6 – History and details
- **My Consultations**: saved list (stays after refresh). "Demo reset: delete all" clears it before recording.
- **Details**: full record, conversation with live/confirmed labels, **▶ Replay summary** and **▶ Replay instructions** (browser voice, or "Audio not available on this device").

## What to say if asked
- **Is this real AI?** Demo lines are scripted; real speech uses Chrome's on-device translation. The product's value is the safety layer around translation: confirm before translate, then teach-back.
- **Where is Wispr Flow used?** We built by dictating with Wispr Flow, and the doctor dictates instructions with Wispr Flow into VANISETU, which triggers the safety check.
- **Why no backend?** Round 2 must start with no keys and be reliable in a live demo. Backend and database are next.

## Sample consultation (~2 minutes)
"▶ Play sample consultation" plays a complete fever consultation with no more taps: greeting → symptoms → temperature → other symptoms → other medicines → instructions (doctor confirmed) → advice → teach-back (verified) → thanks → **Summary opens automatically** (saved). Lines are written in Hindi, Kannada, Telugu and Tamil (work offline); other languages use on-device translation. If a language isn't ready, it says so – it never plays English instead.

## Replay
Details → "▶ Summary" and "▶ Instructions" are read in the user's language; "▶ Replay full conversation" reads every line in the language it was spoken.

## Closing a session
Say "end", tap "End conversation", or stay silent (60 s: "I have not heard anyone for a while…"; 2 min: closing). VANISETU then asks **"Would you like to save this conversation?"** – say "save" / "don't save" or tap **💾 Save / Don't save**. No answer for 1 minute → saved (safer than losing it). If the tab closes or the phone locks mid-conversation, a safety copy is kept and marked "Kept automatically when the app closed (not confirmed)" in My Conversations; delete it there if unwanted.

## Sample consultation narration
Every exchange is shown and spoken in order, with a "Now:" caption: **🧑 user speaks (Kannada, male voice) → 🤖 VANISETU translates into English → 🩺 doctor speaks (English, female voice) → 🤖 VANISETU translates into Kannada**.

## Sample player
▶ Play · ⏸ Pause (keeps the exact position) · ▶ Resume · ■ Stop (ends immediately, nothing more is added).

## Search
My Conversations finds by person name, conversation title, symptoms, or words in any language ("Chandan", "yesterday fever", "ಜ್ವರ"). Native words are also translated to English so "ಜ್ವರ" finds "fever". The 🎤 listens in the language chosen on Home. A single match opens directly.

## Pronunciation
The name is spoken as "Vaani Setu" (and वाणी सेतु / ವಾಣಿ ಸೇತು / வாணி சேது … in each language) instead of being spelled out.
