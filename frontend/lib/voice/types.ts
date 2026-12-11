// ============================================================
// Voice provider interfaces
//
// The board never talks to speechSynthesis or SpeechRecognition directly. It
// talks to these two interfaces, so a cloud voice (ElevenLabs, Azure, Deepgram)
// can replace the browser one without touching the lesson code.
// ============================================================

export interface VoiceOption {
  /** Engine voice name, used to select it again. */
  name: string;
  lang: string;
  /** True when the voice runs on the device (no network). */
  local: boolean;
  /** True for "Natural"/"Neural"/Google voices. */
  natural: boolean;
}

export interface WordPosition {
  /** Character offset the engine reported for this word. */
  charIndex: number;
  /** Index of the word in the spoken text. */
  wordIndex: number;
  /** 0-1 position through the text, for the pen and the caption. */
  ratio: number;
  /** True when the position came from the timer, not from a boundary event. */
  estimated: boolean;
}

export interface SpeakOptions {
  rate?: number;
  /** Voice name from `voices()`. */
  voiceName?: string;
  /** BCP-47 tag, "en-US" by default. */
  lang?: string;
  onStart?: () => void;
  onWord?: (word: WordPosition) => void;
  /** `finished` is false when the speech was cancelled (barge-in, end, unmute). */
  onEnd?: (finished: boolean) => void;
}

export interface SpeechHandle {
  cancel(): void;
}

export interface TTSProvider {
  id: string;
  label: string;
  supported(): boolean;
  /** English voices first, then the rest. Best voice first. */
  voices(lang?: string): VoiceOption[];
  speak(text: string, options?: SpeakOptions): SpeechHandle;
  pause(): void;
  resume(): void;
  cancel(): void;
  speaking(): boolean;
}

export interface SttOptions {
  lang?: string;
  /** Show partial words while the student is still talking. */
  interim?: boolean;
  /** Called with the partial transcript. */
  onInterim?: (text: string) => void;
  /** Called once with the final transcript. */
  onFinal?: (text: string) => void;
  /** Audio started. Used for barge-in. */
  onSpeechStart?: () => void;
  onError?: (message: string) => void;
  /** Listening stopped, for any reason. */
  onEnd?: () => void;
}

export interface STTProvider {
  id: string;
  label: string;
  supported(): boolean;
  start(options?: SttOptions): void;
  stop(): void;
  abort(): void;
}

/** The one-line notice shown when a browser cannot listen or speak. */
export const NO_STT_NOTICE =
  "This browser cannot listen. Type your question below and the teacher will read it.";
export const NO_TTS_NOTICE = "No installed voice has English speech. Captions will follow the lesson.";
