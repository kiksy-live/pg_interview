// ============================================================
// Doubt handling
//
// The classifier says what kind of interruption it was; this module says what
// the teacher does about it: open the split board, park the question, answer by
// voice only, ask one clarifying question, or rewind to an earlier snapshot.
//
// The words are supplied by the caller (from the knowledge base or the model),
// so nothing here invents a fact. `buildDoubtLesson` only lays them out.
// ============================================================

import type { Lesson, LessonStep } from "@/components/live/alcoholLesson";
import type { Intent, IntentResult } from "./intents";

export type DoubtKind = "split" | "park" | "voice_only" | "clarify" | "rewind";

export interface DoubtPlan {
  kind: DoubtKind;
  /** Spoken as the lesson pauses. */
  bridge: string;
  /** Spoken when the panel closes. */
  resumeLine: string;
  /** Park this question in the corner note. */
  park: boolean;
  /** One short question back, when the request is ambiguous. */
  clarifying?: string;
  /** True when the doubt panel should open. */
  openPanel: boolean;
}

export const RESUME_LINE = "Okay, let's get back to where we were.";

export function planDoubt(result: IntentResult | Intent): DoubtPlan {
  const intent = typeof result === "string" ? result : result.intent;
  switch (intent) {
    case "doubt_current":
      return { kind: "split", bridge: "Good question. Let me draw that for you.", resumeLine: RESUME_LINE, park: false, openPanel: true };
    case "example_request":
      return { kind: "split", bridge: "Here is one everyday example.", resumeLine: RESUME_LINE, park: false, openPanel: true };
    case "confusion":
      return { kind: "split", bridge: "No problem. Let me try a different way.", resumeLine: RESUME_LINE, park: false, openPanel: true };
    case "repeat_request":
      return { kind: "split", bridge: "I will say it in another way.", resumeLine: RESUME_LINE, park: false, openPanel: true };
    case "doubt_past":
      return { kind: "rewind", bridge: "Let's go back to that part for a moment.", resumeLine: RESUME_LINE, park: false, openPanel: true };
    case "doubt_future":
      return {
        kind: "park",
        bridge: "Good question. I will keep it for later in this lesson.",
        resumeLine: RESUME_LINE,
        park: true,
        openPanel: false,
      };
    case "off_topic":
      return {
        kind: "voice_only",
        bridge: "That is outside this topic. Let's stay with the lesson.",
        resumeLine: RESUME_LINE,
        park: false,
        openPanel: false,
      };
    case "quiz_answer":
      return {
        kind: "voice_only",
        bridge: "Thanks, I will check that answer after this step.",
        resumeLine: RESUME_LINE,
        park: false,
        openPanel: false,
      };
    default:
      return { kind: "split", bridge: "Let me explain that.", resumeLine: RESUME_LINE, park: false, openPanel: true };
  }
}

/** A short question back when the student's message cannot be classified. */
export function clarifyingQuestion(result: IntentResult): string | null {
  return result.clarifying_question ?? null;
}

export interface DoubtContent {
  question: string;
  /** One-sentence answer, at most 20 words, in fresh wording. */
  explanation: string;
  /** Everyday picture that matches the explanation. */
  analogy: string;
  /** One comprehension check. */
  check: string;
}

/** Keep the written answer short enough for one board column. */
function boardText(text: string, limit = 180): string {
  const clean = text.trim().replace(/\s+/g, " ");
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  const stop = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("; "), cut.lastIndexOf(" "));
  return `${cut.slice(0, stop > 40 ? stop : limit).replace(/[,;:.]$/, "")}…`;
}

/** Keep the spoken sentence inside the 20-word rule without cutting a word. */
function shortSentence(text: string, limit = 20): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= limit) return words.join(" ");
  return `${words.slice(0, limit).join(" ").replace(/[,;:]$/, "")}…`;
}

export function buildDoubtLesson(content: DoubtContent, id = "doubt"): Lesson {
  const step: LessonStep = {
    id: `${id}-step`,
    concept_id: "doubt",
    concept_title: content.question.slice(0, 60),
    narration: shortSentence(content.explanation),
    actions: [
      { type: "write_title", id: `${id}-title`, text: "DOUBT", x: 24, y: 30, size: 30, underline: true },
      {
        type: "write_text",
        id: `${id}-answer`,
        text: boardText(content.explanation),
        x: 24,
        y: 96,
        size: 22,
        maxWidth: 470,
        color: "blue",
      },
      ...(content.analogy
        ? [
            {
              type: "write_text" as const,
              id: `${id}-analogy`,
              text: boardText(content.analogy),
              x: 24,
              y: 220,
              size: 20,
              maxWidth: 470,
              color: "black" as const,
            },
          ]
        : []),
      ...(content.check
        ? [
            {
              type: "annotate" as const,
              id: `${id}-check`,
              text: boardText(content.check, 110),
              x: 24,
              y: 350,
              size: 18,
              color: "blue" as const,
            },
          ]
        : []),
    ],
  };
  return { id, title: "Doubt", subject: "Live Tutor", steps: [step] };
}
