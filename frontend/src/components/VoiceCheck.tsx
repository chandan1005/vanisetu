import { useEffect, useState } from "react";
import { findLanguage } from "../languages";
import { hasVoiceFor, speakText, voiceNameFor } from "../speech";
import { bi } from "../uiText";

// Shows, for each language in this conversation, whether the device has a natural voice for it,
// and lets the doctor test it before the consultation.
export default function VoiceCheck({ codes }: { codes: string[] }) {
  const [, setTick] = useState(0);
  useEffect(() => {
    // Voice lists load asynchronously in Chrome.
    const update = () => setTick((t) => t + 1);
    if ("speechSynthesis" in window) window.speechSynthesis.addEventListener?.("voiceschanged", update);
    const t = setTimeout(update, 800);
    return () => { clearTimeout(t); if ("speechSynthesis" in window) window.speechSynthesis.removeEventListener?.("voiceschanged", update); };
  }, []);
  const unique = [...new Set(codes)];
  return (
    <div className="flex flex-col gap-2">
      {unique.map((code) => {
        const lang = findLanguage(code);
        const native = hasVoiceFor(code);
        const sample = bi("tellDoctor", code).native || bi("tellDoctor", code).en;
        return (
          <div key={code} className="flex items-center justify-between gap-2 rounded-xl bg-white p-2">
            <span className="text-sm">
              {native ? "✅" : "⚠️"} <b>{lang.name}</b> · {native ? `voice: ${voiceNameFor(lang.speech)}` : hasVoiceFor("hi") && code !== "en" ? "no voice – Hindi voice will read it (less natural)" : "no voice on this device"}
            </span>
            <button onClick={() => speakText(sample, lang.speech, undefined, "female")} className="min-h-[36px] rounded-xl border-2 border-teal-600 px-2 text-sm font-semibold text-teal-700">
              ▶ Test
            </button>
          </div>
        );
      })}
      <p className="text-xs text-slate-600">
        For natural Kannada, Telugu, Tamil… voices: on an Android phone install the language in Google Text-to-speech; on Windows add the language with its speech pack; Microsoft Edge also has natural Indian voices.
      </p>
    </div>
  );
}
