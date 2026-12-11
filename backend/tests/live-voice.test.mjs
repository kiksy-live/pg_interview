// ============================================================
// Voice layer tests
//
// The speech engines cannot run here, so their environments are injected:
//   - word mapping and the characters-per-second estimate;
//   - step fit (writing and speech end together) and the end-of-speech
//     compression of the remaining strokes;
//   - the browser TTS provider against a fake speech engine: boundary words,
//     the timer fallback, cancel, and the finished/cancelled end;
//   - the browser STT provider: interim and final text, speech start for
//     barge-in, error messages, and the no-recogniser notice.
// ============================================================

import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildSync } from "esbuild";

const ROOT = path.join(import.meta.dirname, "..", "..");
const FRONTEND = path.join(ROOT, "frontend");
const toPosix = (value) => value.split(path.sep).join("/");

let dir;
let words;
let timing;
let ttsModule;
let sttModule;
let notice;

before(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "pg-voice-"));
  const entry = path.join(dir, "entry.ts");
  writeFileSync(
    entry,
    [
      `export * from "@/lib/voice/words";`,
      `export * from "@/lib/live/timing";`,
      `export { BrowserTTS } from "@/lib/voice/browser-tts";`,
      `export { BrowserSTT } from "@/lib/voice/browser-stt";`,
      `export * from "@/lib/voice/types";`,
    ].join("\n")
  );
  const outfile = path.join(dir, "voice.mjs");
  buildSync({
    entryPoints: [entry],
    outfile,
    bundle: true,
    format: "esm",
    platform: "node",
    target: "node20",
    logLevel: "silent",
    absWorkingDir: FRONTEND,
    tsconfig: path.join(FRONTEND, "tsconfig.json"),
  });
  const mod = await import(pathToFileURL(outfile).href);
  words = mod;
  timing = mod;
  ttsModule = mod;
  sttModule = mod;
  notice = mod.NO_STT_NOTICE;
});

