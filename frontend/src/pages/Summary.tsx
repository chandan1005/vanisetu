import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageShell from "../components/PageShell";
import { clearCurrent, getCurrent, setCurrent, upsertConsultation } from "../storage";
import type { Consultation } from "../types";
import Outcome from "../components/Outcome";
import { consultationTitle, formatDate } from "../statusInfo";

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

  if (!saved) {
    return (
      <PageShell title="Summary">
        <p className="text-slate-700">No consultation in progress. Start one from Home.</p>
      </PageShell>
    );
  }

  function startNew() {
    clearCurrent();
    navigate("/");
  }

  return (
    <PageShell title="Summary" back="/teachback" backLabel="Back to Teach-back" step={3}>
      <p className="rounded-xl bg-green-50 border border-green-300 p-2 text-sm font-semibold text-green-800">
        ✓ Saved automatically as {consultationTitle(saved.id)}
      </p>
      <div className="rounded-2xl bg-blue-50 p-4 flex flex-col gap-1 text-slate-800">
        {saved.patientName && <p><span className="font-semibold">Patient:</span> {saved.patientName}</p>}
        <p><span className="font-semibold">Doctor:</span> {saved.doctorName || saved.doctor}</p>
        <p><span className="font-semibold">Facility:</span> {saved.facility}</p>
        <p><span className="font-semibold">Date:</span> {formatDate(saved.date)}, {saved.time}</p>
        <p><span className="font-semibold">Languages:</span> {saved.patientLanguage} (patient) ↔ {saved.doctorLanguage} (doctor)</p>
      </div>

      <section>
        <h2 className="font-semibold text-blue-900">Symptoms (patient's words, translated)</h2>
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

      <Outcome c={saved} saved />

      <p className="text-xs text-slate-500">Translations are AI-generated (sample lines or on-device live translation). No diagnosis or medical advice is given.</p>

      <div className="flex flex-col gap-3">
        <Link to="/history" className="flex items-center justify-center min-h-[56px] w-full rounded-2xl bg-blue-700 text-white text-lg font-semibold">
          View My Consultations
        </Link>
        <button onClick={startNew} className="min-h-[56px] w-full rounded-2xl border-2 border-teal-600 text-teal-700 text-lg font-semibold">
          Start a new consultation
        </button>
      </div>
    </PageShell>
  );
}
