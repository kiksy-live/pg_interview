// ============================================================
// Which voice providers the app uses
//
// One place to swap the browser voice for a cloud one later: set a different
// TTSProvider here and nothing else changes.
// ============================================================

import { BrowserSTT } from "./browser-stt";
import { BrowserTTS } from "./browser-tts";
import type { STTProvider, TTSProvider } from "./types";

let tts: TTSProvider | null = null;
let stt: STTProvider | null = null;

export function getTTS(): TTSProvider {
  if (!tts) tts = new BrowserTTS();
  return tts;
}

export function getSTT(): STTProvider {
  if (!stt) stt = new BrowserSTT();
  return stt;
}

/** Replace a provider (a cloud voice, or a fake in a test). */
export function setVoiceProviders(next: { tts?: TTSProvider; stt?: STTProvider }): void {
  if (next.tts) tts = next.tts;
  if (next.stt) stt = next.stt;
}
