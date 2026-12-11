// ============================================================
// Browser STT provider (SpeechRecognition)
//
// Shows the partial transcript while the student talks, fires `onSpeechStart`
// for barge-in, and turns every failure into one short sentence a student can
// act on. Firefox has no recogniser: `supported()` is false and the stage keeps
// working with typed input.
// ============================================================

import { NO_STT_NOTICE, type STTProvider, type SttOptions } from "./types";

interface AsrAlternative {
  transcript: string;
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
interface AsrInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: AsrEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
}
export type AsrConstructor = new () => AsrInstance;

function browserAsr(): AsrConstructor | null {
  if (typeof window === "undefined") return null;
  const scope = window as unknown as {
    SpeechRecognition?: AsrConstructor;
    webkitSpeechRecognition?: AsrConstructor;
  };
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition ?? null;
}

const MESSAGES: Record<string, string> = {
  "not-allowed": "Microphone permission was denied. Allow it, or type your question below.",
  "service-not-allowed": "The browser blocked the microphone. Type your question below.",
  "audio-capture": "No microphone was found. Connect one, or type your question below.",
  network: "Speech recognition lost its connection. Type your question below.",
  "no-speech": "I did not hear anything. Try again, or type your question below.",
};

export class BrowserSTT implements STTProvider {
  readonly id = "browser";
  readonly label = "Browser microphone";

  private instance: AsrInstance | null = null;
  private options: SttOptions | null = null;

  constructor(private readonly create: () => AsrConstructor | null = browserAsr) {}

  supported(): boolean {
    return this.create() !== null;
  }

  start(options: SttOptions = {}): void {
    const Constructor = this.create();
    if (!Constructor) {
      options.onError?.(NO_STT_NOTICE);
      return;
    }
    this.stop();
    this.options = options;
    const recognition = new Constructor();
    recognition.lang = options.lang ?? "en-US";
    recognition.continuous = false;
    recognition.interimResults = options.interim ?? true;
    recognition.maxAlternatives = 1;

    recognition.onspeechstart = () => options.onSpeechStart?.();
    recognition.onresult = (event) => {
      let interim = "";
      let final = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result?.[0]?.transcript ?? "";
        if (result?.isFinal) final += text;
        else interim += text;
      }
      if (interim.trim()) options.onInterim?.(interim.trim());
      if (final.trim()) options.onFinal?.(final.trim());
    };
    recognition.onerror = (event) => {
      const message = MESSAGES[event.error ?? ""] ?? "";
      if (message) options.onError?.(message);
    };
    recognition.onend = () => {
      this.instance = null;
      options.onEnd?.();
    };

    this.instance = recognition;
    try {
      recognition.start();
    } catch {
      options.onError?.("The microphone could not start. Type your question below.");
      this.instance = null;
    }
  }

  stop(): void {
    const recognition = this.instance;
    this.instance = null;
    if (!recognition) return;
    try {
      recognition.stop();
    } catch {
      /* already stopped */
    }
  }

  abort(): void {
    const recognition = this.instance;
    this.instance = null;
    if (!recognition) return;
    try {
      recognition.abort();
    } catch {
      /* already stopped */
    }
  }
}
