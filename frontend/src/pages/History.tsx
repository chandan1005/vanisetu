import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageShell from "../components/PageShell";
import { addSamples, clearAll, deleteConsultation, getCurrent, listConsultations, setCurrent, upsertConsultation } from "../storage";
import { sampleConsultations } from "../sampleData";
import { STATUS_INFO, communicationRisk, consultationTitle, conversationName, formatDate, isMedical } from "../statusInfo";
import { canListen, startListening } from "../speech";
import { translateText, warmUp } from "../translator";
import { detectByScript } from "../detector";
import type { Consultation } from "../types";
import { findLanguage } from "../languages";

const SEEDED_KEY = "vanisetu.samplesSeeded";
function markSeeded() {
  try { localStorage.setItem(SEEDED_KEY, "1"); } catch { /* ignore */ }
}
function alreadySeeded() {
  try { return localStorage.getItem(SEEDED_KEY) === "1"; } catch { return true; }
}

// Finds conversations by name, title, symptoms or words in any language ("yesterday fever", "Chandan", "ಜ್ವರ").
// Returns a score (0 = no match); more matching words rank higher.
const STOP = /^(yesterday|today|conversation|consultation|consult|my|the|show|open|find|previous|please|of|and|'s|ಸಂಭಾಷಣೆ|बातचीत|परामर्श|मेरी|मेरा|दिखाओ|खोलो)$/i;
function score(c: Consultation, query: string): number {
  const q = query.toLowerCase().trim();
  if (!q) return 1;
  const haystack = [
    c.title ?? conversationName(c), conversationName(c), c.patientName ?? "", c.doctorName ?? "", c.patientLanguage, c.doctorLanguage,
    ...c.symptoms, ...c.instructions, ...c.turns.map((t) => `${t.original} ${t.translation}`),
  ].join(" ").toLowerCase();
  const day = new Date(`${c.date}T00:00:00`);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = Math.round((today.getTime() - day.getTime()) / 86400000);
  if (/yesterday|कल|ನಿನ್ನೆ|நேற்று|నిన్న/.test(q) && diff !== 1) return 0;
  if (/today|आज|ಇಂದು|இன்று|ఈరోజు/.test(q) && diff !== 0) return 0;
  const words = q.split(/[\s,.!?।]+/).filter((w) => w.length > 1 && !STOP.test(w));
  if (!words.length) return 1;
  return words.filter((w) => haystack.includes(w)).length;
}
function matches(c: Consultation, query: string): boolean {
  return score(c, query) > 0;
}

export default function History() {
  const navigate = useNavigate();
  // First visit: add six fictional sample conversations so judges see every outcome straight away.
  const [items, setItems] = useState(() => {
    if (!alreadySeeded()) {
      addSamples(sampleConsultations());
      markSeeded();
    }
    return listConsultations();
  });
  const [preparingId, setPreparingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  // The same request translated to English, so "ಜ್ವರ" also finds "fever".
  const [englishQuery, setEnglishQuery] = useState("");
  useEffect(() => {
    const q = query.trim();
    const code = q ? detectByScript(q) : null;
    if (!q || !code || code === "en" || code === "unsupported") { setEnglishQuery(""); return; }
    let cancelled = false;
    translateText(q, code, "en").then((en) => { if (!cancelled) setEnglishQuery(en); }).catch(() => setEnglishQuery(""));
    return () => { cancelled = true; };
  }, [query]);
  const [toast, setToast] = useState("");

  function loadSamples() {
    addSamples(sampleConsultations());
    markSeeded();
    setItems(listConsultations());
  }

  async function prepareNativeSummary(c: Consultation) {
    const language = findLanguage(c.patientLang ?? "hi");
    const english = [
      c.symptoms.length ? `What the user said: ${c.symptoms.join("; ")}.` : "",
      c.instructions.length ? `Instructions confirmed by the doctor: ${c.instructions.join("; ")}.` : "",
      `Understanding: ${STATUS_INFO[c.status].label.replace(/^[^A-Za-z]+/, "")}.`,
    ].filter(Boolean).join(" ");
    setPreparingId(c.id);
    setToast("");
    warmUp("en", language.code);
    try {
      const text = language.code === "en" ? english : await translateText(english, "en", language.code);
      upsertConsultation({ ...c, savedId: c.id, nativeSummary: text });
      setItems(listConsultations());
    } catch {
      setToast(`Not translated yet. Prepare ${language.name} and translate when ready.`);
    } finally {
      setPreparingId(null);
    }
  }

  function reset() {
    if (window.confirm("Delete all saved conversations on this device?")) {
      clearAll();
      markSeeded();
      setItems([]);
    }
  }

  // Delete asks first, in the app (conversations are valuable).
  const [toDelete, setToDelete] = useState<Consultation | null>(null);
  function remove(c: Consultation) {
    setToDelete(c);
  }
  function confirmDelete() {
    if (toDelete) deleteConsultation(toDelete.id);
    setToDelete(null);
    setItems(listConsultations());
  }

  // Reopens a saved conversation; the one currently open (if any) is saved first.
  function resume(c: Consultation) {
    const draft = getCurrent();
    if (draft && draft.turns.length > 0 && draft.savedId !== c.id) upsertConsultation(draft);
    setCurrent({ ...c, savedId: c.id });
    navigate("/consult");
  }

  // Ask by voice: "yesterday's fever conversation" (any language; translated to English to search).
  function askByVoice() {
    let code = "hi";
    try { code = localStorage.getItem("vanisetu.lang") || "hi"; } catch { /* ignore */ }
    setToast(`Listening in ${findLanguage(code).name}… say for example “yesterday fever” or a name.`);
    startListening(findLanguage(code).speech, 15000).result
      .then(async (heard) => {
        const code = detectByScript(heard);
        let english = heard;
        if (code && code !== "en" && code !== "unsupported") {
          try { english = await translateText(heard, code, "en"); } catch { /* use as heard */ }
        }
        setQuery(heard);
        setToast("");
        const found = listConsultations().filter((c) => matches(c, heard) || matches(c, english));
        if (found.length === 1) navigate(`/history/${found[0].id}`);
      })
      .catch(() => setToast("I didn't hear you. You can type instead."));
  }

  const shown = items
    .map((c) => ({ c, s: Math.max(score(c, query), englishQuery ? score(c, englishQuery) : 0) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.c);

  return (
    <PageShell title="My Conversations">
      <div className="flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find: name, illness, or words in any language"
          aria-label="Find a conversation"
          className="min-h-[48px] flex-1 rounded-2xl border-2 border-slate-300 px-3"
        />
        {canListen() && (
          <button onClick={askByVoice} className="min-h-[48px] rounded-2xl bg-teal-600 px-4 text-white font-semibold" aria-label="Ask by voice">🎤</button>
        )}
      </div>
      {toast && <p className="text-sm text-orange-700">{toast}</p>}

      {shown.length === 0 ? (
        <p className="text-slate-700">{items.length ? "No conversation matches. Try another word." : "No conversations yet. Start one from Home."}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((c) => {
            const risk = communicationRisk(c);
            const medical = isMedical(c);
            return (
              <li key={c.id} className="rounded-2xl border border-slate-200 p-4 flex flex-col gap-1">
                <p className="font-semibold text-blue-900">{c.nativeSummary || "Not translated yet"}</p>
                <p className="text-sm text-slate-600">{c.title ?? conversationName(c)}{c.patientName ? ` · ${c.patientName}` : ""}</p>
                {!c.nativeSummary && (
                  <button
                    onClick={() => void prepareNativeSummary(c)}
                    disabled={preparingId === c.id}
                    className="self-start text-sm font-semibold text-teal-800 underline disabled:opacity-50"
                  >
                    {preparingId === c.id ? "Preparing…" : `Prepare ${findLanguage(c.patientLang ?? "hi").name} and translate`}
                  </button>
                )}
                {c.draft && <p className="text-xs font-semibold text-orange-700">Kept automatically when the app closed (not confirmed)</p>}
                <p className="text-xs text-slate-500">{consultationTitle(c.id)} · {c.facility}</p>
                <p className="text-sm text-slate-600">{formatDate(c.date)}, {c.time} · {c.patientLanguage} ↔ {c.doctorLanguage}</p>
                {medical ? (
                  <>
                    <p className="text-sm">{risk.dot} Communication risk: {risk.level}</p>
                    <p className="text-sm flex items-center gap-2">
                      Understanding:
                      <span className={`rounded-full px-2 py-0.5 text-sm font-semibold ${STATUS_INFO[c.status].badge}`}>{STATUS_INFO[c.status].label}</span>
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-slate-600">Non-medical conversation</p>
                )}
                {c.urgent?.length ? <p className="text-sm font-semibold text-red-700">⚠ Urgent words flagged: {c.urgent.join(", ")}</p> : null}
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Link to={`/history/${c.id}`} className="flex items-center justify-center min-h-[48px] rounded-2xl bg-teal-600 text-white font-semibold">View</Link>
                  <button onClick={() => resume(c)} className="min-h-[48px] rounded-2xl border-2 border-teal-600 text-teal-700 font-semibold">Continue</button>
                  <button onClick={() => remove(c)} className="min-h-[48px] rounded-2xl border-2 border-red-300 text-red-700 font-semibold">Delete</button>
                  <button disabled title="Coming soon" className="min-h-[48px] rounded-2xl border-2 border-slate-200 text-slate-400 text-sm font-semibold">Share summary (coming soon)</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {toDelete && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[360px] rounded-2xl bg-white p-6 flex flex-col gap-3">
            <h2 className="text-xl font-bold text-red-700">Delete permanently?</h2>
            <p className="text-slate-700">“{conversationName(toDelete)}”{toDelete.patientName ? ` with ${toDelete.patientName}` : ""} will be removed from this device. This cannot be undone.</p>
            <button onClick={confirmDelete} className="min-h-[52px] rounded-2xl bg-red-600 text-white text-lg font-semibold">Yes, delete</button>
            <button onClick={() => setToDelete(null)} className="min-h-[52px] rounded-2xl border-2 border-slate-400 text-slate-700 text-lg font-semibold">No, keep it</button>
          </div>
        </div>
      )}

      <details className="rounded-2xl border border-slate-200 p-3 text-sm text-slate-600">
        <summary className="cursor-pointer font-semibold">Sharing (coming soon)</summary>
        <p className="mt-2">Planned voice flow: say “share” → VANISETU asks “WhatsApp, SMS or email?” → asks which saved contact → reads the summary back → sends after you say “yes”.</p>
      </details>
      <button onClick={loadSamples} className="min-h-[44px] rounded-2xl border-2 border-dashed border-yellow-500 bg-yellow-50 text-sm font-semibold text-yellow-900">
        Add 6 sample conversations (all outcomes)
      </button>
      {items.length > 0 && (
        <button onClick={reset} className="text-sm text-slate-500 underline self-center">Demo reset: delete all</button>
      )}
    </PageShell>
  );
}
