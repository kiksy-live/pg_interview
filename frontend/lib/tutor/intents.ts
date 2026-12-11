// ============================================================
// Spoken-intent parser
//
// The tutor must act on short spoken commands ("explain again", "in Telugu",
// "draw it"). This is a deterministic keyword parser, not an LLM call, so it
// works with no provider configured and can be tested exactly.
// ============================================================

import type { TutorLanguage } from "./types";

export type TutorIntent =
  | { kind: "repeat" }
  | { kind: "slower" }
  | { kind: "next" }
  | { kind: "previous" }
  | { kind: "language"; language: TutorLanguage }
  | { kind: "diagram" }
  | { kind: "clinical" }
  | { kind: "exam" }
  | { kind: "quiz" }
  | { kind: "summary" }
  | { kind: "pause" }
  | { kind: "next_topic" }
  | { kind: "stop" }
  | { kind: "question"; question: string };

interface Rule {
  intent: Exclude<TutorIntent, { kind: "question" } | { kind: "language" }>;
  patterns: RegExp[];
}

/**
 * One rule: an English/latin phrase pattern plus Telugu keywords.
 *
 * The Telugu words are matched as plain substrings because JavaScript's `\b`
 * is defined on ASCII word characters and never fires between Telugu letters,
 * so `/\bమళ్ళీ\b/` silently matches nothing.
 */
function rule(
  kind: Rule["intent"],
  english: string,
  telugu: string[] = [],
  options: { exact?: boolean } = {}
): Rule {
  const patterns = [new RegExp(`\\b(?:${english})\\b`, "i")];
  if (options.exact) patterns.push(new RegExp(`^(?:${english})$`, "i"));
  for (const word of telugu) patterns.push(new RegExp(word));
  return { intent: kind, patterns };
}

const RULES: Rule[] = [
  rule({ kind: "repeat" }, "again|repeat|once more|say that again|malli|marala", ["చెప్పు", "మళ్ళీ", "మరోసారి"]),
  rule({ kind: "slower" }, "slow|slower|slowly", ["నెమ్మది", "నెమ్మదిగా"]),
  rule({ kind: "previous" }, "previous|go back|last step|back one", ["వెనుక", "మునుపటి"]),
  // "next topic" is checked before the generic "next" rule, or the broader
  // pattern would swallow it and only advance one step.
  rule({ kind: "next_topic" }, "next topic|different topic|change topic", ["వేరే టాపిక్"]),
  rule({ kind: "next" }, "next|continue|go on|move on", ["తరువాత", "ముందుకు"]),
  rule({ kind: "diagram" }, "diagram|draw|picture|chart", ["బొమ్మ", "గీయు", "చిత్రం"]),
  rule({ kind: "clinical" }, "clinical|case|example|patient|correlation", ["రోగి", "ఉదాహరణ", "క్లినికల్"]),
  rule({ kind: "exam" }, "neet|ini|cet|exam|important|high yield", ["పరీక్ష", "ముఖ్యం"]),
  rule({ kind: "quiz" }, "quiz|test me|ask me|question me", ["ప్రశ్న"]),
  rule({ kind: "summary" }, "summary|summarise|summarize|recap", ["సారాంశం"]),
  rule({ kind: "pause" }, "pause|wait|hold on", ["ఆపు"]),
  rule({ kind: "stop" }, "stop|end lesson|finish|close", ["ముగించు"]),
];

const TELUGU = [
  /\btelugu\b/i,
  /తెలుగు/,
  /\bin telugu\b/i,
];

const ENGLISH = [/\benglish\b/i, /ఇంగ్లీష్/i, /\bin english\b/i];

/**
 * Parse one utterance. Explicit language switching wins over other keywords so
 * "explain again in Telugu" switches language instead of only repeating.
 */
export function parseIntent(raw: string): TutorIntent | null {
  const text = raw.trim();
  if (text.length === 0) return null;

  if (TELUGU.some((p) => p.test(text))) return { kind: "language", language: "te" };
  if (ENGLISH.some((p) => p.test(text))) return { kind: "language", language: "en" };

  for (const rule of RULES) {
    if (rule.patterns.some((p) => p.test(text))) return rule.intent;
  }

  // Anything else is a real question; strip the filler that speech recognisers
  // prepend so the model sees the actual ask.
  const cleaned = text
    .replace(/^(hey|hi|ok|okay|so|please|sir|madam)[,\s]+/i, "")
    .replace(/[?.!]+$/g, "")
    .trim();
  return cleaned.length > 0 ? { kind: "question", question: cleaned } : null;
}

export interface IntentResponse {
  speech: string;
  /** Language the tutor should switch to, when the intent asks for one. */
  language?: TutorLanguage;
  /** Deterministic action the classroom performs. */
  action:
    | "repeat"
    | "slower"
    | "next"
    | "previous"
    | "redraw"
    | "clinical"
    | "exam"
    | "quiz"
    | "summary"
    | "pause"
    | "next_topic"
    | "stop"
    | "answer";
}

/** Spoken acknowledgement for a control intent, in the session language. */
export function intentResponse(
  intent: TutorIntent,
  language: TutorLanguage
): IntentResponse | null {
  const te = language === "te";
  switch (intent.kind) {
    case "repeat":
      return { speech: te ? "మళ్ళీ చెబుతాను." : "Let me explain that again.", action: "repeat" };
    case "slower":
      return { speech: te ? "నెమ్మదిగా చెబుతాను." : "I'll slow down.", action: "slower" };
    case "next":
      return { speech: te ? "తరువాతి భాగానికి వెళ్తాను." : "Moving to the next part.", action: "next" };
    case "previous":
      return { speech: te ? "వెనుకకు వెళ్తాను." : "Going back one step.", action: "previous" };
    case "diagram":
      return { speech: te ? "బొమ్మను చూపిస్తాను." : "Let me show you the diagram.", action: "redraw" };
    case "clinical":
      return { speech: te ? "క్లినికల్ వివరణకు వెళ్తాను." : "Let's take the clinical part.", action: "clinical" };
    case "exam":
      return { speech: te ? "పరీక్షకు ముఖ్యమైన అంశాలు." : "Here is the exam-focused part.", action: "exam" };
    case "quiz":
      return { speech: te ? "ఒక ప్రశ్న అడుగుతాను." : "Let me ask you a question.", action: "quiz" };
    case "summary":
      return { speech: te ? "సారాంశం ఇస్తాను." : "Let me summarise.", action: "summary" };
    case "pause":
      return { speech: te ? "ఆపుతున్నాను." : "Paused.", action: "pause" };
    case "next_topic":
      return { speech: te ? "మరో టాపిక్ ఎంచుకోండి." : "Pick another topic and we'll start.", action: "next_topic" };
    case "stop":
      return { speech: te ? "పాఠం ముగిసింది." : "Ending the lesson.", action: "stop" };
    case "language":
      return intent.language === "te"
        ? { speech: "సరే, తెలుగులో చెబుతాను.", language: "te", action: "repeat" }
        : { speech: "Sure, I'll switch to English.", language: "en", action: "repeat" };
    case "question":
      return null;
  }
}

/** Commands the UI advertises; kept next to the parser so they cannot drift. */
export const SPOKEN_COMMANDS = [
  "Explain this again",
  "Explain in Telugu",
  "Give me a clinical example",
  "Draw the diagram",
  "Next step",
  "What is important for NEET-PG?",
  "Ask me a question",
  "Summarise the lesson",
  "Move to the next topic",
] as const;
