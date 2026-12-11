// ============================================================
// Voice layer — browser streaming ASR + neural TTS
//
// Uses the browser's own streaming recogniser (SpeechRecognition) for
// microphone input and speechSynthesis for output. Both are real streaming
// APIs, no key is involved, and no audio leaves this device unless the browser
// sends it to its speech service. When a premium cloud voice is configured
// server-side, the classroom plays that audio instead (see /api/tutor/narrate
// and TUTOR_TTS_* in the backend README).
// ============================================================

import type { TutorLanguage } from "./types";

// Minimal ambient types: the DOM lib ships SpeechRecognition only in newer
// TypeScript releases, and webkitSpeechRecognition is not standardised at all.
interface AsrAlternative {
  transcript: string;
  confidence: number;
}
interface AsrResult {
  isFinal: boolean;
  length: number;
  [index: number]: AsrAlternative;
}
interface AsrEvent {
  resultIndex: number;
  results: { length: number; [index: number]: AsrResult };
}
interface AsrErrorEvent {
  error: string;
  message?: string;
}
interface AsrInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: AsrEvent) => void) | null;
  onerror: ((event: AsrErrorEvent) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onstart: (() => void) | null;
}
type AsrConstructor = new () => AsrInstance;

function getAsrConstructor(): AsrConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: AsrConstructor;
    webkitSpeechRecognition?: AsrConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function asrSupported(): boolean {
  return getAsrConstructor() !== null;
}

export function ttsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

const LANG_TAG: Record<TutorLanguage, string> = { en: "en-IN", te: "te-IN" };

export interface VoiceOption {
  name: string;
  lang: string;
  /** True when the platform exposes no voice for the requested language. */
  fallback: boolean;
}

const PREFERRED = [/natural/i, /online/i, /neural/i, /google/i, /shruti/i, /mohan/i];

/**
 * Installed voices for a language. `fallback` is true when only another
 * language's voice is installed: the classroom then says so instead of
 * pretending the Telugu narration is voiced in Telugu.
 */
export function voicesFor(language: TutorLanguage): VoiceOption[] {
  if (!ttsSupported()) return [];
  const tag = LANG_TAG[language];
  const prefix = language;
  const all = window.speechSynthesis.getVoices();
  const matching = all.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const score = (name: string) => {
    const hit = PREFERRED.findIndex((p) => p.test(name));
    return hit === -1 ? PREFERRED.length : hit;
  };
  const sorted = [...matching].sort((a, b) => {
    const exact = Number(b.lang === tag) - Number(a.lang === tag);
    if (exact !== 0) return exact;
    return score(a.name) - score(b.name);
  });
  return sorted.map((v) => ({ name: v.name, lang: v.lang, fallback: false }));
}

export function hasVoiceFor(language: TutorLanguage): boolean {
  return voicesFor(language).length > 0;
}

/** Resolve once the voice list is populated (Chrome loads it asynchronously). */
export function whenVoicesReady(timeoutMs = 1500): Promise<void> {
  if (!ttsSupported()) return Promise.resolve();
  if (window.speechSynthesis.getVoices().length > 0) return Promise.resolve();
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.speechSynthesis.onvoiceschanged = null;
      resolve();
    };
    window.speechSynthesis.onvoiceschanged = finish;
    setTimeout(finish, timeoutMs);
  });
}

export interface SpeakOptions {
  language: TutorLanguage;
  voiceName?: string;
  rate?: number;
  /** Called the instant audio actually starts. */
  onStart?: () => void;
  /** Called on completion or cancellation, with whether it finished. */
  onEnd?: (finished: boolean) => void;
  /** Character index of the word being spoken, for the caption highlight. */
  onProgress?: (charIndex: number) => void;
}

/**
 * Speak text. Resolves `true` when the whole utterance played, `false` when it
 * was cancelled — which is exactly what barge-in does.
 */
export function speak(text: string, options: SpeakOptions): Promise<boolean> {
  if (!ttsSupported()) {
    options.onEnd?.(false);
    return Promise.resolve(false);
  }
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = LANG_TAG[options.language];
    utterance.rate = options.rate ?? 1;
    utterance.pitch = 1;
    const available = synth.getVoices();
    const chosen = options.voiceName
      ? available.find((v) => v.name === options.voiceName)
      : available.find((v) => v.lang === LANG_TAG[options.language]) ??
        available.find((v) => v.lang.toLowerCase().startsWith(options.language));
    if (chosen) utterance.voice = chosen;

    let settled = false;
    let guard: ReturnType<typeof setTimeout> | null = null;
    let estimate: ReturnType<typeof setInterval> | null = null;
    let boundarySeen = false;
    const stopEstimate = () => {
      if (estimate !== null) clearInterval(estimate);
      estimate = null;
    };
    const done = (finished: boolean) => {
      if (settled) return;
      settled = true;
      if (guard) clearTimeout(guard);
      stopEstimate();
      options.onEnd?.(finished);
      resolve(finished);
    };

    // Real word boundaries from the engine drive the caption highlight.
    utterance.onboundary = (event) => {
      if (typeof event.charIndex !== "number") return;
      boundarySeen = true;
      stopEstimate();
      options.onProgress?.(event.charIndex);
    };

    // Some engines never emit boundary events. After a short wait, advance the
    // highlight on an estimate so the caption still follows the voice.
    const startEstimate = () => {
      if (!options.onProgress) return;
      let chars = 0;
      estimate = setInterval(() => {
        if (settled || boundarySeen) {
          stopEstimate();
          return;
        }
        chars += 1.26 * (options.rate ?? 1);
        options.onProgress?.(Math.min(text.length, Math.round(chars)));
      }, 90);
    };

    utterance.onstart = () => {
      options.onStart?.();
      setTimeout(() => {
        if (!settled && !boundarySeen) startEstimate();
      }, 600);
    };
    utterance.onend = () => done(true);
    utterance.onerror = () => done(false);
    // Guard: some engines never fire onend for very short strings.
    guard = setTimeout(() => {
      if (!settled && !synth.speaking) done(false);
    }, Math.min(60_000, 4000 + text.length * 90));

    try {
      synth.speak(utterance);
    } catch {
      clearTimeout(guard);
      done(false);
    }
  });
}

