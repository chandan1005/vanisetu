import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { hasKey } from "../mockAI";
import { clearCurrent, getCurrent, newConsultation, setCurrent, upsertConsultation } from "../storage";
import { LANGUAGES, findLanguage } from "../languages";
import { liveTranslationSupported, warmUpConsultation } from "../translator";
import { warmUpDetector } from "../detector";
import { canListen, speakText, startListening, stopSpeaking } from "../speech";
import { GREETING, SAYS, cleanName, prompt } from "../prompts";
import DemoBanner from "../components/DemoBanner";

type Step = "hello" | "name" | "role" | "next";

export default function Home() {
  const navigate = useNavigate();
  const draft = getCurrent();
  const hasDraft = Boolean(draft && draft.turns.length > 0);
  const live = liveTranslationSupported();

  // Voice welcome: pick a language by tapping its greeting, then 3 short questions.
  const [step, setStep] = useState<Step>("hello");
  const [lang, setLang] = useState("hi");
  const [name, setName] = useState("");
  const [isDoctor, setIsDoctor] = useState(false);
  const [hint, setHint] = useState("");
  // Latest answers for the voice callbacks (state updates arrive one render later).
  const nameRef = useRef("");
  const langRef = useRef("hi");

  // Manual set-up (kept for doctors who prefer it, and for judges).
  const [userLang, setUserLang] = useState("auto");
  const [doctorLang, setDoctorLang] = useState("en");
  const [userName, setUserName] = useState("");
  const [doctorName, setDoctorName] = useState("Dr. Demo");

  const speechCode = findLanguage(lang).speech;

  // Speaks a question in the chosen language, then listens once for the answer.
  async function ask(key: Parameters<typeof prompt>[0], code: string, onAnswer: (heard: string) => void) {
    const p = await prompt(key, code);
    stopSpeaking();
    speakText(p.text, findLanguage(p.lang).speech, () => {
      if (!canListen()) return;
      startListening(findLanguage(code).speech, 8000).result.then(onAnswer).catch(() => setHint("I didn't hear you. You can also tap or type."));
    });
  }

  function chooseLanguage(code: string) {
    warmUpDetector();
    warmUpConsultation(code, code === "en" ? "hi" : "en");
    setLang(code);
    langRef.current = code;
    setStep("name");
    setHint("");
    void (async () => {
      const welcome = await prompt("welcome", code);
      const q = await prompt("name", code);
      speakText(`${GREETING[code] ?? "Hello"}! ${welcome.lang === code ? welcome.text : ""} ${q.text}`, findLanguage(q.lang).speech, () => {
        if (!canListen()) return;
        startListening(findLanguage(code).speech, 8000).result.then((heard) => gotName(heard, code)).catch(() => setHint("I didn't hear you. You can type your name."));
      });
    })();
  }

  function gotName(heard: string, code = lang) {
    const n = cleanName(heard);
    if (!n) return;
    setName(n);
    nameRef.current = n;
    setStep("role");
    void ask("isDoctor", code, (answer) => {
      if (SAYS.yes.test(answer) || SAYS.doctor.test(answer)) chooseRole(true, code);
      else if (SAYS.no.test(answer)) chooseRole(false, code);
    });
  }

  function chooseRole(doctor: boolean, code = lang) {
    setIsDoctor(doctor);
    setStep("next");
    void ask("startOrPrevious", code, (answer) => {
      if (SAYS.previous.test(answer)) navigate("/history");
      else if (SAYS.start.test(answer) || SAYS.yes.test(answer)) begin(doctor);
    });
  }

  // Starts a conversation with what we learned. The unfinished one (if any) is saved first.
  function begin(doctor = isDoctor) {
    stopSpeaking();
    if (draft && draft.turns.length > 0) upsertConsultation(draft);
    clearCurrent();
    const who = nameRef.current || name;
    const code = langRef.current;
    const c = doctor
      ? newConsultation("hi", code, { doctor: who || "Doctor" })
      : newConsultation(code, code === "en" ? "hi" : "en", { patient: who });
    if (doctor) c.patientAuto = true;
    setCurrent(c);
    warmUpDetector();
    warmUpConsultation(c.patientLang ?? "hi", c.doctorLang ?? "en");
    navigate("/consult");
  }

  function startManual() {
    if (draft && draft.turns.length > 0) upsertConsultation(draft);
    clearCurrent();
    const c = newConsultation(userLang === "auto" ? "hi" : userLang, doctorLang, { patient: userName, doctor: doctorName });
    setCurrent(c);
    warmUpDetector();
    warmUpConsultation(c.patientLang ?? "hi", doctorLang);
    navigate("/consult");
  }

  const field = "min-h-[48px] w-full rounded-2xl border-2 border-slate-300 bg-white px-3 text-lg";
  const big = "min-h-[56px] w-full rounded-2xl text-lg font-semibold";

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="w-full max-w-[420px] flex flex-col items-center gap-5 text-center">
        <DemoBanner />

        {hasDraft && draft && (
          <div className="w-full rounded-2xl border-2 border-teal-600 bg-teal-50 p-4 text-left">
            <p className="font-semibold text-teal-900">Unfinished conversation{draft.patientName ? ` with ${draft.patientName}` : ""}</p>
            <p className="text-sm text-teal-900">Started {draft.time} · saved automatically</p>
            <button onClick={() => navigate("/consult")} className={`${big} mt-3 bg-teal-600 text-white`}>Continue conversation</button>
          </div>
        )}

        {step === "hello" && (
          <>
            <div>
              <p className="text-3xl font-bold text-blue-900">Hello 👋</p>
              <h1 className="mt-1 text-2xl font-bold text-blue-900">Welcome to VANISETU</h1>
              <p className="mt-2 text-slate-700">I can help people speaking different languages communicate.</p>
            </div>
            <p className="text-lg font-semibold text-slate-800">Tap your language to begin</p>
            <div className="grid w-full grid-cols-2 gap-2">
              {LANGUAGES.map((l) => (
                <button key={l.code} onClick={() => chooseLanguage(l.code)} className="min-h-[64px] rounded-2xl border-2 border-teal-600 bg-white px-2 text-teal-800">
                  <span className="block text-xl font-bold">{GREETING[l.code]}</span>
                  <span className="block text-xs">{l.native} · {l.name}</span>
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500">After you tap, VANISETU speaks to you and listens. Browsers need one tap before they can use the microphone.</p>
          </>
        )}

        {step === "name" && (
          <div className="w-full flex flex-col gap-3">
            <p className="text-2xl font-bold text-blue-900">{GREETING[lang]} 👋</p>
            <p className="text-lg text-slate-800">What is your name? <span className="text-slate-500">(say it, or type)</span></p>
            <input value={name} onChange={(e) => { setName(e.target.value); nameRef.current = e.target.value; }} className={field} placeholder="e.g. Chandan" aria-label="Your name" />
            <button onClick={() => gotName(name)} disabled={!name.trim()} className={`${big} bg-teal-600 text-white disabled:opacity-40`}>Next</button>
            {canListen() && (
              <button onClick={() => void ask("name", lang, (h) => gotName(h))} className="text-teal-700 underline">🎤 Say my name again</button>
            )}
          </div>
        )}

        {step === "role" && (
          <div className="w-full flex flex-col gap-3">
            <p className="text-2xl font-bold text-blue-900">Thank you, {name}.</p>
            <p className="text-lg text-slate-800">Are you the doctor?</p>
            <button onClick={() => chooseRole(false)} className={`${big} bg-teal-600 text-white`}>No, I am the user</button>
            <button onClick={() => chooseRole(true)} className={`${big} border-2 border-blue-700 text-blue-800`}>Yes, I am the doctor</button>
          </div>
        )}

        {step === "next" && (
          <div className="w-full flex flex-col gap-3">
            <p className="text-2xl font-bold text-blue-900">{name}, shall we start?</p>
            <button onClick={() => begin()} className={`${big} bg-teal-600 text-white`}>🎤 Start a new conversation</button>
            <Link to="/history" className={`${big} flex items-center justify-center border-2 border-teal-600 text-teal-700`}>See previous conversations</Link>
            <p className="text-xs text-slate-500">You can say “start” or “previous conversations”.</p>
          </div>
        )}

        {hint && <p className="text-sm text-orange-700">{hint}</p>}
        {step !== "hello" && (
          <button onClick={() => { stopSpeaking(); setStep("hello"); }} className="text-sm text-slate-500 underline">Choose another language</button>
        )}

        <Link to="/history" className="text-teal-700 underline">My Conversations</Link>

        <details className="w-full text-left">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">Set up manually (doctor / judges)</summary>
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

        <p className="text-sm text-slate-600">
          Supports: English • Hindi • Kannada • Tamil • Telugu • Marathi • Bengali • Gujarati • Punjabi • Malayalam • Odia
        </p>
        <p className="text-xs text-slate-500">Every conversation is saved automatically on this device.</p>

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
      </div>
    </div>
  );
}
