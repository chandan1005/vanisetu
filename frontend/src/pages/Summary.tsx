import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageShell from "../components/PageShell";
import { clearCurrent, deleteConsultation, getCurrent, setCurrent, upsertConsultation } from "../storage";
import type { Consultation } from "../types";
import Outcome from "../components/Outcome";
import { STATUS_INFO, consultationTitle, conversationName, formatDate } from "../statusInfo";
import { findLanguage } from "../languages";
import { translateText, warmUp } from "../translator";
import { speakText, stopSpeaking } from "../speech";

export default function Summary() {
  const navigate = useNavigate();
  // Saved automatically as soon as the summary opens (and updated if the doctor comes back to it).
  const [saved, setSaved] = useState<Consultation | null>(() => {
    const c = getCurrent();
    if (!c) return null;
    const stored = upsertConsultation(c);
    setCurrent({ ...c, savedId: stored.id });
    return stored;
  });

  const [userSummary, setUserSummary] = useState(saved?.nativeSummary ?? "");
  const [summaryError, setSummaryError] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const userLang = findLanguage(saved?.patientLang ?? "hi");

  async function createNativeSummary() {
    if (!saved) return;
    setPreparing(true);
    setSummaryError(false);
    const english = [
      saved.symptoms.length ? `What the user said: ${saved.symptoms.join("; ")}.` : "",
      saved.instructions.length ? `Instructions confirmed by the doctor: ${saved.instructions.join("; ")}.` : "",
      `Understanding: ${STATUS_INFO[saved.status].label.replace(/^[^A-Za-z]+/, "")}.`,
    ].filter(Boolean).join(" ");
    try {
      const text = userLang.code === "en" ? english : await translateText(english, "en", userLang.code);
      const updated = upsertConsultation({ ...saved, nativeSummary: text });
      setSaved(updated);
      setCurrent(updated);
      setUserSummary(text);
    } catch {
      setSummaryError(true);
    } finally {
      setPreparing(false);
    }
  }

  useEffect(() => {
    if (saved && !saved.nativeSummary) void createNativeSummary();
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
    <PageShell title="Summary" step={3}>
      <p className="rounded-xl bg-green-50 border border-green-300 p-2 text-sm font-semibold text-green-800">
        ✓ Saved in My Conversations as “{saved.title ?? conversationName(saved)}” ({consultationTitle(saved.id)})
      </p>
      <div className="rounded-2xl bg-blue-50 p-4 flex flex-col gap-1 text-slate-800">
        {saved.patientName && <p><span className="font-semibold">User:</span> {saved.patientName}</p>}
        <p><span className="font-semibold">Doctor:</span> {saved.doctorName || saved.doctor}</p>
        <p><span className="font-semibold">Facility:</span> {saved.facility}</p>
        <p><span className="font-semibold">Date:</span> {formatDate(saved.date)}, {saved.time}</p>
        <p><span className="font-semibold">Languages:</span> {saved.patientLanguage} (user) ↔ {saved.doctorLanguage} (doctor)</p>
      </div>

      <section>
        <div className="rounded-2xl border-2 border-teal-600 bg-teal-50 p-4 flex flex-col gap-2">
          <h2 className="font-semibold text-teal-900">Summary for {saved.patientName || "the user"} in {userLang.name}</h2>
          {userSummary ? (
            <>
              <p className="text-teal-900">{userSummary}</p>
              <button onClick={() => speakText(userSummary, userLang.speech)} className="min-h-[48px] rounded-2xl bg-teal-600 text-white font-semibold">
                🔊 Read the summary aloud
              </button>
            </>
          ) : (
            <>
              <p className="text-teal-900" role="status">{summaryError ? "Not translated yet." : "Preparing the summary in your language…"}</p>
              <button
                onClick={() => { warmUp("en", userLang.code); void createNativeSummary(); }}
                disabled={preparing}
                className="min-h-[48px] rounded-2xl bg-teal-600 text-white font-semibold disabled:opacity-50"
              >
                {preparing ? "Preparing…" : `Prepare ${userLang.name} and translate`}
              </button>
            </>
          )}
        </div>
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
