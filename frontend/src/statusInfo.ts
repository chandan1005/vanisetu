// statusInfo.ts
// Plain-language labels for the understanding status, used on Summary, history and details.
import type { Consultation } from "./types";

export const STATUS_INFO: Record<Consultation["status"], { label: string; help: string; badge: string }> = {
  Verified: {
    label: "✅ Understanding verified",
    help: "The user repeated the instructions correctly.",
    badge: "bg-green-100 text-green-800",
  },
  Mismatch: {
    label: "❌ Not understood yet",
    help: "The user's last answer did not match the instructions. Explain again and check understanding before they leave.",
    badge: "bg-orange-100 text-orange-800",
  },
  "Not checked": {
    label: "⚪ Not checked",
    help: "Understanding was not checked in this consultation.",
    badge: "bg-slate-100 text-slate-700",
  },
};

// Plain reason for each kind of missed detail.
function reasonForDetail(detail: string): string {
  const d = detail.toLowerCase();
  if (d.startsWith("frequency") || d.includes("twice") || d.includes("times")) return "Medicine frequency misunderstood";
  if (d.startsWith("dose") || d.includes("tablet")) return "Dose misunderstood";
  if (d.startsWith("duration")) return "Treatment length misunderstood";
  if (d.startsWith("food")) return "Food timing misunderstood";
  if (d.startsWith("warning")) return "Warning not repeated";
  return "Instruction not repeated correctly";
}

// "Why VANISETU flagged this": one line per kind of missed detail.
export function flagReasons(missed: string[] = []): string[] {
  return [...new Set(missed.map(reasonForDetail))];
}

export type Risk = { level: "Low" | "Medium" | "High"; dot: string; badge: string; text: string };

// Communication risk (not a medical risk): based only on whether the patient repeated the instructions.
export function communicationRisk(c: Consultation): Risk {
  const tb = c.teachBack;
  if (tb.status === "Not checked") {
    return { level: "Medium", dot: "🟡", badge: "bg-yellow-100 text-yellow-900", text: "Understanding was not checked. Next step: ask the user to repeat the instructions before they leave." };
  }
  if (tb.status === "Mismatch") {
    return { level: "High", dot: "🔴", badge: "bg-red-100 text-red-800", text: "Instructions may not have been understood. Next step: explain again before the user leaves; consider a human interpreter or a family member who speaks the language." };
  }
  if (tb.attempts > 1) {
    return { level: "Medium", dot: "🟡", badge: "bg-yellow-100 text-yellow-900", text: "⚠ Clarification needed: understood after re-explaining. Next step: review the medicine timing once more." };
  }
  return { level: "Low", dot: "🟢", badge: "bg-green-100 text-green-800", text: "Understanding verified the first time. No further action needed." };
}

// "3 of 4 details repeated correctly" for the last answer.
export function understandingScore(c: Consultation): string | null {
  const tb = c.teachBack;
  if (tb.status === "Not checked" || !tb.totalDetails) return null;
  const right = Math.max(0, tb.totalDetails - (tb.missed?.length ?? 0));
  return `${right} of ${tb.totalDetails} instruction details repeated correctly`;
}

// "20 Nov 2026" from "2026-11-20".
export function formatDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

// "Consultation #005" from "C005".
export function consultationTitle(id: string): string {
  return id.startsWith("C") ? `Consultation #${id.slice(1)}` : "Consultation";
}

// One row per instruction detail for the "Instruction verification" checklist.
const CATEGORY: Record<string, string> = {
  dose: "Dose quantity",
  frequency: "How often",
  food: "Food timing",
  duration: "Duration",
  warning: "Warning",
};
export function verificationRows(expected: string[] = [], missed: string[] = []): { label: string; value: string; ok: boolean }[] {
  return expected
    .filter((f) => !f.startsWith("time:"))
    .map((f) => {
      const [kind, value = f] = f.split(": ");
      return { label: CATEGORY[kind] ?? "Detail", value, ok: !missed.includes(f) };
    });
}

// A friendly name for a conversation, from what was said ("Fever conversation", "General conversation").
const TOPICS: [RegExp, string][] = [
  [/chest pain|breath/i, "Chest pain (urgent)"],
  [/insulin|diabet|sugar/i, "Diabetes follow-up"],
  [/blood pressure|\bbp\b|hypertension/i, "Blood pressure check"],
  [/fever|temperature/i, "Fever"],
  [/cough|cold|sore throat/i, "Cough & cold"],
  [/stomach|loose motion|diarr|vomit/i, "Stomach pain"],
  [/headache|head/i, "Headache"],
  [/pain/i, "Pain"],
];
export function isMedical(c: Consultation): boolean {
  const text = [...c.symptoms, ...c.turns.map((t) => t.translation + " " + t.original)].join(" ");
  return (c.liveFacts?.length ?? 0) > 0 || c.instructions.length > 0 || TOPICS.some(([re]) => re.test(text));
}
export function conversationName(c: Consultation): string {
  const text = [...c.symptoms, ...c.turns.filter((t) => t.speaker !== "system").map((t) => (t.speaker === "patient" ? t.translation : t.original))].join(" ");
  const topic = TOPICS.find(([re]) => re.test(text));
  if (topic) return topic[1].endsWith("check") || topic[1].endsWith("follow-up") ? topic[1] : `${topic[1]} consultation`;
  return isMedical(c) ? "Health consultation" : "General discussion";
}

