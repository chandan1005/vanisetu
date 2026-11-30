import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import PageShell from "../components/PageShell";
import { matchUtterance, needsClarification, translateToPatient, expectedFor, factsFor } from "../mockAI";
import { clearCurrent, deleteConsultation, getCurrent, newConsultation, setCurrent, upsertConsultation } from "../storage";
import { canListen, captureSpeech, speakText, startListening, stopSpeaking, type CaptureSession, type Gender } from "../speech";
import { findLanguage } from "../languages";
import { getProgress, liveTranslationSupported, onProgress, translateText, warmUp } from "../translator";
import { detectLanguage, speakerForDetectedLanguage, warmUpDetector } from "../detector";
import { expandAbbreviations, extractFacts, urgentWords, compareFacts } from "../safety";
import { SAYS, languageFromWords, prompt } from "../prompts";
import { bi } from "../uiText";
import VoiceCheck from "../components/VoiceCheck";
import { SAMPLE_SCRIPT } from "../sampleScript";
import { LANGUAGES } from "../languages";
import type { Consultation as ConsultationData, Turn } from "../types";

// The scripted sentences for the sample consultation (always work, even offline).
const PATIENT_SENTENCE = "Mujhe teen din se bukhar hai";
const DOCTOR_SENTENCE = "Take two tablets after food";

const nowTime = () => new Date().toTimeString().slice(0, 8);
type Who = "patient" | "doctor";
const other = (w: Who): Who => (w === "patient" ? "doctor" : "patient");

// "Shall I translate, or is there more?" asked aloud in the speaker's language.
const ASK: Record<string, string> = {
  en: "Shall I translate this? Or is there anything more you want to say?",
  hi: "क्या मैं इसका अनुवाद करूँ? या आप कुछ और कहना चाहते हैं?",
  kn: "ನಾನು ಇದನ್ನು ಅನುವಾದಿಸಲೇ? ಅಥವಾ ಇನ್ನೇನಾದರೂ ಹೇಳಬೇಕೇ?",
  ta: "நான் இதை மொழிபெயர்க்கவா? அல்லது இன்னும் ஏதாவது சொல்ல வேண்டுமா?",
  te: "నేను దీన్ని అనువదించనా? లేదా ఇంకేమైనా చెప్పాలా?",
  mr: "मी याचे भाषांतर करू का? की तुम्हाला अजून काही सांगायचे आहे?",
  bn: "আমি কি এটা অনুবাদ করব? নাকি আরও কিছু বলবেন?",
};
const YES = /\b(yes|yeah|ok|okay|translate|haan|han|ha|ji|theek|thik)\b|हाँ|हां|जी|ठीक|अनुवाद|ಹೌದು|ಸರಿ|ஆமாம்|சரி|అవును|సరే|होय|हो\b|হ্যাঁ|ঠিক/i;
const MORE = /\b(no|more|wait|nahi|nahin|aur|ruko)\b|नहीं|नही|और|रुको|ಇಲ್ಲ|ಇನ್ನೂ|இல்லை|இன்னும்|లేదు|ఇంకా|नाही|अजून|না|আরও/i;

type Pending =
  | { kind: "scripted"; original: string; question: string; options: string[] }
  | { kind: "live"; original: string; english: string; facts: string[]; from: string; to: string };
type Retry = { speaker: Who; text: string; from: string; to: string };
type Phase = "idle" | "listening" | "confirm";

