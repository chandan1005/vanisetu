import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { hasKey } from "../mockAI";
import { clearCurrent, getCurrent, newConsultation, setCurrent, upsertConsultation } from "../storage";
import { LANGUAGES, findLanguage } from "../languages";
import { liveTranslationSupported, warmUpConsultation } from "../translator";
import { detectLanguage, warmUpDetector } from "../detector";
import { canListen, captureSpeech, hasVoiceFor, speakText, stopSpeaking, voicesReady, type CaptureSession } from "../speech";
import { GREETING, SAYS, cleanName, languageFromWords, prompt, saysStart } from "../prompts";
import { bi } from "../uiText";
import PageShell from "../components/PageShell";

type Step = "language" | "next";

export default function Home() {
  const navigate = useNavigate();
  const live = liveTranslationSupported();
  const [step, setStep] = useState<Step>("language");
  const [lang, setLang] = useState("hi");
  const [name, setName] = useState("");
  const [isDoctor, setIsDoctor] = useState(false);
  const [listening, setListening] = useState(false);
  const [hint, setHint] = useState("");
  const [needTap, setNeedTap] = useState(false);

  // Latest values for voice callbacks (state arrives one render later).
  const nameRef = useRef("");
  const langRef = useRef("hi");
  const greeted = useRef(false);
  const session = useRef<CaptureSession | null>(null);

  // Manual set-up (doctors / judges).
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
    speakText(p.text, findLanguage(p.lang).speech, after, "unknown", false, p.en);
  }

  // ---------- Step 1: greeting ONCE, then listen for the language ----------
  function greetOnce(fromTap = false) {
    if (greeted.current) return;
    greeted.current = true;
    setNeedTap(false);
    warmUpDetector();
    // One short welcome in a female voice, then listen for the language name.
    const startedAt = Date.now();
    speakText(
      "Welcome to VANISETU. Please say your language, for example Kannada, Tamil or Hindi, and I will translate for you.",
      "en-IN",
      () => {
        // An immediate end means the browser blocked sound: ask for one tap instead.
        if (!fromTap && Date.now() - startedAt < 250) {
          greeted.current = false;
          setNeedTap(true);
          return;
        }
        listenForLanguage();
      },
      "female"
    );
  }

  // A Hindi/English listener understands language names ("Kannada", "कन्नड़") reliably.
  // Otherwise the letters of the reply decide; Hindi is the last guess.
  function listenForLanguage() {
    listen("hi", async (heard) => {
      if (SAYS.previous.test(heard)) return navigate("/history");
      const named = languageFromWords(heard);
      const found = named ? { code: named } : await detectLanguage(heard);
      const code = found.code && found.code !== "unsupported" ? found.code : "hi";
      pickLanguage(code, false);
    });
  }

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    // Greet once per visit (not every time Home opens), after the voice list has loaded.
    let already = false;
    try { already = sessionStorage.getItem("vanisetu.greeted") === "1"; sessionStorage.setItem("vanisetu.greeted", "1"); } catch { /* ignore */ }
    if (already) return;
    const t = setTimeout(async () => {
      await voicesReady();
      greetOnce();
      setTimeout(() => {
        if (greeted.current && !window.speechSynthesis.speaking && !session.current) {
          window.speechSynthesis.cancel();
          greeted.current = false;
          setNeedTap(true);
        }
      }, 1500);
    }, 300);
    return () => { clearTimeout(t); stopAll(); };
  }, []);

  // ---------- Step 2: Start consultation or My Conversations ----------
  function pickLanguage(code: string, fromTap = true) {
    if (fromTap) stopAll();
    setLang(code);
    langRef.current = code;
    try { localStorage.setItem("vanisetu.lang", code); } catch { /* ignore */ }
    warmUpConsultation(code, code === "en" ? "hi" : "en");
    setStep("next");
    // No second greeting and no name/role questions: name and role are optional at the top of the consultation.
    const decide = (answer: string, retry: boolean) => {
      if (SAYS.previous.test(answer)) navigate("/history");
      else if (saysStart(answer) || SAYS.yes.test(answer)) begin(false);
      else if (retry) void sayThen("sayAgainStart", code, () => listen(code, (a) => decide(a, false)));
      else setHint("Tap “Start Consultation” or “My Conversations”.");
    };
    void sayThen("startOrPrevious", code, () => listen(code, (answer) => decide(answer, true)));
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
    c.langConfirmed = true;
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
    c.langConfirmed = userLang !== "auto"; // "Detect automatically": the consultation detects the user's language first
    setCurrent(c);
    warmUpDetector();
    warmUpConsultation(c.patientLang ?? "hi", doctorLang);
    navigate("/consult");
  }

  // Tip: plain Chrome on Windows usually has no Kannada/Telugu/Tamil voice; Edge has natural ones.
  const [voiceTip, setVoiceTip] = useState(false);
  useEffect(() => {
    const isEdge = /Edg\//.test(navigator.userAgent);
    void voicesReady().then(() => setVoiceTip(!isEdge && !hasVoiceFor("kn") && !hasVoiceFor("te") && !hasVoiceFor("ta")));
  }, []);

  const field = "min-h-[48px] w-full rounded-2xl border-2 border-slate-300 bg-white px-3 text-lg";
  const big = "min-h-[56px] w-full rounded-2xl text-lg font-semibold";
  const conversationsLink = (
    <Link to="/history" onClick={stopAll} className={`${big} flex items-center justify-center border-2 border-slate-400 text-slate-700`}>
      📂 My Conversations
    </Link>
  );
  const listeningBox = listening && (
    <p className="w-full rounded-2xl bg-teal-50 p-3 text-lg font-semibold text-teal-800" aria-live="polite">🎤 Listening… {hint || "take your time."}</p>
  );

  return (
    <PageShell>
      <div className="flex flex-col items-center gap-5 text-center">
        {needTap && (
          <button onClick={() => greetOnce(true)} className="fixed inset-0 z-30 flex flex-col items-center justify-center gap-4 bg-teal-700/95 p-6 text-white" aria-label="Tap anywhere to start">
            <span className="text-5xl">👋</span>
            <span className="text-3xl font-bold">Tap anywhere to start</span>
            <span className="text-xl">कहीं भी टैप करें · ಎಲ್ಲಿಯಾದರೂ ಟ್ಯಾಪ್ ಮಾಡಿ · எங்காவது தட்டவும் · ఎక్కడైనా నొక్కండి</span>
            <span className="text-sm opacity-90">Your browser needs one touch before Vaani Setu can speak and listen.</span>
          </button>
        )}

        {step === "language" && (
          <>
            <div>
              <img src="/icons/vanisetu.svg" alt="VANISETU logo" width={84} height={84} className="mx-auto mb-2 rounded-3xl shadow-md" />
              <p className="text-3xl font-bold text-blue-900">Hello 👋</p>
              <h1 className="mt-1 text-2xl font-bold text-blue-900">Welcome to VANISETU</h1>
              <p className="mt-2 text-slate-700">I can help people speaking different languages communicate.</p>
            </div>
            <p className="text-lg font-semibold text-slate-800">🎤 Say your language – for example “Kannada”, “Tamil”, “Hindi”</p>
            {listeningBox || (canListen() && (
              <button onClick={() => { stopSpeaking(); listenForLanguage(); }} className="min-h-[64px] w-full rounded-2xl bg-teal-600 text-xl font-bold text-white">🎤 Tap and speak</button>
            ))}
            {voiceTip && (
              <p className="w-full rounded-xl bg-blue-50 border border-blue-200 p-2 text-xs text-blue-900">
                💡 This browser has no Kannada, Telugu or Tamil voice, so those are read by the Hindi voice. For natural Indian voices, open VANISETU in <b>Microsoft Edge</b>.
              </p>
            )}
            <p className="text-sm text-slate-600">Or tap your language:</p>
            <div className="grid w-full grid-cols-2 gap-2">
              {LANGUAGES.map((l) => (
                <button key={l.code} onClick={() => pickLanguage(l.code)} className="min-h-[64px] rounded-2xl border-2 border-teal-600 bg-white px-2 text-teal-800">
                  <span className="block text-xl font-bold">{GREETING[l.code]}</span>
                  <span className="block text-xs">{l.native} · {l.name}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {step === "next" && (
          <div className="w-full flex flex-col gap-3">
            <p className="text-sm text-slate-600">{findLanguage(lang).native} · {findLanguage(lang).name}</p>
            {(() => {
              const two = (k: Parameters<typeof bi>[0]) => {
                const t = bi(k, lang);
                return t.native ? <>{t.native}<span className="block text-sm font-medium opacity-80">{t.en}</span></> : t.en;
              };
              return (
                <>
                  <p className="text-2xl font-bold text-blue-900">{two("shallStart")}</p>
                  {listeningBox}
                  <button onClick={() => begin(false)} className={`${big} bg-teal-600 py-2 text-white`}>🎤 {two("startConsult")}</button>
                  <Link to="/history" onClick={stopAll} className={`${big} flex flex-col items-center justify-center border-2 border-slate-400 py-2 text-slate-700`}>
                    <span>📂 {bi("myConvos", lang).native || bi("myConvos", lang).en}</span>
                    {bi("myConvos", lang).native && <span className="text-sm font-medium opacity-80">My Conversations</span>}
                  </Link>
                  <p className="text-sm text-slate-600">{two("sayHint")}</p>
                  <p className="text-xs text-slate-500">Name and role can be added at the top of the consultation.</p>
                </>
              );
            })()}
          </div>
        )}

        {step !== "language" && (
          <button onClick={() => { stopAll(); setStep("language"); }} className="text-sm text-slate-500 underline">Choose another language</button>
        )}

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
      </div>
    </PageShell>
  );
}
