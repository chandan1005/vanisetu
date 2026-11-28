import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { hasKey } from "../mockAI";
import { clearCurrent, getCurrent, newConsultation, setCurrent, upsertConsultation } from "../storage";
import { LANGUAGES, findLanguage } from "../languages";
import { liveTranslationSupported, warmUpConsultation } from "../translator";
import { warmUpDetector } from "../detector";
import DemoBanner from "../components/DemoBanner";

export default function Home() {
  const navigate = useNavigate();
  const draft = getCurrent();
  const hasDraft = Boolean(draft && draft.turns.length > 0);
  const [patientName, setPatientName] = useState("");
  const [patientLang, setPatientLang] = useState("hi");
  const [doctorName, setDoctorName] = useState("Dr. Demo");
  const [doctorLang, setDoctorLang] = useState("en");
  const live = liveTranslationSupported();

  // Starts a fresh consultation. Any unfinished one is saved to history first, so nothing is lost.
  function start() {
    if (draft && draft.turns.length > 0) upsertConsultation(draft);
    clearCurrent();
    setCurrent(newConsultation(patientLang, doctorLang, { patient: patientName, doctor: doctorName }));
    // Chrome only allows language downloads during a tap, so prepare them now.
    warmUpDetector();
    warmUpConsultation(patientLang, doctorLang);
    navigate("/consult");
  }

  const field = "min-h-[48px] w-full rounded-2xl border-2 border-slate-300 bg-white px-3 text-lg";

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6">
      <div className="w-full max-w-[420px] flex flex-col items-center gap-5 text-center">
        <DemoBanner />
        <div>
          <h1 className="text-4xl font-bold text-blue-900">VANISETU</h1>
          <p className="mt-2 text-lg text-slate-600">No Patient Lost in Translation</p>
        </div>

        {hasDraft && draft && (
          <div className="w-full rounded-2xl border-2 border-teal-600 bg-teal-50 p-4 text-left">
            <p className="font-semibold text-teal-900">Unfinished consultation{draft.patientName ? ` with ${draft.patientName}` : ""}</p>
            <p className="text-sm text-teal-900">
              {findLanguage(draft.patientLang).name} ↔ {findLanguage(draft.doctorLang).name} · started {draft.time} · saved automatically
            </p>
            <button onClick={() => navigate("/consult")} className="mt-3 min-h-[52px] w-full rounded-2xl bg-teal-600 text-white text-lg font-semibold">
              Continue consultation
            </button>
          </div>
        )}

        <div className="w-full flex flex-col gap-2 text-left">
          <p className="text-sm font-semibold text-slate-700">Doctor, set up once:</p>
          <label className="text-sm text-slate-600" htmlFor="patientName">Patient's name (optional)</label>
          <input id="patientName" value={patientName} onChange={(e) => setPatientName(e.target.value)} className={field} placeholder="e.g. Ravi" />
          <label className="text-sm text-slate-600" htmlFor="patientLang">Patient's language</label>
          <select id="patientLang" value={patientLang} onChange={(e) => setPatientLang(e.target.value)} className={field}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.name} ({l.native})</option>
            ))}
          </select>
          <p className="text-xs text-slate-500">If the patient speaks another language, VANISETU switches automatically.</p>
          <label className="text-sm text-slate-600" htmlFor="doctorName">Doctor's name</label>
          <input id="doctorName" value={doctorName} onChange={(e) => setDoctorName(e.target.value)} className={field} />
          <label className="text-sm text-slate-600" htmlFor="doctorLang">Doctor's language</label>
          <select id="doctorLang" value={doctorLang} onChange={(e) => setDoctorLang(e.target.value)} className={field}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.name} ({l.native})</option>
            ))}
          </select>
        </div>

        <div className="w-full flex flex-col gap-3">
          <button
            onClick={start}
            className="min-h-[56px] w-full rounded-2xl bg-teal-600 text-white text-lg font-semibold hover:bg-teal-700 focus:outline-none focus:ring-4 focus:ring-teal-300"
          >
            {hasDraft ? "Start a new consultation" : "Start Consultation"}
          </button>
          <Link
            to="/history"
            className="flex items-center justify-center min-h-[56px] w-full rounded-2xl border-2 border-teal-600 text-teal-700 text-lg font-semibold"
          >
            My Consultations
          </Link>
        </div>

        <p className="text-sm text-slate-600">
          Supports: Hindi • Kannada • Telugu • Tamil • Marathi • Bengali • Malayalam • Gujarati • Punjabi • Odia • English
        </p>
        <p className="text-xs text-slate-500">Everything is saved automatically on this device.</p>

        <details className="w-full text-left text-xs text-slate-500">
          <summary className="cursor-pointer">About this demo</summary>
          <ul className="mt-2 list-disc pl-5 flex flex-col gap-1">
            <li>{hasKey() ? "AI key set." : "Demo mode: no API keys are used (key not set). Sample lines always work offline."}</li>
            <li>{live ? "Live translation runs on this device in Chrome (free)." : "Live translation needs recent desktop Chrome."}</li>
            <li>The reply voice tries to match the speaker (male or female) from the pitch of their voice; this is an estimate.</li>
            <li>The doctor can dictate with any dictation tool, such as Wispr Flow, into the text box.</li>
            <li>All data is fictional and saved only in this browser.</li>
          </ul>
        </details>
      </div>
    </div>
  );
}
