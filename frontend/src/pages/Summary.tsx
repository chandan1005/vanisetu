import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageShell from "../components/PageShell";
import { clearCurrent, deleteConsultation, getCurrent, setCurrent, upsertConsultation } from "../storage";
import type { Consultation } from "../types";
import Outcome from "../components/Outcome";
import { STATUS_INFO, consultationTitle, conversationName, formatDate } from "../statusInfo";
import { findLanguage } from "../languages";
import { translateText } from "../translator";
import { hasVoiceFor, speakText, stopSpeaking } from "../speech";
import { prompt } from "../prompts";
import { bi } from "../uiText";
import { nativeSummary } from "../summaryText";

export default function Summary() {
  const navigate = useNavigate();
  const [saved, setSaved] = useState<Consultation | null>(() => getCurrent());
  const saveStarted = useRef(false);

  // Save in an effect, guarded because StrictMode re-runs mount effects in development.
  useEffect(() => {
    if (!saved || saveStarted.current) return;
    saveStarted.current = true;
    const stored = upsertConsultation(saved);
    setCurrent({ ...saved, savedId: stored.id });
    setSaved(stored);
  }, [saved]);

  // A short summary in the user's own language, read aloud on request.
  const [userSummary, setUserSummary] = useState<string>("");
  const userLang = findLanguage(saved?.patientLang ?? "hi");
  useEffect(() => {
    if (!saved) return;
    void nativeSummary(saved).then(setUserSummary);
    return () => stopSpeaking();
  }, []);

  if (!saved) {
    return (
      <PageShell title="Summary">
        <p className="text-slate-700">No consultation in progress. Start one from Home.</p>
      </PageShell>
    );
  }

  function discard() {
    if (saved && window.confirm("Delete this conversation permanently? This cannot be undone.")) {
      deleteConsultation(saved.id);
      clearCurrent();
      navigate("/");
    }
  }

  function startNew() {
    clearCurrent();
    navigate("/");
  }

  return (
    <PageShell title="Summary" back="/teachback" backLabel="Back to Teach-back" step={3}>
      <p className="rounded-xl bg-green-50 border border-green-300 p-2 text-sm font-semibold text-green-800">
        ✓ Saved in My Conversations as “{saved.title ?? conversationName(saved)}” ({consultationTitle(saved.id)})
      </p>
      {/* 1) For the user – in the language they spoke */}
      {(() => {
        const L = userLang.code;
        const title = bi("summaryTitle", L);
        const said = bi("whatYouSaid", L);
        const told = bi("yourInstructions", L);
        const heading = (x: { en: string; native: string }) => (
          <h2 className="font-semibold text-teal-900">{x.native || x.en}{x.native && <span className="block text-xs font-normal text-teal-800">{x.en}</span>}</h2>
        );
        const userLines = saved.turns.filter((t) => t.speaker === "patient");
        const doctorLines = saved.turns.filter((t) => t.speaker === "doctor" && t.translation);
        return (
          <section className="rounded-2xl border-2 border-teal-600 bg-teal-50 p-4 flex flex-col gap-3" lang={L}>
            {heading(title)}
            {userSummary && <p className="text-lg text-teal-900">{userSummary}</p>}
            <button onClick={() => speakText(userSummary, userLang.speech)} disabled={!userSummary} className="min-h-[48px] rounded-2xl bg-teal-600 text-white font-semibold disabled:opacity-50">
              🔊 Read the summary aloud ({userLang.name})
            </button>
            {userLang.code !== "en" && !hasVoiceFor(userLang.code) && (
              <p className="text-xs text-teal-900">
                {hasVoiceFor("hi")
                  ? `This device has no ${userLang.name} voice, so the Hindi voice reads the ${userLang.name} text. Install a ${userLang.name} voice for natural sound (see README).`
                  : `This device has no ${userLang.name} voice, so the meaning is read in English.`}
              </p>
            )}
            {userLines.length > 0 && (
              <div>
                {heading(said)}
                <ul className="mt-1 flex flex-col gap-1">
                  {userLines.map((t, i) => (
                    <li key={i} className="rounded-xl bg-white p-2">
                      <span className="text-teal-900">{t.original}</span>
                      {t.sourceLanguage && t.sourceLanguage !== userLang.code && (
                        <span className="block text-xs text-slate-500">Detected: {findLanguage(t.sourceLanguage).name}</span>
                      )}
                      {t.translation && (
                        <span className="block text-xs text-slate-500">For doctor ({saved.doctorLanguage}): {t.translation}</span>
                      )}
                      {t.patientTranslation && (
                        <span className="block text-xs text-teal-800">For you ({userLang.name}): {t.patientTranslation}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {doctorLines.length > 0 && (
              <div>
                {heading(told)}
                <ul className="mt-1 flex flex-col gap-1">
                  {doctorLines.map((t, i) => (
                    <li key={i} className={`rounded-xl p-2 ${t.confirmed ? "bg-orange-50 border border-orange-200" : "bg-white"}`}>
                      <span className="text-teal-900">{t.translation}</span>
                      {t.original !== t.translation && <span className="block text-xs text-slate-500">{t.original}</span>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        );
      })()}

      {/* 2) For the doctor – record in English */}
      <h2 className="mt-2 text-lg font-bold text-blue-900">For the doctor</h2>
      <div className="rounded-2xl bg-blue-50 p-4 flex flex-col gap-1 text-slate-800">
        {saved.patientName && <p><span className="font-semibold">User:</span> {saved.patientName}</p>}
        <p><span className="font-semibold">Doctor:</span> {saved.doctorName || saved.doctor}</p>
        <p><span className="font-semibold">Facility:</span> {saved.facility}</p>
        <p><span className="font-semibold">Date:</span> {formatDate(saved.date)}, {saved.time}</p>
        <p><span className="font-semibold">Languages:</span> {saved.patientLanguage} (user) ↔ {saved.doctorLanguage} (doctor)</p>
      </div>
      <section>
        <h3 className="font-semibold text-blue-900">{conversationName(saved)} · what the user said (in English)</h3>
        {saved.symptoms.length ? (
          <ul className="list-disc pl-5 text-slate-800">{saved.symptoms.map((x) => <li key={x}>{x}</li>)}</ul>
        ) : (
          <p className="text-slate-500">None recorded</p>
        )}
      </section>

      <Outcome c={saved} saved />

      <p className="text-xs text-slate-500">Translations are AI-generated (sample lines or on-device live translation). No diagnosis or medical advice is given.</p>

      <div className="flex flex-col gap-3">
        <Link to="/history" className="flex items-center justify-center min-h-[56px] w-full rounded-2xl bg-blue-700 text-white text-lg font-semibold">
          View My Conversations
        </Link>
        <button onClick={startNew} className="min-h-[56px] w-full rounded-2xl border-2 border-teal-600 text-teal-700 text-lg font-semibold">
          Start a new consultation
        </button>
        <button onClick={discard} className="text-sm text-red-700 underline">Don't keep this conversation</button>
      </div>
    </PageShell>
  );
}
