// speech.ts
// Free browser voice features: listening, reading aloud, and a simple voice-pitch guess
// so translations can be read in a voice that matches the speaker. Nothing here needs an API key.
import { LANGUAGES } from "./languages";

export type Gender = "female" | "male" | "unknown";

// ---------- Reading aloud ----------
const FEMALE_NAMES = /female|woman|swara|heera|kalpana|neerja|zira|aria|jenny|priya|veena|lekha|shruti|sapna|pallavi|vani|kajal|aditi|raveena|sangeeta|google/i;
const MALE_NAMES = /\bmale\b|madhur|hemant|ravi|prabhat|david|guy|mark|kumar|sameer|mohan|rishi|arjun/i;
let speechGeneration = 0;
const speechTimeouts = new Set<ReturnType<typeof setTimeout>>();

function pickVoice(lang: string, gender: Gender, allVoices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const base = lang.split("-")[0];
  const voices = allVoices.filter((v) => v.lang.toLowerCase().startsWith(base));
  const female = (list: SpeechSynthesisVoice[]) => list.find((v) => FEMALE_NAMES.test(v.name) && !MALE_NAMES.test(v.name));
  const male = (list: SpeechSynthesisVoice[]) => list.find((v) => MALE_NAMES.test(v.name));
  if (gender === "male" && male(voices)) return male(voices);
  if (female(voices)) return female(voices);
  const indianFallbacks = allVoices.filter((v) => /^(en-IN|hi-IN)$/i.test(v.lang));
  return female(indianFallbacks) ?? female(allVoices) ?? voices[0] ?? indianFallbacks[0] ?? allVoices[0];
}

function speechCode(lang: string): string {
  const selected = LANGUAGES.find((language) => language.code === lang || language.speech.toLowerCase() === lang.toLowerCase());
  return selected?.speech ?? lang;
}

// Reads text aloud. If no voice of the right gender exists, the pitch is adjusted instead.
// How to say the product name in each language (TTS otherwise spells it oddly).
const NAME_SAID: Record<string, string> = {
  en: "Vaani Setu", hi: "वाणी सेतु", mr: "वाणी सेतू", kn: "ವಾಣಿ ಸೇತು", ta: "வாணி சேது", te: "వాణి సేతు",
  bn: "বাণী সেতু", ml: "വാണി സേതു", gu: "વાણી સેતુ", pa: "ਵਾਣੀ ਸੇਤੂ", or: "ବାଣୀ ସେତୁ",
};
export function speakable(text: string, lang: string): string {
  const said = NAME_SAID[speechCode(lang).split("-")[0]] ?? NAME_SAID.en;
  return text.replace(/vani\s*setu|वाणी\s*सेतु/gi, said);
}

export function speakText(text: string, lang = "en-IN", onEnd?: () => void, gender: Gender = "female", queue = false): boolean {
  if (!("speechSynthesis" in window)) return false;
  if (!queue) stopSpeaking();
  const selectedLang = speechCode(lang);
  const utterance = new SpeechSynthesisUtterance(speakable(text, lang));
  const voices = window.speechSynthesis.getVoices();
  const voice = pickVoice(selectedLang, gender, voices);
  const voiceMatchesTarget = voice?.lang.toLowerCase().startsWith(selectedLang.split("-")[0]) ?? false;
  utterance.lang = voiceMatchesTarget ? selectedLang : voice?.lang ?? "en-IN";
  utterance.rate = 0.85; // a little slower for elderly listeners
  if (voice) utterance.voice = voice;
  const nameMatches = voice && (gender === "female" ? FEMALE_NAMES.test(voice.name) && !MALE_NAMES.test(voice.name) : MALE_NAMES.test(voice.name));
  if (gender !== "unknown" && !nameMatches) utterance.pitch = gender === "male" ? 0.75 : 1.2;
  if (onEnd) {
    const generation = speechGeneration;
    let finished = false;
    let timeout: ReturnType<typeof setTimeout>;
    const finish = (notify = true) => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      speechTimeouts.delete(timeout);
      if (notify && generation === speechGeneration) onEnd();
    };
    utterance.onend = () => finish();
    utterance.onerror = (event) => {
      const error = (event as SpeechSynthesisErrorEvent).error;
      finish(error !== "canceled" && error !== "interrupted");
    };
    timeout = setTimeout(finish, Math.max(5000, utterance.text.length * 160));
    speechTimeouts.add(timeout);
  }
  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking(): void {
  speechGeneration++;
  speechTimeouts.forEach(clearTimeout);
  speechTimeouts.clear();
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
export function startListening(lang = selectedSpeechCode(), maxMs = 12000): Listening {
  const Recognition = recognitionClass();
  if (!Recognition) return { result: Promise.reject(new Error("Speech recognition is not available.")), stop: () => undefined };
  const rec = new Recognition();
  rec.lang = speechCode(lang);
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

function selectedSpeechCode(): string {
  try {
    const code = localStorage.getItem("vanisetu.lang");
    return LANGUAGES.find((language) => language.code === code)?.speech ?? "hi-IN";
  } catch {
    return "hi-IN";
  }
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
export type CaptureSession = { result: Promise<Capture>; stop: () => void; pause: () => void; resume: () => void };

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
  if (!Recognition) return { result: Promise.reject(new Error("Speech recognition is not available.")), stop: () => undefined, pause: () => undefined, resume: () => undefined };

  let finalText = "";
  let interim = "";
  let heard = false;
  let stopped = false;
  let paused = false;
  let finished = false;
  let lastWords = Date.now();
  const started = Date.now();
  let rec: any = null;
  const pitchPromise = startPitchTracker();
  let resolveFn: (c: Capture) => void = () => undefined;
  let rejectFn: (e: Error) => void = () => undefined;
  const result = new Promise<Capture>((resolve, reject) => { resolveFn = resolve; rejectFn = reject; });

  async function finish() {
    if (finished) return;
    finished = true;
    clearInterval(watch);
    const tracker = await pitchPromise;
    const gender = tracker ? tracker.stop() : "unknown";
    const text = `${finalText} ${interim}`.trim();
    if (text) resolveFn({ text, gender });
    else rejectFn(new Error("no-speech"));
  }

  function begin() {
    rec = new Recognition();
    rec.lang = speechCode(lang);
    rec.continuous = true;
    rec.interimResults = true;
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
      if (paused) return;
      if (stopped) void finish();
      else {
        try { begin(); } catch { stopped = true; void finish(); } // Chrome stopped early: keep listening
      }
    };
    rec.start();
  }

  const watch = setInterval(() => {
    if (paused) return;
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
    if (paused) { void finish(); return; }
    try { rec?.stop(); } catch { void finish(); }
  }

  begin();
  return {
    result,
    stop,
    pause() {
      if (stopped || paused) return;
      paused = true;
      try { rec?.abort(); } catch { /* recognition may already have ended */ }
    },
    resume() {
      if (stopped || !paused) return;
      paused = false;
      lastWords = Date.now();
      try { begin(); } catch { stopped = true; void finish(); }
    },
  };
}

// Kept for older callers.
export function listenOnce(lang = selectedSpeechCode()): Promise<string> {
  return startListening(lang).result;
}
