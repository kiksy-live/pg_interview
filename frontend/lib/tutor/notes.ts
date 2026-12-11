// ============================================================
// Automatic notes
//
// Notes are built from the same KB records the tutor speaks, so a note line
// always has a source. Sections are grouped in teaching order and labelled
// with the source they came from; nothing is paraphrased into new claims.
// ============================================================

import type { LessonPlan, NoteBlock, TeachingStep, TutorSession } from "./types";

const SECTION_FOR_KIND: Record<TeachingStep["kind"], string> = {
  intro: "Overview",
  concept: "Concept",
  diagram: "Mechanism",
  structure: "Important structures",
  clinical: "Clinical correlation",
  exam: "Exam focus",
  quiz: "Self-check",
  recap: "Summary",
};

export interface GeneratedNotes {
  title: string;
  blocks: NoteBlock[];
  sources: string[];
  limitations: string[];
}

export function buildNotes(plan: LessonPlan, upToStep = plan.steps.length - 1): GeneratedNotes {
  const blocks: NoteBlock[] = [];
  const sources = new Set<string>();

  for (const step of plan.steps) {
    if (step.index > upToStep) break;
    sources.add(step.source.label);
    for (const note of step.notes) {
      const heading = SECTION_FOR_KIND[step.kind] ?? note.heading;
      // Keep the source heading inside the same section instead of creating a
      // duplicate one for every stage of a diagram.
      const existing = blocks.find((b) => b.heading === heading);
      // Plain text only: notes are copied, printed and spoken back, so no
      // markdown emphasis markers belong in them.
      const lines = [note.heading === heading ? null : note.heading, ...note.lines].filter(
        (l): l is string => Boolean(l)
      );
      if (existing) existing.lines.push(...lines);
      else blocks.push({ heading, lines });
    }
  }

  return {
    title: `${plan.topicTitle} — ${plan.subjectName} (${plan.language === "te" ? "Telugu" : "English"})`,
    blocks,
    sources: [...sources],
    limitations: plan.limitations,
  };
}

/** Notes for a session are regenerated from its plan, never stored as HTML. */
export function notesMarkdown(
  session: Pick<TutorSession, "notes" | "topicTitle" | "subjectName" | "language">
): string {
  const lines: string[] = [`# ${session.notes.title}`, ""];
  for (const block of session.notes.blocks) {
    lines.push(`## ${block.heading}`);
    for (const line of block.lines) lines.push(`- ${line}`);
    lines.push("");
  }
  if (session.notes.personal.trim().length > 0) {
    lines.push("## My notes");
    lines.push(session.notes.personal.trim());
    lines.push("");
  }
  return lines.join("\n");
}

export function notesPlainText(session: TutorSession): string {
  const out: string[] = [session.notes.title, ""];
  for (const block of session.notes.blocks) {
    out.push(block.heading);
    for (const line of block.lines) out.push(`• ${line}`);
    out.push("");
  }
  if (session.notes.personal.trim()) {
    out.push("My notes", session.notes.personal.trim());
  }
  return out.join("\n");
}

/**
 * Printable HTML for "Export PDF": the browser's print dialog is the PDF
 * engine, so no PDF library is bundled for this one action.
 */
export function notesPrintableHtml(session: TutorSession): string {
  const escape = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const blocks = session.notes.blocks
    .map(
      (b) =>
        `<section><h2>${escape(b.heading)}</h2><ul>${b.lines
          .map((l) => `<li>${escape(l)}</li>`)
          .join("")}</ul></section>`
    )
    .join("");
  const personal = session.notes.personal.trim()
    ? `<section><h2>My notes</h2><p>${escape(session.notes.personal).replace(/\n/g, "<br>")}</p></section>`
    : "";
  return `<!doctype html><html lang="${session.language}"><head><meta charset="utf-8">
<title>${escape(session.notes.title)}</title>
<style>
@page { margin: 18mm; }
body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #0f172a; line-height: 1.5; }
h1 { font-size: 20px; margin: 0 0 4px; }
h2 { font-size: 14px; text-transform: uppercase; letter-spacing: .06em; color: #1d4ed8; margin: 22px 0 6px; }
li { margin: 4px 0; }
.meta { color: #64748b; font-size: 12px; margin-bottom: 18px; }
</style></head><body>
<h1>${escape(session.notes.title)}</h1>
<p class="meta">${escape(session.subjectName)} · taught ${new Date(
    session.createdAt
  ).toLocaleString()} · ${session.language === "te" ? "Telugu" : "English"}</p>
${blocks}${personal}</body></html>`;
}
