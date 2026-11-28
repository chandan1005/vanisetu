// speech.ts
// Free browser voice features: listening, reading aloud, and a simple voice-pitch guess
// so translations can be read in a voice that matches the speaker. Nothing here needs an API key.

export type Gender = "female" | "male" | "unknown";

// ---------- Reading aloud ----------
const FEMALE_NAMES = /female|woman|swara|heera|kalpana|neerja|zira|aria|jenny|priya|veena|lekha|shruti|sapna|pallavi|vani|kajal|aditi|raveena|sangeeta|google/i;
const MALE_NAMES = /\bmale\b|madhur|hemant|ravi|prabhat|david|guy|mark|kumar|sameer|mohan|rishi|arjun/i;

function pickVoice(lang: string, gender: Gender): SpeechSynthesisVoice | undefined {
  if (!("speechSynthesis" in window)) return undefined;
  const base = lang.split("-")[0];
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(base));
  if (!voices.length) return undefined;
  if (gender === "female") return voices.find((v) => FEMALE_NAMES.test(v.name) && !MALE_NAMES.test(v.name)) ?? voices[0];
  if (gender === "male") return voices.find((v) => MALE_NAMES.test(v.name)) ?? voices[0];
  return voices.find((v) => v.lang === lang) ?? voices[0];
}

// Reads text aloud. If no voice of the right gender exists, the pitch is adjusted instead.
export function speakText(text: string, lang = "en-IN", onEnd?: () => void, gender: Gender = "unknown"): boolean {
  if (!("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 0.9;
  const voice = pickVoice(lang, gender);
  if (voice) utterance.voice = voice;
  const nameMatches = voice && (gender === "female" ? FEMALE_NAMES.test(voice.name) && !MALE_NAMES.test(voice.name) : MALE_NAMES.test(voice.name));
  if (gender !== "unknown" && !nameMatches) utterance.pitch = gender === "male" ? 0.75 : 1.2;
  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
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
export type Capture = { text: string; gender: Gender };
export type CaptureSession = { result: Promise<Capture>; stop: () => void };

// Waits for the person to start talking, keeps listening while they talk, and finishes
// after a short silence (or when stop() is called). Shows words live through onWords.
export function captureSpeech(
  lang: string,
  onWords: (text: string) => void,
  { silenceMs = 2500, noSpeechMs = 15000, maxMs = 60000 } = {}
): CaptureSession {
  const Recognition = recognitionClass();
  if (!Recognition) return { result: Promise.reject(new Error("Speech recognition is not available.")), stop: () => undefined };
  const rec = new Recognition();
  rec.lang = lang;
  rec.continuous = true;
  rec.interimResults = true;

  let finalText = "";
  let interim = "";
  let heard = false;
  let silenceTimer: ReturnType<typeof setTimeout> | undefined;
  const noSpeechTimer = setTimeout(() => { if (!heard) rec.stop(); }, noSpeechMs);
  const maxTimer = setTimeout(() => rec.stop(), maxMs);
  const pitchPromise = startPitchTracker();

  const result = new Promise<Capture>((resolve, reject) => {
    rec.onresult = (e: any) => {
      interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = String(e.results[i][0].transcript || "");
        if (e.results[i].isFinal) finalText += (finalText ? " " : "") + t.trim();
        else interim += t;
      }
      const full = `${finalText} ${interim}`.trim();
      if (full) {
        heard = true;
        onWords(full);
        if (silenceTimer) clearTimeout(silenceTimer);
        silenceTimer = setTimeout(() => rec.stop(), silenceMs);
      }
    };
    rec.onerror = (e: any) => {
      if (e.error === "no-speech" || e.error === "aborted") return; // handled in onend
      clearTimeout(noSpeechTimer); clearTimeout(maxTimer);
      reject(new Error(e.error || "listening failed"));
    };
    rec.onend = async () => {
      clearTimeout(noSpeechTimer); clearTimeout(maxTimer);
      if (silenceTimer) clearTimeout(silenceTimer);
      const tracker = await pitchPromise;
      const gender = tracker ? tracker.stop() : "unknown";
      const text = `${finalText} ${interim}`.trim();
      if (text) resolve({ text, gender });
      else reject(new Error("no-speech"));
    };
  });
  rec.start();
  return { result, stop: () => rec.stop() };
}

// Kept for older callers.
export function listenOnce(lang = "hi-IN"): Promise<string> {
  return startListening(lang).result;
}
