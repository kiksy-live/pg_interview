// ============================================================
// Browser TTS provider (speechSynthesis)
//
// Word sync: the engine's `boundary` event gives a character index, which is
// turned into a word index for the caption and the pen. Engines that send no
// boundary events fall back to a characters-per-second timer, marked as
// `estimated`, and the sentence end re-syncs the highlight to the last word.
//
// The environment is injectable, so the unit tests run it in Node with a fake
// speech engine and no browser.
// ============================================================

import {
  charRatio,
  estimateCharIndexAt,
  wordIndexAt,
} from "./words";
import type { SpeakOptions, SpeechHandle, TTSProvider, VoiceOption } from "./types";

interface UtteranceLike {
  text: string;
  lang: string;
  rate: number;
  pitch: number;
  voice: unknown;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onboundary: ((event: { charIndex?: number; name?: string }) => void) | null;
}

interface SynthLike {
  speaking: boolean;
  paused: boolean;
  getVoices(): { name: string; lang: string; localService?: boolean }[];
  speak(utterance: UtteranceLike): void;
  cancel(): void;
  pause(): void;
  resume(): void;
}

export interface TtsEnv {
  synth: SynthLike | null;
  Utterance: (new (text: string) => UtteranceLike) | null;
  now?: () => number;
}

function browserEnv(): TtsEnv {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return { synth: null, Utterance: null };
  }
  return {
    synth: window.speechSynthesis as unknown as SynthLike,
    Utterance: (typeof SpeechSynthesisUtterance === "undefined"
      ? null
      : SpeechSynthesisUtterance) as unknown as TtsEnv["Utterance"],
  };
}

const PREFERRED = [/google us english/i, /natural/i, /neural/i, /online/i, /google/i, /samantha/i, /aria/i];

function scoreVoice(name: string, lang: string, local: boolean): number {
  let score = 0;
  const hit = PREFERRED.findIndex((pattern) => pattern.test(name));
  if (hit >= 0) score += 40 - hit * 4;
  if (/^en[-_]us/i.test(lang)) score += 12;
  else if (/^en[-_]gb/i.test(lang)) score += 6;
  if (!local) score += 3;
  return score;
}

export class BrowserTTS implements TTSProvider {
  readonly id = "browser";
  readonly label = "Browser voice";

  private env: TtsEnv;
  private current: UtteranceLike | null = null;
  private settled = true;
  private timer: ReturnType<typeof setInterval> | null = null;
  /** End callback of the utterance that is speaking now, for barge-in. */
  private finishActive: ((finished: boolean) => void) | null = null;

  constructor(env: TtsEnv = browserEnv()) {
    this.env = env;
  }

  supported(): boolean {
    return Boolean(this.env.synth && this.env.Utterance);
  }

  voices(lang = "en"): VoiceOption[] {
    if (!this.supported()) return [];
    const all = this.env.synth!.getVoices().map((voice) => ({
      name: voice.name,
      lang: voice.lang,
      local: Boolean(voice.localService),
      natural: /natural|neural|online|google/i.test(voice.name),
    }));
    return all
      .filter((voice) => voice.lang.toLowerCase().startsWith(lang.toLowerCase()))
      .sort(
        (a, b) =>
          scoreVoice(b.name, b.lang, b.local) - scoreVoice(a.name, a.lang, a.local) ||
          a.name.localeCompare(b.name)
      );
  }

  speak(text: string, options: SpeakOptions = {}): SpeechHandle {
    if (!this.supported()) {
      options.onEnd?.(false);
      return { cancel: () => {} };
    }
    const synth = this.env.synth!;
    const Utterance = this.env.Utterance!;
    const rate = Math.max(0.25, options.rate ?? 1);
    const lang = options.lang ?? "en-US";
    const now = this.env.now ?? (() => Date.now());

    this.cancel();

    const utterance = new Utterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = 1;
    // The engine wants the voice object, not its name.
    const installed = synth.getVoices();
    const wanted = options.voiceName ?? this.voices(lang.slice(0, 2))[0]?.name;
    const voice = wanted ? installed.find((item) => item.name === wanted) : undefined;
    if (voice) utterance.voice = voice;

    this.current = utterance;
    this.settled = false;
    let boundarySeen = false;
    let startedAt = 0;

    const stopTimer = () => {
      if (this.timer !== null) clearInterval(this.timer);
      this.timer = null;
    };

    const finish = (finished: boolean) => {
      if (this.settled) return;
      this.settled = true;
      this.finishActive = null;
      stopTimer();
      this.current = null;
      if (finished) {
        options.onWord?.({
          charIndex: text.length,
          wordIndex: Math.max(0, text.trim().split(/\s+/).length - 1),
          ratio: 1,
          estimated: false,
        });
      }
      options.onEnd?.(finished);
    };

    const emit = (charIndex: number, estimated: boolean) => {
      options.onWord?.({
        charIndex,
        wordIndex: wordIndexAt(text, charIndex),
        ratio: charRatio(text, charIndex),
        estimated,
      });
    };

    utterance.onstart = () => {
      startedAt = now();
      options.onStart?.();
      // No boundary within 700 ms means this voice will never send them.
      setTimeout(() => {
        if (this.settled || boundarySeen || this.current !== utterance) return;
        this.timer = setInterval(() => {
          if (this.settled) return;
          emit(estimateCharIndexAt(text, now() - startedAt, rate), true);
        }, 100);
      }, 700);
    };
    utterance.onboundary = (event) => {
      if (typeof event.charIndex !== "number") return;
      boundarySeen = true;
      stopTimer();
      emit(event.charIndex, false);
    };
    utterance.onend = () => finish(true);
    utterance.onerror = () => finish(false);

    this.finishActive = finish;
    try {
      synth.speak(utterance);
    } catch {
      finish(false);
    }

    return { cancel: () => this.cancel() };
  }

  pause(): void {
    try {
      this.env.synth?.pause();
    } catch {
      /* nothing playing */
    }
  }

  resume(): void {
    try {
      this.env.synth?.resume();
    } catch {
      /* nothing paused */
    }
  }

  cancel(): void {
    const finish = this.finishActive;
    try {
      this.env.synth?.cancel();
    } catch {
      /* nothing playing */
    }
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
    this.current = null;
    this.finishActive = null;
    // Barge-in must hear that the sentence did not finish, so the caller can
    // resume at the exact word later.
    if (finish) finish(false);
    else this.settled = true;
  }

  speaking(): boolean {
    return !this.settled;
  }
}
