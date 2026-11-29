// speech.ts
// Free browser voice features: listening, reading aloud, and a simple voice-pitch guess
// so translations can be read in a voice that matches the speaker. Nothing here needs an API key.

export type Gender = "female" | "male" | "unknown";

// ---------- Reading aloud ----------
const FEMALE_NAMES = /female|woman|swara|heera|kalpana|neerja|zira|aria|jenny|priya|veena|lekha|shruti|sapna|pallavi|vani|kajal|aditi|raveena|sangeeta|google/i;
const MALE_NAMES = /\bmale\b|madhur|hemant|ravi|prabhat|david|guy|mark|kumar|sameer|mohan|rishi|arjun/i;

// Natural Indian voices first:
//  Edge / Windows 11 "Online (Natural)" voices (Microsoft Sapna – Kannada, Shruti – Telugu, Pallavi – Tamil,
//  Swara – Hindi, Neerja – English India…), then Google voices, then any local voice.
const FEMALE_INDIAN = /swara|sapna|shruti|pallavi|sobhana|tanishaa|aarohi|dhwani|vaani|neerja|kalpana|heera|sunita|ananya|google/i;
function quality(v: SpeechSynthesisVoice, lang: string): number {
  let q = 0;
  if (v.lang.toLowerCase() === lang.toLowerCase()) q += 10; // exact locale, e.g. kn-IN
  if (/natural|neural/i.test(v.name)) q += 6;
  else if (/online/i.test(v.name)) q += 4;
  else if (/google/i.test(v.name)) q += 3;
  if (!v.localService) q += 1; // network voices usually sound more natural
  return q;
}
function pickVoice(lang: string, gender: Gender): SpeechSynthesisVoice | undefined {
  if (!("speechSynthesis" in window)) return undefined;
  const base = lang.split("-")[0];
  const voices = window.speechSynthesis.getVoices()
    .filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith(base))
    .sort((a, b) => quality(b, lang) - quality(a, lang));
  if (!voices.length) return undefined;
  if (gender === "female") return voices.find((v) => (FEMALE_NAMES.test(v.name) || FEMALE_INDIAN.test(v.name)) && !MALE_NAMES.test(v.name)) ?? voices[0];
  if (gender === "male") return voices.find((v) => MALE_NAMES.test(v.name)) ?? voices[0];
  return voices[0];
}

// Name of the voice that will be used for a language (shown in the voice check).
export function voiceNameFor(lang: string): string {
  return pickVoice(lang, "female")?.name ?? "";
}

// Resolves when the browser has loaded its voice list (Chrome/Edge load it a moment after the page).
export function voicesReady(timeoutMs = 1500): Promise<void> {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    if (window.speechSynthesis.getVoices().length) return resolve();
    const done = () => { window.speechSynthesis.removeEventListener?.("voiceschanged", done); resolve(); };
    window.speechSynthesis.addEventListener?.("voiceschanged", done);
    setTimeout(done, timeoutMs);
  });
}

// Reads text aloud. If no voice of the right gender exists, the pitch is adjusted instead.
// How to say the product name in each language (TTS otherwise spells it oddly).
const NAME_SAID: Record<string, string> = {
  en: "Vaani Setu", hi: "वाणी सेतु", mr: "वाणी सेतू", kn: "ವಾಣಿ ಸೇತು", ta: "வாணி சேது", te: "వాణి సేతు",
  bn: "বাণী সেতু", ml: "വാണി സേതു", gu: "વાણી સેતુ", pa: "ਵਾਣੀ ਸੇਤੂ", or: "ବାଣୀ ସେତୁ",
};
export function speakable(text: string, lang: string): string {
  const said = NAME_SAID[lang.split("-")[0]] ?? NAME_SAID.en;
  return text.replace(/VANISETU|Vanisetu|वाणीसेतु/g, said);
}

// ---------- Fallback when the device has no voice for a language ----------
// Indian scripts share one layout (same order of letters), so Telugu/Kannada/Tamil/... text can be
// re-written letter-for-letter in Devanagari. A Hindi voice then reads it with close to the right sounds.
const INDIC_BLOCKS: [number, number][] = [
  [0x0980, 0x09ff], [0x0a00, 0x0a7f], [0x0a80, 0x0aff], [0x0b00, 0x0b7f],
  [0x0b80, 0x0bff], [0x0c00, 0x0c7f], [0x0c80, 0x0cff], [0x0d00, 0x0d7f],
];
// Malayalam "chillu" letters are a consonant with no vowel.
const CHILLU: Record<string, string> = { "\u0D7A": "ण्", "\u0D7B": "न्", "\u0D7C": "र्", "\u0D7D": "ल्", "\u0D7E": "ळ्", "\u0D7F": "क्" };
// Letters a Hindi voice doesn't pronounce well → nearest letter it does (short e/o, Tamil ழ/ற/ன…).
const NEAREST: Record<string, string> = {
  "\u090E": "ए", "\u0912": "ओ", "\u0946": "े", "\u094A": "ो",
  "\u0934": "ळ", "\u0931": "र", "\u0929": "न", "\u0935\u093C": "व",
};
export function toDevanagari(text: string): string {
  let out = "";
  for (const ch of text) {
    if (CHILLU[ch]) { out += CHILLU[ch]; continue; }
    const cp = ch.codePointAt(0) ?? 0;
    const block = INDIC_BLOCKS.find(([start, end]) => cp >= start && cp <= end);
    if (block) {
      const offset = cp - block[0];
      const mapped = offset < 0x80 ? String.fromCodePoint(0x0900 + offset) : "";
      out += NEAREST[mapped] ?? mapped;
    } else out += ch;
  }
  return out;
}
const hasIndicScript = (text: string) => /[\u0900-\u0D7F]/.test(text);

