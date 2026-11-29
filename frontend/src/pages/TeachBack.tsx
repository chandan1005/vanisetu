import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageShell from "../components/PageShell";
import { checkTeachBack, reExplain, scriptedRepeat } from "../mockAI";
import { addSamples, getCurrent, listConsultations, setCurrent } from "../storage";
import { sampleConsultations } from "../sampleData";
import { canListen, speakText, startListening, type Listening } from "../speech";
import { findLanguage } from "../languages";
import { translateText, warmUp } from "../translator";
import { compareFacts, extractFacts, isOnlyYes } from "../safety";
import { detectLanguage } from "../detector";
import { verificationRows } from "../statusInfo";

export default function TeachBack() {
  const navigate = useNavigate();
  // If the open conversation has no confirmed instruction yet, use the latest saved one that has.
  const [fromHistory] = useState(() => {
    const open = getCurrent();
    if (open && open.expectedUnderstanding) return false;
    let latest = listConsultations().find((c) => c.expectedUnderstanding && c.instructions.length > 0);
    // Fresh browser (e.g. a judge opening /teachback directly): load the sample conversations first.
    if (!latest) {
      let seeded = true;
      try { seeded = localStorage.getItem("vanisetu.samplesSeeded") === "1"; } catch { /* ignore */ }
      if (!seeded) {
        addSamples(sampleConsultations());
        try { localStorage.setItem("vanisetu.samplesSeeded", "1"); } catch { /* ignore */ }
        latest = listConsultations().find((c) => c.expectedUnderstanding && c.instructions.length > 0);
      }
    }
    if (!latest) return false;
    setCurrent({ ...latest, savedId: latest.id });
    return true;
  });
  const current = getCurrent();
  const [asked, setAsked] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState("");
  const [missed, setMissed] = useState<string[]>([]);
  const [result, setResult] = useState<"Understood" | "Mismatch" | null>(null);
  const [explained, setExplained] = useState(false);
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState("");
  const [listening, setListening] = useState<Listening | null>(null);

  if (!current || !current.expectedUnderstanding) {
    return (
      <PageShell title="Teach-back" back="/consult" backLabel="Back to Consultation">
        <p className="text-slate-700">There is no confirmed instruction yet. Finish the safety check in the consultation first.</p>
        <Link to="/consult" className="text-teal-700 underline">Go to Consultation</Link>
      </PageShell>
    );
  }

  const isLive = current.expectedUnderstanding === "live";
  const expectedFacts = current.liveFacts ?? [];
  // Every detail that matters (dose, how often, food, duration, warnings) must be repeated.
  const useFacts = expectedFacts.length > 0;
  const keyFacts = expectedFacts.filter((f) => !f.startsWith("time:"));
  const expectedLabel = useFacts ? keyFacts.map((f) => f.split(": ")[1] ?? f).join(", ") : current.expectedUnderstanding;
  const instruction = current.instructions[current.instructions.length - 1] ?? "";
  const patient = findLanguage(current.patientLang ?? "hi");

  // Saves the result, the missed details and every attempt, for the summary and history.
  function save(said: string, status: "Understood" | "Mismatch", gaps: string[]) {
    const latest = getCurrent();
    if (!latest) return;
    const totalDetails = useFacts ? Math.max(1, keyFacts.length) : 1;
    const history = [...(latest.teachBack.history ?? []), { answer: said, status, missed: gaps }];
    setCurrent({
      ...latest,
      teachBack: { expected: expectedLabel, patient: said, status, attempts: history.length, missed: gaps, totalDetails, history },
      status: status === "Understood" ? "Verified" : "Mismatch",
    });
  }

  // Checks the patient's answer. The answer is translated to English (any language works),
  // then every key detail must be present. "Yes" or "ok" alone never counts.
  async function record(said: string) {
    setNote("");
    let english = said;
    const found = await detectLanguage(said, patient.code === "mr" ? "mr" : "hi");
    if (found.code && found.code !== "en" && found.sure) {
      try {
        english = await translateText(said, found.code, "en");
      } catch {
        if (isLive) {
          setNote("Could not translate the answer. Please try again or ask staff to help.");
          return;
        }
      }
    }

    let status: "Understood" | "Mismatch";
    let gaps: string[];
    if (isOnlyYes(said) || isOnlyYes(english)) {
      status = "Mismatch";
      gaps = useFacts ? keyFacts : [current!.expectedUnderstanding];
      setNote("They only said “yes”. Ask them to say the instructions in their own words.");
    } else if (useFacts) {
      const check = compareFacts(expectedFacts, extractFacts(english));
      status = check.status;
      gaps = check.missing;
    } else {
      const check = checkTeachBack(current!.expectedUnderstanding, english);
      status = check.status;
      gaps = check.missed ? [check.missed] : [];
    }
    setAnswer(said);
    setMissed(gaps);
    setResult(status);
    setExplained(false);
    setAttempt((a) => a + 1);
    save(said, status, gaps);
  }

  // Tap to listen to the patient; tap again to stop.
  function repeatWithMic() {
    if (listening) {
      listening.stop();
      return;
    }
    warmUp(patient.code, "en");
    setNote("");
    const session = startListening(patient.speech);
    setListening(session);
    session.result
      .then((heard) => {
        setListening(null);
        void record(heard);
      })
      .catch(() => {
        setListening(null);
        setNote("I didn't hear anything. Tap the button and speak again.");
      });
  }

  function explainAgain() {
    setExplained(true);
    speakText(isLive ? instruction : reExplain(current!.expectedUnderstanding), patient.speech);
  }

  const canAnswer = asked && (result === null || (result === "Mismatch" && explained));

  return (
    <PageShell title="Verify Understanding" back="/consult" backLabel="Back to Consultation" step={2}>
      {fromHistory && (
        <p className="rounded-xl bg-blue-50 border border-blue-200 p-2 text-sm text-blue-900">
          Showing the latest saved conversation with a confirmed instruction{current?.patientName ? ` (${current.patientName})` : ""}.
        </p>
      )}
      <div className="rounded-2xl bg-blue-50 p-4">
        <p className="text-sm text-slate-600">Doctor's instruction (in {patient.name})</p>
        <p className="text-lg font-semibold text-blue-900">{instruction}</p>
        <button onClick={() => speakText(instruction, patient.speech, undefined, current.doctorGender ?? "unknown")} className="mt-2 min-h-[44px] rounded-2xl bg-white border-2 border-blue-700 px-4 font-semibold text-blue-800">
          🔊 Play the instruction aloud
        </button>
      </div>

      {!asked && (
        <button
          onClick={() => {
            setAsked(true);
            speakText(instruction, patient.speech);
          }}
          className="min-h-[56px] w-full rounded-2xl bg-teal-600 text-white text-lg font-semibold hover:bg-teal-700"
        >
          Ask them to repeat
        </button>
      )}

      {canAnswer && (
        <div className="flex flex-col gap-2">
          <p className="text-slate-700">Their answer</p>
          {canListen() && (
            <button
              onClick={repeatWithMic}
              className={`min-h-[72px] w-full rounded-2xl text-white text-xl font-bold ${listening ? "bg-red-600" : "bg-teal-600"}`}
            >
              {listening ? "■ Stop listening" : `🎙 Patient: tap and speak (${patient.name})`}
            </button>
          )}
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className="min-h-[48px] rounded-2xl border-2 border-slate-300 px-3"
            placeholder="Type or dictate their answer"
            aria-label="Their answer"
          />
          <button
            onClick={() => {
              warmUp(patient.code, "en");
              if (typed.trim()) void record(typed.trim());
              setTyped("");
            }}
            className="min-h-[44px] rounded-2xl bg-slate-200 font-semibold"
          >
            Check this answer
          </button>
          {!isLive && (
            <button
              onClick={() => void record(scriptedRepeat(current.expectedUnderstanding, attempt))}
              className="min-h-[56px] w-full rounded-2xl border-2 border-teal-600 text-teal-700 text-lg font-semibold"
            >
              🎤 {result === null ? "Patient: Hold to speak" : "Patient repeats"}
            </button>
          )}
        </div>
      )}
      {note && <p className="text-sm text-orange-700">{note}</p>}

      {result === "Mismatch" && (
        <div className="rounded-2xl border-2 border-orange-500 bg-orange-50 p-4 flex flex-col gap-2" aria-live="polite">
          <p className="text-xl font-bold text-orange-700">⚠ Clarification needed</p>
          <p><span className="font-semibold">Expected:</span> {expectedLabel}</p>
          <p><span className="font-semibold">Patient:</span> {answer}</p>
          {useFacts && (
            <ul className="text-sm">
              {verificationRows(expectedFacts, missed).map((r) => (
                <li key={r.label + r.value}>{r.ok ? "✅" : "❌"} {r.label}: {r.value}</li>
              ))}
            </ul>
          )}
          {missed.length > 0 && <p><span className="font-semibold">Missed:</span> {missed.map((m) => m.split(": ")[1] ?? m).join(", ")}</p>}
          {attempt >= 3 && (
            <p className="rounded-xl bg-red-50 border border-red-300 p-2 text-sm text-red-800">
              Still not understood after {attempt} tries. Use a human interpreter or a family member who speaks {patient.name}, or write the instructions down for them.
            </p>
          )}
          {!explained ? (
            <button onClick={explainAgain} className="min-h-[56px] w-full rounded-2xl bg-orange-600 text-white text-lg font-semibold hover:bg-orange-700">
              Explain again
            </button>
          ) : (
            <p className="rounded-xl bg-white p-3 text-blue-900 font-semibold">
              {isLive ? instruction : reExplain(current.expectedUnderstanding)}
            </p>
          )}
        </div>
      )}

      {result === "Understood" && (
        <div className="rounded-2xl border-2 border-green-600 bg-green-50 p-4" aria-live="polite">
          <p className="text-xl font-bold text-green-700">✅ Understanding verified</p>
          <p className="text-slate-700">Patient said: {answer}</p>
        </div>
      )}

      <button
        onClick={() => navigate("/summary")}
        disabled={result === null}
        className="min-h-[56px] w-full rounded-2xl bg-blue-700 text-white text-lg font-semibold hover:bg-blue-800 disabled:opacity-40"
      >
        Continue to Summary
      </button>
    </PageShell>
  );
}