export default function Consultation() {
  const navigate = useNavigate();
  // Uses the language chosen on Home (never silently Hindi when the user picked Kannada).
  const [data, setData] = useState<ConsultationData>(() => {
    const existing = getCurrent();
    if (existing) return existing;
    // Opened directly: detect the user's language first.
    const fresh = { ...newConsultation("hi", "en"), langConfirmed: false };
    setCurrent(fresh);
    return fresh;
  });
  const [status, setStatus] = useState("Ready");
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState("");
  const [pending, setPending] = useState<Pending | null>(null);
  const [retry, setRetry] = useState<Retry | null>(null);
  const [packs, setPacks] = useState<Record<string, number>>(getProgress);
  const [turn, setTurn] = useState<Who>(() => {
    const last = [...(getCurrent()?.turns ?? [])].reverse().find((t) => t.speaker !== "system");
    return last ? other(last.speaker as Who) : "patient";
  });
  const [phase, setPhase] = useState<Phase>("idle");
  const [words, setWords] = useState("");
  const [hint, setHint] = useState("");
  const [captured, setCaptured] = useState<{ text: string; speaker: Who; gender: Gender } | null>(null);
  const [urgent, setUrgent] = useState<string[]>([]);
  const session = useRef<CaptureSession | null>(null);
  // Mirror of "captured" for event handlers (keeps side effects out of state updates).
  const capturedRef = useRef<{ text: string; speaker: Who; gender: Gender } | null>(null);
  capturedRef.current = captured;
  // The short "translate or say more?" listening; cancelled as soon as a button is used.
  const answerRef = useRef<{ stop: () => void } | null>(null);
  const askToken = useRef(0);
  function cancelAnswer() {
    askToken.current += 1;
    answerRef.current?.stop();
    answerRef.current = null;
  }
  const live = liveTranslationSupported();

  const dataRef = useRef(data);
  dataRef.current = data;
  const patient = findLanguage(data.patientLang ?? "hi");
  const doctor = findLanguage(data.doctorLang ?? "en");
  const pName = data.patientName || "User";
  const dName = data.doctorName || "Doctor";
  const nameOf = (w: Who) => (w === "patient" ? pName : dName);

  // Every change is saved immediately, so closing the app or switching off the phone loses nothing.
  useEffect(() => setCurrent(data), [data]);
  useEffect(() => onProgress(() => setPacks(getProgress())), []);
  // If the tab is closed or the phone locks, save the conversation into My Conversations.
  useEffect(() => {
    const save = () => {
      const d = dataRef.current;
      if (d.turns.length === 0) return;
      const id = upsertConsultation(d, { draft: true }).id; // safety copy, marked "not confirmed"
      dataRef.current = { ...d, savedId: id };
      setCurrent(dataRef.current);
      setData((prev) => ({ ...prev, savedId: id }));
    };
    window.addEventListener("pagehide", save);
    const onHidden = () => document.visibilityState === "hidden" && save();
    document.addEventListener("visibilitychange", onHidden);
    return () => { window.removeEventListener("pagehide", save); document.removeEventListener("visibilitychange", onHidden); };
  }, []);
  useEffect(() => () => {
    autoLoop.current = false;
    sampleRunning.current = false;
    session.current?.stop();
    answerRef.current?.stop();
    stopSpeaking();
  }, []);

  function addTurns(turns: Turn[], extra: Partial<ConsultationData> = {}) {
    setData((prev) => ({ ...prev, ...extra, turns: [...prev.turns, ...turns] }));
  }
  const sys = (text: string): Turn => ({ speaker: "system", original: text, translation: "", time: nowTime() });

  function addPatientTurn(original: string, translation: string, symptom: string, isLive: boolean) {
    const found = urgentWords(symptom);
    if (found.length) {
      setUrgent((prev) => [...new Set([...prev, ...found])]);
      speakText(`Attention doctor: ${found.join(", ")}`, "en-IN");
    }
    setData((prev) => ({
      ...prev,
      urgent: found.length ? [...new Set([...(prev.urgent ?? []), ...found])] : prev.urgent,
      symptoms: symptom && !prev.symptoms.includes(symptom) ? [...prev.symptoms, symptom] : prev.symptoms,
      turns: [...prev.turns, { speaker: "patient", original, translation, live: isLive, time: nowTime() }],
    }));
  }

  function warmAll() {
    warmUpDetector();
    const d = dataRef.current;
    warmUp(d.patientLang ?? "hi", d.doctorLang ?? "en");
    warmUp(d.doctorLang ?? "en", d.patientLang ?? "hi");
  }

  // Reads a translation aloud in the listener's language, in a voice that matches the speaker.
  function sayTranslation(text: string, toCode: string, speaker: Who, english?: string) {
    const d = dataRef.current;
    const gender = (speaker === "patient" ? d.patientGender : d.doctorGender) ?? "unknown";
    const target = findLanguage(toCode);
    const voices = "speechSynthesis" in window ? window.speechSynthesis.getVoices() : [];
    if (voices.length && !voices.some((v) => v.lang.toLowerCase().startsWith(toCode))) {
      setNote(
        voices.some((v) => v.lang.toLowerCase().startsWith("hi"))
          ? `No ${target.name} voice on this device: the ${target.name} text is read by the Hindi voice (close to native sounds). The ${target.name} text is on screen.`
          : `No ${target.name} voice on this device: the meaning is read in English. The ${target.name} text is on screen.`
      );
    }
    speakText(text, target.speech, () => continueAfter(speaker), gender, false, english);
  }

  // Translates English text for a listener. Returns null if it cannot (never shows English instead).
  async function toListener(english: string, toCode: string): Promise<string | null> {
    if (toCode === "en") return english;
    try {
      return await translateText(english, "en", toCode);
    } catch {
      return null;
    }
  }

  // Safety: translate the patient's version back to English and check every number and detail survived.
  async function checkTranslation(translation: string, toCode: string, facts: string[]) {
    if (toCode === "en" || !facts.length) return;
    try {
      const back = extractFacts(await translateText(translation, toCode, "en"));
      const changed = facts.filter((f) => !f.startsWith("time:") && !back.includes(f));
      if (changed.length) {
        addTurns([sys(`⚠ Translation check: please make sure the patient heard “${changed.map((f) => f.split(": ")[1]).join(", ")}” correctly. Repeat it simply if needed.`)]);
      }
    } catch {
      /* the check itself could not run; the safety check and teach-back still apply */
    }
  }

  // ---------- Sample (scripted) lines ----------
  async function handleScripted(speaker: Who, text: string, result: ReturnType<typeof matchUtterance>) {
    const d = dataRef.current;
    if (speaker === "doctor") {
      const check = needsClarification(result.flags);
      if (check.needed) {
        setPending({ kind: "scripted", original: text, question: check.question, options: check.options });
        setStatus("Waiting for the doctor to confirm");
        return;
      }
    }
    const listener = speaker === "patient" ? d.doctorLang ?? "en" : d.patientLang ?? "hi";
    const out = await toListener(result.translation, listener);
    if (out === null) {
      addTurns([{ speaker, original: text, translation: "", time: nowTime() }, sys("Not translated yet: the language is still being prepared.")]);
      setRetry({ speaker, text: result.translation, from: "en", to: listener });
      return;
    }
    if (speaker === "doctor") addTurns([{ speaker, original: text, translation: out, time: nowTime() }]);
    else addPatientTurn(text, out, result.translation, false);
    sayTranslation(out, listener, speaker);
  }

  // ---------- Live sentences (any language) ----------
  async function handleLive(speaker: Who, rawText: string, from: string, to: string) {
    setStatus("Translating");
    const text = speaker === "doctor" && from === "en" ? expandAbbreviations(rawText) : rawText;
    try {
      const english = await translateText(text, from, "en");
      if (speaker === "doctor") {
        const facts = extractFacts(english);
        if (facts.length) {
          if (text !== rawText) addTurns([sys(`Shorthand spelled out: “${rawText}” → “${text}”`)]);
          setPending({ kind: "live", original: text, english, facts, from, to });
          setStatus("Waiting for the doctor to confirm");
          return;
        }
        const translation = await translateText(text, from, to);
        addTurns([{ speaker, original: text, translation, live: true, time: nowTime() }]);
        sayTranslation(translation, to, speaker, english);
      } else {
        const translation = await translateText(text, from, to);
        addPatientTurn(text, translation, english, true);
        sayTranslation(translation, to, speaker, english);
      }
      setRetry(null);
      setNote(`✓ Translated. ${nameOf(other(speaker))} can reply now.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Live translation failed.";
      addTurns([{ speaker, original: text, translation: "", live: true, time: nowTime() }, sys(`Not translated yet: ${message}`)]);
      setRetry({ speaker, text, from, to });
    }
    setStatus("Ready");
  }

  // ---------- Who spoke, in which language ----------
  // Selected languages identify each speaker; English defaults to the doctor, and new languages to the user.
  async function route(text: string, expected?: Who) {
    const d = dataRef.current;
    let doctorCode = d.doctorLang ?? "en";
    let patientCode = d.patientLang ?? "hi";

    const found = await detectLanguage(text, patientCode === "mr" ? "mr" : "hi");
    if (found.code === "unsupported") {
      const list = LANGUAGES.map((l) => l.name).join(", ");
      addTurns([sys(`This language is not supported yet. I support: ${list}.`)]);
      speakText(`Sorry, I do not support this language yet. I support ${list}.`, "en-IN");
      return;
    }

    const detectedSpeaker = speakerForDetectedLanguage(found.code, found.sure, doctorCode, patientCode);
    let speaker: Who = detectedSpeaker ?? expected ?? turn;
    if (detectedSpeaker && found.code) {
      const lang = findLanguage(found.code);
      if (detectedSpeaker === "doctor") {
        doctorCode = lang.code;
        if (d.doctorLang !== lang.code) {
          setData((prev) => ({ ...prev, doctorLang: lang.code, doctorLanguage: lang.name }));
          dataRef.current = { ...dataRef.current, doctorLang: lang.code, doctorLanguage: lang.name };
        }
      } else {
        patientCode = lang.code;
        if (d.patientLang !== lang.code) {
          setData((prev) => ({ ...prev, patientLang: lang.code, patientLanguage: lang.name }));
          dataRef.current = { ...dataRef.current, patientLang: lang.code, patientLanguage: lang.name };
          addTurns([sys(`${nameOf(speaker)} is speaking ${lang.name} (${lang.native}). VANISETU will use ${lang.name} from now on.`)]);
        }
      }
    }

    const scripted = matchUtterance(text);
    if (!scripted.flags.includes("unclear")) {
      const scriptSpeaker = detectedSpeaker ?? expected ?? (scripted.flags.length ? "doctor" : "patient");
      await handleScripted(scriptSpeaker, text, scripted);
      setTurn(other(scriptSpeaker));
      return;
    }

    const from = speaker === "patient" ? patientCode : doctorCode;
    const to = speaker === "patient" ? doctorCode : patientCode;
    await handleLive(speaker, text, from, to);
    setTurn(other(speaker));
  }

  // ---------- Ending the session ----------
  const [endAsk, setEndAsk] = useState(false);
  const lastActive = useRef(Date.now());
  const ended = useRef(false);
  useEffect(() => { lastActive.current = Date.now(); setEndAsk(false); }, [data.turns.length, phase, pending]);

  // Ending asks first: "Would you like to save this conversation?" (Save / Don't save, by voice or tap).
  const [saveAsk, setSaveAsk] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  async function endSession() {
    if (ended.current) return;
    if (dataRef.current.turns.length === 0) {
      ended.current = true;
      navigate("/");
      return;
    }
    if (saveTimer.current) return; // already asking
    session.current?.stop();
    cancelAnswer();
    setSaveAsk(true);
    const code = dataRef.current.patientLang ?? "hi";
    const p = await prompt("saveAsk", code);
    speakText(p.text, findLanguage(p.lang).speech, () => {
      const answer = startListening(findLanguage(code).speech, 12000);
      answerRef.current = answer;
      answer.result
        .then((reply) => {
          if (SAYS.discard.test(reply)) void finishSession(false);
          else if (SAYS.save.test(reply)) void finishSession(true);
        })
        .catch(() => undefined);
    });
    // No answer within a minute: keep the conversation (safer than losing it).
    saveTimer.current = setTimeout(() => void finishSession(true), 60000);
  }

  async function finishSession(keep: boolean) {
    if (ended.current) return;
    ended.current = true;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    cancelAnswer();
    setSaveAsk(false);
    const code = dataRef.current.patientLang ?? "hi";
    if (keep) {
      const savedNow = upsertConsultation(dataRef.current);
      dataRef.current = { ...dataRef.current, savedId: savedNow.id };
      setCurrent(dataRef.current);
      navigate("/summary"); // the summary shows "Saved"; no voice here so nothing overlaps
    } else {
      if (dataRef.current.savedId) deleteConsultation(dataRef.current.savedId);
      clearCurrent();
      navigate("/");
    }
  }

  // After 60 s of silence: ask if they are still talking; after another 60 s: save and end.
  useEffect(() => {
    const timer = setInterval(() => {
      if (sampleRunning.current || phase !== "idle" || pending || dataRef.current.turns.length === 0) return;
      const idle = Date.now() - lastActive.current;
      if (idle > 120000) void endSession();
      else if (idle > 60000 && !endAsk) {
        setEndAsk(true);
        void prompt("endAsk", dataRef.current.patientLang ?? "hi").then((p) => speakText(p.text, findLanguage(p.lang).speech));
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [phase, pending, endAsk]);

  // Words that are commands, not conversation: "end/stop/finish", "share".
  async function handleCommand(text: string, speaker: Who): Promise<boolean> {
    const short = text.trim().split(/\s+/).length <= 4;
    if (short && SAYS.end.test(text)) {
      await endSession();
      return true;
    }
    if (short && SAYS.share.test(text)) {
      const code = speaker === "patient" ? dataRef.current.patientLang ?? "hi" : dataRef.current.doctorLang ?? "en";
      const p = await prompt("shareSoon", code);
      speakText(p.text, findLanguage(p.lang).speech);
      addTurns([sys("Sharing (WhatsApp, SMS, email) is coming soon. The conversation is saved.")]);
      return true;
    }
    return false;
  }

  // ---------- Sample consultation (about 2 minutes, in the chosen languages) ----------
  const sampleRunning = useRef(false);
  const samplePaused = useRef(false);
  const [sampleState, setSampleState] = useState<"off" | "preparing" | "playing" | "paused">("off");

  function pauseSample() {
    samplePaused.current = true;
    if ("speechSynthesis" in window) window.speechSynthesis.pause();
    setSampleState("paused");
  }
  function resumeSample() {
    samplePaused.current = false;
    if ("speechSynthesis" in window) window.speechSynthesis.resume();
    setSampleState("playing");
  }
  function stopSample() {
    setSampleStage("");
    sampleRunning.current = false;
    samplePaused.current = false;
    stopSpeaking();
    setSampleState("off");
  }
  const [sampleStage, setSampleStage] = useState("");

  // Speaks one sample line and waits until it has finished (paused time doesn't count).
  function speakWait(text: string, code: string, gender: Gender, english: string): Promise<void> {
    return new Promise<void>((resolve) => {
      let finished = false;
      const end = () => { if (!finished) { finished = true; clearInterval(poll); setTimeout(resolve, 500); } };
      const startedAt = Date.now();
      const ok = speakText(text, findLanguage(code).speech, end, gender, false, english);
      const poll = setInterval(() => {
        if (!sampleRunning.current) end();
        else if (!samplePaused.current && !window.speechSynthesis?.speaking && Date.now() - startedAt > 1500) end();
      }, 400);
      if (!ok) setTimeout(end, 3000);
    });
  }

  // Waits while the sample is paused (keeps the exact position).
  async function whilePaused() {
    while (samplePaused.current && sampleRunning.current) await new Promise((r) => setTimeout(r, 300));
  }

  async function playSample() {
    if (sampleRunning.current) return;
    if (session.current || autoLoop.current) stopListening(); // the sample takes over from live listening
    warmAll();
    sampleRunning.current = true;
    setSampleState("preparing");
    const d = dataRef.current;
    const pCode = d.patientLang ?? "hi";
    const dCode = d.doctorLang ?? "en";
    // Each line in the right language: written-in translation, else on-device translation. Never English by mistake.
    const tr = async (l: { en: string; tr?: Record<string, string> }, code: string): Promise<string | null> => {
      if (code === "en") return l.en;
      if (l.tr?.[code]) return l.tr[code];
      try { return await translateText(l.en, "en", code); } catch { return null; }
    };
    const lines = await Promise.all(
      SAMPLE_SCRIPT.map(async (l) => {
        if (l.who === "system") return { l, said: l.en, heard: "" };
        const said = await tr(l, l.who === "patient" ? pCode : dCode);
        const heard = await tr(l, l.who === "patient" ? dCode : pCode);
        return { l, said, heard };
      })
    );
    if (lines.some((x) => x.said === null || x.heard === null)) {
      sampleRunning.current = false;
      setSampleState("off");
      setNote(`The sample needs ${findLanguage(pCode).name} ↔ ${findLanguage(dCode).name} translation, which is not ready on this device yet. Open “Translation status”, tap Prepare, wait for “ready”, then play again. (Hindi, Kannada, Telugu and Tamil work offline.)`);
      return;
    }
    setSampleState("playing");
    for (const { l, said, heard } of lines) {
      await whilePaused();
      if (!sampleRunning.current) break;
      if (l.who === "system") {
        addTurns([sys(l.en)]);
        await new Promise((r) => setTimeout(r, 1800));
        continue;
      }
      if (l.who === "patient") {
        addPatientTurn(said as string, heard as string, "symptom" in l && l.symptom ? l.en : "", true);
        if (l.teachBack) {
          const facts = SAMPLE_SCRIPT.find((x) => x.who === "doctor" && "facts" in x && x.facts) as { facts: string[] } | undefined;
          const expected = facts?.facts ?? [];
          const check = compareFacts(expected, extractFacts(l.en));
          setData((prev) => ({
            ...prev,
            status: check.status === "Understood" ? "Verified" : "Mismatch",
            teachBack: {
              expected: expected.map((f) => f.split(": ")[1]).join(", "),
              patient: said as string, status: check.status, attempts: 1, missed: check.missing,
              totalDetails: expected.length, history: [{ answer: said as string, status: check.status, missed: check.missing }],
            },
          }));
        }
      } else {
        addTurns(
          [{ speaker: "doctor", original: said as string, translation: heard as string, live: true, confirmed: Boolean(l.facts), confirmedAs: l.facts?.map((f) => f.split(": ")[1]).join(", "), time: nowTime() }],
          l.facts ? { instructions: [heard as string], expectedUnderstanding: "live", liveFacts: l.facts } : {}
        );
      }
      const listener = l.who === "patient" ? dCode : pCode;
      const speakerCode = l.who === "patient" ? pCode : dCode;
      const who = l.who === "patient" ? `🧑 ${pName} (user)` : `🩺 ${dName} (doctor)`;
      // 1) The person speaks in their own language (user: male voice, doctor: female voice).
      setSampleStage(`${who} speaks in ${findLanguage(speakerCode).name}`);
      await speakWait(said as string, speakerCode, l.who === "patient" ? "male" : "female", l.en);
      if (!sampleRunning.current) break;
      await whilePaused();
      // 2) VANISETU translates for the other person (assistant voice).
      setSampleStage(`🤖 VANISETU translates into ${findLanguage(listener).name}`);
      await speakWait(heard as string, listener, "unknown", l.en);
    }
    const finished = sampleRunning.current;
    sampleRunning.current = false;
    setSampleState("off");
    setSampleStage("");
    setTurn("patient");
    // The full sample ends on the summary (saved automatically), with no extra taps.
    if (finished) setTimeout(() => navigate("/summary"), 1500);
  }

  // ---------- Voice: hands-free conversation ----------
  // Tap once. VANISETU listens; after 7 seconds of silence it translates by itself and reads it aloud,
  // then listens for the other person, and so on. It only asks a question if it did not understand clearly.
  const autoLoop = useRef(false);
  const discardNext = useRef(false);
  const clarifiedOnce = useRef(false);
  const emptyRounds = useRef(0); // listening rounds in a row with no speech
  const captureId = useRef(0); // ignores results from a listening round that was cancelled

  function startCapture(speaker: Who) {
    warmAll();
    stopSpeaking();
    setNote("");
    setWords("");
    setHint("");
    setTurn(speaker);
    setPhase("listening");
    setStatus("Listening…");
    discardNext.current = false;
    const myId = ++captureId.current;
    const d = dataRef.current;
    const lang = findLanguage(speaker === "patient" ? d.patientLang ?? "hi" : d.doctorLang ?? "en").speech;
    // Waits ~12 s for this person; if nobody speaks, it listens for the other person (whoever talks next).
    const s = captureSpeech(lang, (heard) => setWords(heard), { onHint: setHint, silenceMs: 7000, hintAfterMs: 3000, noSpeechMs: 12000 });
    session.current = s;
    s.result
      .then(async ({ text, gender, confidence }) => {
        if (myId !== captureId.current) return;
        session.current = null;
        setPhase("idle");
        setStatus("Ready");
        if (discardNext.current) return;
        emptyRounds.current = 0;
        if (gender !== "unknown") {
          setData((prev) => (speaker === "patient" ? { ...prev, patientGender: gender } : { ...prev, doctorGender: gender }));
        }
        const wordCount = text.trim().split(/\s+/).length;
        // Commands ("end", "share")
        if (wordCount <= 4 && (SAYS.end.test(text) || SAYS.share.test(text))) {
          autoLoop.current = false;
          await handleCommand(text, speaker);
          return;
        }
        // "Telugu" / "ತೆಲುಗು" / "తెలుగు" said on its own → switch that person's language
        const named = languageFromWords(text);
        if (named && wordCount <= 3) {
          await switchLanguage(speaker, named);
          return;
        }
        const unclear = (confidence > 0 && confidence < 0.45) || text.trim().length < 2;
        // Unclear while waiting for the doctor: most likely the user spoke. Ask the user (in their language) to say it again.
        if (unclear && speaker === "doctor") {
          const code = dataRef.current.patientLang ?? "hi";
          const p = await prompt("clarify", code);
          speakText(p.text, findLanguage(p.lang).speech, () => autoLoop.current && startCapture("patient"), "female", false, p.en);
          return;
        }
        // Not clear? Ask once, in the same language, then listen again.
        if (unclear && !clarifiedOnce.current) {
          clarifiedOnce.current = true;
          const code = speaker === "patient" ? dataRef.current.patientLang ?? "hi" : dataRef.current.doctorLang ?? "en";
          const p = await prompt("clarify", code);
          speakText(p.text, findLanguage(p.lang).speech, () => autoLoop.current && startCapture(speaker), "female", false, p.en);
          return;
        }
        clarifiedOnce.current = false;
        await route(text, speaker);
      })
      .catch(() => {
        if (myId !== captureId.current) return;
        session.current = null;
        setPhase("idle");
        setStatus("Ready");
        if (discardNext.current) return;
        // Nobody spoke: listen for the other person instead (up to 4 rounds, about a minute), then pause.
        emptyRounds.current += 1;
        if (autoLoop.current && !ended.current && emptyRounds.current < 4) {
          setTimeout(() => autoLoop.current && !session.current && startCapture(other(speaker)), 300);
          return;
        }
        autoLoop.current = false;
        emptyRounds.current = 0;
        setNote(bi("noSpeech", dataRef.current.patientLang ?? "hi").en);
      });
  }

  // After a translation has been read aloud, listen for the other person (hands-free).
  function continueAfter(speaker: Who) {
    if (autoLoop.current && !ended.current) setTimeout(() => autoLoop.current && !session.current && startCapture(other(speaker)), 400);
  }

  async function switchLanguage(speaker: Who, code: string) {
    const lang = findLanguage(code);
    setData((prev) =>
      speaker === "patient"
        ? { ...prev, patientLang: lang.code, patientLanguage: lang.name }
        : { ...prev, doctorLang: lang.code, doctorLanguage: lang.name }
    );
    dataRef.current = speaker === "patient"
      ? { ...dataRef.current, patientLang: lang.code, patientLanguage: lang.name }
      : { ...dataRef.current, doctorLang: lang.code, doctorLanguage: lang.name };
    addTurns([sys(`${nameOf(speaker)} is speaking ${lang.name} (${lang.native}). VANISETU will listen and reply in ${lang.name} now.`)]);
    warmAll();
    const p = await prompt("switched", lang.code);
    speakText(p.text, findLanguage(p.lang).speech, () => autoLoop.current && startCapture(speaker), "female", false, p.en);
  }

  // ---------- Detect the user's language (when the consultation was opened directly) ----------
  const needsLanguage = data.langConfirmed === false;

  async function detectUserLanguage() {
    warmUpDetector();
    setNote("");
    const p = await prompt("whichLanguage", "en");
    speakText(p.text, "en-IN", () => {
      const myId = ++captureId.current;
      const s = captureSpeech("hi-IN", (h) => setWords(h), { onHint: setHint, silenceMs: 3000, noSpeechMs: 20000, hintAfterMs: 2000 });
      session.current = s;
      setPhase("listening");
      s.result
        .then(async ({ text }) => {
          if (myId !== captureId.current) return;
          session.current = null;
          setPhase("idle");
          const named = languageFromWords(text);
          const found = named ? { code: named } : await detectLanguage(text);
          if (!found.code || found.code === "unsupported") {
            setNote(found.code === "unsupported"
              ? "This language isn't supported yet. Choose a supported language below."
              : "I couldn't detect the language. Say it again or choose a language below.");
            return;
          }
          setUserLanguage(found.code);
        })
        .catch(() => {
          if (myId !== captureId.current) return;
          session.current = null;
          setPhase("idle");
          setNote("I didn't hear the language. Tap it below, or tap 🎤 and say it again.");
        });
    }, "female");
  }

  function setUserLanguage(code: string) {
    const lang = findLanguage(code);
    setData((prev) => ({ ...prev, patientLang: lang.code, patientLanguage: lang.name, langConfirmed: true }));
    dataRef.current = { ...dataRef.current, patientLang: lang.code, patientLanguage: lang.name, langConfirmed: true };
    try { localStorage.setItem("vanisetu.lang", lang.code); } catch { /* ignore */ }
    warmAll();
    addTurns([sys(`User language set to ${lang.name} (${lang.native}).`)]);
    // Invite the user in their language, then listen hands-free.
    const t = bi("tellDoctor", lang.code);
    autoLoop.current = true;
    speakText(t.native || t.en, lang.speech, () => autoLoop.current && startCapture("patient"), "female", false, t.en);
  }

  useEffect(() => {
    if (!canListen()) return;
    if (needsLanguage) {
      const t = setTimeout(() => void detectUserLanguage(), 600);
      return () => clearTimeout(t);
    }
    // Language known and nothing said yet: start listening automatically (hands-free by default).
    if (dataRef.current.turns.length === 0) {
      const t = setTimeout(() => {
        if (session.current || sampleRunning.current) return;
        const code = dataRef.current.patientLang ?? "hi";
        const invite = bi("tellDoctor", code);
        autoLoop.current = true;
        speakText(invite.native || invite.en, findLanguage(code).speech, () => autoLoop.current && !session.current && startCapture("patient"), "female", false, invite.en);
      }, 700);
      return () => clearTimeout(t);
    }
  }, []);

  function micButton() {
    if (phase === "listening") {
      session.current?.stop(); // finish now and translate
      return;
    }
    autoLoop.current = true;
    startCapture(turn);
  }

  function stopListening() {
    captureId.current += 1;
    autoLoop.current = false;
    discardNext.current = true;
    session.current?.stop();
    stopSpeaking();
    setPhase("idle");
    setStatus("Ready");
  }

  // ---------- Typed / dictated text ----------
  function sendTyped(expected?: Who) {
    if (!typed.trim()) return;
    warmAll();
    const words = typed.trim();
    if (words.split(/\s+/).length <= 4 && (SAYS.end.test(words) || SAYS.share.test(words))) {
      void handleCommand(words, expected ?? turn);
      setTyped("");
      return;
    }
    void route(typed.trim(), expected);
    setTyped("");
  }

  function sampleLine(speaker: Who, text: string) {
    warmAll();
    setStatus("Listening…");
    setTimeout(() => {
      void route(text, speaker);
      setStatus((s) => (s.startsWith("Waiting") ? s : "Ready"));
    }, 1200);
  }

  function prepareAndRetry() {
    if (!retry) return;
    warmUp(retry.from, retry.to);
    warmUp(retry.from, "en");
    warmUp("en", retry.to);
    const r = retry;
    setRetry(null);
    if (r.from === "en" && r.to !== "en") {
      void (async () => {
        const out = await toListener(r.text, r.to);
        if (out) {
          addTurns([{ speaker: r.speaker, original: r.text, translation: out, time: nowTime() }]);
          sayTranslation(out, r.to, r.speaker);
        } else setRetry(r);
      })();
    } else void handleLive(r.speaker, r.text, r.from, r.to);
  }

  // ---------- Safety check ----------
  async function confirmScripted(option: string) {
    if (!pending || pending.kind !== "scripted") return;
    const patientCode = dataRef.current.patientLang ?? "hi";
    warmUp("en", patientCode);
    const english = translateToPatient(option);
    const original = pending.original;
    setPending(null);
    setStatus("Translating");
    const out = await toListener(english, patientCode);
    if (out === null) {
      addTurns([sys(`Doctor confirmed: ${option}. Not translated yet: the language is still being prepared.`)]);
      setRetry({ speaker: "doctor", text: english, from: "en", to: patientCode });
      setStatus("Ready");
      return;
    }
    addTurns(
      [
        { speaker: "doctor", original, translation: out, confirmed: true, confirmedAs: option, time: nowTime() },
        sys(`Confirmed by the doctor: ${option}`),
      ],
      { instructions: [out], expectedUnderstanding: expectedFor(option), liveFacts: factsFor(option), teachBack: { ...dataRef.current.teachBack, expected: factsFor(option).map((f) => f.split(": ")[1]).join(", ") } }
    );
    sayTranslation(out, patientCode, "doctor", english);
    void checkTranslation(out, patientCode, factsFor(option));
    setTurn("patient");
    setStatus("Ready");
  }

  async function confirmLive() {
    if (!pending || pending.kind !== "live") return;
    const { original, facts, from, to } = pending;
    warmUp(from, to);
    setPending(null);
    setStatus("Translating");
    try {
      const translation = await translateText(original, from, to);
      addTurns(
        [
          { speaker: "doctor", original, translation, confirmed: true, live: true, confirmedAs: facts.map((f) => f.split(": ")[1]).join(", "), time: nowTime() },
          sys(`Confirmed by the doctor: ${facts.join(", ")}`),
        ],
        { instructions: [translation], expectedUnderstanding: "live", liveFacts: facts, teachBack: { ...dataRef.current.teachBack, expected: facts.filter((f) => !f.startsWith("time:")).map((f) => f.split(": ")[1]).join(", ") } }
      );
      sayTranslation(translation, to, "doctor", pending.english);
      void checkTranslation(translation, to, facts);
      setTurn("patient");
    } catch {
      setNote("Not translated yet. Tap ‘Translation status’ to prepare the language, then confirm again.");
    }
    setStatus("Ready");
  }

  function repeat() {
    setPending(null);
    setStatus("Ready");
  }

  const busy = status !== "Ready" && phase !== "listening";

  // "Speaking as" – optional name and role, right at the start (defaults to User · Guest).
  const [editingName, setEditingName] = useState(false);
  const deviceIsDoctor = Boolean(data.ownerIsDoctor);
  function switchRole() {
    if (data.turns.length > 0) return;
    setData((prev) => {
      const ownLang = prev.ownerIsDoctor ? prev.doctorLang ?? "en" : prev.patientLang ?? "hi";
      return prev.ownerIsDoctor
        ? { ...prev, ownerIsDoctor: false, patientLang: ownLang, patientLanguage: findLanguage(ownLang).name, patientName: prev.doctorName === "Dr. Demo" ? "" : prev.doctorName, doctorLang: ownLang === "en" ? "hi" : "en", doctorLanguage: ownLang === "en" ? "Hindi" : "English", doctorName: "Dr. Demo" }
        : { ...prev, ownerIsDoctor: true, doctorLang: ownLang, doctorLanguage: findLanguage(ownLang).name, doctorName: prev.patientName || "Doctor", doctor: prev.patientName || "Doctor", patientLang: ownLang === "hi" ? "en" : "hi", patientLanguage: ownLang === "hi" ? "English" : "Hindi", patientName: "", patientAuto: true };
    });
  }
  const speakerLang = turn === "patient" ? patient : doctor;

  return (
    <PageShell title="Consultation" back="/" step={data.instructions.length ? 2 : pending ? 1 : 0}>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 px-3 py-2 text-sm">
        <span>
          Speaking as: <b>{deviceIsDoctor ? `${dName} (doctor)` : `${data.patientName || "User (Guest)"}`}</b>
        </span>
        {editingName ? (
          <input
            autoFocus
            aria-label="Your name"
            placeholder="Your name"
            className="min-h-[36px] w-32 rounded-xl border-2 border-slate-300 px-2"
            onBlur={(e) => {
              const v = e.target.value.trim();
              if (v) setData((prev) => (prev.ownerIsDoctor ? { ...prev, doctorName: v, doctor: v } : { ...prev, patientName: v }));
              setEditingName(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
          />
        ) : (
          <span className="flex gap-2">
            <button onClick={() => setEditingName(true)} className="text-teal-700 underline">Add name</button>
            {data.turns.length === 0 && (
              <button onClick={switchRole} className="text-teal-700 underline">{deviceIsDoctor ? "I am the user" : "I am the doctor"}</button>
            )}
          </span>
        )}
      </div>

      <div className="rounded-2xl bg-blue-50 p-3 text-center text-blue-900">
        <p className="font-semibold">{pName} · {patient.name} ({patient.native})</p>
        <p className="text-sm">⇄</p>
        <p className="font-semibold">{dName} · {doctor.name} ({doctor.native})</p>
        <p className="mt-1 text-sm text-slate-600" aria-live="polite">{status === "Ready" ? note || "Ready" : status}</p>
      </div>

      {urgent.length > 0 && (
        <div className="rounded-2xl border-2 border-red-600 bg-red-50 p-3" role="alert">
          <p className="font-bold text-red-700">⚠ Urgent words heard: {urgent.join(", ")}</p>
          <p className="text-sm text-red-800">Doctor, please review now. If this is an emergency outside a hospital, call 108. VANISETU does not diagnose; it only flags what was said.</p>
          <button onClick={() => setUrgent([])} className="mt-1 text-sm text-red-700 underline">Reviewed, hide</button>
        </div>
      )}

      {/* Conversation */}
      <div className="flex flex-col gap-3">
        {data.turns.map((line, index) =>
          line.speaker === "system" ? (
            <p key={index} className="text-center text-sm font-semibold text-orange-700">{line.original}</p>
          ) : (
            <div key={index} className={`rounded-2xl p-3 w-[90%] ${line.speaker === "patient" ? "bg-slate-100 self-start" : "bg-teal-50 self-end"}`}>
              <p className="text-xs font-semibold text-slate-600">
                {line.speaker === "patient" ? `🧑 ${pName} (user)` : `🩺 ${dName} (doctor)`} · said
              </p>
              <p className="text-sm text-slate-600">{line.original}</p>
              {line.confirmedAs && <p className="mt-1 text-xs font-semibold text-orange-800">Doctor confirmed: {line.confirmedAs}</p>}
              {line.translation && (
                <>
                  <p className="mt-2 text-xs text-teal-800">
                    {line.speaker === "patient" ? `Translated for ${dName}` : `${bi("forYou", patient.code).native ? bi("forYou", patient.code).native + " · " : ""}Translated for ${pName}`}
                    {line.confirmed ? " (confirmed)" : ""}
                  </p>
                  <p className="text-lg font-semibold text-blue-900">{line.translation}</p>
                </>
              )}
            </div>
          )
        )}
      </div>

      {saveAsk && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[360px] rounded-2xl bg-white p-6 flex flex-col gap-3">
            <h2 className="text-xl font-bold text-blue-900">Would you like to save this conversation?</h2>
            <p className="text-slate-700">You can say “save” or “don't save”. If nobody answers, it will be saved in 1 minute.</p>
            <button onClick={() => void finishSession(true)} className="min-h-[56px] rounded-2xl bg-teal-600 text-white text-lg font-semibold">💾 Save</button>
            <button onClick={() => void finishSession(false)} className="min-h-[56px] rounded-2xl border-2 border-red-300 text-red-700 text-lg font-semibold">Don't save</button>
            <button onClick={() => { if (saveTimer.current) clearTimeout(saveTimer.current); saveTimer.current = null; cancelAnswer(); setSaveAsk(false); lastActive.current = Date.now(); }} className="text-sm text-slate-600 underline">Go back to the conversation</button>
          </div>
        </div>
      )}

      {endAsk && (
        <div className="rounded-2xl border-2 border-blue-700 bg-blue-50 p-3 flex flex-col gap-2" role="alert">
          <p className="font-semibold text-blue-900">I have not heard anyone for a while.</p>
          <p className="text-sm text-blue-900">Should I save and close this conversation? If there is no answer, it will be saved and closed in 1 minute.</p>
          <div className="flex gap-2">
            <button onClick={() => { lastActive.current = Date.now(); setEndAsk(false); }} className="flex-1 min-h-[48px] rounded-2xl bg-teal-600 text-white font-semibold">Continue</button>
            <button onClick={() => void endSession()} className="flex-1 min-h-[48px] rounded-2xl border-2 border-blue-700 text-blue-800 font-semibold">Close conversation</button>
          </div>
        </div>
      )}

      {retry && (
        <button onClick={prepareAndRetry} className="min-h-[56px] w-full rounded-2xl bg-orange-600 text-white text-lg font-semibold">
          Prepare {findLanguage(retry.to).name} and translate
        </button>
      )}

      {needsLanguage && (
        <div className="card flex flex-col gap-3 text-center">
          <p className="text-2xl font-bold text-blue-900">Which language does the user speak?</p>
          <p className="text-slate-700">User: say your language – for example “Kannada”, “Tamil”, “Hindi”. VANISETU will start in that language.</p>
          {phase === "listening" ? (
            <p className="rounded-xl bg-teal-50 p-3 text-lg font-semibold text-teal-800" aria-live="polite">🎤 Listening… {words || hint || "say your language"}</p>
          ) : (
            canListen() && (
              <button onClick={() => void detectUserLanguage()} className="mic-btn min-h-[64px] rounded-2xl bg-gradient-to-r from-teal-600 to-emerald-600 text-xl font-bold text-white">🎤 User: say your language</button>
            )
          )}
          <p className="text-sm text-slate-600">Or choose the language below:</p>
          <div className="grid grid-cols-2 gap-2">
            {LANGUAGES.map((l) => (
              <button key={l.code} onClick={() => { captureId.current += 1; session.current?.stop(); session.current = null; setPhase("idle"); setUserLanguage(l.code); }}
                className="min-h-[48px] rounded-xl border-2 border-teal-600 bg-white px-2 text-sm font-semibold text-teal-800">
                {l.native} · {l.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Voice: one big button, hands-free after the first tap */}
      {needsLanguage ? null : canListen() ? (
        <div className="card flex flex-col gap-3 items-center text-center">
          {/* One-tap language switch: the microphone can only listen in one language at a time */}
          <div className="flex w-full flex-col gap-2">
            <label className="flex w-full items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm">
              <span className="font-semibold text-slate-700">User speaks</span>
              <select
                aria-label="User language"
                value={patient.code}
                onChange={(e) => {
                  const lang = findLanguage(e.target.value);
                  if (session.current) stopListening();
                  setData((prev) => ({ ...prev, patientLang: lang.code, patientLanguage: lang.name }));
                  dataRef.current = { ...dataRef.current, patientLang: lang.code, patientLanguage: lang.name };
                  try { localStorage.setItem("vanisetu.lang", lang.code); } catch { /* ignore */ }
                  warmAll();
                }}
                className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2"
              >
                {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.native} · {l.name}</option>)}
              </select>
            </label>
            <label className="flex w-full items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm">
              <span className="font-semibold text-slate-700">Doctor speaks</span>
              <select
                aria-label="Doctor language"
                value={doctor.code}
                onChange={(e) => {
                  const lang = findLanguage(e.target.value);
                  if (session.current) stopListening();
                  setData((prev) => ({ ...prev, doctorLang: lang.code, doctorLanguage: lang.name }));
                  dataRef.current = { ...dataRef.current, doctorLang: lang.code, doctorLanguage: lang.name };
                  warmAll();
                }}
                className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2"
              >
                {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.native} · {l.name}</option>)}
              </select>
            </label>
          </div>
          {(() => {
            const pl = patient.code;
            const speak = bi("speakIn", pl);
            const tell = bi("tellDoctor", pl);
            const listen = bi("listening", pl);
            const replying = bi("doctorReplying", pl);
            const done = bi("done", pl);
            const tap = bi("tapToSpeak", pl);
            const stop = bi("stopListening", pl);
            return (
              <>
                {turn === "patient" ? (
                  <>
                    <p className="text-2xl font-bold text-blue-900">🎤 {speak.native || `Speak in ${patient.name}`}</p>
                    {speak.native && <p className="text-sm text-slate-600">Speak in {patient.name}</p>}
                    <p className="text-slate-800">{tell.native || tell.en}</p>
                    {tell.native && <p className="text-sm text-slate-600">{pName}: {tell.en}</p>}
                  </>
                ) : (
                  <>
                    <p className="text-2xl font-bold text-blue-900">🩺 {dName}, reply in {doctor.name}</p>
                    <p className="text-sm text-slate-600">VANISETU will translate it into {patient.name}.</p>
                    {replying.native && <p className="text-slate-800">{replying.native}</p>}
                  </>
                )}
                {phase === "listening" && (
                  <>
                    <p className="min-h-[48px] w-full rounded-xl bg-slate-50 p-2 text-xl text-blue-900" aria-live="polite">
                      {words || `${listen.native ? listen.native + " · " : ""}${listen.en}`}
                    </p>
                    {hint && <p className="text-sm font-semibold text-teal-800">{hint}</p>}
                  </>
                )}
                <button
                  onClick={micButton}
                  disabled={busy}
                  aria-pressed={phase === "listening"}
                  className={`mic-btn min-h-[72px] w-full rounded-2xl px-2 text-white text-lg font-bold disabled:opacity-50 ${phase === "listening" ? "listening bg-teal-700" : "bg-gradient-to-r from-teal-600 to-emerald-600"}`}
                >
                  {phase === "listening" ? (
                    <>✓ {done.en}{done.native && <span className="block text-base font-semibold">{done.native}</span>}</>
                  ) : (
                    <>🎤 {turn === "patient" ? `Speak in ${patient.name}` : `Speak in ${doctor.name}`}{turn === "patient" && tap.native && <span className="block text-base font-semibold">{tap.native}</span>}</>
                  )}
                </button>
                {phase === "listening" && (
                  <div className="flex w-full gap-2">
                    <button onClick={() => { captureId.current += 1; session.current?.stop(); session.current = null; autoLoop.current = true; setTimeout(() => startCapture("patient"), 250); }}
                      className={`flex-1 min-h-[44px] rounded-2xl border-2 font-semibold ${turn === "patient" ? "border-teal-600 bg-teal-50 text-teal-800" : "border-slate-300 text-slate-700"}`}>
                      🧑 {pName} speaks
                    </button>
                    <button onClick={() => { captureId.current += 1; session.current?.stop(); session.current = null; autoLoop.current = true; setTimeout(() => startCapture("doctor"), 250); }}
                      className={`flex-1 min-h-[44px] rounded-2xl border-2 font-semibold ${turn === "doctor" ? "border-blue-700 bg-blue-50 text-blue-800" : "border-slate-300 text-slate-700"}`}>
                      🩺 Doctor speaks
                    </button>
                  </div>
                )}
                {phase === "listening" && (
                  <button onClick={stopListening} className="min-h-[44px] w-full rounded-2xl border-2 border-red-300 text-red-700 font-semibold">
                    ■ {stop.en}{stop.native ? ` · ${stop.native}` : ""}
                  </button>
                )}
                <p className="text-xs text-slate-500">
                  After either person stops talking for 7 seconds, VANISETU translates by itself and then listens for the next person. If nobody speaks, it switches between the user and the doctor by itself. Say “end” when the conversation is over.
                </p>
              </>
            );
          })()}
        </div>
      ) : (
        <p className="rounded-xl bg-slate-100 p-3 text-sm text-slate-700">
          Voice input needs Google Chrome. In this browser you can type what was said, or try a sample consultation.
        </p>
      )}

      {/* Typed / dictated text */}
      <div className="flex flex-col gap-2">
        <label htmlFor="typed" className="text-sm text-slate-600">Doctor: or type / dictate what was said, in any language</label>
        <input
          id="typed"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && sendTyped()}
          className="min-h-[48px] rounded-2xl border-2 border-slate-300 px-3"
          placeholder="Type what was said…"
        />
        <button onClick={() => sendTyped()} disabled={busy || !typed.trim()} className="min-h-[52px] rounded-2xl bg-slate-800 text-white text-lg font-semibold disabled:opacity-40">
          Send
        </button>
        <details className="text-sm text-slate-600">
          <summary className="cursor-pointer">Incorrect speaker detected? Correct manually</summary>
          <div className="mt-2 flex gap-2">
            <button onClick={() => sendTyped("patient")} disabled={busy || !typed.trim()} className="flex-1 min-h-[48px] rounded-2xl border-2 border-teal-600 text-teal-700 font-semibold disabled:opacity-40">
              {pName} said this
            </button>
            <button onClick={() => sendTyped("doctor")} disabled={busy || !typed.trim()} className="flex-1 min-h-[48px] rounded-2xl border-2 border-blue-700 text-blue-800 font-semibold disabled:opacity-40">
              {dName} said this
            </button>
          </div>
        </details>
      </div>

      <button
        onClick={() => navigate("/teachback")}
        disabled={data.instructions.length === 0}
        className="min-h-[56px] w-full rounded-2xl bg-orange-600 text-white text-lg font-semibold hover:bg-orange-700 disabled:opacity-40"
      >
        {bi("verify", patient.code).native ? <>{bi("verify", patient.code).native}<span className="block text-sm font-medium">Verify Understanding</span></> : "Verify Understanding"}
      </button>

      {live && patient.code !== doctor.code && (() => {
        const values = Object.values(packs);
        const ready = values.length > 0 && values.every((v) => v >= 100);
        return (
          <details className="rounded-2xl border border-slate-200 p-3 text-sm text-slate-600">
            <summary className="cursor-pointer font-semibold">{ready ? "Translation ready ✓" : values.length ? "Preparing translation…" : "Translation status"} · Voices</summary>
            <div className="mt-2 flex flex-col gap-2">
              <VoiceCheck codes={[patient.code, doctor.code]} />
              <p>Translation runs inside this browser. The first time a language is used, it is downloaded once.</p>
              {values.length > 0 && (
                <ul className="text-xs flex flex-wrap gap-x-3">
                  {Object.entries(packs).map(([pair, pct]) => (
                    <li key={pair}>{pair.replace(">", " → ")}: {pct >= 100 ? "ready" : `${pct}%`}</li>
                  ))}
                </ul>
              )}
              <button onClick={warmAll} className="min-h-[44px] rounded-2xl bg-slate-200 font-semibold text-slate-800">
                Prepare {patient.name} ↔ {doctor.name} now
              </button>
            </div>
          </details>
        );
      })()}

      {/* Sample consultation: about 2 minutes, in the languages chosen for this conversation */}
      {!needsLanguage && (
      <div className="rounded-2xl border-2 border-dashed border-yellow-500 bg-yellow-50 p-3 flex flex-col gap-2">
        <p className="text-xs font-bold text-yellow-900">🏥 TRY A SAMPLE CONSULTATION · about 2 minutes</p>
        <p className="text-xs text-yellow-900">The doctor's lines are a scripted example of what a doctor might say – VANISETU never gives advice, it only translates and checks understanding. A complete fever consultation in {patient.name} and {doctor.name}. Order of every exchange: <b>user speaks → VANISETU translates → doctor speaks → VANISETU translates</b>. Ends with the understanding check and summary.</p>
        {sampleStage && (
          <p className="rounded-xl bg-white p-2 text-base font-semibold text-blue-900" aria-live="polite">Now: {sampleStage}</p>
        )}
        {sampleState === "off" || sampleState === "preparing" ? (
          <button onClick={() => void playSample()} disabled={sampleState === "preparing"}
            className="min-h-[48px] rounded-2xl border-2 border-yellow-600 bg-white font-semibold text-yellow-900 disabled:opacity-50">
            {sampleState === "off" ? "▶ Play sample consultation" : `Preparing ${patient.name} ↔ ${doctor.name}…`}
          </button>
        ) : (
          <div className="flex gap-2">
            {sampleState === "playing" ? (
              <button onClick={pauseSample} className="flex-1 min-h-[48px] rounded-2xl border-2 border-yellow-600 bg-white font-semibold text-yellow-900">⏸ Pause</button>
            ) : (
              <button onClick={resumeSample} className="flex-1 min-h-[48px] rounded-2xl bg-yellow-600 font-semibold text-white">▶ Resume</button>
            )}
            <button onClick={stopSample} className="flex-1 min-h-[48px] rounded-2xl border-2 border-red-300 bg-white font-semibold text-red-700">■ Stop</button>
          </div>
        )}
      </div>

      )}

      {data.turns.length > 0 && (
        <button onClick={() => void endSession()} className="min-h-[48px] w-full rounded-2xl border-2 border-slate-500 text-slate-700 font-semibold">
          {bi("endConv", patient.code).native ? `${bi("endConv", patient.code).native} · End conversation` : "End conversation"}
        </button>
      )}

      {/* Safety check (doctor) */}
      {pending && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[380px] rounded-2xl bg-white p-6 flex flex-col gap-4">
            <h2 className="text-xl font-bold text-blue-900">Quick check with the doctor</h2>
            <p className="text-sm text-slate-600">Before I translate, please confirm. {pName} sees: “Please wait, the doctor is confirming.”</p>
            <p className="text-slate-600 text-sm">Heard: “{pending.original}”</p>
            {pending.kind === "scripted" ? (
              <>
                <p className="text-slate-700">{pending.question}</p>
                {pending.options.map((option) => (
                  <button key={option} onClick={() => void confirmScripted(option)} className="min-h-[56px] w-full rounded-2xl bg-teal-600 text-white text-lg font-semibold hover:bg-teal-700">
                    {option}
                  </button>
                ))}
              </>
            ) : (
              <>
                {pending.english !== pending.original && <p className="text-slate-600 text-sm">In English: “{pending.english}”</p>}
                <p className="text-slate-700">Please confirm these details before they are translated:</p>
                <ul className="flex flex-wrap gap-2">
                  {pending.facts.map((f) => (
                    <li key={f} className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-800">{f}</li>
                  ))}
                </ul>
                <button onClick={() => void confirmLive()} className="min-h-[56px] w-full rounded-2xl bg-teal-600 text-white text-lg font-semibold hover:bg-teal-700">
                  Yes, these are correct
                </button>
              </>
            )}
            <button onClick={repeat} className="min-h-[56px] w-full rounded-2xl border-2 border-slate-400 text-slate-700 text-lg font-semibold hover:bg-slate-100">
              Repeat
            </button>
          </div>
        </div>
      )}
    </PageShell>
  );
}
