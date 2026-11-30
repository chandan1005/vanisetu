# VANISETU – Manual test plan

| ID | Area | Steps | Expected result | Pass/Fail |
|---|---|---|---|---|
| V11 | Welcome | Say "Kannada" at the greeting | Continues in Kannada (not Hindi); no second greeting | |
| V12 | Welcome | Say "skip" at the name question | Goes to "Are you the doctor?" | |
| V13 | Sample | Play → Pause → wait → Resume → Stop | Pause keeps position; Stop ends | |
| V14 | End | Say "end" → "don't save" | Back to Home; not in My Conversations | |
| V15 | Search | Type "ಜ್ವರ" | Kannada fever conversation found | |
| H01 | Welcome | Say "Kannada" (even if heard as "Canada") | Kannada chosen | |
| H02 | Voice | Tap Speak in Kannada, speak, stop talking ~7 s | Translates by itself, reads aloud, then listens to the doctor | |
| H03 | Voice | Mumble | "Sorry, I did not understand clearly…" in Kannada, then listens again | |
| H04 | Voice | Say "Telugu" | Switches to Telugu listening and replies | |
| H05 | Sample | Play sample | "Now:" caption: user speaks → VANISETU translates → doctor speaks → VANISETU translates | |
| H06 | Language detection | Select Kannada; type a Hindi or English sentence as the user | Preferred language stays Kannada; doctor receives their-language translation and user sees Kannada copy | |
| V00 | Welcome | Open app (Chrome, sound on) | Greets in all languages, then listens without a tap; if blocked → "Tap anywhere to start" | |
| V01 | Welcome | Say "नमस्ते" | Continues in Hindi: "आपका नाम क्या है?" | |
| V08 | Sample | Choose Kannada user → Play sample | Kannada lines (offline), ends on Summary automatically | |
| V09 | History | Delete | "Delete permanently?" Yes/No | |
| V10 | Replay | Details → Replay full conversation | Each line in its original language | |
| V02 | Welcome | Say "mera naam Chandan hai", then "nahi", then "start" | Conversation opens with Chandan · Hindi | |
| V03 | Sample | Play sample consultation | ~2 min conversation in chosen languages, read aloud | |
| V04 | Command | Say or type "end" | Summary opens, "Saved automatically", summary in user language | |
| V05 | History | My Conversations → search "insulin" | Only the insulin conversation | |
| V06 | History | Delete / Continue | Deletes after confirm / reopens conversation | |
| V07 | Idle | Stay silent 60 s | "Are you still talking?" card + spoken question; 120 s → summary | |
| T01 | Setup | No .env, `docker compose up --build`, open localhost:3000 | Home loads; "AI key not set"; live translation status shown | |
| T02 | Home | Pick Patient Hindi, Doctor English → Start Consultation | Header shows Hindi (हिन्दी) and English | |
| T03 | Home | My Consultations | List opens | |
| T04 | Demo | Patient: Hold to speak | Bubble "demo", AI translation "I have had fever for three days" | |
| T05 | Demo | Doctor: Hold to speak | Safety check with 2 options + Repeat, no translation yet | |
| T06 | Demo | Choose "1 tablet, two times a day (after food)" | Confirmed translation + "Confirmed: 1 tablet, two times a day (after food)" | |
| T07 | Demo | Doctor speak → Repeat | Popup closes, nothing added | |
| T07b | Live | Choose Kannada patient, Telugu doctor → Consultation → Prepare languages | All pairs show "ready" (first time may take a minute) | |
| T07c | Auto | Home: Patient "Detect automatically", Doctor English → type "ನನಗೆ ಎರಡು ದಿನದಿಂದ ಜ್ವರ ಇದೆ" → Send | "Patient language detected: Kannada"; translated to English; read aloud | |
| T07d | Auto | Type an English instruction → Send | Treated as doctor; safety check chips; translated to Kannada | |
| T07e | Auto | Type a Telugu sentence → Send | "Patient language detected: Telugu"; next replies in Telugu | |
| T08 | Live | Type "I have headache since yesterday" → Patient said this | Live bubble with translation (or clear "Not translated" message if unavailable) | |
| T09 | Live/Wispr | Dictate with Wispr Flow "Take one tablet twice daily after food for five days" → Doctor said this | Safety check with chips: dose 1 tablet, 2 times a day, after food, 5 days | |
| T10 | Live | Yes, these are correct | Translated into patient language, "Confirmed: …" line | |
| T11 | Live | Type "Please drink water" → Doctor said this | Translated directly (no risky details) | |
| T12a | Voice | Tap to speak, say a Hindi sentence, stop talking | Words appear live; after ~2.5 s "Ravi said: …" + spoken question "क्या मैं इसका अनुवाद करूँ…" | |
| T12b | Voice | Answer "haan" by voice | Translates without tapping | |
| T12c | Voice | Tap + Say more, add a sentence | Both parts joined, then Translate | |
| T12d | Voice | Doctor replies in English | Hindi translation shown and read aloud | |
| T12e | Auto-save | Close the tab mid-consultation, reopen | Home shows "Unfinished consultation – Continue" | |
| T12 | Mic | Tap and speak (Patient, Hindi), speak a sentence | Button turns red while listening, stops by itself, text translated; next turn shows Doctor | |
| T13 | Mic | Tap and speak, stay silent, or tap ■ Stop listening | "I didn't hear anything…" message; status back to Ready (never stuck) | |
| T13b | Mic | Switch to doctor / patient | Next-to-speak card and listening language change | |
| T14 | Teach-back | Demo path: Hold to speak → Explain again → Patient repeats | Mismatch, then Understood | |
| T14b | Teach-back | Answer "haan" | Mismatch + "The patient only said yes…" | |
| T14c | Teach-back | Answer "morning and night" (instruction 1 tablet, 2 times a day, after food) | Mismatch, Missed: 1 tablet, after food | |
| T14d | History | First visit to My Consultations on a fresh browser | 6 sample consultations: Low, Medium, High, Not checked, Urgent | |
| T15 | Teach-back | Live path: answer "one tablet at night" | Mismatch, Missed lists 2 times a day / after food / 5 days | |
| T16 | Teach-back | Live: answer "one tablet morning and night after food for five days" | Understood | |
| T17 | Summary | Continue → Save | "Saved ✓ as C00x", status Verified | |
| T18 | History | Refresh page | Saved item still there | |
| T19 | Details | Replay instructions | Read aloud, or "Audio not available on this device" | |
| T20 | Errors | Open /history/C999 and /teachback with no consultation | Not found / finish safety check first | |
| T21 | Fallback | Open in Firefox/Edge (or no Translator) | "Live translation: not available"; demo lines still work | |
| T22 | Mobile | Open on phone (same Wi-Fi), repeat T02–T07 | Layout fits; buttons easy to tap | |

## Before recording the video
- [ ] Demo reset done (clean list)
- [ ] Chrome up to date; live translation status "available"; run T08 once so language packs are downloaded
- [ ] Wispr Flow running and tested on the text field
- [ ] Volume on; browser zoom 100%; notifications off
