# VANISETU

**No Patient Lost in Translation.**

VANISETU is a voice-first conversation assistant for people who don't share a language – built first for healthcare (India Runs on Voice hackathon, Scaler × Wispr Flow, Round 2, theme *Healthcare access*). One phone or laptop, two people, any of 11 Indian languages.

> Prototype: all sample data is fictional. VANISETU does not diagnose or give medical advice. It only carries what people said.

## What it does

1. **Greets you by voice, once.** On opening, VANISETU says hello in all 11 languages and asks you to say your language ("Kannada", "Tamil"…) or hello, then asks: start a consultation, or see previous conversations? Name and role are optional at the top of the consultation ("Speaking as: User (Guest)"). ("Tap anywhere to start" appears only if the browser blocks sound.)
2. **Hands-free conversation.** One tap: it listens, translates by itself after a short pause (about 6 s), reads it aloud, then listens to the other person. It only asks a question (in the same language) when it did not understand clearly. Screen texts are in English and the user's language. 
3. **Detects who spoke and which language.** The doctor's language = doctor; the user's language = user; a new language is picked up automatically. Unsupported languages get a spoken list of supported ones.
4. **Translates both ways, aloud** (if the device lacks a Telugu/Kannada voice, the text is read by the Hindi voice in Devanagari letters, close to native sounds) – the user's words for the doctor and the doctor's reply for the user – in a voice that matches the speaker (male/female, estimated from pitch).
5. **Checks risky instructions with the doctor.** Doses, how often, food timing, duration and warnings must be confirmed before translating ("Doctor confirmed: 1 tablet, 2 times a day, after food"). The translation is checked back into English so numbers can't change silently. Prescription shorthand (OD, BD, TDS) is spelled out.
6. **Verifies understanding (teach-back).** The user repeats the instruction in their own words; every detail must be there. "Yes"/"haan" alone never counts.
7. **Flags urgent words** (chest pain, breathing difficulty, stroke signs…) for the doctor. It flags; it never diagnoses.
8. **Asks before saving.** Say **"end"** (or stay silent) and it asks "Would you like to save this conversation?" – Save / Don't save. If the app is closed mid-way, a safety copy is kept (marked "not confirmed"). The summary is shown and read **in the user's language**.
9. **My Conversations.** Each conversation gets a name ("Fever consultation · Chandan", "General discussion"), with **View, Continue, Delete** (with confirmation) and **Share summary (coming soon)**. Find one by name, illness or words in any language – typed or spoken.
10. **Sample consultation (2 minutes).** A complete fever consultation – greeting, symptoms, questions, instructions, teach-back, summary – in the chosen languages (Hindi, Kannada, Telugu, Tamil built in and offline).
11. **Replay in the original language** – summaries in the user's language, full conversations line by line in the language each person spoke.

## Best voice quality

Translations sound native only if the device has a voice for that language. Chrome on Windows usually has only English and Hindi voices, so other languages fall back to the Hindi voice (understandable, but less natural). For the best sound:
- **Windows:** Settings → Time & language → Language & region → add Kannada / Telugu / Tamil… → Language options → install the speech/voice pack if offered.
- **Android Chrome:** Settings → Accessibility → Text-to-speech → Google speech engine → install voice data for the language.
- **Microsoft Edge** offers "Natural" online voices for many Indian languages; VANISETU prefers Natural/Online voices automatically when present.

## Run it (no keys needed)

```bash
docker compose up --build
```

Open **http://localhost:5173**. No `.env` file or API keys are needed.

Without Docker: `cd frontend && npm install && npm run dev`.

Best in **recent desktop Chrome** (voice input, on-device translation and language detection are built into Chrome and free). Other browsers: typing + sample consultation.

## How we used Wispr Flow

- **Building:** prompts, specs and documentation were dictated with Wispr Flow (see `docs/wispr-flow-log.md`, `docs/prompts-used.md`).
- **In the app:** the doctor can dictate into the text box with Wispr Flow; VANISETU then detects the language and runs its checks.

Wispr helps capture what was said. VANISETU makes sure it was understood.

## Architecture (Round 2)

```
Voice / typed text
   ▼
React app in the browser (no backend, by design)
   ├─ prompts.ts      greetings, spoken questions, command words (start, end, share…)
   ├─ speech.ts       natural listening (waits, live words, silence end), read-aloud, pitch → voice gender
   ├─ detector.ts     language detection (Indian scripts offline + Chrome Language Detector)
   ├─ translator.ts   on-device translation (Chrome Translator), via English if needed
   ├─ safety.ts       finds dose/frequency/food/duration/warnings, teach-back comparison, urgent words
   ├─ mockAI.ts       sample lines and demo options (always work offline)
   ├─ sampleScript.ts 2-minute sample consultation
   └─ storage.ts      auto-save in localStorage (current conversation + My Conversations)
```

Next phase: FastAPI backend, PostgreSQL/Supabase with consent and encryption (DPDP Act 2023), medical-grade speech/translation services, real WhatsApp/SMS sharing.

## Screens

Home (voice welcome) · Conversation (with doctor check) · Verify Understanding · Summary · My Conversations · Conversation details.

## Tests

```bash
cd frontend && npx tsx test-mock.ts   # 27 automatic checks
```
Manual cases: `docs/test-plan.md`. How every flow works: `docs/how-it-works.md`. Judge answers: `docs/judge-qa.md`.

## Known limits

- The microphone must be told a language before it listens; VANISETU uses the expected speaker's language and learns new ones from what is said.
- Voice gender is an estimate; it depends on voices installed on the device.
- Teach-back checks instruction recall with rules, not AI comprehension.
- Data stays in one browser on one device; sharing is planned, not built.
- Native-language sample text should be reviewed by native speakers.

## Problem evidence

A Bengaluru study by Kozan, Siddaiah and Dasgupta reported that most patients had no professional interpreter and relied on informal translators, and that language barriers led to perceived misdiagnosis and medicines taken at the wrong time. Verify figures against the original paper before quoting them.
