// ============================================================
// Lesson planner — turns one KB topic into a spoken+board lesson
//
// Source hierarchy (no content is generated here):
//   1. the topic's DIAGRAMS entry: stages, parts, quiz, caption
//   2. the topic's threeDConfig: summary, stages, partNotes
//   3. verified PYQ rows only (provenance checked, never an unverified row)
//
// The planner writes only connective sentences ("Let's begin", "Next stage"),
// layout coordinates and the board instructions that match each sentence.
// ============================================================

import { SUBJECTS, type Subject, type Topic } from "@pg/shared/data/kb/subjects";
import { DIAGRAMS, type DiagramNode, type DiagramSpec } from "@pg/shared/data/kb/diagrams";
import { PYQ_BANK } from "@pg/shared/data/kb/pyqs";
import { isVerifiedPyq } from "@pg/shared/data/kb/pyqProvenance";
import type {
  BoardAction,
  LessonPlan,
  NoteBlock,
  TeachingStep,
  TeachingStyle,
  TutorLanguage,
  TutorSource,
} from "./types";

export const VIEWBOX = { width: 1000, height: 600 } as const;

/** Diagram nodes are authored for a 1000x600 canvas. The lesson keeps their
 *  horizontal extent (so labels keep their width) and fits the vertical extent
 *  between the title and the caption, centred like a sketch on a handout. */
const DIAGRAM_VIEW = { sx: 0.96, sy: 0.84, offsetX: 18, offsetY: 52 } as const;
type DiagramView = { sx: number; sy: number; offsetX: number; offsetY: number };

/** Centre the nodes of one stage in the drawing area, so a two-box stage reads
 *  as one clean sketch instead of one corner of a larger diagram. */
function viewForNodes(nodes: DiagramNode[]): DiagramView {
  if (nodes.length === 0) return DIAGRAM_VIEW;
  const left = 60;
  const right = 940;
  const top = 140;
  const bottom = 552;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const node of nodes) {
    const w = node.shape === "circle" ? 64 : node.w ?? 170;
    const h = node.shape === "circle" ? 64 : node.h ?? 62;
    minX = Math.min(minX, node.x - w / 2);
    maxX = Math.max(maxX, node.x + w / 2);
    minY = Math.min(minY, node.y - h / 2);
    maxY = Math.max(maxY, node.y + h / 2);
  }
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  const sx = Math.min(1, (right - left) / width);
  const sy = Math.min(1, (bottom - top) / height);
  return {
    sx,
    sy,
    offsetX: left + (right - left - width * sx) / 2 - minX * sx,
    offsetY: top + (bottom - top - height * sy) / 2 - minY * sy,
  };
}

/** "1 · Atherogenesis" reads as a board label, not a numbered bullet. */
function cleanLabel(label: string): string {
  return label.replace(/^\s*\d+\s*[·→\-–—]\s*/, "").trim();
}

/** A short line for the board; the full text stays in the notes. */
function shortLine(text: string, maxChars: number): string {
  return firstSentence(text, maxChars).replace(/\s+/g, " ").trim();
}

const MAX_STAGES = 4;
const MAX_PARTS = 3;

export interface TopicHit {
  subject: Subject;
  topic: Topic;
}

export function findTopic(topicId: string): TopicHit | null {
  for (const subject of SUBJECTS) {
    const topic = subject.topics.find((t) => t.id === topicId);
    if (topic) return { subject, topic };
  }
  return null;
}

export function diagramFor(topic: Topic): DiagramSpec | undefined {
  const id = topic.threeDConfig?.diagramId;
  return id ? DIAGRAMS[id] : undefined;
}

/** Deterministic, overlap-free text wrapping (character based, no measuring). */
export function wrapText(text: string, maxChars: number, maxLines = 14): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line.length === 0 ? word : `${line} ${word}`;
    if (candidate.length <= maxChars) {
      line = candidate;
    } else {
      if (line.length > 0) lines.push(line);
      line = word.length > maxChars ? `${word.slice(0, maxChars - 1)}…` : word;
    }
    if (lines.length === maxLines) break;
  }
  if (lines.length < maxLines && line.length > 0) lines.push(line);
  return lines;
}