/** Stop the current utterance immediately (barge-in). */
export function stopSpeaking(): void {
  if (!ttsSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    /* nothing playing */
  }
}

export function isSpeaking(): boolean {
  return ttsSupported() && window.speechSynthesis.speaking;
}

// ── Microphone / streaming recognition ─────────────────────

export interface ListenHandlers {
  /** Interim hypothesis while the student is still talking. */
  onInterim?: (text: string) => void;
  /** A finished utterance. */
  onFinal: (text: string) => void;
  /** The student started talking — the classroom uses this for barge-in. */
  onSpeechStart?: () => void;
  onError?: (message: string) => void;
  onStateChange?: (listening: boolean) => void;
}

const ERROR_MESSAGES: Record<string, string> = {
  "not-allowed":
    "Microphone permission was denied. Allow microphone access for this site, or type your question below.",
  "service-not-allowed":
    "The browser blocked speech recognition. Allow microphone access, or type your question instead.",
  "audio-capture":
    "No microphone was found. Connect one, or type your question instead.",
  network: "Speech recognition lost its network connection. Retrying…",
  "no-speech": "I didn't hear anything. Try again, or type your question.",
  aborted: "",
};

export interface Listener {
  start(): void;
  stop(): void;
  setLanguage(language: TutorLanguage): void;
  running(): boolean;
  destroy(): void;
}

/**
 * A resilient continuous listener: Chrome ends recognition on silence, so it is
 * restarted on `onend` while the classroom still wants the microphone open.
 */
export function createListener(handlers: ListenHandlers): Listener | null {
  const Ctor = getAsrConstructor();
  if (!Ctor) return null;

  let recognition: AsrInstance | null = null;
  let wanted = false;
  let language: TutorLanguage = "en";

  const attach = () => {
    const instance = new Ctor();
    instance.lang = LANG_TAG[language];
    instance.continuous = true;
    instance.interimResults = true;
    instance.maxAlternatives = 1;

    instance.onstart = () => handlers.onStateChange?.(true);
    instance.onspeechstart = () => handlers.onSpeechStart?.();
    instance.onresult = (event: AsrEvent) => {
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0]?.transcript?.trim() ?? "";
        if (!text) continue;
        if (result.isFinal) handlers.onFinal(text);
        else handlers.onInterim?.(text);
      }
    };
    instance.onerror = (event: AsrErrorEvent) => {
      const message = ERROR_MESSAGES[event.error] ?? `Speech recognition error: ${event.error}`;
      if (event.error === "no-speech" || event.error === "aborted") return;
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        wanted = false;
        handlers.onStateChange?.(false);
      }
      if (message) handlers.onError?.(message);
    };
    instance.onend = () => {
      handlers.onStateChange?.(false);
      if (!wanted) return;
      // Restart after a short pause; a tight loop can hit the browser's limit.
      setTimeout(() => {
        if (!wanted) return;
        try {
          instance.start();
        } catch {
          /* already starting */
        }
      }, 280);
    };
    recognition = instance;
  };

  return {
    start() {
      wanted = true;
      if (!recognition) attach();
      try {
        recognition?.start();
      } catch {
        // start() throws if already running; that is fine.
      }
    },
    stop() {
      wanted = false;
      try {
        recognition?.stop();
      } catch {
        /* not running */
      }
      handlers.onStateChange?.(false);
    },
    setLanguage(next) {
      language = next;
      if (!recognition) return;
      recognition.lang = LANG_TAG[next];
      if (wanted) {
        try {
          recognition.stop();
        } catch {
          /* not running */
        }
      }
    },
    running() {
      return wanted;
    },
    destroy() {
      wanted = false;
      try {
        recognition?.abort();
      } catch {
        /* not running */
      }
      recognition = null;
    },
  };
}

/** Live microphone level for the speaking indicator (permission on demand). */
export async function openMeter(): Promise<{ close(): void; level(): number } | null> {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) return null;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const Ctx =
      (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext })
        .AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) {
      stream.getTracks().forEach((t) => t.stop());
      return null;
    }
    const context = new Ctx();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const data = new Uint8Array(analyser.frequencyBinCount);
    return {
      level() {
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (let i = 0; i < data.length; i += 1) peak = Math.max(peak, Math.abs(data[i] - 128));
        return Math.min(1, peak / 64);
      },
      close() {
        stream.getTracks().forEach((t) => t.stop());
        void context.close();
      },
    };
  } catch {
    return null;
  }
}