after(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

const TEXT = "Human drink alcohol, then blood carries it.";

describe("word positions", () => {
  it("maps a boundary character index to a word", () => {
    const text = "Human drink alcohol.";
    assert.equal(words.wordIndexAt(text, 0), 0);
    assert.equal(words.wordIndexAt(text, 5), 0);
    assert.equal(words.wordIndexAt(text, 6), 1);
    assert.equal(words.wordIndexAt(text, 12), 2);
    assert.equal(words.wordIndexAt(text, text.length), 2);
  });

  it("always returns a valid word for an index outside the text", () => {
    const spans = words.wordSpans("one two");
    assert.equal(spans.length, 2);
    assert.equal(words.wordIndexAt("one two", -5), 0);
    assert.equal(words.wordIndexAt("one two", 999), 1);
    assert.equal(words.charRatio("one two", 1), 1 / 7);
  });

  it("estimates speech length from the character count and rate", () => {
    const slow = words.estimateSpeechMs(TEXT, 0.5);
    const normal = words.estimateSpeechMs(TEXT, 1);
    const fast = words.estimateSpeechMs(TEXT, 2);
    assert.ok(slow > normal && normal > fast, "a slower rate takes longer");
    assert.ok(Math.abs(normal - (TEXT.length / 14) * 1000) < 5);
  });

  it("estimates the character the voice should have reached", () => {
    assert.equal(words.estimateCharIndexAt("abcdef", 0, 1), 0);
    assert.equal(words.estimateCharIndexAt("abcdef", 1000, 1), 6);
    assert.ok(words.estimateCharIndexAt("abcdefghij", 500, 1) > 0);
  });
});

describe("step fit", () => {
  const span = { t0: 1000, t1: 5000 };

  it("slows the pen when the speech is longer than the writing", () => {
    const fit = timing.planStepFit(span, 8000);
    assert.ok(fit.factor < 1, `factor ${fit.factor}`);
    assert.equal(timing.speedAt(fit, 2000), fit.factor);
    assert.equal(timing.speedAt(fit, 6000), 1, "outside the step the speed is normal");
  });

  it("speeds the pen up when the speech is shorter", () => {
    assert.ok(timing.planStepFit(span, 2000).factor > 1);
  });

  it("keeps the factor inside the readable range", () => {
    for (const speech of [100, 400, 40000]) {
      const factor = timing.planStepFit(span, speech).factor;
      assert.ok(factor >= timing.MIN_FACTOR && factor <= timing.MAX_FACTOR, `factor ${factor}`);
    }
  });

  it("compresses the writing left when the speech ends early", () => {
    const fit = timing.planStepFit(span, 8000);
    const after = timing.finishStepFit(fit, 2000, 400);
    assert.ok(after.factor > 1, "leftover writing must catch up");
    assert.equal(after.to, fit.to);
    assert.equal(timing.finishStepFit(fit, 9000).factor, fit.factor, "nothing left to compress");
  });
});

function fakeSynth() {
  const spoken = [];
  return {
    spoken,
    speaking: false,
    paused: false,
    getVoices: () => [
      { name: "Daniel", lang: "en-GB", localService: true },
      { name: "Google US English", lang: "en-US", localService: false },
      { name: "Amelie", lang: "fr-FR", localService: true },
    ],
    speak(utterance) {
      this.speaking = true;
      spoken.push(utterance);
      utterance.onstart?.();
    },
    cancel() {
      this.speaking = false;
    },
    pause() {},
    resume() {},
  };
}

class FakeUtterance {
  constructor(text) {
    this.text = text;
    this.lang = "";
    this.rate = 1;
    this.pitch = 1;
    this.voice = null;
    this.onstart = null;
    this.onend = null;
    this.onerror = null;
    this.onboundary = null;
  }
}

describe("browser TTS provider", () => {
  it("lists English voices, best first, and skips other languages", () => {
    const tts = new ttsModule.BrowserTTS({ synth: fakeSynth(), Utterance: FakeUtterance });
    const voices = tts.voices();
    assert.equal(voices.length, 2);
    assert.equal(voices[0].name, "Google US English");
    assert.equal(voices[0].natural, true);
  });

  it("turns boundary events into word positions and ends as finished", () => {
    const synth = fakeSynth();
    const tts = new ttsModule.BrowserTTS({ synth, Utterance: FakeUtterance });
    const seen = [];
    let ended = null;
    tts.speak("Human drink alcohol.", {
      onWord: (word) => seen.push(word),
      onEnd: (finished) => {
        ended = finished;
      },
    });
    const utterance = synth.spoken[0];
    utterance.onboundary({ charIndex: 6, name: "word" });
    assert.equal(seen.at(-1).wordIndex, 1);
    assert.equal(seen.at(-1).estimated, false);
    utterance.onend();
    assert.equal(ended, true);
    assert.equal(seen.at(-1).wordIndex, 2, "the end re-syncs to the last word");
    assert.equal(tts.speaking(), false);
  });

  it("estimates word positions when the engine sends no boundaries", async () => {
    const synth = fakeSynth();
    const tts = new ttsModule.BrowserTTS({ synth, Utterance: FakeUtterance });
    const seen = [];
    tts.speak("Human drink alcohol now.", { onWord: (word) => seen.push(word) });
    const utterance = synth.spoken[0];
    await new Promise((resolve) => setTimeout(resolve, 900));
    assert.ok(seen.some((word) => word.estimated), "a silent engine still moves the highlight");
    utterance.onend();
  });

  it("cancels on barge-in and reports the speech as unfinished", () => {
    const synth = fakeSynth();
    const tts = new ttsModule.BrowserTTS({ synth, Utterance: FakeUtterance });
    let ended = null;
    tts.speak("A long sentence that will be cut off.", {
      onEnd: (finished) => {
        ended = finished;
      },
    });
    tts.cancel();
    assert.equal(ended, false);
    assert.equal(tts.speaking(), false);
  });

  it("works with no speech engine at all", () => {
    const tts = new ttsModule.BrowserTTS({ synth: null, Utterance: null });
    assert.equal(tts.supported(), false);
    let ended = null;
    tts.speak("Hello", {
      onEnd: (finished) => {
        ended = finished;
      },
    });
    assert.equal(ended, false, "the stage must fall back to captions only");
    tts.cancel();
  });
});

describe("browser STT provider", () => {
  class FakeRecognition {
    constructor() {
      this.lang = "";
      this.continuous = false;
      this.interimResults = false;
      this.maxAlternatives = 1;
      this.onresult = null;
      this.onerror = null;
      this.onend = null;
      this.onspeechstart = null;
      FakeRecognition.instance = this;
    }
    start() {}
    stop() {}
    abort() {}
  }

  it("reports no recogniser instead of failing silently", () => {
    const stt = new sttModule.BrowserSTT(() => null);
    assert.equal(stt.supported(), false);
    let error = "";
    stt.start({ onError: (message) => (error = message) });
    assert.equal(error, notice);
  });

  it("passes interim text, the final text and the speech start", () => {
    const stt = new sttModule.BrowserSTT(() => FakeRecognition);
    const interim = [];
    let final = "";
    let started = false;
    stt.start({
      onInterim: (text) => interim.push(text),
      onFinal: (text) => (final = text),
      onSpeechStart: () => {
        started = true;
      },
    });
    const recognition = FakeRecognition.instance;
    recognition.onspeechstart();
    recognition.onresult({
      resultIndex: 0,
      results: { 0: { isFinal: false, length: 1, 0: { transcript: "what is" } }, length: 1 },
    });
    recognition.onresult({
      resultIndex: 0,
      results: { 0: { isFinal: true, length: 1, 0: { transcript: "what is blood" } }, length: 1 },
    });
    assert.deepEqual(interim, ["what is"]);
    assert.equal(final, "what is blood");
    assert.equal(started, true, "barge-in needs the speech-start signal");
  });
});
