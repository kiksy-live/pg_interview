"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { Pin, Check, Trash2, Pencil, Eraser, Minus, Square, Circle, Undo2 } from "lucide-react";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type Tool = "pen" | "eraser" | "line" | "rect" | "circle";
type StrokeRecord = { tool: Tool; color: string; width: number; points: number[] };

const COLORS = ["#1D4ED8", "#DC2626", "#16A34A", "#D97706", "#7C3AED", "#0F172A", "#FFFFFF"];

export default function ExcalidrawBoard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { selectedTopic, addImportantPoint } = useAppStore();
  const topicId = selectedTopic?.id ?? "__global__";

  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState("#1D4ED8");
  const [lineWidth, setLineWidth] = useState(3);
  const [savedNotice, setSavedNotice] = useState(false);

  const strokesRef = useRef<StrokeRecord[]>([]);
  const currentStrokeRef = useRef<StrokeRecord | null>(null);
  const drawing = useRef(false);
  const activePointerId = useRef<number | null>(null);
  const snapshotRef = useRef<ImageData | null>(null);

  const storageKey = `canvas_${topicId}`;

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of strokesRef.current) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (s.tool === "pen" || s.tool === "eraser") {
        ctx.globalCompositeOperation = s.tool === "eraser" ? "destination-out" : "source-over";
        ctx.beginPath();
        for (let i = 0; i < s.points.length; i += 2) {
          if (i === 0) ctx.moveTo(s.points[i], s.points[i + 1]);
          else ctx.lineTo(s.points[i], s.points[i + 1]);
        }
        ctx.stroke();
      } else {
        ctx.globalCompositeOperation = "source-over";
        const [x1, y1, x2, y2] = s.points;
        ctx.beginPath();
        if (s.tool === "line") { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
        else if (s.tool === "rect") ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
        else if (s.tool === "circle") {
          const rx = (x2 - x1) / 2, ry = (y2 - y1) / 2;
          ctx.ellipse(x1 + rx, y1 + ry, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
        }
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = "source-over";
  }, []);

  // Resize canvas to container cleanly when container/tab becomes visible
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => {
      const { width, height } = canvas.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      if (canvas.width !== Math.round(width) || canvas.height !== Math.round(height)) {
        canvas.width = Math.round(width);
        canvas.height = Math.round(height);
        redraw();
      }
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [redraw]);

  // Restore saved strokes per topic
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) strokesRef.current = JSON.parse(raw);
      else strokesRef.current = [];
    } catch { strokesRef.current = []; }
    redraw();
  }, [storageKey, redraw]);

  const save = useCallback(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(strokesRef.current)); } catch { /* full */ }
  }, [storageKey]);

  const getPointerXY = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore if unsupported
    }
    activePointerId.current = e.pointerId;
    const [x, y] = getPointerXY(e);
    drawing.current = true;
    if (tool === "pen" || tool === "eraser") {
      currentStrokeRef.current = {
        tool,
        color,
        width: tool === "eraser" ? lineWidth * 4 : lineWidth,
        points: [x, y, x + 0.01, y + 0.01],
      };
    } else {
      const ctx = canvas.getContext("2d");
      if (ctx) snapshotRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      currentStrokeRef.current = { tool, color, width: lineWidth, points: [x, y, x, y] };
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || !currentStrokeRef.current) return;
    if (activePointerId.current !== null && e.pointerId !== activePointerId.current) return;
    const [x, y] = getPointerXY(e);
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const s = currentStrokeRef.current;
    if (s.tool === "pen" || s.tool === "eraser") {
      s.points.push(x, y);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalCompositeOperation = s.tool === "eraser" ? "destination-out" : "source-over";
      const pts = s.points;
      ctx.beginPath();
      ctx.moveTo(pts[pts.length - 4], pts[pts.length - 3]);
      ctx.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
      ctx.stroke();
      ctx.globalCompositeOperation = "source-over";
    } else {
      s.points[2] = x; s.points[3] = y;
      if (snapshotRef.current) ctx.putImageData(snapshotRef.current, 0, 0);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.lineCap = "round";
      ctx.globalCompositeOperation = "source-over";
      const [x1, y1, x2, y2] = s.points;
      ctx.beginPath();
      if (s.tool === "line") { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); }
      else if (s.tool === "rect") ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
      else if (s.tool === "circle") {
        const rx = (x2 - x1) / 2, ry = (y2 - y1) / 2;
        ctx.ellipse(x1 + rx, y1 + ry, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2);
      }
      ctx.stroke();
    }
  };

  const finishStroke = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (e && activePointerId.current !== null && e.pointerId !== activePointerId.current) return;
    if (!drawing.current || !currentStrokeRef.current) return;
    drawing.current = false;
    activePointerId.current = null;
    strokesRef.current.push(currentStrokeRef.current);
    currentStrokeRef.current = null;
    snapshotRef.current = null;
    save();
  };

  const undo = () => {
    strokesRef.current.pop();
    save();
    redraw();
  };

  const clear = () => {
    strokesRef.current = [];
    save();
    redraw();
  };

  const handleSaveToNotes = () => {
    addImportantPoint({
      topicId,
      text: `Whiteboard diagram (${strokesRef.current.length} strokes) — ${selectedTopic?.title ?? "General Study"}`,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="flex flex-col h-full w-full overflow-hidden">
      {/* Toolbar (finger-friendly on phones & tablets) */}
      <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-2 border-b border-border bg-muted/30 shrink-0">
        {([["pen", Pencil], ["eraser", Eraser], ["line", Minus], ["rect", Square], ["circle", Circle]] as const).map(
          ([t, Icon]) => (
            <button
              key={t}
              type="button"
              onClick={() => setTool(t as Tool)}
              className={cn(
                "p-2 sm:p-1.5 rounded-md transition-colors touch-manipulation",
                tool === t ? "bg-primary text-primary-foreground" : "hover:bg-muted text-muted-foreground"
              )}
              title={t}
              aria-label={t}
            >
              <Icon className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            </button>
          )
        )}

        <div className="w-px h-5 bg-border mx-0.5" />

        {/* Colors */}
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setColor(c)}
            className={cn(
              "w-5 h-5 sm:w-4 sm:h-4 rounded-full border-2 transition-transform touch-manipulation",
              color === c ? "border-primary scale-125" : "border-transparent"
            )}
            style={{ background: c === "#FFFFFF" ? "#e5e7eb" : c }}
            title={c}
            aria-label={`Color ${c}`}
          />
        ))}

        <div className="w-px h-5 bg-border mx-0.5" />

        {/* Stroke width */}
        <input
          type="range" min={1} max={16} value={lineWidth}
          onChange={(e) => setLineWidth(Number(e.target.value))}
          className="w-16 sm:w-14 accent-primary cursor-pointer"
          title="Stroke width"
          aria-label="Stroke width"
        />

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={undo}
            className="p-2 sm:p-1.5 rounded-md hover:bg-muted text-muted-foreground touch-manipulation"
            title="Undo"
            aria-label="Undo"
          >
            <Undo2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          </button>
          <button
            type="button"
            onClick={clear}
            className="p-2 sm:p-1.5 rounded-md hover:bg-muted text-muted-foreground touch-manipulation"
            title="Clear all"
            aria-label="Clear whiteboard"
          >
            <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleSaveToNotes}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:py-1 rounded-md text-[11px] font-semibold border border-border bg-background hover:bg-muted transition-colors ml-1"
          >
            {savedNotice ? (
              <><Check className="w-3 h-3 text-emerald-600" />Saved</>
            ) : (
              <><Pin className="w-3 h-3 text-amber-500" />Save to Notes</>
            )}
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 relative min-h-[260px] bg-white dark:bg-zinc-900">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full touch-none cursor-crosshair select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
        />
      </div>
    </div>
  );
}
