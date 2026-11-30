# VANISETU – No Patient Lost in Translation

A voice-first assistant that lets a patient and a doctor who don't share a language talk through one phone or laptop – and checks that the patient really understood. Built for **India Runs on Voice (Scaler × Wispr Flow), Round 2 – Healthcare access**.

> **Prototype.** All sample data is fictional. VANISETU never diagnoses or gives medical advice – it only carries what people say and checks understanding.

## Run it (one command, no keys)

```bash
docker compose up --build
```

When it is ready, the terminal prints:

```
VANISETU is running.  Open:  http://localhost:3000
  - Use Google Chrome or Microsoft Edge (voice input needs Chromium).
  - For the most natural Kannada / Telugu / Tamil / Malayalam voices, open it in Microsoft Edge.
```

Open **http://localhost:3000**. No `.env` file and no API keys are needed (`frontend/.env.example` only documents this). If port 3000 is busy, change both `3000` values in `docker-compose.yml`.

Without Docker: `cd frontend && npm install && npm run dev` (opens on port 5173).

**Browsers:** best in **Google Chrome or Microsoft Edge** (voice input and on-device translation are built into Chromium). In other browsers typing and the sample consultation still work. For the most natural Indian voices, use **Edge** (free Microsoft "Natural" voices: Sapna – Kannada, Shruti – Telugu, Pallavi – Tamil, Swara – Hindi…).

**Layout:** on phones VANISETU keeps a compact, app-like screen with bottom navigation; on desktop it expands into a wider web layout with navigation in the header.

## 2-minute tour for judges

1. Open the app. Tap once if asked ("Tap anywhere to start") – browsers need one touch before sound.
2. Say your language ("Kannada") or tap **ನಮಸ್ಕಾರ** → **Start Consultation**.
3. Tap **▶ Play sample consultation**: a full fever consultation in Kannada ↔ English. The **"Now:"** caption shows every step: user speaks → VANISETU translates → doctor speaks → VANISETU translates → doctor confirms doses → user repeats back → ✅ verified → summary in Kannada.
4. Open **My Conversations**: six sample conversations show every outcome – understood, needed re-explaining, insulin "10 ml vs 10 units" (high risk), not checked, urgent chest pain.
5. Try it live: tap **🎤 Speak in Kannada**, speak, pause ~7 s – it translates and then listens to the doctor.

## How it works

| Step | What happens |
|---|---|
| **Welcome** | One short spoken welcome; the user says their language (even "Canada" is understood as Kannada) or taps it. Then: start a consultation or open previous conversations. |
| **Hands-free conversation** | One tap starts a loop: listen in the user's language → after ~7 s of silence translate and read aloud for the doctor → listen to the doctor → translate and read aloud for the user. Screen text is shown in English **and** the user's language. |
| **Speaker handoff** | A clear cue shows whether VANISETU is listening for the user or doctor, with the expected language; turns continue automatically. |
| **Who and which language** | The doctor's language = doctor, the user's chosen language stays the user's language. If a user's sentence is confidently detected in another supported language, VANISETU translates it for the doctor and also shows a copy in the user's chosen language. Saying another language's name ("Telugu") or using the one-tap "User speaks" selector changes the preferred language. |
| **Asks only when needed** | If speech was unclear, it asks once in the same language to repeat. |
| **Doctor check** | Any instruction with a dose, frequency, food timing, duration or warning pauses for the doctor to confirm ("1 tablet, 2 times a day, after food, 5 days") before the patient hears it. The translation is checked back into English so numbers can't change silently. Shorthand like BD/TDS is spelled out. |
| **Verify understanding (teach-back)** | The user repeats the instruction in their own words, in any language. Every detail must be there; "yes/haan" alone never counts; after 3 tries it suggests an interpreter. |
| **Urgent words** | Chest pain, breathing difficulty, stroke signs etc. raise a red banner for the doctor. It flags; it never diagnoses. |
| **Summary** | First in the user's own language (their words, the doctor's words, whether they understood), read aloud; then an English record for the doctor with communication risk (Low/Medium/High), reasons and a timeline. |
| **My Conversations** | Saved after asking "Would you like to save this conversation?". Names in the user's language; search by name, illness or words in any language (ಜ್ವರ / बुखार finds "fever"); View, Continue, Delete; replay in the original languages. |

### Architecture

```
Browser only (React + TypeScript). No backend, no database, no keys.
  speech.ts      Web Speech API: listening (silence detection), read-aloud (best natural voice, Hindi-voice fallback)
  detector.ts    language detection (Indian scripts offline + Chrome Language Detector)
  translator.ts  Chrome on-device Translator (via English when needed)
  safety.ts      dose / frequency / duration / warning extraction, teach-back comparison, urgent words
  sampleScript   2-minute sample consultation written in all 10 Indian languages (works offline)
  storage.ts     localStorage (conversations stay on this device)
```

## How we used Wispr Flow

- **To build it:** product specs, the prompts we gave our AI coding assistants, and documentation were dictated with Wispr Flow (`docs/wispr-flow-log.md`, `docs/prompts-used.md`).
- **In the product:** the doctor can dictate into the **"Type or dictate what was said"** box with Wispr Flow (any language). VANISETU then detects the language, runs the doctor check on doses, and translates – so a doctor who prefers dictation gets the same safety checks as live speech.

*Wispr Flow helps capture what was said. VANISETU makes sure it was understood.*

## What it depends on (and what if it stops)

| Dependency | Cost | If it becomes costly or stops |
|---|---|---|
| Browser speech recognition (Web Speech API) | Free | Typing / Wispr Flow dictation still works; sample consultation works offline. Next: on-device models (e.g. Whisper-class) or Bhashini. |
| Chrome on-device Translator & Language Detector | Free, on device | Written phrases and the sample work offline; can switch to Bhashini / IndicTrans2. |
| Browser voices (speech synthesis) | Free | Falls back to the Hindi voice reading the text, or English meaning; text is always on screen. |

Patient words never leave the device except what the browser's own speech service needs.

## Hackathon checklist

- Public GitHub repo · `docker-compose.yml` starts the app on **port 3000** · no secret keys, `.env.example` included · app shows its main screen without a `.env`.
- Original code written during the hackathon (~3,900 lines of TypeScript/TSX in `frontend/src`).
- Tests: `cd frontend && npx tsx test-mock.ts` (27 checks). Manual cases: `docs/test-plan.md`. Flow details: `docs/how-it-works.md`. Judge Q&A: `docs/judge-qa.md`.

## Known limits

- Natural-sounding Kannada/Telugu/Tamil… voices need a voice on the device (Edge, Android Google TTS, or a Windows language pack).
- A microphone set to one language can't recognise another spoken language by itself – the user says the language name or taps the selector.
- Teach-back checks instruction recall with rules, not AI comprehension.
- Written native-language texts should be reviewed by native speakers.
