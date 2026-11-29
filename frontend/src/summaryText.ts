// summaryText.ts
// The user's summary in their own language, built from what was actually said (works offline
// for languages with written texts in uiText.ts; others are translated on the device).
import type { Consultation } from "./types";
import { bi } from "./uiText";
import { translateText } from "./translator";

export async function nativeSummary(c: Consultation): Promise<string> {
  const L = c.patientLang ?? "hi";
  const problemWords = c.turns
    .filter((t) => t.speaker === "patient" && c.symptoms.includes(t.translation || t.original))
    .map((t) => t.original);
  const pick = (k: Parameters<typeof bi>[0]) => bi(k, L).native || bi(k, L).en;
  const key = c.status === "Verified" ? "uVerified" : c.status === "Mismatch" ? "uMismatch" : "uNotChecked";
  const problem = problemWords.length ? `${pick("problem")}: ${problemWords.join(" ")}` : "";
  const instructions = c.instructions.length ? c.instructions.join(" ") : pick("noInstr");
  if (L === "en" || bi("closing", L).native) {
    return [problem, instructions, pick(key), pick("closing")].filter(Boolean).join(" ");
  }
  const english = [problem, instructions, bi(key, "en").en, bi("closing", "en").en].filter(Boolean).join(" ");
  try {
    return await translateText(english, "en", L);
  } catch {
    return english;
  }
}
