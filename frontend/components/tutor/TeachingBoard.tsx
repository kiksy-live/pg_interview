"use client";

// ============================================================
// Teaching whiteboard
//
// Renders the validated event stream as SVG in a fixed 1000x600 viewBox.
// Only structured actions are drawn — never free-form AI output — so labels
// cannot overlap by accident and every element keeps its source step.
// ============================================================

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, FileImage, FileText, Maximize2, Minus, Plus, RotateCcw, Undo2 } from "lucide-react";
import { measureTextWidth } from "@/lib/handwriting";
import type { WhiteboardEvent } from "@/lib/tutor/types";
import { PenText } from "./PenText";
import { cn } from "@/lib/utils";

const W = 1000;
const H = 600;

function wrapLabel(label: string, perLine: number, maxLines: number): string[] {
  const words = label.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= perLine) line = candidate;
    else {
      if (line) lines.push(line);
      line = word;
    }
    if (lines.length === maxLines) break;
  }
  if (lines.length < maxLines && line) lines.push(line);
  return lines;
}

interface Props {
  events: WhiteboardEvent[];
  /** Elements revealed by the current step, for the highlight ring. */
  activeStepId?: string;
  className?: string;
  /** Show the finished board at once, for history replay. */
  instant?: boolean;
  /** Estimated speech time for this step; its written blocks share it. */
  stepDurationMs?: number;
  /** Freeze the pen while the lesson is paused. */
  paused?: boolean;
  /** Slot for overlays shown on the canvas, such as the live captions. */
  children?: React.ReactNode;
}

