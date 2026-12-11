// ============================================================
// AI Live Tutor — shared contracts
//
// Everything the tutor says or draws is derived from the knowledge base
// (shared/data/kb): topic threeDConfig stages/partNotes, the DIAGRAMS registry
// (nodes, edges, stages, parts, quiz) and verified PYQ rows. Nothing here
// invents medical content; the planner only adds connective sentences.
// ============================================================

export type TutorLanguage = "en" | "te";

export type TeachingStyle =
  | "concept"
  | "beginner"
  | "pg"
  | "revision"
  | "clinical"
  | "diagram"
  | "qa";

export const TEACHING_STYLES: { id: TeachingStyle; label: string; hint: string }[] = [
  { id: "concept", label: "Concept", hint: "Definitions and mechanism, in order" },
  { id: "beginner", label: "Beginner", hint: "Plain language, short steps" },
  { id: "pg", label: "PG level", hint: "Full detail plus exam traps" },
  { id: "revision", label: "Rapid revision", hint: "One line per teaching step" },
  { id: "clinical", label: "Clinical", hint: "Clinical correlation first" },
  { id: "diagram", label: "Diagram led", hint: "Draw and label before explaining" },
  { id: "qa", label: "Q&A", hint: "Ask me, I answer" },
];

export const LANGUAGES: { id: TutorLanguage; label: string; native: string; bcp47: string }[] = [
  { id: "en", label: "English", native: "English", bcp47: "en-IN" },
  { id: "te", label: "Telugu", native: "తెలుగు", bcp47: "te-IN" },
];

// ── Whiteboard geometry (all coordinates in a 1000 x 600 viewBox) ──

export interface Point {
  x: number;
  y: number;
}

/** A drawing instruction. It carries no coordinates outside the fixed viewBox. */
export type BoardAction =
  | { type: "clear_canvas" }
  | { type: "write_heading"; text: string; x: number; y: number }
  | { type: "write_text"; text: string; x: number; y: number; size?: number; color?: string }
  | {
      type: "draw_shape";
      elementId: string;
      shape: "box" | "circle" | "pill";
      x: number;
      y: number;
      w: number;
      h: number;
      label?: string;
      color?: string;
    }
  | { type: "add_label"; x: number; y: number; text: string; color?: string; size?: number }
  | { type: "draw_arrow"; from: Point; to: Point; label?: string; dashed?: boolean }
  | { type: "draw_table"; x: number; y: number; headers: string[]; rows: string[][] }
  | {
      type: "highlight_region";
      x: number;
      y: number;
      w: number;
      h: number;
      label?: string;
    }
  | { type: "focus_region"; x: number; y: number; w: number; h: number }
  | { type: "reveal_step"; elementIds: string[]; label: string }
  | { type: "erase_element"; elementId: string };

export type BoardActionType = BoardAction["type"];

/**
 * A BoardAction on the wire: same payload plus identity and ordering, so a
 * reconnected client can replay deterministically and drop duplicates.
 */
export type WhiteboardEvent = BoardAction & {
  eventId: string;
  sessionId: string;
  sequence: number;
  stepId: string;
  at: number;
};

// ── Teaching plan ───────────────────────────────────────────

export interface NoteBlock {
  heading: string;
  lines: string[];
}

export interface TeachingStep {
  id: string;
  index: number;
  /** Short label for the left-hand lesson outline. */
  label: string;
  /** Exactly what the tutor says for this step, in the session language. */
  speech: string;
  /** Board instructions for this step, ordered. */
  actions: BoardAction[];
  /** Notes contributed by this step. */
  notes: NoteBlock[];
  /** Where the step came from: explicit KB citation, never a guess. */
  source: TutorSource;
  /** Which action the step answers, so barge-in can cancel just this step. */
  kind:
    | "intro"
    | "concept"
    | "diagram"
    | "structure"
    | "clinical"
    | "exam"
    | "quiz"
    | "recap";
}

export interface TutorSource {
  /** Human-readable provenance, e.g. "Nephron diagram · stage 2". */
  label: string;
  /** Registry the content was read from. */
  registry: "diagram" | "topic" | "pyq" | "none";
  topicId: string;
  diagramId?: string;
  /** Set when the text comes from a verified PYQ row. */
  pyqId?: string;
}

export interface LessonPlan {
  sessionId: string;
  subjectId: string;
  subjectName: string;
  topicId: string;
  topicTitle: string;
  highYield: boolean;
  language: TutorLanguage;
  style: TeachingStyle;
  diagramId?: string;
  /** Honest statement of what the drawing is, copied from the diagram spec. */
  diagramCaption?: string;
  assetNote?: string;
  steps: TeachingStep[];
  /** Things the tutor could not do, shown to the student instead of guessing. */
  limitations: string[];
}

// ── Session persistence ────────────────────────────────────

export interface TutorTranscriptLine {
  id: string;
  role: "tutor" | "student" | "system";
  text: string;
  at: number;
  stepId: string;
  /** True when this line was interrupted by the student. */
  interrupted?: boolean;
}

export interface TutorNoteDoc {
  title: string;
  blocks: NoteBlock[];
  updatedAt: number;
  /** Student's own additions, kept separate from generated notes. */
  personal: string;
}

export type TutorSessionStatus = "active" | "completed" | "abandoned";

export interface TutorSession {
  id: string;
  /** Opaque capability token; the app has no accounts yet. */
  ownerToken: string;
  subjectId: string;
  subjectName: string;
  topicId: string;
  topicTitle: string;
  language: TutorLanguage;
  style: TeachingStyle;
  status: TutorSessionStatus;
  createdAt: number;
  updatedAt: number;
  /** Index of the step currently taught (0-based). */
  stepIndex: number;
  totalSteps: number;
  transcript: TutorTranscriptLine[];
  events: WhiteboardEvent[];
  notes: TutorNoteDoc;
  /** Quiz items the student answered, in order. */
  answers: { question: string; answer: string; correct: boolean; at: number }[];
  /** Translation provenance: false means Telugu narration was not available. */
  narrationTranslated: boolean;
  secondsListened: number;
}