/** Cut on a word boundary, so the board never ends a note mid-word. */
function clip(text: string, maxChars: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= maxChars) return clean;
  const cut = clean.slice(0, maxChars - 1);
  const space = cut.lastIndexOf(" ");
  const end = space > maxChars * 0.55 ? space : maxChars - 1;
  return `${cut.slice(0, end).replace(/[.,;:]$/, "")}…`;
}

function firstSentence(text: string, maxChars = 180): string {
  const sentence = text.split(/(?<=[.!?])\s/)[0] ?? text;
  return clip(sentence, maxChars);
}

// ── Board helpers ──────────────────────────────────────────

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function nodeBox(node: DiagramNode, view: DiagramView = DIAGRAM_VIEW): Box {
  const w = node.shape === "circle" ? 64 : node.w ?? 170;
  const h = node.shape === "circle" ? 64 : node.h ?? 62;
  return {
    x: node.x * view.sx + view.offsetX - (w * view.sx) / 2,
    y: node.y * view.sy + view.offsetY - (h * view.sy) / 2,
    w: w * view.sx,
    h: h * view.sy,
  };
}

function shapeAction(node: DiagramNode, view: DiagramView = DIAGRAM_VIEW): BoardAction {
  const box = nodeBox(node, view);
  return {
    type: "draw_shape",
    elementId: `n-${node.id}`,
    shape: node.shape === "circle" ? "circle" : node.shape ?? "box",
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    label: node.label,
    color: node.color,
  };
}

