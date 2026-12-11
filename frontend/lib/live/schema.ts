// ============================================================
// Lesson JSON schema
//
// The lesson generator (LLM) must return this shape, and nothing reaches the
// pen until it parses. The schema also enforces the teaching rules that keep
// the board readable: short narration, a bounded number of actions, and
// coordinates inside the 800x600 board.
// ============================================================

import { z } from "zod";

const INK = z.enum(["black", "red", "blue", "green"]);

const point = z.object({
  x: z.number().min(-50).max(850),
  y: z.number().min(-50).max(650),
});

const onBoard = { x: z.number().min(0).max(800), y: z.number().min(0).max(600) };

/** Every drawn element can be named, so later actions can point at it. */
const elementId = { id: z.string().min(1).max(40).optional() };

export const lessonActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("write_title"),
    ...elementId,
    text: z.string().min(1).max(90),
    ...onBoard,
    size: z.number().min(12).max(64),
    underline: z.boolean().optional(),
  }),
  z.object({
    type: z.literal("write_text"),
    ...elementId,
    text: z.string().min(1).max(400),
    ...onBoard,
    size: z.number().min(10).max(48),
    maxWidth: z.number().min(80).max(800).optional(),
    color: INK.optional(),
  }),
  z.object({
    type: z.literal("draw_icon"),
    ...elementId,
    name: z.enum(["stick_person", "vessel"]),
    ...onBoard,
    scale: z.number().min(0.4).max(2).optional(),
  }),
  z.object({
    type: z.literal("draw_shape"),
    ...elementId,
    shape: z.enum(["circle", "line", "arrow"]),
    points: z.array(point).min(2).max(64).optional(),
    x: z.number().optional(),
    y: z.number().optional(),
    r: z.number().min(2).max(120).optional(),
    color: INK.optional(),
    label: z.string().min(1).max(70).optional(),
  }),
  z.object({
    type: z.literal("label"),
    ...elementId,
    text: z.string().min(1).max(40),
    ...onBoard,
    size: z.number().min(8).max(40),
    color: INK.optional(),
  }),
  z.object({
    type: z.literal("pop_word"),
    ...elementId,
    text: z.string().min(1).max(24),
    ...onBoard,
    size: z.number().min(16).max(90),
  }),
  z.object({
    type: z.literal("point_to"),
    ...onBoard,
    target: z.string().min(1).max(40).optional(),
    label: z.string().min(1).max(40).optional(),
  }),
  z.object({
    type: z.literal("annotate"),
    ...elementId,
    text: z.string().min(1).max(120),
    ...onBoard,
    size: z.number().min(10).max(40).optional(),
    color: INK.optional(),
    target: z.string().min(1).max(40).optional(),
  }),
  z.object({
    type: z.literal("erase_region"),
    ...onBoard,
    w: z.number().min(20).max(800),
    h: z.number().min(20).max(600),
  }),
  z.object({
    type: z.literal("parking_lot_note"),
    ...elementId,
    text: z.string().min(1).max(60),
  }),
  z.object({ type: z.literal("pause"), ms: z.number().min(0).max(10_000) }),
  z.object({ type: z.literal("clear_board") }),
  z.object({ type: z.literal("wipe_board") }),
  z.object({ type: z.literal("split_board"), ratio: z.number().min(0.4).max(0.75).optional() }),
  z.object({ type: z.literal("restore_snapshot"), id: z.string().min(1).max(40).optional() }),
]);

export const lessonStepSchema = z.object({
  id: z.string().min(1).max(40),
  concept_id: z.string().min(1).max(60),
  concept_title: z.string().min(1).max(90),
  // One spoken sentence, at most 20 words: that is what keeps a lesson teachable.
  narration: z
    .string()
    .min(1)
    .max(140)
    .refine((text) => text.trim().split(/\s+/).length <= 20, "narration must be 20 words or fewer"),
  actions: z.array(lessonActionSchema).min(1).max(12),
});

export const lessonSchema = z.object({
  id: z.string().min(1).max(60),
  title: z.string().min(1).max(120),
  subject: z.string().min(1).max(80),
  steps: z.array(lessonStepSchema).min(1).max(48),
});

export type ParsedLesson = z.infer<typeof lessonSchema>;

export type ParseResult =
  | { ok: true; lesson: ParsedLesson }
  | { ok: false; reason: string; issues: string[] };

/** Parse an unknown payload. The reason is short enough to show a teacher. */
export function parseLesson(raw: unknown): ParseResult {
  const result = lessonSchema.safeParse(raw);
  if (result.success) return { ok: true, lesson: result.data };
  const issues = result.error.issues.map(
    (issue) => `${issue.path.join(".") || "lesson"}: ${issue.message}`
  );
  return { ok: false, reason: `Lesson JSON is invalid (${issues.length} problem${issues.length === 1 ? "" : "s"}).`, issues };
}

/**
 * Ask the generator once, and if the JSON does not parse, ask again with the
 * validator's own messages. Used by the LLM route; the second answer is final.
 */
export async function parseLessonWithRetry(
  generate: (issues: string[]) => Promise<unknown>
): Promise<ParseResult> {
  const first = parseLesson(await generate([]));
  if (first.ok) return first;
  const second = parseLesson(await generate(first.issues));
  if (second.ok) return second;
  return { ok: false, reason: first.reason, issues: [...first.issues, ...second.issues] };
}