function voicesFor(prefix: string): SpeechSynthesisVoice[] {
  return window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(prefix));
}

let safetyTimer: ReturnType<typeof setTimeout> | null = null;

// Reads text aloud in the best voice the device has:
// 1) a voice for the language (gender-matched if possible);
// 2) none? Indian-script text is re-written in Devanagari and read by a Hindi voice;
// 3) no Hindi voice either? the English meaning (if given) is read by an English voice.
// utterance.lang always matches the voice actually used. onEnd always fires (safety timer).
export function speakText(
  text: string,
  lang = "en-IN",
  onEnd?: () => void,
  gender: Gender = "unknown",
  queue = false,
  englishFallback?: string
): boolean {
  if (!("speechSynthesis" in window)) return false;
  if (!queue) stopSpeaking();
  let say = speakable(text, lang);
  let voice = pickVoice(lang, gender);
  let usedLang = lang;
  const base = lang.split("-")[0];
  const anyVoices = window.speechSynthesis.getVoices().length > 0;

  if (!voice && anyVoices && base !== "en") {
    const hindi = voicesFor("hi");
    if (hindi.length && hasIndicScript(say)) {
      say = toDevanagari(speakable(text, "hi-IN"));
      voice = pickVoice("hi-IN", gender) ?? hindi[0];
    } else if (englishFallback) {
      say = speakable(englishFallback, "en-IN");
      voice = pickVoice("en-IN", gender) ?? voicesFor("en")[0];
    }
  }
  if (voice) usedLang = voice.lang;

  const utterance = new SpeechSynthesisUtterance(say);
  utterance.lang = usedLang;
  // Native voices at a natural pace (slightly slow for elderly listeners); fallback voices slower and clearer.
  utterance.rate = voice && voice.lang.toLowerCase().startsWith(base) ? 0.95 : 0.85;
  if (voice) utterance.voice = voice;
  const nameMatches = voice && (gender === "female" ? FEMALE_NAMES.test(voice.name) && !MALE_NAMES.test(voice.name) : MALE_NAMES.test(voice.name));
  if (gender !== "unknown" && !nameMatches) utterance.pitch = gender === "male" ? 0.75 : 1.2;

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    if (safetyTimer) { clearTimeout(safetyTimer); safetyTimer = null; }
    onEnd?.();
  };
  utterance.onend = finish;
  utterance.onerror = finish;
  if (onEnd) {
    if (safetyTimer) clearTimeout(safetyTimer);
    safetyTimer = setTimeout(finish, 4000 + say.length * 120); // never hang if the browser drops the event
  }
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  if (safetyTimer) { clearTimeout(safetyTimer); safetyTimer = null; }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

// True if the device has a voice for this language (otherwise a fallback is used).
export function hasVoiceFor(lang: string): boolean {
  if (!("speechSynthesis" in window)) return false;
  return voicesFor(lang.split("-")[0]).length > 0;
}

// Load the voice list early (Chrome fills it in asynchronously).
if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.getVoices();

// ---------- Listening ----------
export function canListen(): boolean {
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

function recognitionClass(): any {
  const w = window as unknown as Record<string, any>;
  return w.SpeechRecognition || w.webkitSpeechRecognition;
}

export type Listening = { result: Promise<string>; stop: () => void };

// Short, one-off listening (used for quick "yes / say more" answers).
export function startListening(lang = "hi-IN", maxMs = 12000): Listening {
  const Recognition = recognitionClass();
  if (!Recognition) return { result: Promise.reject(new Error("Speech recognition is not available.")), stop: () => undefined };
  const rec = new Recognition();
  rec.lang = lang;
  rec.interimResults = false;
  rec.continuous = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const result = new Promise<string>((resolve, reject) => {
    let finished = false;
    const finish = (fn: () => void) => { if (finished) return; finished = true; if (timer) clearTimeout(timer); fn(); };
    rec.onresult = (e: any) => {
      const text = String(e.results[0][0].transcript || "").trim();
      finish(() => (text ? resolve(text) : reject(new Error("no-speech"))));
    };
    rec.onerror = (e: any) => finish(() => reject(new Error(e.error || "listening failed")));
    rec.onend = () => finish(() => reject(new Error("no-speech")));
  });
  timer = setTimeout(() => rec.stop(), maxMs);
  rec.start();
  return { result, stop: () => rec.stop() };
}

// ---------- Voice pitch (very rough male/female guess) ----------
function detectPitch(buf: Float32Array, sampleRate: number): number | null {
  let rms = 0;
  for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
  if (Math.sqrt(rms / buf.length) < 0.015) return null; // silence
  const minLag = Math.floor(sampleRate / 300);
  const maxLag = Math.floor(sampleRate / 70);
  let bestLag = -1;
  let bestCorr = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let c = 0;
    for (let i = 0; i < buf.length - lag; i++) c += buf[i] * buf[i + lag];
    if (c > bestCorr) { bestCorr = c; bestLag = lag; }
  }
  return bestLag > 0 ? sampleRate / bestLag : null;
}

