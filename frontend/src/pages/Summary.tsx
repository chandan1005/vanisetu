import { useEffect, useState } from "react";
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

export default function Summary() {
  const navigate = useNavigate();
  // Saved automatically as soon as the summary opens (and updated if the doctor comes back to it).
  const [saved] = useState<Consultation | null>(() => {
    const c = getCurrent();
    if (!c) return null;
    const stored = upsertConsultation(c);
    setCurrent({ ...c, savedId: stored.id });
    return stored;
  });

  // A short summary in the user's own language, read aloud on request.
  const [userSummary, setUserSummary] = useState<string>("");
  const userLang = findLanguage(saved?.patientLang ?? "hi");
  useEffect(() => {
    if (!saved) return;
    const noInstructions = saved.instructions.length ? "" : " No medicine instructions were given in this conversation.";
    const english = [
      saved.symptoms.length ? `Problem: ${saved.symptoms.join("; ")}.` : "Problem: not described yet.",
      `Understanding: ${STATUS_INFO[saved.status].label.replace(/^[^A-Za-z]+/, "")}.`,
    ].filter(Boolean).join(" ") + noInstructions;
    const instructions = saved.instructions.length ? ` ${saved.instructions.join(" ")}` : "";
    void (async () => {
      let text = english;
      if (userLang.code !== "en") {
        try { text = await translateText(english, "en", userLang.code); } catch { /* keep English */ }
      }
      const closing = await prompt("summarySaved", userLang.code);
      setUserSummary(`${text}${instructions} ${closing.text}`);
    })();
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
      <div className="rounded-2xl bg-blue-50 p-4 flex flex-col gap-1 text-slate-800">
        {saved.patientName && <p><span className="font-semibold">User:</span> {saved.patientName}</p>}
        <p><span className="font-semibold">Doctor:</span> {saved.doctorName || saved.doctor}</p>
        <p><span className="font-semibold">Facility:</span> {saved.facility}</p>
        <p><span className="font-semibold">Date:</span> {formatDate(saved.date)}, {saved.time}</p>
        <p><span className="font-semibold">Languages:</span> {saved.patientLanguage} (user) ↔ {saved.doctorLanguage} (doctor)</p>
      </div>

      <section>
        <h2 className="font-semibold text-blue-900">{conversationName(saved)} · what the user said (translated)</h2>
        {saved.symptoms.length ? (
          <ul className="list-disc pl-5 text-slate-800">{saved.symptoms.map((s) => <li key={s}>{s}</li>)}</ul>
        ) : (
          <p className="text-slate-500">None recorded</p>
        )}
      </section>

      <section>
        <h2 className="font-semibold text-blue-900">Instructions (confirmed by the doctor)</h2>
        {saved.instructions.length ? (
          <ul className="list-disc pl-5 text-slate-800">{saved.instructions.map((s) => <li key={s}>{s}</li>)}</ul>
        ) : (
          <p className="text-slate-500">None recorded</p>
        )}
      </section>

      {userSummary && (
        <section className="rounded-2xl border-2 border-teal-600 bg-teal-50 p-4 flex flex-col gap-2">
          <h2 className="font-semibold text-teal-900">Summary for {saved.patientName || "the user"} in {userLang.name}</h2>
          <p className="text-teal-900">{userSummary}</p>
          <button onClick={() => speakText(userSummary, userLang.speech)} className="min-h-[48px] rounded-2xl bg-teal-600 text-white font-semibold">
            🔊 Read the summary aloud
          </button>
          {userLang.code !== "en" && !hasVoiceFor(userLang.code) && (
            <p className="text-xs text-teal-900">
              {hasVoiceFor("hi")
                ? `This device has no ${userLang.name} voice, so the Hindi voice reads the ${userLang.name} text (close to native sounds).`
                : `This device has no ${userLang.name} voice, so the meaning is read in English.`}
            </p>
          )}
        </section>
      )}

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
