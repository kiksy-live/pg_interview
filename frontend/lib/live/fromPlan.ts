// ============================================================
// Knowledge-base plan -> Live Tutor lesson JSON
//
// The planner works on a 1000x600 board; the Live Tutor stage is 800x600, so
// every horizontal coordinate shrinks by 0.8. Each teaching step becomes one
// step here, and its first action is a clear, so steps never stack up.
//
// Lossy on purpose, and honest about it: a table becomes a list of written
// lines, a highlight region becomes its label, and a pill becomes a rectangle.
// Nothing is invented; text comes from the same knowledge-base record.
// ============================================================

import type { BoardAction, LessonPlan, TeachingStep } from "@/lib/tutor/types";
import type { InkName, Lesson, LessonAction } from "@/components/live/alcoholLesson";

const SX = 0.8;
const sx = (value: number) => Math.round(value * SX);
const ss = (value: number) => Math.max(10, Math.round(value * 0.85));

/** Board copy is a note, not the transcript: one or two short lines at most. */
function boardLine(text: string, maxChars = 96): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const cut = clean.slice(0, maxChars - 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > maxChars * 0.5 ? space : maxChars - 1).replace(/[.,;:]$/, "")}…`;
}

/** One spoken sentence, 20 words at most, as the schema requires. */
function narration(text: string): string {
  const words = text.trim().split(/\s+/);
  let out = words.slice(0, 20).join(" ");
  if (words.length > 20) return `${out.replace(/[.,;:]$/, "")}…`;
  if (out.length > 140) {
    const cut = out.slice(0, 138);
    const space = cut.lastIndexOf(" ");
    out = `${cut.slice(0, space > 80 ? space : 138)}…`;
  }
  return out;
}

function inkName(color?: string): InkName | undefined {
  if (!color) return undefined;
  const value = color.toLowerCase();
  if (value.includes("d62d3a") || value.includes("dc2626") || value.includes("ef4444")) return "red";
  if (value.includes("16a34a") || value.includes("15803d")) return "green";
  if (value.includes("0ea5e9") || value.includes("2447c9") || value.includes("1d4ed8")) return "blue";
  return undefined;
}

function rectPoints(x: number, y: number, w: number, h: number) {
  const left = sx(x);
  const top = y;
  return [
    { x: left, y: top },
    { x: sx(x + w), y: top },
    { x: sx(x + w), y: top + h },
    { x: left, y: top + h },
    { x: left, y: top },
  ];
}

function actionToLive(action: BoardAction): LessonAction[] {
  switch (action.type) {
    case "clear_canvas":
      return [{ type: "clear_board" }];
    case "write_heading":
      return [
        {
          type: "write_title",
          text: boardLine(action.text, 60),
          x: 40,
          y: 46,
          size: 30,
          underline: true,
        },
      ];
    case "write_text":
      return [
        {
          type: "write_text",
          text: boardLine(action.text),
          x: sx(action.x),
          y: action.y,
          size: ss(action.size ?? 20),
          // Keep a right margin, so no line stops at the board edge.
          maxWidth: 800 - sx(action.x) - 56,
          ...(inkName(action.color) ? { color: inkName(action.color) } : {}),
        },
      ];
    case "add_label":
      return [
        {
          type: "label",
          text: action.text,
          x: sx(action.x),
          y: action.y,
          size: ss(action.size ?? 16),
          ...(inkName(action.color) ? { color: inkName(action.color) } : {}),
        },
      ];
    case "draw_shape": {
      // The node label is the whole point of a teaching diagram: keep it with
      // the shape so the live board shows a labelled drawing, not empty boxes.
      const label = action.label ? boardLine(action.label, 70) : undefined;
      if (action.shape === "circle") {
        return [
          {
            type: "draw_shape",
            shape: "circle",
            x: sx(action.x + action.w / 2),
            y: action.y + action.h / 2,
            r: Math.max(6, Math.round((Math.min(action.w, action.h) / 2) * SX)),
            ...(label ? { label } : {}),
            ...(inkName(action.color) ? { color: inkName(action.color) } : {}),
          },
        ];
      }
      return [
        {
          type: "draw_shape",
          shape: "line",
          points: rectPoints(action.x, action.y, action.w, action.h),
          ...(label ? { label } : {}),
          ...(inkName(action.color) ? { color: inkName(action.color) } : {}),
        },
      ];
    }
    case "draw_arrow":
      return [
        {
          type: "draw_shape",
          shape: "arrow",
          points: [
            { x: sx(action.from.x), y: action.from.y },
            { x: sx(action.to.x), y: action.to.y },
          ],
        },
      ];
    case "draw_table": {
      // A table becomes a short ruled note list: one point per row with room
      // for two wrapped lines, never a grid squeezed onto a handwritten page.
      const header = action.headers.join(" · ").slice(0, 40);
      const rows = action.rows.slice(0, 3).map((row) => boardLine(row.join(": "), 110));
      return [
        {
          type: "label" as const,
          text: header,
          x: sx(action.x),
          y: action.y + 4,
          size: 13,
        },
        ...rows.map((line, index) => ({
          type: "write_text" as const,
          text: `- ${line}`,
          x: sx(action.x),
          y: action.y + 46 + index * 68,
          size: 18,
          maxWidth: 800 - sx(action.x) - 20,
        })),
      ];
    }
    case "highlight_region":
      return action.label
        ? [
            {
              type: "label",
              text: action.label,
              x: sx(action.x + 6),
              y: action.y + 20,
              size: 14,
            },
          ]
        : [];
    case "reveal_step":
    case "focus_region":
    case "erase_element":
      return [];
    default:
      return [];
  }
}

function stepToLive(step: TeachingStep, index: number) {
  const actions = step.actions.flatMap(actionToLive);
  return {
    id: step.id || `step-${index}`,
    concept_id: `${step.kind}-${index}`,
    concept_title: step.label,
    narration: narration(step.speech),
    // The schema needs at least one action per step; a label keeps the step.
    actions: actions.length > 0 ? actions.slice(0, 12) : [{ type: "label" as const, text: step.label, x: 40, y: 60, size: 18 }],
  };
}

export function planToLesson(plan: LessonPlan): Lesson {
  return {
    id: `${plan.topicId}-${plan.style}`,
    title: plan.topicTitle,
    subject: plan.subjectName,
    steps: plan.steps.map(stepToLive),
  };
}