type PitchTracker = { stop: () => Gender };

async function startPitchTracker(): Promise<PitchTracker | null> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = new AudioContext();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    const pitches: number[] = [];
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(buf);
      const p = detectPitch(buf, ctx.sampleRate);
      if (p && p > 70 && p < 300) pitches.push(p);
    }, 100);
    return {
      stop: () => {
        clearInterval(timer);
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close();
        if (pitches.length < 5) return "unknown";
        const sorted = [...pitches].sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)];
        return median < 165 ? "male" : "female";
      },
    };
  } catch {
    return null; // no permission or not supported: gender stays unknown
  }
}

// ---------- Natural listening ----------
export type Capture = { text: string; gender: Gender; confidence: number };
export type CaptureSession = { result: Promise<Capture>; stop: () => void };

// Patient listening for real people (elderly, nervous, thinking before speaking):
// - waits up to 20 s for the first word (hint after 10 s),
// - keeps listening while they talk, even through short pauses (Chrome's own early stops are restarted),
// - after 4 s of silence shows "Still listening…", and finishes after 8 s of silence or when stop() is called.
export function captureSpeech(
  lang: string,
  onWords: (text: string) => void,
  { onHint = (_hint: string) => undefined as void, silenceMs = 15000, noSpeechMs = 25000, maxMs = 120000, hintAfterMs = 4000 } = {}
): CaptureSession {
  const Recognition = recognitionClass();
  if (!Recognition) return { result: Promise.reject(new Error("Speech recognition is not available.")), stop: () => undefined };

  let finalText = "";
  let interim = "";
  let heard = false;
  let stopped = false;
  const confidences: number[] = [];
  let lastWords = Date.now();
  const started = Date.now();
  let rec: any = null;
  const pitchPromise = startPitchTracker();
  let resolveFn: (c: Capture) => void = () => undefined;
  let rejectFn: (e: Error) => void = () => undefined;
  const result = new Promise<Capture>((resolve, reject) => { resolveFn = resolve; rejectFn = reject; });

  async function finish() {
    clearInterval(watch);
    const tracker = await pitchPromise;
    const gender = tracker ? tracker.stop() : "unknown";
    const text = `${finalText} ${interim}`.trim();
    const confidence = confidences.length ? confidences.reduce((a, b) => a + b, 0) / confidences.length : 0;
    if (text) resolveFn({ text, gender, confidence });
    else rejectFn(new Error("no-speech"));
  }

  function begin() {
    rec = new Recognition();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e: any) => {
      interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = String(e.results[i][0].transcript || "");
        if (e.results[i].isFinal) {
          finalText += (finalText ? " " : "") + t.trim();
          const c = Number(e.results[i][0].confidence);
          if (c > 0) confidences.push(c);
        } else interim += t;
      }
      const full = `${finalText} ${interim}`.trim();
      if (full) {
        heard = true;
        lastWords = Date.now();
        onHint("");
        onWords(full);
      }
    };
    rec.onerror = (e: any) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        stopped = true;
        clearInterval(watch);
        rejectFn(new Error("microphone not allowed"));
      }
      // "no-speech" / "aborted" / network blips: onend decides whether to restart.
    };
    rec.onend = () => {
      if (interim) { finalText += (finalText ? " " : "") + interim.trim(); interim = ""; }
      if (stopped) void finish();
      else {
        try { begin(); } catch { stopped = true; void finish(); } // Chrome stopped early: keep listening
      }
    };
    rec.start();
  }

  const watch = setInterval(() => {
    const now = Date.now();
    if (now - started > maxMs) return stop();
    if (!heard) {
      if (now - started > noSpeechMs) return stop();
      if (now - started > 8000) onHint("I'm listening. Please speak.");
    } else {
      const quiet = now - lastWords;
      if (quiet > silenceMs) return stop();
      if (quiet > hintAfterMs) onHint("I'm listening. Please continue – or tap “Done speaking”.");
    }
  }, 500);

  function stop() {
    if (stopped) return;
    stopped = true;
    try { rec?.stop(); } catch { void finish(); }
  }

  begin();
  return { result, stop };
}

// Kept for older callers.
export function listenOnce(lang = "hi-IN"): Promise<string> {
  return startListening(lang).result;
}