/** Arrow between two box edges, so the line never crosses a label. */
function arrowAction(
  from: DiagramNode,
  to: DiagramNode,
  label?: string,
  dashed?: boolean,
  view: DiagramView = DIAGRAM_VIEW
): BoardAction {
  const a = nodeBox(from, view);
  const b = nodeBox(to, view);
  const ac = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
  const bc = { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  const dx = bc.x - ac.x;
  const dy = bc.y - ac.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const ux = dx / len;
  const uy = dy / len;
  // Distance from the centre to the box edge along the arrow's own direction,
  // so a horizontal arrow leaves the side of a wide box, not its middle.
  const extent = (box: Box) => Math.abs(ux) * (box.w / 2) + Math.abs(uy) * (box.h / 2);
  const startGap = extent(a) + 6;
  const endGap = extent(b) + 10;
  return {
    type: "draw_arrow",
    from: { x: ac.x + ux * startGap, y: ac.y + uy * startGap },
    to: { x: bc.x - ux * endGap, y: bc.y - uy * endGap },
    ...(label ? { label } : {}),
    ...(dashed ? { dashed } : {}),
  };
}

/** A small uppercase section label, like a heading in a student's notes. */
function sectionLabel(text: string, y: number): BoardAction {
  return { type: "add_label", text: text.toUpperCase(), x: 44, y, size: 15 };
}

function heading(text: string): BoardAction {
  return { type: "write_heading", text, x: 44, y: 58 };
}

/** Three big stops across the page: the whole lesson at a glance. */
function stageOverview(spec: DiagramSpec): BoardAction[] {
  const stages = spec.stages.slice(0, 3);
  const w = 230;
  const h = 96;
  const gap = 44;
  const total = stages.length * w + Math.max(0, stages.length - 1) * gap;
  const left = (VIEWBOX.width - total) / 2;
  const top = 238;
  const colors = ["#FBBF24", "#F87171", "#34D399"];
  const actions: BoardAction[] = [];
  stages.forEach((stage, i) => {
    const x = left + i * (w + gap);
    actions.push({
      type: "draw_shape",
      elementId: `overview-${stage.id}`,
      shape: "box",
      x,
      y: top,
      w,
      h,
      label: cleanLabel(stage.label),
      color: colors[i % colors.length],
    });
    if (i > 0) {
      actions.push({
        type: "draw_arrow",
        from: { x: x - gap + 6, y: top + h / 2 },
        to: { x: x - 10, y: top + h / 2 },
      });
    }
  });
  return actions;
}

// ── Step builders ──────────────────────────────────────────

function sourceFor(
  subjectId: string,
  topicId: string,
  label: string,
  registry: TutorSource["registry"],
  diagramId?: string
): TutorSource {
  return { label, registry, topicId, ...(diagramId ? { diagramId } : {}) };
}

function introStep(hit: TopicHit, spec: DiagramSpec | undefined, index: number): TeachingStep {
  const { subject, topic } = hit;
  const config = topic.threeDConfig;
  const summary = spec?.summary ?? config?.summary ?? "";
  const actions: BoardAction[] = [
    { type: "clear_canvas" },
    heading(topic.title),
    {
      type: "write_text",
      text: `${subject.name}${topic.highYield ? " · high-yield" : ""}`,
      x: 44,
      y: 94,
      size: 18,
    },
  ];

  if (spec) {
    // Opening page: three big stops and one flow line, exactly like the sketch
    // at the top of a page of handwritten notes. The spoken introduction
    // explains it; the board never repeats the explanation as a paragraph.
    actions.push(...stageOverview(spec));
    const flow = shortLine(spec.subtitle, 110).replace(/\s*·\s*/g, " → ");
    actions.push({
      type: "write_text",
      text: flow,
      x: 44,
      y: 470,
      size: 22,
    });
  } else {
    // No registry diagram: a short outline in place of a dense summary block.
    const outline = (config?.stages ?? [])
      .slice(0, 3)
      .map((stage) => cleanLabel(stage.label))
      .filter(Boolean);
    actions.push(sectionLabel("We will cover", 150));
    actions.push(
      ...(outline.length > 0 ? outline : [shortLine(summary, 52)]).slice(0, 3).map((line, i) => ({
        type: "write_text" as const,
        text: `- ${shortLine(line, 58)}`,
        x: 44,
        y: 196 + i * 50,
        size: 24,
      }))
    );
  }

  const intro = spec
    ? `Today's topic is ${spec.title}. ${firstSentence(spec.subtitle, 120)} Look at the three stages on the board.`
    : `Today's topic is ${topic.title} in ${subject.name}. ${firstSentence(summary, 220)}`;

  return {
    id: "step-intro",
    index,
    label: "Introduction",
    speech: intro,
    actions,
    notes: [
      {
        heading: "Definition & scope",
        lines: [firstSentence(summary, 400)],
      },
    ],
    source: sourceFor(
      subject.id,
      topic.id,
      spec ? `${spec.title} · overview` : `${topic.title} · topic summary`,
      spec ? "diagram" : "topic",
      spec?.id
    ),
    kind: "intro",
  };
}

function diagramStageSteps(
  hit: TopicHit,
  spec: DiagramSpec,
  style: TeachingStyle,
  startIndex: number
): TeachingStep[] {
  const stages = spec.stages.slice(0, style === "beginner" ? 3 : MAX_STAGES);
  const nodeById = new Map(spec.nodes.map((n) => [n.id, n]));

  return stages.map((stage, i) => {
    // Each page keeps the structures already taught and adds the ones this
    // stage introduces, so the sketch builds up as a pathway. The revealed
    // set is centred and fitted to the page instead of sitting in a corner.
    const visible = new Set<string>();
    for (let j = 0; j <= i; j += 1) {
      for (const id of spec.stages[j].highlight ?? []) visible.add(id);
    }
    const revealed = [...visible]
      .map((id) => nodeById.get(id))
      .filter((n): n is DiagramNode => Boolean(n));
    const view = viewForNodes(revealed);

    const actions: BoardAction[] = [
      { type: "clear_canvas" },
      heading(cleanLabel(stage.label)),
      ...revealed.map((node) => shapeAction(node, view)),
      ...spec.edges
        .filter((e) => visible.has(e.from) && visible.has(e.to))
        .map((e) => {
          const from = nodeById.get(e.from);
          const to = nodeById.get(e.to);
          return from && to ? arrowAction(from, to, e.label, e.dashed, view) : null;
        })
        .filter((a): a is BoardAction => a !== null),
      // The sketch and its labels carry the board. The stage description is
      // spoken and kept in the note panel, never written out as a paragraph.
      {
        type: "reveal_step",
        elementIds: revealed.map((n) => `n-${n.id}`),
        label: stage.label,
      },
    ];

    const speech =
      style === "revision"
        ? firstSentence(stage.description, 200)
        : `${cleanLabel(stage.label)}. ${stage.description}`;

    const highlightedNames = (stage.highlight ?? [])
      .map((id) => nodeById.get(id)?.label)
      .filter((l): l is string => Boolean(l));

    return {
      id: `step-stage-${stage.id}`,
      index: startIndex + i,
      label: stage.label,
      speech,
      actions,
      notes: [
        {
          heading: stage.label,
          lines: [
            stage.description,
            ...(highlightedNames.length > 0 ? [`Structures in view: ${highlightedNames.join(", ")}.`] : []),
          ],
        },
      ],
      source: sourceFor(hit.subject.id, hit.topic.id, `${spec.title} · stage ${i + 1}`, "diagram", spec.id),
      kind: "diagram" as const,
    };
  });
}

function configStageSteps(hit: TopicHit, startIndex: number): TeachingStep[] {
  const config = hit.topic.threeDConfig;
  const stages = config?.stages?.slice(0, MAX_STAGES) ?? [];
  return stages.map((stage, i) => {
    const lines = wrapText(shortLine(stage.description, 150), 56, 3);
    const actions: BoardAction[] = [
      { type: "clear_canvas" },
      heading(cleanLabel(stage.label)),
      sectionLabel("Key points", 150),
      ...lines.map((line, j) => ({
        type: "write_text" as const,
        text: `- ${line}`,
        x: 44,
        y: 196 + j * 42,
        size: 24,
      })),
      ...(config?.assetAttribution
        ? [{ type: "write_text" as const, text: config.assetAttribution, x: 44, y: 566, size: 14 }]
        : []),
    ];
    return {
      id: `step-stage-${stage.id}`,
      index: startIndex + i,
      label: stage.label,
      speech: `${cleanLabel(stage.label)}. ${stage.description}`,
      actions,
      notes: [{ heading: stage.label, lines: [stage.description] }],
      source: sourceFor(hit.subject.id, hit.topic.id, `${hit.topic.title} · stage ${i + 1}`, "topic"),
      kind: "concept" as const,
    };
  });
}

interface PartLike {
  name: string;
  note: string;
  clinical?: string;
  exam?: string;
  highYieldTip?: string;
}

function partSteps(
  hit: TopicHit,
  spec: DiagramSpec | undefined,
  parts: PartLike[],
  startIndex: number
): TeachingStep[] {
  const selected = parts.slice(0, MAX_PARTS);
  return selected.map((part, i) => {
    const lines = wrapText(shortLine(part.note, 150), 58, 3);
    const actions: BoardAction[] = [
      { type: "clear_canvas" },
      heading(part.name),
      ...lines.map((line, j) => ({
        type: "write_text" as const,
        text: line,
        x: 44,
        y: 150 + j * 36,
        size: 23,
      })),
    ];
    if (part.clinical) {
      actions.push(sectionLabel("Clinical", 290));
      actions.push(
        ...wrapText(shortLine(part.clinical, 145), 66, 2).map((line, j) => ({
          type: "write_text" as const,
          text: line,
          x: 44,
          y: 320 + j * 27,
          size: 18,
          color: "#1D4ED8",
        }))
      );
    }
    if (part.highYieldTip) {
      actions.push(sectionLabel("High yield", 410));
      actions.push(
        ...wrapText(shortLine(part.highYieldTip, 145), 66, 2).map((line, j) => ({
          type: "write_text" as const,
          text: line,
          x: 44,
          y: 440 + j * 27,
          size: 18,
          color: "#B91C1C",
        }))
      );
    }
    return {
      id: `step-part-${i}`,
      index: startIndex + i,
      label: part.name,
      speech: `${part.name}. ${part.note}${part.clinical ? ` Clinically, ${part.clinical}` : ""}`,
      actions,
      notes: [
        {
          heading: part.name,
          lines: [part.note, ...(part.clinical ? [`Clinical: ${part.clinical}`] : [])],
        },
      ],
      source: sourceFor(
        hit.subject.id,
        hit.topic.id,
        `${spec ? spec.title : hit.topic.title} · ${part.name}`,
        spec ? "diagram" : "topic",
        spec?.id
      ),
      kind: "structure" as const,
    };
  });
}

function examStep(
  hit: TopicHit,
  spec: DiagramSpec | undefined,
  parts: PartLike[],
  startIndex: number
): TeachingStep | null {
  const rows: string[][] = [];
  const addRow = (label: string, value?: string) => {
    const left = label.trim().slice(0, 60);
    const right = (value ?? "").trim();
    // The board validator rejects empty cells, and an empty recorded point is
    // not a teaching point: skip it rather than draw a blank row.
    if (!left || !right) return;
    rows.push([left, clip(right, 92)]);
  };
  for (const part of parts) {
    addRow(part.name, part.highYieldTip);
    addRow(part.name, part.exam);
  }
  for (const part of spec?.parts.slice(0, MAX_PARTS) ?? []) {
    if (rows.length < 6) addRow(part.name, part.highYield);
  }

  const verified = PYQ_BANK.filter((q) => q.topicId === hit.topic.id && isVerifiedPyq(q));
  if (verified.length > 0) {
    for (const q of verified.slice(0, 3)) {
      addRow(`${q.exam} ${q.year}`, q.question.length > 120 ? `${q.question.slice(0, 119)}…` : q.question);
    }
  }
  if (rows.length === 0) return null;

  const actions: BoardAction[] = [
    { type: "clear_canvas" },
    heading("Exam focus"),
    {
      type: "draw_table",
      x: 44,
      y: 110,
      headers: ["Structure / source", "High-yield point"],
      // Five rows keep the whole table on the page even when cells wrap.
      rows: rows.slice(0, 5),
    },
  ];

  return {
    id: "step-exam",
    index: startIndex,
    label: "Exam focus",
    speech:
      verified.length > 0
        ? "These are the exam points recorded for this topic, including verified past-year questions."
        : "These are the exam points recorded in the knowledge base for this topic. There is no verified sourced past-year question for this topic in the bank yet.",
    actions,
    notes: [
      {
        heading: "NEET-PG / INI-CET focus",
        lines: [
          ...rows.slice(0, 7).map(([a, b]) => `${a}: ${b}`),
          ...(verified.length === 0
            ? ["No verified sourced PYQ is recorded for this topic in the bank."]
            : []),
        ],
      },
    ],
    source: sourceFor(hit.subject.id, hit.topic.id, `${hit.topic.title} · exam points`, "topic", spec?.id),
    kind: "exam",
  };
}

function recapStep(hit: TopicHit, steps: TeachingStep[], index: number): TeachingStep {
  const labels = steps.map((s) => s.label);
  const actions: BoardAction[] = [
    { type: "clear_canvas" },
    heading("Summary"),
    // A short ruled list reads like revision notes; the full labels stay in the
    // note panel, never as a table that can run off the page.
    ...labels.slice(0, 6).map((label, i) => ({
      type: "write_text" as const,
      text: `- ${shortLine(cleanLabel(label), 58)}`,
      x: 44,
      y: 150 + i * 46,
      size: 23,
    })),
    {
      type: "write_text",
      text: "Ask a question any time — say “ask me a question” for a self-check.",
      x: 44,
      y: 470,
      size: 16,
    },
  ];
  return {
    id: "step-recap",
    index,
    label: "Summary",
    speech: `That covers ${hit.topic.title}. ${labels.length} parts: ${labels.join(", ")}. Ask me anything, or say next step.`,
    actions,
    notes: [{ heading: "Summary", lines: labels }],
    source: sourceFor(hit.subject.id, hit.topic.id, `${hit.topic.title} · summary`, "topic"),
    kind: "recap",
  };
}

// ── Public API ─────────────────────────────────────────────

export interface BuildPlanInput {
  sessionId: string;
  topicId: string;
  language: TutorLanguage;
  style: TeachingStyle;
}

export function buildLessonPlan(input: BuildPlanInput): LessonPlan | null {
  const hit = findTopic(input.topicId);
  if (!hit) return null;

  const { topic } = hit;
  const spec = diagramFor(topic);
  const config = topic.threeDConfig;
  const partNotes = config?.partNotes ?? [];
  const limitations: string[] = [];

  if (!spec && partNotes.length === 0 && (config?.stages?.length ?? 0) === 0) {
    limitations.push(
      "This topic has no stage, structure or diagram content in the knowledge base, so the lesson can only cover its summary. Nothing is invented to fill the gap."
    );
  }
  if (spec) {
    limitations.push(
      `Board drawing: ${spec.caption} It is a labelled teaching diagram, not a 3D model.`
    );
  }
  if (config?.heartDataset || config?.anatomyKeys?.length) {
    limitations.push(
      "This topic also has a source-licensed 3D view in the Study workspace; the tutor board stays 2D by design."
    );
  }
  if (PYQ_BANK.filter((q) => q.topicId === topic.id && isVerifiedPyq(q)).length === 0) {
    limitations.push(
      "No verified, sourced PYQ is recorded for this topic; the tutor will not present any question as a past-year question."
    );
  }

  const steps: TeachingStep[] = [];
  steps.push(introStep(hit, spec, steps.length));

  if (input.style === "qa") {
    steps.push(recapStep(hit, [steps[0]], steps.length));
    return {
      ...planEnvelope(input, hit, spec),
      steps: steps.map((s, i) => ({ ...s, index: i })),
      limitations,
    };
  }

  if (spec) {
    steps.push(...diagramStageSteps(hit, spec, input.style, steps.length));
  } else {
    steps.push(...configStageSteps(hit, steps.length));
  }

  const parts: PartLike[] = spec
    ? spec.parts.map((p) => ({
        name: p.name,
        note: p.role,
        clinical: p.clinical,
        exam: p.exam,
        highYieldTip: p.highYield,
      }))
    : partNotes.map((p) => ({
        name: p.name,
        note: p.note,
        clinical: p.clinical,
        exam: p.exam,
        highYieldTip: p.highYieldTip,
      }));

  if (input.style !== "beginner") {
    steps.push(...partSteps(hit, spec, parts, steps.length));
  }

  const exam = examStep(hit, spec, parts, steps.length);
  if (exam && (input.style === "pg" || input.style === "clinical" || input.style === "concept")) {
    steps.push(exam);
  } else if (exam) {
    steps.push(exam);
  }

  steps.push(recapStep(hit, steps, steps.length));

  return {
    ...planEnvelope(input, hit, spec),
    steps: steps.map((s, i) => ({ ...s, index: i })),
    limitations,
  };
}

function planEnvelope(
  input: BuildPlanInput,
  hit: TopicHit,
  spec: DiagramSpec | undefined
): Omit<LessonPlan, "steps" | "limitations"> {
  return {
    sessionId: input.sessionId,
    subjectId: hit.subject.id,
    subjectName: hit.subject.name,
    topicId: hit.topic.id,
    topicTitle: hit.topic.title,
    highYield: hit.topic.highYield,
    language: input.language,
    style: input.style,
    ...(spec ? { diagramId: spec.id, diagramCaption: spec.caption } : {}),
    assetNote: hit.topic.threeDConfig?.assetAttribution,
  };
}

export interface TutorQuizItem {
  question: string;
  answer: string;
}

/** Self-check questions come from the diagram registry; never generated. */
export function quizItemsFor(topicId: string): TutorQuizItem[] {
  const hit = findTopic(topicId);
  const spec = hit ? diagramFor(hit.topic) : undefined;
  return spec?.quiz ?? [];
}

/** One question, chosen by how many the student has already answered. */
export function nextQuizItem(topicId: string, answeredCount: number): TutorQuizItem | null {
  const items = quizItemsFor(topicId);
  if (items.length === 0) return null;
  return items[answeredCount % items.length];
}

/** A quiz is not a teaching step: it is spoken, then shown on the board. */
export function quizActions(item: TutorQuizItem): BoardAction[] {
  return [
    { type: "clear_canvas" },
    heading("Self-check"),
    ...wrapText(item.question, 48, 5).map((line, i) => ({
      type: "write_text" as const,
      text: line,
      x: 44,
      y: 140 + i * 34,
      size: 26,
    })),
    {
      type: "write_text",
      text: "Say your answer, or say “show the answer”.",
      x: 44,
      y: 520,
      size: 18,
    },
  ];
}

export function quizAnswerActions(item: TutorQuizItem): BoardAction[] {
  return [
    {
      type: "draw_shape",
      elementId: "quiz-answer",
      shape: "box",
      x: 44,
      y: 360,
      w: 912,
      h: 120,
      color: "#16A34A",
    },
    ...wrapText(item.answer, 72, 3).map((line, i) => ({
      type: "write_text" as const,
      text: line,
      x: 60,
      y: 402 + i * 26,
      size: 20,
    })),
  ];
}

export function noteBlocksToDoc(plan: LessonPlan): NoteBlock[] {
  const merged: NoteBlock[] = [];
  for (const step of plan.steps) {
    for (const block of step.notes) {
      merged.push({ heading: block.heading, lines: [...block.lines] });
    }
  }
  return merged;
}
