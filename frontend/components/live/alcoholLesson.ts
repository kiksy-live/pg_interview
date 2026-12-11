// ============================================================
// Hardcoded reference lesson — "Why alcohol make human drunk"
//
// Phase 1 of the Live Tutor rebuild: the scene is data, and the engine turns it
// into a pen timeline. Coordinates are board units in an 800x600 viewBox and
// follow the reference screenshot: title top left, crowned stick figure on the
// left, blood vessel on the right, "blood" popping over the vessel's left end.
//
// The drawing is an illustration for teaching, not a medical diagram, and the
// narration makes only general statements.
// ============================================================

export type InkName = "black" | "red" | "blue" | "green";

export type LessonAction =
  | {
      type: "write_title";
      id?: string;
      text: string;
      x: number;
      y: number;
      size: number;
      underline?: boolean;
    }
  | {
      type: "write_text";
      id?: string;
      text: string;
      x: number;
      y: number;
      size: number;
      maxWidth?: number;
      color?: InkName;
    }
  | {
      type: "draw_icon";
      id?: string;
      name: "stick_person" | "vessel";
      x: number;
      y: number;
      scale?: number;
    }
  | {
      type: "draw_shape";
      id?: string;
      shape: "circle" | "line" | "arrow";
      points?: { x: number; y: number }[];
      x?: number;
      y?: number;
      r?: number;
      color?: InkName;
      /** A handwritten name written on the shape, as on a labelled diagram. */
      label?: string;
    }
  | { type: "label"; id?: string; text: string; x: number; y: number; size: number; color?: InkName }
  | { type: "pop_word"; id?: string; text: string; x: number; y: number; size: number }
  | { type: "pause"; ms: number }
  | { type: "clear_board" }
  // Phase 1 additions: pointing, notes, erasing, split view and rewind.
  | { type: "point_to"; x: number; y: number; target?: string; label?: string }
  | {
      type: "annotate";
      id?: string;
      text: string;
      x: number;
      y: number;
      size?: number;
      color?: InkName;
      target?: string;
    }
  | { type: "erase_region"; x: number; y: number; w: number; h: number }
  | { type: "wipe_board" }
  | { type: "split_board"; ratio?: number }
  | { type: "restore_snapshot"; id?: string }
  | { type: "parking_lot_note"; id?: string; text: string };

export interface LessonStep {
  id: string;
  concept_id: string;
  concept_title: string;
  /** One spoken sentence, at most 20 words. */
  narration: string;
  actions: LessonAction[];
}

export interface Lesson {
  id: string;
  title: string;
  subject: string;
  steps: LessonStep[];
}

export const ALCOHOL_LESSON: Lesson = {
  id: "alcohol-body",
  title: "Alcohol & the Body",
  subject: "Physiology",
  steps: [
    {
      id: "s1",
      concept_id: "alcohol-human",
      concept_title: "Human drink",
      narration: "Human drink alcohol.",
      actions: [
        {
          type: "write_title",
          id: "title",
          text: "Why alcohol make human drunk",
          x: 36,
          y: 34,
          size: 30,
          underline: true,
        },
      ],
    },
    {
      id: "s2",
      concept_id: "alcohol-human",
      concept_title: "Human drink",
      narration: "This is a human drink.",
      actions: [
        { type: "draw_icon", id: "human", name: "stick_person", x: 78, y: 132, scale: 1 },
        { type: "label", id: "human-label", text: "HUMAN DRINK", x: 34, y: 262, size: 14, color: "black" },
      ],
    },
    {
      id: "s3",
      concept_id: "alcohol-blood",
      concept_title: "Alcohol goes to blood",
      narration: "Alcohol go blood.",
      actions: [
        { type: "draw_icon", id: "vessel", name: "vessel", x: 250, y: 165, scale: 1 },
        { type: "label", id: "alcohol-label", text: "ALCOHOL GO", x: 268, y: 262, size: 14, color: "red" },
      ],
    },
    {
      id: "s4",
      concept_id: "alcohol-blood",
      concept_title: "Alcohol goes to blood",
      narration: "So blood carries alcohol.",
      actions: [{ type: "pop_word", id: "blood", text: "blood", x: 254, y: 213, size: 52 }],
    },
  ],
};
