import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { hasKey } from "../mockAI";
import { clearCurrent, getCurrent, newConsultation, setCurrent, upsertConsultation } from "../storage";
import { LANGUAGES, findLanguage } from "../languages";
import { liveTranslationSupported, warmUpConsultation } from "../translator";
import { detectLanguage, warmUpDetector } from "../detector";
import { canListen, captureSpeech, speakText, stopSpeaking, type CaptureSession } from "../speech";
import { GREETING, SAYS, cleanName, languageFromWords, prompt } from "../prompts";
import DemoBanner from "../components/DemoBanner";

type Step = "language" | "name" | "role" | "next";

function savedLanguage(): string {
  try {
    const code = localStorage.getItem("vanisetu.lang");
    return LANGUAGES.find((language) => language.code === code)?.code ?? "hi";
  } catch {
    return "hi";
  }
}

export default function Home() {
  const navigate = useNavigate();
  const live = liveTranslationSupported();
  const [step, setStep] = useState<Step>("language");
  const [lang, setLang] = useState(savedLanguage);
  const [name, setName] = useState("");
  const [isDoctor, setIsDoctor] = useState(false);
  const [listening, setListening] = useState(false);
  const [hint, setHint] = useState("");
  const [needTap, setNeedTap] = useState(false);

  // Latest values for voice callbacks (state arrives one render later).
  const nameRef = useRef("");
  const langRef = useRef(lang);
  const greeted = useRef(false);
  const session = useRef<CaptureSession | null>(null);

  // Manual set-up (doctors).
  const [userLang, setUserLang] = useState("auto");
  const [doctorLang, setDoctorLang] = useState("en");
  const [userName, setUserName] = useState("");
  const [doctorName, setDoctorName] = useState("Dr. Demo");

  function stopAll() {
    session.current?.stop();
    session.current = null;
    setListening(false);
    stopSpeaking();
  }

  // Listens for an answer in a language. Short answers: finishes after 6 s of silence.
  function listen(code: string, onAnswer: (heard: string) => void) {
    if (!canListen()) return;
    session.current?.stop();
    setListening(true);
    setHint("");
    const s = captureSpeech(findLanguage(code).speech, () => undefined, { silenceMs: 3000, noSpeechMs: 25000, hintAfterMs: 2000, onHint: setHint });
    session.current = s;
    s.result
      .then(({ text }) => { setListening(false); setHint(""); onAnswer(text); })
      .catch(() => { setListening(false); setHint("I didn't hear anything. Tap 🎤 and speak, or tap a button."); });
  }

  async function sayThen(key: Parameters<typeof prompt>[0], code: string, after: () => void) {
    const p = await prompt(key, code);
    speakText(p.text, findLanguage(p.lang).speech, after);
  }

  // ---------- Step 1: greeting ONCE, then listen for the language ----------
  function greetOnce() {
    if (greeted.current) return;
    greeted.current = true;
    setNeedTap(false);
    warmUpDetector();
    const started = speakText("Hello! Welcome to VANISETU.", "en-IN", () => {
      speakText(
        "Please say the name of your language, like Kannada, Tamil or Hindi, or just say hello.",
        "en-IN",
        listenForLanguage,
        "female"
      );
    }, "female");
    if (!started) {
      greeted.current = false;
      setNeedTap(true);
    }
  }

  // Keep the remembered speech language when returning here; use Hindi only before a language is chosen.
  function listenForLanguage() {
    listen(langRef.current, async (heard) => {
      if (SAYS.previous.test(heard)) return navigate("/history");
      const named = languageFromWords(heard);
      const found = named ? { code: named } : await detectLanguage(heard);
      const code = found.code && found.code !== "unsupported" ? found.code : langRef.current;
      pickLanguage(code, false);
    });
  }

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    let fallbackTimer: ReturnType<typeof setTimeout> | undefined;
    const t = setTimeout(() => {
      greetOnce();
      fallbackTimer = setTimeout(() => {
        if (greeted.current && !window.speechSynthesis.speaking && !session.current) {
          window.speechSynthesis.cancel();
          greeted.current = false;
          setNeedTap(true);
        }
      }, 5000);
    }, 300);
    return () => {
      clearTimeout(t);
      if (fallbackTimer) clearTimeout(fallbackTimer);
      stopAll();
    };
  }, []);

  // ---------- Step 2: name (optional) – no second greeting ----------
  function pickLanguage(code: string, fromTap = true) {
    if (fromTap) stopAll();
    setLang(code);
    langRef.current = code;
    try { localStorage.setItem("vanisetu.lang", code); } catch { /* ignore */ }
    warmUpConsultation(code, code === "en" ? "hi" : "en");
    setStep("name");
    void sayThen("name", code, () => listen(code, gotName));
  }

  function gotName(heard: string) {
    if (SAYS.skip.test(heard) && heard.split(/\s+/).length <= 4) return skipName();
    const n = cleanName(heard);
    if (!n) return;
    setName(n);
    nameRef.current = n;
    goRole();
  }

  function skipName() {
    setName("");
    nameRef.current = "";
    goRole();
  }

  // ---------- Step 3: doctor or user? ----------
  function goRole() {
    stopAll();
    setStep("role");
    const code = langRef.current;
    void sayThen("isDoctor", code, () =>
      listen(code, (answer) => {
        if (SAYS.yes.test(answer) || SAYS.doctor.test(answer)) chooseRole(true);
        else if (SAYS.no.test(answer)) chooseRole(false);
      })
    );
  }

  // ---------- Step 4: start or previous ----------
  function chooseRole(doctor: boolean) {
    stopAll();
    setIsDoctor(doctor);
    setStep("next");
    const code = langRef.current;
    void sayThen("startOrPrevious", code, () =>
      listen(code, (answer) => {
        if (SAYS.previous.test(answer)) navigate("/history");
        else if (SAYS.start.test(answer) || SAYS.yes.test(answer)) begin(doctor);
      })
    );
  }

  function begin(doctor = isDoctor) {
    stopAll();
    const draft = getCurrent();
    if (draft && draft.turns.length > 0) upsertConsultation(draft, { draft: true });
    clearCurrent();
    const who = nameRef.current;
    const code = langRef.current;
    const c = doctor
      ? newConsultation("hi", code, { doctor: who || "Doctor" })
      : newConsultation(code, code === "en" ? "hi" : "en", { patient: who });
    setCurrent(c);
    warmUpDetector();
    warmUpConsultation(c.patientLang ?? "hi", c.doctorLang ?? "en");
    navigate("/consult");
  }

  function startManual() {
    stopAll();
    const draft = getCurrent();
    if (draft && draft.turns.length > 0) upsertConsultation(draft, { draft: true });
    clearCurrent();
    const c = newConsultation(userLang === "auto" ? "hi" : userLang, doctorLang, { patient: userName, doctor: doctorName });
    setCurrent(c);
    warmUpDetector();
    warmUpConsultation(c.patientLang ?? "hi", doctorLang);
    navigate("/consult");
  }

  const field = "min-h-[48px] w-full rounded-2xl border-2 border-slate-300 bg-white px-3 text-lg";
  const big = "min-h-[56px] w-full rounded-2xl text-lg font-semibold";
  const conversationsLink = (
    <Link to="/history" onClick={stopAll} className={`${big} flex items-center justify-center border-2 border-slate-400 text-slate-700`}>
      📂 My Conversations
    </Link>
  );
  const backButton = (onClick: () => void) => (
    <button onClick={onClick} className="self-start rounded-xl px-2 py-2 text-sm font-semibold text-teal-800">← Back</button>
  );
  const listeningBox = listening && (
    <p className="w-full rounded-2xl bg-teal-50 p-3 text-lg font-semibold text-teal-800" aria-live="polite">🎤 Listening… {hint || "take your time."}</p>
  );

  return (
    <div className="mx-auto flex w-full max-w-[430px] flex-col items-center gap-5 p-4 pb-8 text-center">
        <DemoBanner />
        {needTap && (
          <button onClick={greetOnce} className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-teal-700/95 p-6 text-white" aria-label="Tap anywhere to start">
            <span className="text-5xl">👋</span>
            <span className="text-3xl font-bold">Tap anywhere to start</span>
            <span className="text-xl">कहीं भी टैप करें · ಎಲ್ಲಿಯಾದರೂ ಟ್ಯಾಪ್ ಮಾಡಿ · எங்காவது தட்டவும் · ఎక్కడైనా నొక్కండి</span>
            <span className="text-sm opacity-90">Your browser needs one touch before Vaani Setu can speak and listen.</span>
          </button>
        )}

        {step === "language" && (
          <>
            <div>
              <p className="text-3xl font-bold text-blue-900">Hello 👋</p>
              <h1 className="mt-1 text-2xl font-bold text-blue-900">Welcome to VANISETU</h1>
              <p className="mt-2 text-slate-700">I can help people speaking different languages communicate.</p>
            </div>
            <p className="text-lg font-semibold text-slate-800">🎤 Say the name of your language, or say hello</p>
            {listeningBox || (canListen() && (
              <button onClick={() => { stopSpeaking(); listenForLanguage(); }} className="min-h-[64px] w-full rounded-2xl bg-teal-600 text-xl font-bold text-white">🎤 Tap and speak</button>
            ))}
            <p className="text-sm text-slate-600">Or tap your language:</p>
            <div className="grid w-full grid-cols-2 gap-2">
              {LANGUAGES.map((l) => (
                <button key={l.code} onClick={() => pickLanguage(l.code)} className="min-h-[64px] rounded-2xl border-2 border-teal-600 bg-white px-2 text-teal-800">
                  <span className="block text-xl font-bold">{GREETING[l.code]}</span>
                  <span className="block text-xs">{l.native} · {l.name}</span>
                </button>
              ))}
            </div>
            {conversationsLink}
          </>
        )}

        {step === "name" && (
          <div className="w-full flex flex-col gap-3">
            {backButton(() => { stopAll(); setStep("language"); })}
            <p className="text-sm text-slate-600">{findLanguage(lang).native} · {findLanguage(lang).name}</p>
            <p className="text-2xl font-bold text-blue-900">What is your name?</p>
            <p className="text-slate-600">Say it, type it, or continue without a name.</p>
            {listeningBox}
            <input value={name} onChange={(e) => { setName(e.target.value); nameRef.current = e.target.value; }} className={field} placeholder="e.g. Chandan" aria-label="Your name" />
            <button onClick={() => gotName(name)} disabled={!name.trim()} className={`${big} bg-teal-600 text-white disabled:opacity-40`}>Next</button>
            <button onClick={skipName} className={`${big} border-2 border-teal-600 text-teal-700`}>Continue without name</button>
            {canListen() && !listening && <button onClick={() => listen(lang, gotName)} className="text-teal-700 underline">🎤 Say my name</button>}
            {conversationsLink}
          </div>
        )}

        {step === "role" && (
          <div className="w-full flex flex-col gap-3">
            {backButton(() => { stopAll(); setStep("name"); })}
            <p className="text-2xl font-bold text-blue-900">{name ? `Thank you, ${name}.` : "Thank you."}</p>
            <p className="text-lg text-slate-800">Are you the doctor?</p>
            {listeningBox}
            <button onClick={() => chooseRole(false)} className={`${big} bg-teal-600 text-white`}>No, I am the user</button>
            <button onClick={() => chooseRole(true)} className={`${big} border-2 border-blue-700 text-blue-800`}>Yes, I am the doctor</button>
            {conversationsLink}
          </div>
        )}

        {step === "next" && (
          <div className="w-full flex flex-col gap-3">
            {backButton(() => { stopAll(); setStep("role"); })}
            <p className="text-2xl font-bold text-blue-900">{name ? `${name}, shall we start?` : "Shall we start?"}</p>
            {listeningBox}
            <button onClick={() => begin()} className={`${big} bg-teal-600 text-white`}>🎤 Start consultation</button>
            <Link to="/history" onClick={stopAll} className={`${big} flex items-center justify-center border-2 border-teal-600 text-teal-800`}>
              Previous consultations
            </Link>
            <p className="text-xs text-slate-500">You can say “start” or “show my previous consultations”.</p>
          </div>
        )}

        {step !== "language" && (
          <button onClick={() => { stopAll(); setStep("language"); }} className="text-sm text-slate-500 underline">Choose another language</button>
        )}

        <p className="text-sm text-slate-600">Supports: English • Hindi • Kannada • Tamil • Telugu • Marathi • Bengali • Gujarati • Punjabi • Malayalam • Odia</p>
        <details className="w-full text-left text-xs text-slate-500">
          <summary className="cursor-pointer">About this demo</summary>
          <ul className="mt-2 list-disc pl-5 flex flex-col gap-1">
            <li>{hasKey() ? "AI key set." : "Demo mode: no API keys are used (key not set). The sample consultation always works offline."}</li>
            <li>{live ? "Live translation runs on this device in Chrome (free)." : "Live translation needs recent desktop Chrome."}</li>
            <li>The reply voice tries to match the speaker (male or female) from voice pitch; this is an estimate.</li>
            <li>The doctor can dictate with any dictation tool, such as Wispr Flow, into the text box.</li>
            <li>All data is fictional and saved only in this browser.</li>
          </ul>
        </details>
        <details className="w-full text-left">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">Set up manually (Doctors)</summary>
          <div className="mt-2 flex flex-col gap-2">
            <label className="text-sm text-slate-600" htmlFor="userName">User's name (optional)</label>
            <input id="userName" value={userName} onChange={(e) => setUserName(e.target.value)} className={field} placeholder="e.g. Ravi" />
            <label className="text-sm text-slate-600" htmlFor="userLang">User's language</label>
            <select id="userLang" value={userLang} onChange={(e) => setUserLang(e.target.value)} className={field}>
              <option value="auto">Detect automatically (recommended)</option>
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name} ({l.native})</option>)}
            </select>
            <label className="text-sm text-slate-600" htmlFor="doctorName">Healthcare professional's name</label>
            <input id="doctorName" value={doctorName} onChange={(e) => setDoctorName(e.target.value)} className={field} />
            <label className="text-sm text-slate-600" htmlFor="doctorLang">Healthcare professional's language</label>
            <select id="doctorLang" value={doctorLang} onChange={(e) => setDoctorLang(e.target.value)} className={field}>
              {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name} ({l.native})</option>)}
            </select>
            <button onClick={startManual} className={`${big} bg-slate-800 text-white`}>Start conversation</button>
          </div>
        </details>
    </div>
  );
}