export default function TeachingBoard({
  events,
  activeStepId,
  className,
  instant = false,
  stepDurationMs,
  paused = false,
  children,
}: Props) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [visibleCount, setVisibleCount] = useState(0);
  const [animate, setAnimate] = useState(!instant);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<{ x: number; y: number } | null>(null);

  // The board shows ONE teaching step at a time. A clear_canvas event starts a
  // new scene, so a finished step's diagram can never sit under the next one.
  const sceneStart = useMemo(() => {
    for (let i = events.length - 1; i >= 0; i -= 1) {
      if (events[i].type === "clear_canvas") return i;
    }
    return 0;
  }, [events]);
  const scene = useMemo(() => events.slice(sceneStart), [events, sceneStart]);

  // Progressive reveal inside the current scene: elements arrive while the
  // tutor speaks the sentence they belong to.
  useEffect(() => {
    setVisibleCount(0);
    setAnimate(!instant);
  }, [sceneStart, instant]);

  useEffect(() => {
    if (!animate) {
      setVisibleCount(scene.length);
      return;
    }
    if (visibleCount >= scene.length) return;
    const timer = setTimeout(() => setVisibleCount((n) => Math.min(scene.length, n + 1)), 55);
    return () => clearTimeout(timer);
  }, [scene.length, visibleCount, animate]);

  const shown = useMemo(() => scene.slice(0, Math.max(visibleCount, 0)), [scene, visibleCount]);

  // Every written block of the step shares its speaking time, so the last line
  // lands as the sentence ends instead of running past it.
  const penBlocks = useMemo(
    () =>
      scene.filter(
        (e) => e.type === "write_heading" || e.type === "write_text" || e.type === "add_label"
      ).length,
    [scene]
  );
  const penBudget = stepDurationMs && penBlocks > 0 ? stepDurationMs / penBlocks : undefined;

  // Erased ids hide every element drawn with that id.
  const erased = useMemo(() => {
    const ids = new Set<string>();
    for (const e of shown) {
      if (e.type === "erase_element") ids.add(e.elementId);
      if (e.type === "clear_canvas") ids.clear();
    }
    return ids;
  }, [shown]);

  const focus = useMemo(() => {
    for (let i = shown.length - 1; i >= 0; i -= 1) {
      const e = shown[i];
      if (e.type === "focus_region") return e;
    }
    return null;
  }, [shown]);

  const clear = useCallback(() => {
    setAnimate(false);
    setVisibleCount(0);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  /** Undo inside the current scene only. */
  const undoScene = useCallback(() => {
    setAnimate(false);
    setVisibleCount((n) => Math.max(0, n - 1));
  }, []);

  const exportSvg = useCallback(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(W));
    clone.setAttribute("height", String(H));
    const blob = new Blob([clone.outerHTML], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tutor-whiteboard-${Date.now()}.svg`;
    link.click();
    URL.revokeObjectURL(url);
  }, []);

  /** Render the board to a PNG. Text gets an inline font so it survives. */
  const boardPng = useCallback(async (scale = 2): Promise<string | null> => {
    const svg = svgRef.current;
    if (!svg) return null;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(W));
    clone.setAttribute("height", String(H));
    clone.querySelectorAll("text").forEach((node) => {
      node.setAttribute("font-family", "ui-sans-serif, system-ui, Segoe UI, Roboto, sans-serif");
    });
    const source = new XMLSerializer().serializeToString(clone);
    const image = new Image();
    try {
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("board image failed"));
        image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(source)}`;
      });
    } catch {
      return null;
    }
    const canvas = document.createElement("canvas");
    canvas.width = W * scale;
    canvas.height = H * scale;
    const context = canvas.getContext("2d");
    if (!context) return null;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  }, []);

  const exportPng = useCallback(async () => {
    const data = await boardPng();
    if (!data) return;
    const link = document.createElement("a");
    link.href = data;
    link.download = `tutor-board-${Date.now()}.png`;
    link.click();
  }, [boardPng]);

  /** PDF goes through the browser's print dialog, so no PDF library is needed. */
  const exportPdf = useCallback(async () => {
    const data = await boardPng();
    if (!data) return;
    const win = window.open("", "_blank", "noopener,noreferrer");
    if (!win) return;
    win.document.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>Teaching whiteboard</title>` +
        `<style>@page{size:landscape;margin:10mm}body{margin:0;font-family:system-ui,sans-serif}` +
        `img{width:100%;display:block}</style></head><body><img src="${data}" alt="Teaching whiteboard">` +
        `<script>window.onload=function(){setTimeout(function(){window.print()},200)}<\/script></body></html>`
    );
    win.document.close();
  }, [boardPng]);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (zoom <= 1) return;
    dragging.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };
  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging.current) return;
    setPan({ x: e.clientX - dragging.current.x, y: e.clientY - dragging.current.y });
  };
  const onPointerUp = () => {
    dragging.current = null;
  };

  return (
    <div className={cn("relative flex-1 min-h-0 flex flex-col bg-white dark:bg-zinc-950", className)}>
      <div className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-lg border border-border bg-background/90 backdrop-blur p-1 shadow-sm">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.2).toFixed(2))))}
          className="p-1.5 rounded hover:bg-muted text-muted-foreground"
          aria-label="Zoom in"
          title="Zoom in"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(1, Number((z - 0.2).toFixed(2))))}
          className="p-1.5 rounded hover:bg-muted text-muted-foreground"
          aria-label="Zoom out"
          title="Zoom out"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            setPan({ x: 0, y: 0 });
          }}
          className="p-1.5 rounded hover:bg-muted text-muted-foreground"
          aria-label="Reset view"
          title="Reset view"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
        <span className="w-px h-4 bg-border" />
        <button
          type="button"
          onClick={undoScene}
          className="p-1.5 rounded hover:bg-muted text-muted-foreground"
          aria-label="Undo last board action"
          title="Undo"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={clear}
          className="p-1.5 rounded hover:bg-muted text-muted-foreground"
          aria-label="Clear whiteboard"
          title="Clear"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={exportSvg}
          className="p-1.5 rounded hover:bg-muted text-muted-foreground"
          aria-label="Export whiteboard as SVG"
          title="Export SVG"
        >
          <Download className="w-3.5 h-3.5" />
        </button>
        <span className="w-px h-4 bg-border" />
        <button
          type="button"
          onClick={() => void exportPng()}
          className="p-1.5 rounded hover:bg-muted text-muted-foreground"
          aria-label="Save board as PNG"
          title="Save as PNG"
        >
          <FileImage className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => void exportPdf()}
          className="p-1.5 rounded hover:bg-muted text-muted-foreground"
          aria-label="Save board as PDF"
          title="Save as PDF"
        >
          <FileText className="w-3.5 h-3.5" />
        </button>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Teaching whiteboard"
        shapeRendering="geometricPrecision"
        className={cn(
          "w-full h-full select-none touch-none",
          zoom > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-default"
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <defs>
          <pattern id="board-paper" width="1000" height="32" patternUnits="userSpaceOnUse">
            <line x1="0" y1="31" x2="1000" y2="31" stroke="#94A3B8" strokeOpacity="0.045" strokeWidth="1" />
          </pattern>
          <marker id="arrowhead" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto">
            <path d="M0,0 L10,4 L0,8 z" fill="#475569" />
          </marker>
        </defs>
        {/* Warm notebook paper, with only the faintest ruled lines. */}
        <rect width={W} height={H} fill="#FFFDF7" className="dark:fill-zinc-950" />
        <rect width={W} height={H} fill="url(#board-paper)" className="dark:opacity-20" />
        <line x1="30" y1="0" x2="30" y2={H} stroke="#F3B4B4" strokeOpacity="0.55" strokeWidth="1" />
        <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
          {focus && zoom === 1 ? (
            <rect
              x={focus.x}
              y={focus.y}
              width={focus.w}
              height={focus.h}
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="2"
              strokeDasharray="8 6"
              opacity="0.6"
            />
          ) : null}
          {shown.map((event) => (
            <BoardElement
              key={event.eventId}
              event={event}
              erased={erased}
              dimmed={Boolean(activeStepId && event.stepId !== activeStepId)}
              instant={instant}
              durationMs={penBudget}
              paused={paused}
            />
          ))}
        </g>
      </svg>

      {children}
    </div>
  );
}

/** Text placed on the board with the pen, at a given baseline. */
function Written({
  text,
  x,
  y,
  size,
  color,
  maxWidth,
  opacity,
  style,
  instant,
  durationMs,
  paused,
}: {
  text: string;
  x: number;
  y: number;
  size: number;
  color: string;
  maxWidth: number;
  opacity: number;
  style: React.CSSProperties;
  instant: boolean;
  durationMs?: number;
  paused: boolean;
}) {
  return (
    <g style={style}>
      <PenText
        text={text}
        x={x}
        y={y}
        size={size}
        color={color}
        maxWidth={maxWidth}
        opacity={opacity}
        instant={instant}
        durationMs={durationMs}
        paused={paused}
      />
    </g>
  );
}

function BoardElement({
  event,
  erased,
  dimmed,
  instant,
  durationMs,
  paused,
}: {
  event: WhiteboardEvent;
  erased: Set<string>;
  dimmed: boolean;
  instant: boolean;
  durationMs?: number;
  paused: boolean;
}) {
  // Ink is written, never faded in: the only style change is the dimming.
  const opacity = dimmed ? 0.52 : 1;
  const style = { opacity } as React.CSSProperties;

  switch (event.type) {
    // Headings, explanations and labels are all written with the pen. A
    // character without stroke data (Telugu) is typeset in place, so one
    // unknown character cannot turn a whole line into plain text.
    case "write_heading": {
      // The title gets the teacher's double red underline, drawn after the ink,
      // exactly like the ruled title on a page of handwritten notes.
      const titleWidth = Math.max(40, Math.min(900, measureTextWidth(event.text, 29)));
      const y = event.y + 12;
      const underline = (offset: number, amplitude: number) =>
        `M ${event.x + 2} ${y + offset} q ${titleWidth * 0.26} ${amplitude} ${titleWidth * 0.52} 0.5 ` +
        `q ${titleWidth * 0.26} ${-amplitude} ${titleWidth * 0.44} 1`;
      return (
        <g style={style}>
          <PenText
            text={event.text}
            x={event.x}
            y={event.y}
            size={29}
            color="#1b1b3a"
            maxWidth={900}
            opacity={opacity}
            instant={instant}
            durationMs={durationMs}
            paused={paused}
          />
          {[0, 4.5].map((offset, index) => (
            <path
              key={index}
              d={underline(offset, index === 0 ? 3.5 : 0.9)}
              fill="none"
              stroke="#DC2626"
              strokeWidth={index === 0 ? 3.4 : 2.6}
              strokeLinecap="round"
              opacity={index === 0 ? 1 : 0.9}
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={instant ? 0 : 1}
              style={
                instant
                  ? undefined
                  : { animation: `board-underline 420ms ${900 + index * 120}ms ease-out forwards` }
              }
            />
          ))}
        </g>
      );
    }
    case "write_text":
      return (
        <Written
          text={event.text}
          x={event.x}
          y={event.y}
          size={(event.size ?? 20) * 0.78}
          color={event.color ?? "#1b1b3a"}
          maxWidth={905}
          opacity={opacity}
          style={style}
          instant={instant}
          durationMs={durationMs}
          paused={paused}
        />
      );
    case "add_label":
      return (
        <Written
          text={event.text}
          x={event.x}
          y={event.y}
          size={(event.size ?? 16) * 0.78}
          color={event.color ?? "#1b1b3a"}
          maxWidth={190}
          opacity={opacity}
          style={style}
          instant={instant}
          durationMs={durationMs}
          paused={paused}
        />
      );
    case "draw_shape": {
      if (erased.has(event.elementId)) return null;
      const centerX = event.x + event.w / 2;
      const centerY = event.y + event.h / 2;
      // Label size follows the box, so a scaled diagram keeps its text inside
      // its own shape instead of spilling over its neighbour.
      const fontSize = Math.max(10, Math.min(14, Math.round(event.w / 11)));
      const labelLines = event.label
        ? wrapLabel(event.label, Math.max(10, Math.floor(event.w / (fontSize * 0.58))), 3)
        : [];
      return (
        <g style={style}>
          {event.shape === "circle" ? (
            <ellipse
              cx={centerX}
              cy={centerY}
              rx={event.w / 2}
              ry={event.h / 2}
              fill="#FFFFFF"
              stroke={event.color ?? "#1D4ED8"}
              strokeWidth={2.5}
            />
          ) : (
            <rect
              x={event.x}
              y={event.y}
              width={event.w}
              height={event.h}
              rx={event.shape === "pill" ? Math.min(event.h / 2, 40) : 12}
              ry={event.shape === "pill" ? Math.min(event.h / 2, 40) : 12}
              fill="#FFFFFF"
              stroke={event.color ?? "#1D4ED8"}
              strokeWidth={2.5}
            />
          )}
          {labelLines.map((line, i) => (
            <text
              key={line + i}
              x={centerX}
              y={centerY - ((labelLines.length - 1) * (fontSize + 2)) / 2 + i * (fontSize + 2) + 4}
              textAnchor="middle"
              fontSize={fontSize}
              fontWeight={600}
              fill="#0F172A"
              className="font-sans"
            >
              {line}
            </text>
          ))}
        </g>
      );
    }
    case "draw_arrow": {
      const midX = (event.from.x + event.to.x) / 2;
      const midY = (event.from.y + event.to.y) / 2;
      return (
        <g style={style}>
          <line
            x1={event.from.x}
            y1={event.from.y}
            x2={event.to.x}
            y2={event.to.y}
            stroke="#475569"
            strokeWidth={2}
            strokeDasharray={event.dashed ? "7 5" : undefined}
            markerEnd="url(#arrowhead)"
          />
          {event.label ? (
            <text x={midX} y={midY - 6} textAnchor="middle" fontSize={12} fill="#475569" className="font-sans">
              {event.label}
            </text>
          ) : null}
        </g>
      );
    }
    case "highlight_region":
      return (
        <g style={style}>
          <rect
            x={event.x}
            y={event.y}
            width={event.w}
            height={event.h}
            fill="#FDE68A"
            fillOpacity={0.35}
            stroke="#F59E0B"
            strokeWidth={2}
            rx={10}
          />
          {event.label ? (
            <text x={event.x + 10} y={event.y + 20} fontSize={14} fontWeight={600} fill="#92400E">
              {event.label}
            </text>
          ) : null}
        </g>
      );
    case "focus_region":
      return null;
    case "draw_table": {
      const colWidth = 908 / event.headers.length;
      const rowHeight = 44;
      const headerHeight = 40;
      return (
        <g style={style}>
          <rect
            x={event.x}
            y={event.y}
            width={908}
            height={headerHeight + event.rows.length * rowHeight}
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth={2}
            rx={10}
          />
          {event.headers.map((header, i) => (
            <g key={`h-${i}`}>
              <rect
                x={event.x + i * colWidth}
                y={event.y}
                width={colWidth}
                height={headerHeight}
                fill="#E0E7FF"
                rx={i === 0 ? 10 : 0}
              />
              <text
                x={event.x + i * colWidth + 12}
                y={event.y + 26}
                fontSize={14}
                fontWeight={700}
                fill="#3730A3"
                className="font-sans"
              >
                {header}
              </text>
            </g>
          ))}
          {event.rows.map((row, r) =>
            row.map((cell, c) => {
              // Cells wrap, so a high-yield point never runs under the next
              // column or off the right edge of the page.
              const perLine = Math.max(12, Math.floor((colWidth - 24) / 7.2));
              const lines = wrapLabel(cell, perLine, 2);
              const startY = event.y + headerHeight + r * rowHeight + 18;
              return (
                <text
                  key={`c-${r}-${c}`}
                  x={event.x + c * colWidth + 12}
                  y={startY}
                  fontSize={12.5}
                  fill="#0F172A"
                  className="font-sans"
                >
                  {lines.map((line, i) => (
                    <tspan key={i} x={event.x + c * colWidth + 12} dy={i === 0 ? 0 : 15}>
                      {line}
                    </tspan>
                  ))}
                </text>
              );
            })
          )}
          {event.rows.map((row, r) => (
            <line
              key={`l-${r}`}
              x1={event.x}
              y1={event.y + headerHeight + (r + 1) * rowHeight}
              x2={event.x + 908}
              y2={event.y + headerHeight + (r + 1) * rowHeight}
              stroke="#E2E8F0"
              strokeWidth={1}
            />
          ))}
        </g>
      );
    }
    case "reveal_step":
    case "erase_element":
    case "clear_canvas":
      return null;
    default:
      return null;
  }
}
