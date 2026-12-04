"use client";

// ============================================================
// SchematicDiagram — renderer for the declarative teaching diagrams in
// shared/data/kb/diagrams.ts.
//
// One SVG renderer serves every diagram: clickable nodes, animated flow along
// the arrows, stage highlighting, an "Identify" self-test and a guided tour.
// A node is interactive only when the spec gives it a `parts` entry, so the UI
// never claims that an unlabelled drawing element is a selectable structure.
// ============================================================

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, GraduationCap, Play, Square, Target, X } from "lucide-react";
import type { DiagramNode, DiagramSpec } from "@pg/shared/data/kb/diagrams";
import { cn } from "@/lib/utils";

interface SchematicDiagramProps {
  spec: DiagramSpec;
  isPlaying: boolean;
  activeStageId: string;
  selectedPartId: string | null;
  onSelectPart: (partId: string) => void;
  onSelectStage: (stageId: string) => void;
}

const DEFAULT_W = 170;
const DEFAULT_H = 62;

function nodeSize(node: DiagramNode) {
  if (node.shape === "circle") {
    const d = node.w ?? 64;
    return { w: d, h: d };
  }
  return { w: node.w ?? DEFAULT_W, h: node.h ?? DEFAULT_H };
}

function wrapLabel(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if (!line) line = word;
    else if (`${line} ${word}`.length <= maxChars) line = `${line} ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export default function SchematicDiagram({
  spec,
  isPlaying,
  activeStageId,
  selectedPartId,
  onSelectPart,
  onSelectStage,
}: SchematicDiagramProps) {
  const [mode, setMode] = useState<"explore" | "identify">("explore");
  const [tour, setTour] = useState(false);
  const [targetIndex, setTargetIndex] = useState(0);
  const [feedback, setFeedback] = useState<null | { ok: boolean; text: string }>(null);

  const partIds = useMemo(() => new Set(spec.parts.map((p) => p.id)), [spec]);
  const nodeById = useMemo(
    () => new Map(spec.nodes.map((node) => [node.id, node])),
    [spec]
  );
  const activeStage = spec.stages.find((stage) => stage.id === activeStageId);
  const highlighted = useMemo(
    () => new Set(activeStage?.highlight ?? []),
    [activeStage]
  );
  const identifyTargets = useMemo(
    () => spec.quiz.filter((item) => item.nodeId && partIds.has(item.nodeId)),
    [spec, partIds]
  );
  const identifyTarget = identifyTargets[targetIndex % Math.max(identifyTargets.length, 1)];

  // Guided tour: step through the stages while the learner watches.
  useEffect(() => {
    if (!tour) return;
    const timer = setInterval(() => {
      const index = spec.stages.findIndex((stage) => stage.id === activeStageId);
      const next = spec.stages[(index + 1) % spec.stages.length];
      if (next) onSelectStage(next.id);
    }, 7000);
    return () => clearInterval(timer);
  }, [tour, activeStageId, spec.stages, onSelectStage]);

  // A new topic must not inherit the previous topic's test state.
  useEffect(() => {
    setMode("explore");
    setTour(false);
    setTargetIndex(0);
    setFeedback(null);
  }, [spec.id]);

  const handleNodeClick = (node: DiagramNode) => {
    if (!partIds.has(node.id)) return;
    onSelectPart(node.id);
    if (mode !== "identify" || !identifyTarget?.nodeId) return;
    if (node.id === identifyTarget.nodeId) {
      setFeedback({ ok: true, text: `Correct — ${identifyTarget.answer}` });
      setTargetIndex((n) => n + 1);
    } else {
      const expected = nodeById.get(identifyTarget.nodeId);
      setFeedback({
        ok: false,
        text: `Not this one. Hint: ${expected?.sub ?? "look at the highlighted label"}.`,
      });
    }
  };

  return (
    <div className="relative w-full h-full bg-slate-950">
      <style>{`
        @keyframes diagramDash { to { stroke-dashoffset: -26; } }
        .diagram-flow { animation: diagramDash 1.15s linear infinite; }
        @media (prefers-reduced-motion: reduce) { .diagram-flow { animation: none; } }
      `}</style>

      <svg
        viewBox="0 0 1000 600"
        className="w-full h-full"
        role="img"
        aria-label={`${spec.title}. ${spec.caption}`}
      >
        <defs>
          <marker
            id={`arrow-${spec.id}`}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#64748B" />
          </marker>
          <radialGradient id={`glow-${spec.id}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Edges first so node boxes sit above them. */}
        {spec.edges.map((edge, index) => {
          const from = nodeById.get(edge.from);
          const to = nodeById.get(edge.to);
          if (!from || !to) return null;
          const fromSize = nodeSize(from);
          const toSize = nodeSize(to);
          const dx = to.x - from.x;
          const dy = to.y - from.y;
          const length = Math.hypot(dx, dy) || 1;
          const ux = dx / length;
          const uy = dy / length;
          const fromRadius = Math.min(fromSize.w, fromSize.h) / 2;
          const toRadius = Math.min(toSize.w, toSize.h) / 2;
          const x1 = from.x + ux * (fromRadius + 6);
          const y1 = from.y + uy * (fromRadius + 6);
          const x2 = to.x - ux * (toRadius + 10);
          const y2 = to.y - uy * (toRadius + 10);
          const isActiveEdge = highlighted.has(edge.from) && highlighted.has(edge.to);
          return (
            <g key={`${edge.from}-${edge.to}-${index}`}>
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isActiveEdge ? "#F59E0B" : "#475569"}
                strokeWidth={isActiveEdge ? 2.4 : 1.5}
                strokeDasharray={edge.dashed ? "5 5" : isPlaying ? "8 7" : undefined}
                className={isPlaying && !edge.dashed ? "diagram-flow" : undefined}
                markerEnd={`url(#arrow-${spec.id})`}
              />
              {edge.label && (
                <text
                  x={(x1 + x2) / 2}
                  y={(y1 + y2) / 2 - 7}
                  textAnchor="middle"
                  fontSize="11"
                  fill={isActiveEdge ? "#FCD34D" : "#94A3B8"}
                  stroke="#020617"
                  strokeWidth="4"
                  paintOrder="stroke"
                >
                  {edge.label}
                </text>
              )}
            </g>
          );
        })}

        {/* Nodes */}
        {spec.nodes.map((node) => {
          const { w, h } = nodeSize(node);
          const accent = node.color ?? "#38BDF8";
          const interactive = partIds.has(node.id);
          const selected = selectedPartId === node.id;
          const stageHit = highlighted.has(node.id);
          const hideLabel = mode === "identify" && interactive;
          const maxChars = Math.max(10, Math.floor(w / 7.4));
          const labelLines = wrapLabel(hideLabel ? "?" : node.label, maxChars);
          const startY =
            node.y -
            ((labelLines.length - 1) * 15) / 2 -
            (node.sub && !hideLabel ? 7 : 0);
          return (
            <g
              key={node.id}
              className={interactive ? "cursor-pointer" : undefined}
              onClick={() => handleNodeClick(node)}
              role={interactive ? "button" : undefined}
              aria-label={interactive ? `Select ${node.label}` : undefined}
            >
              {selected && node.shape === "circle" && (
                <circle cx={node.x} cy={node.y} r={w / 2 + 16} fill={`url(#glow-${spec.id})`} />
              )}
              {node.shape === "circle" ? (
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={w / 2}
                  fill="#0B1220"
                  fillOpacity={stageHit ? 0.95 : 0.75}
                  stroke={selected ? "#F59E0B" : accent}
                  strokeWidth={selected ? 3 : stageHit ? 2.4 : 1.4}
                  strokeDasharray={stageHit && !selected ? "6 4" : undefined}
                />
              ) : (
                <rect
                  x={node.x - w / 2}
                  y={node.y - h / 2}
                  width={w}
                  height={h}
                  rx={node.shape === "pill" ? h / 2 : 10}
                  fill="#0B1220"
                  fillOpacity={stageHit ? 0.95 : 0.75}
                  stroke={selected ? "#F59E0B" : accent}
                  strokeWidth={selected ? 3 : stageHit ? 2.4 : 1.4}
                  strokeDasharray={stageHit && !selected ? "6 4" : undefined}
                />
              )}
              {labelLines.map((line, i) => (
                <text
                  key={line + i}
                  x={node.x}
                  y={startY + i * 15}
                  textAnchor="middle"
                  fontSize={line === "?" ? "20" : "13"}
                  fontWeight="600"
                  fill={selected ? "#FDE68A" : "#E2E8F0"}
                >
                  {line}
                </text>
              ))}
              {node.sub && !hideLabel && (
                <text
                  x={node.x}
                  y={node.y + h / 2 - 12}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill={accent}
                  fillOpacity="0.9"
                >
                  {node.sub}
                </text>
              )}
            </g>
          );
        })}

        <text x={16} y={592} fontSize="10" fill="#64748B">
          {spec.caption}
        </text>
      </svg>

      {/* Mode toolbar */}
      <div className="absolute top-2 right-2 flex flex-wrap items-center gap-1">
        <button
          onClick={() => {
            setMode("explore");
            setFeedback(null);
          }}
          className={cn(
            "px-2 py-1 rounded-md text-[10px] font-semibold border backdrop-blur transition-colors",
            mode === "explore"
              ? "bg-[#1D4ED8] text-white border-[#1D4ED8]"
              : "bg-slate-950/80 text-slate-300 border-slate-700 hover:text-white"
          )}
        >
          Explore
        </button>
        <button
          onClick={() => {
            setMode("identify");
            setTargetIndex(0);
            setFeedback(null);
          }}
          disabled={identifyTargets.length === 0}
          className={cn(
            "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold border backdrop-blur transition-colors disabled:opacity-40",
            mode === "identify"
              ? "bg-amber-500 text-slate-950 border-amber-500"
              : "bg-slate-950/80 text-slate-300 border-slate-700 hover:text-white"
          )}
        >
          <Target className="w-3 h-3" />
          Identify
        </button>
        <button
          onClick={() => setTour((t) => !t)}
          className={cn(
            "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold border backdrop-blur transition-colors",
            tour
              ? "bg-emerald-600 text-white border-emerald-500"
              : "bg-slate-950/80 text-slate-300 border-slate-700 hover:text-white"
          )}
        >
          {tour ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
          {tour ? "Stop tour" : "Guided tour"}
        </button>
      </div>

      {/* Identify prompt / feedback */}
      {mode === "identify" && identifyTarget && (
        <div className="absolute left-2 right-2 bottom-2 rounded-lg border border-amber-500/40 bg-slate-950/90 px-3 py-2 backdrop-blur">
          <p className="text-[11px] font-semibold text-amber-200">
            Tap the structure: {identifyTarget.question}
          </p>
          {feedback ? (
            <p
              className={cn(
                "mt-0.5 flex items-start gap-1 text-[10.5px] leading-snug",
                feedback.ok ? "text-emerald-300" : "text-rose-300"
              )}
            >
              {feedback.ok ? (
                <Check className="w-3 h-3 mt-0.5 shrink-0" />
              ) : (
                <X className="w-3 h-3 mt-0.5 shrink-0" />
              )}
              {feedback.text}
            </p>
          ) : (
            <p className="mt-0.5 text-[10.5px] text-slate-400">
              Labels are hidden; {identifyTargets.length} structures in this set.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** Learning objectives for the diagram, shown under the viewport. */
export function DiagramObjectives({ spec }: { spec: DiagramSpec }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="rounded-xl border border-border bg-card p-3.5">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-2 text-left"
      >
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <GraduationCap className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-blue-300" />
          Learning objectives
        </span>
        <ChevronDown
          className={cn("w-3.5 h-3.5 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </button>
      {open && (
        <ul className="mt-2 space-y-1">
          {spec.objectives.map((objective) => (
            <li
              key={objective}
              className="flex items-start gap-1.5 text-[11.5px] leading-relaxed text-foreground/80"
            >
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#1D4ED8] dark:bg-blue-400" />
              {objective}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Self-assessment: question, reveal, and the model answer. */
export function DiagramQuiz({ spec }: { spec: DiagramSpec }) {
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  return (
    <div className="rounded-xl border border-border bg-card p-3.5 space-y-2">
      <p className="text-xs font-semibold text-foreground">
        Self-assessment ({spec.quiz.length})
      </p>
      {spec.quiz.map((item, index) => {
        const isOpen = revealed.has(index);
        return (
          <div key={item.question} className="rounded-lg border border-border bg-muted/20 p-2.5">
            <p className="text-[11.5px] font-medium text-foreground/90">{item.question}</p>
            {isOpen ? (
              <p className="mt-1 text-[11.5px] leading-relaxed text-emerald-700 dark:text-emerald-300">
                {item.answer}
              </p>
            ) : (
              <button
                onClick={() =>
                  setRevealed((current) => {
                    const next = new Set(current);
                    next.add(index);
                    return next;
                  })
                }
                className="mt-1 text-[10.5px] font-semibold text-[#1D4ED8] hover:underline dark:text-blue-300"
              >
                Show answer
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