// Conversation names in each language, so people can read them and find them by speaking their own words.
const TOPIC_NATIVE: Record<string, Record<string, string>> = {
  "Chest pain (urgent)": { hi: "सीने में दर्द", kn: "ಎದೆ ನೋವು", te: "ఛాతీ నొప్పి", ta: "நெஞ்சு வலி", mr: "छातीत दुखणे", bn: "বুকে ব্যথা", ml: "നെഞ്ചുവേദന", gu: "છાતીમાં દુખાવો", pa: "ਛਾਤੀ ਵਿੱਚ ਦਰਦ", or: "ଛାତି ଯନ୍ତ୍ରଣା" },
  "Diabetes follow-up": { hi: "शुगर", kn: "ಸಕ್ಕರೆ ಕಾಯಿಲೆ", te: "షుగర్ వ్యాధి", ta: "சர்க்கரை நோய்", mr: "मधुमेह", bn: "ডায়াবেটিস", ml: "പ്രമേഹം", gu: "ડાયાબિટીસ", pa: "ਸ਼ੂਗਰ", or: "ମଧୁମେହ" },
  "Blood pressure check": { hi: "बीपी", kn: "ರಕ್ತದೊತ್ತಡ", te: "రక్తపోటు", ta: "இரத்த அழுத்தம்", mr: "रक्तदाब", bn: "রক্তচাপ", ml: "രക്തസമ്മർദ്ദം", gu: "બ્લડ પ્રેશર", pa: "ਬਲੱਡ ਪ੍ਰੈਸ਼ਰ", or: "ରକ୍ତଚାପ" },
  "Fever": { hi: "बुखार", kn: "ಜ್ವರ", te: "జ్వరం", ta: "காய்ச்சல்", mr: "ताप", bn: "জ্বর", ml: "പനി", gu: "તાવ", pa: "ਬੁਖ਼ਾਰ", or: "ଜ୍ୱର" },
  "Cough & cold": { hi: "खांसी-जुकाम", kn: "ಕೆಮ್ಮು ಮತ್ತು ನೆಗಡಿ", te: "దగ్గు, జలుబు", ta: "இருமல், சளி", mr: "खोकला-सर्दी", bn: "কাশি ও সর্দি", ml: "ചുമയും ജലദോഷവും", gu: "ઉધરસ અને શરદી", pa: "ਖੰਘ ਅਤੇ ਜ਼ੁਕਾਮ", or: "କାଶ ଓ ସର୍ଦ୍ଦି" },
  "Stomach pain": { hi: "पेट दर्द", kn: "ಹೊಟ್ಟೆ ನೋವು", te: "కడుపు నొప్పి", ta: "வயிற்று வலி", mr: "पोटदुखी", bn: "পেট ব্যথা", ml: "വയറുവേദന", gu: "પેટમાં દુખાવો", pa: "ਪੇਟ ਦਰਦ", or: "ପେଟ ଯନ୍ତ୍ରଣା" },
  "Headache": { hi: "सिरदर्द", kn: "ತಲೆನೋವು", te: "తలనొప్పి", ta: "தலைவலி", mr: "डोकेदुखी", bn: "মাথাব্যথা", ml: "തലവേദന", gu: "માથાનો દુખાવો", pa: "ਸਿਰਦਰਦ", or: "ମୁଣ୍ଡବିନ୍ଧା" },
  "Pain": { hi: "दर्द", kn: "ನೋವು", te: "నొప్పి", ta: "வலி", mr: "वेदना", bn: "ব্যথা", ml: "വേദന", gu: "દુખાવો", pa: "ਦਰਦ", or: "ଯନ୍ତ୍ରଣା" },
  "Health": { hi: "स्वास्थ्य", kn: "ಆರೋಗ್ಯ", te: "ఆరోగ్యం", ta: "உடல்நலம்", mr: "आरोग्य", bn: "স্বাস্থ্য", ml: "ആരോഗ്യം", gu: "આરોગ્ય", pa: "ਸਿਹਤ", or: "ସ୍ୱାସ୍ଥ୍ୟ" },
  "General": { hi: "सामान्य बातचीत", kn: "ಸಾಮಾನ್ಯ ಸಂಭಾಷಣೆ", te: "సాధారణ సంభాషణ", ta: "பொது உரையாடல்", mr: "सामान्य संभाषण", bn: "সাধারণ কথোপকথন", ml: "സാധാരണ സംഭാഷണം", gu: "સામાન્ય વાતચીત", pa: "ਆਮ ਗੱਲਬਾਤ", or: "ସାଧାରଣ କଥାବାର୍ତ୍ତା" },
};
const CONSULT_WORD: Record<string, string> = { hi: "परामर्श", kn: "ಸಮಾಲೋಚನೆ", te: "సంప్రదింపు", ta: "ஆலோசனை", mr: "सल्ला", bn: "পরামর্শ", ml: "പരിശോധന", gu: "પરામર્શ", pa: "ਸਲਾਹ", or: "ପରାମର୍ଶ" };

function topicKey(c: Consultation): string {
  const text = [...c.symptoms, ...c.turns.filter((t) => t.speaker !== "system").map((t) => (t.speaker === "patient" ? t.translation : t.original))].join(" ");
  const topic = TOPICS.find(([re]) => re.test(text));
  return topic ? topic[1] : isMedical(c) ? "Health" : "General";
}

// The conversation name in a language ("ಜ್ವರ ಸಮಾಲೋಚನೆ"); empty for English or unknown languages.
export function conversationNameIn(c: Consultation, lang: string): string {
  if (lang === "en") return "";
  const key = topicKey(c);
  const word = TOPIC_NATIVE[key]?.[lang];
  if (!word) return "";
  return key === "General" ? word : `${word} ${CONSULT_WORD[lang] ?? ""}`.trim();
}

// Every language's name for this conversation's topic – lets a search in any language find it.
export function topicWordsAllLanguages(c: Consultation): string {
  const key = topicKey(c);
  return Object.values(TOPIC_NATIVE[key] ?? {}).join(" ") + " " + Object.values(CONSULT_WORD).join(" ");
}
