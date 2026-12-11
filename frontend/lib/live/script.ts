// ============================================================
// Lesson script — scenes, steps, actions
//
// This is the shape the lesson generator must return: a few scenes, each a
// short run of steps, each step one spoken sentence plus board actions. The
// Zod schema is the contract: nothing reaches the pen until it parses.
//
// `scriptToLesson` flattens the scenes into the step list the pen engine
// already understands, so a generated script and the knowledge-base plan share
// one render path.
// ============================================================

import { z } from "zod";
import { lessonActionSchema } from "./schema";
import type { Lesson, LessonAction } from "@/components/live/alcoholLesson";

export const STUDENT_LEVELS = ["standard", "basic"] as const;
export type StudentLevel = (typeof STUDENT_LEVELS)[number];

const id = z.string().min(1).max(40);

export const scriptActionSchema = lessonActionSchema;

export const scriptStepSchema = z.object({
  id,
  concept_id: id,
  concept_title: z.string().min(1).max(90),
  /** One spoken sentence, at most 20 words, plain enough for TTS. */
  narration: z
    .string()
    .min(1)
    .max(140)
    .refine((text) => text.trim().split(/\s+/).length <= 20, "narration must be 20 words or fewer"),
  actions: z.array(scriptActionSchema).min(1).max(12),
});

export const scriptSceneSchema = z.object({
  id,
  title: z.string().min(1).max(90),
  steps: z.array(scriptStepSchema).min(1).max(10),
});

export const lessonScriptSchema = z.object({
  id,
  title: z.string().min(1).max(120),
  subject: z.string().min(1).max(80),
  level: z.enum(STUDENT_LEVELS),
  scenes: z.array(scriptSceneSchema).min(1).max(8),
});

export type LessonScript = z.infer<typeof lessonScriptSchema>;
export type ScriptScene = z.infer<typeof scriptSceneSchema>;
export type ScriptStep = z.infer<typeof scriptStepSchema>;
export type ScriptAction = z.infer<typeof scriptActionSchema>;

export type ScriptParseResult =
  | { ok: true; script: LessonScript }
  | { ok: false; reason: string; issues: string[] };

/** Parse an unknown payload from the model. Never throws. */
export function parseScript(raw: unknown): ScriptParseResult {
  const result = lessonScriptSchema.safeParse(raw);
  if (result.success) return { ok: true, script: result.data };
  const issues = result.error.issues.map(
    (issue) => `${issue.path.join(".") || "script"}: ${issue.message}`
  );
  return {
    ok: false,
    reason: `Lesson JSON is invalid (${issues.length} problem${issues.length === 1 ? "" : "s"}).`,
    issues,
  };
}

/**
 * Board copy is a note, not the transcript. A model that ignores the prompt can
 * still send a paragraph; this keeps the page studiable and leaves the full
 * sentence in the narration.
 */
function noteText(text: string, maxChars = 96): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const cut = clean.slice(0, maxChars - 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > maxChars * 0.5 ? space : maxChars - 1).replace(/[.,;:]$/, "")}…`;
}

function noteActions(actions: LessonAction[]): LessonAction[] {
  return actions.map((action) =>
    action.type === "write_text" ? { ...action, text: noteText(action.text) } : action
  );
}

/** Flatten scenes into the step list the pen engine draws. */
export function scriptToLesson(script: LessonScript): Lesson {
  const steps = script.scenes.flatMap((scene) =>
    scene.steps.map((step) => ({
      id: `${scene.id}-${step.id}`,
      concept_id: step.concept_id,
      concept_title: step.concept_title,
      narration: step.narration,
      actions: noteActions(step.actions as LessonAction[]),
    }))
  );
  return {
    id: script.id,
    title: script.title,
    subject: `${script.subject} · ${script.level === "basic" ? "Basic" : "Standard"}`,
    steps,
  };
}

/** Only the first scene, so a lesson can start before the rest arrives. */
export function firstSceneLesson(script: LessonScript): Lesson {
  return scriptToLesson({ ...script, scenes: script.scenes.slice(0, 1) });
}

/** Concept index: concept id to its steps, for doubt and rewind. */
export function conceptIndex(
  lesson: Lesson
): Map<string, { title: string; stepIds: string[] }> {
  const index = new Map<string, { title: string; stepIds: string[] }>();
  for (const step of lesson.steps) {
    const hit = index.get(step.concept_id) ?? { title: step.concept_title, stepIds: [] };
    hit.stepIds.push(step.id);
    index.set(step.concept_id, hit);
  }
  return index;
}
