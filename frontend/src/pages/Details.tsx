import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import PageShell from "../components/PageShell";
import { getConsultation } from "../storage";
import { speakText, stopSpeaking } from "../speech";
import { findLanguage } from "../languages";
import { nativeSummary } from "../summaryText";
import { STATUS_INFO, consultationTitle, conversationName, formatDate } from "../statusInfo";
import Outcome from "../components/Outcome";

export default function Details() {
  const { id = "" } = useParams();
  const c = getConsultation(id);
  const [playing, setPlaying] = useState<"summary" | "instructions" | "conversation" | null>(null);
  const [nowLine, setNowLine] = useState("");
  const [audioMsg, setAudioMsg] = useState("");
  const stopFlag = useRef(false);

  useEffect(() => () => { stopFlag.current = true; stopSpeaking(); }, []);

  if (!c) {
    return (
      <PageShell title="Conversation not found" back="/history" backLabel="Back to My Conversations">
        <p className="text-slate-700">This conversation does not exist on this device.</p>
      </PageShell>
    );
  }

  const info = STATUS_INFO[c.status];
  const userLang = findLanguage(c.patientLang ?? "hi");
  const summaryText = `${conversationName(c)}. Problem: ${c.symptoms.join(", ") || "none recorded"}. Understanding: ${info.label.replace(/^[^A-Za-z]+/, "")}.`;
  const instructionText = c.instructions.join(". ") || "No instructions recorded.";

  // Replays in the language that was spoken: the summary and instructions in the user's language,
  // and the full conversation line by line, each in its speaker's own language.
  async function play(which: "summary" | "instructions" | "conversation") {
    if (playing) {
      stopFlag.current = true;
      stopSpeaking();
      setPlaying(null);
      setNowLine("");
      return;
    }
    stopFlag.current = false;
    setAudioMsg("");
    const say = (text: string, lang: string) =>
      new Promise<boolean>((resolve) => {
        setNowLine(text);
        const ok = speakText(text, lang, () => resolve(true));
        if (!ok) resolve(false);
      });
    setPlaying(which);
    if (which === "summary") {
      const text = await nativeSummary(c!);
      if (!(await say(text, userLang.speech))) setAudioMsg("Audio not available on this device");
    } else if (which === "instructions") {
      if (!(await say(instructionText, userLang.speech))) setAudioMsg("Audio not available on this device");
    } else {
      for (const t of c!.turns) {
        if (stopFlag.current) break;
        if (t.speaker === "system") continue;
        const code = t.speaker === "patient" ? c!.patientLang ?? "hi" : c!.doctorLang ?? "en";
        if (!(await say(t.original, findLanguage(code).speech))) { setAudioMsg("Audio not available on this device"); break; }
      }
    }
    setPlaying(null);
    setNowLine("");
  }

  const btn = (which: "summary" | "instructions" | "conversation", label: string, color: string) => (
    <button onClick={() => void play(which)} aria-pressed={playing === which}
      className={`min-h-[56px] w-full rounded-2xl text-white font-semibold ${playing === which ? "bg-red-600" : color}`}>
      {playing === which ? "■ Stop" : label}
    </button>
  );

  return (
    <PageShell title={`${conversationName(c)}${c.patientName ? " · " + c.patientName : ""}`} back="/history" backLabel="Back to My Conversations">
      <div className="rounded-2xl bg-blue-50 p-4 flex flex-col gap-1 text-slate-800">
        <p className="text-xs text-slate-500">{consultationTitle(c.id)}</p>
        {c.symptoms[0] && <p><span className="font-semibold">Main concern:</span> {c.symptoms[0]}</p>}
        <p><span className="font-semibold">Facility:</span> {c.facility}</p>
        <p><span className="font-semibold">Doctor:</span> {c.doctorName || c.doctor}</p>
        <p><span className="font-semibold">Date:</span> {formatDate(c.date)}, {c.time}</p>
        <p><span className="font-semibold">Languages:</span> {c.patientLanguage} (user) ↔ {c.doctorLanguage} (doctor)</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {btn("summary", `▶ Summary (${userLang.name})`, "bg-teal-600")}
        {btn("instructions", `▶ Instructions (${userLang.name})`, "bg-blue-700")}
      </div>
      {btn("conversation", "▶ Replay full conversation (original languages)", "bg-slate-700")}
      {playing && (
        <div className="rounded-2xl bg-yellow-50 border border-yellow-300 p-3" aria-live="polite">
          <p className="font-semibold text-yellow-900">🔊 Playing {playing}…</p>
          <p className="text-blue-900">{nowLine}</p>
        </div>
      )}
      {audioMsg && <p className="text-sm text-orange-700">{audioMsg}</p>}

      <section>
        <h2 className="font-semibold text-blue-900">What the user said (translated)</h2>
        <ul className="list-disc pl-5">{c.symptoms.map((s) => <li key={s}>{s}</li>)}</ul>
      </section>
      <section>
        <h2 className="font-semibold text-blue-900">Instructions</h2>
        <ul className="list-disc pl-5">{c.instructions.map((s) => <li key={s}>{s}</li>)}</ul>
      </section>
      <Outcome c={c} saved />
      <section>
        <h2 className="font-semibold text-blue-900">Conversation</h2>
        <ul className="flex flex-col gap-2">
          {c.turns.map((t, i) => (
            <li key={i} className="rounded-xl bg-slate-50 p-2 text-sm">
              <span className="font-semibold">{t.speaker === "patient" ? c.patientName || "User" : t.speaker === "doctor" ? c.doctorName || "Doctor" : "VANISETU"}</span> ({t.time}): {t.original}
              {t.sourceLanguage && t.sourceLanguage !== (t.speaker === "patient" ? c.patientLang : c.doctorLang) && (
                <span className="block text-slate-600">Detected source: {findLanguage(t.sourceLanguage).name}</span>
              )}
              {t.translation && <span className="block text-blue-900">Translation{t.confirmed ? " (confirmed)" : ""}: {t.translation}</span>}
              {t.patientTranslation && <span className="block text-teal-900">For user ({findLanguage(c.patientLang).name}): {t.patientTranslation}</span>}
            </li>
          ))}
        </ul>
      </section>
    </PageShell>
  );
}
