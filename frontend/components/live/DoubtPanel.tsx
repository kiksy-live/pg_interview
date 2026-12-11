"use client";

// ============================================================
// Doubt panel — the right-hand board beside the frozen lesson
//
// The teacher writes the doubt explanation here in blue ink, with the same pen
// engine as the lesson. Once finished, the student can read at their own pace
// and click "Resume lesson" to return to the exact paused stroke and word.
// ============================================================

import { useEffect, useMemo, useRef, useState } from "react";
import { Play } from "lucide-react";
import { buildTimeline } from "./engine";
import { markerOutline, pointAt } from "@/lib/pen/ink";
import { buildDoubtLesson, type DoubtContent } from "@/lib/live/doubt";
import { getTTS } from "@/lib/voice/registry";

const W = 520;
const H = 430;

export default function DoubtPanel({
  content,
  onDone,
  muted = false,
}: {
  content: DoubtContent;
  onDone: () => void;
  muted?: boolean;
}) {
  const lesson = useMemo(() => buildDoubtLesson(content), [content]);
  const timeline = useMemo(() => buildTimeline(lesson), [lesson]);
  const [caption, setCaption] = useState("");
  const [finished, setFinished] = useState(false);

  const strokeRefs = useRef<(SVGPathElement | null)[]>([]);
  const penRef = useRef<SVGGElement | null>(null);
  const ttsRef = useRef(getTTS());

  useEffect(() => {
    const tts = ttsRef.current;
    if (muted || !content.explanation) return;
    tts.speak(content.explanation, { rate: 1 });
    return () => tts.cancel();
  }, [content.explanation, muted]);

  useEffect(() => {
    setFinished(false);
    const full = timeline.strokes.map((stroke) =>
      markerOutline(stroke.points, stroke.points.length, stroke.width, stroke.pressure)
    );
    let time = 0;
    let previous = performance.now();
    let frame = 0;
    let markedDone = false;

    const paint = (t: number) => {
      for (let i = 0; i < timeline.strokes.length; i += 1) {
        const stroke = timeline.strokes[i];
        const element = strokeRefs.current[i];
        if (!element) continue;
        if (t >= stroke.t1) {
          if (element.dataset.done !== "full") {
            element.setAttribute("d", full[i]);
            element.dataset.done = "full";
          }
        } else if (t >= stroke.t0) {
          const ratio = (t - stroke.t0) / Math.max(1, stroke.t1 - stroke.t0);
          const count = Math.max(2, Math.ceil(stroke.points.length * ratio));
          element.setAttribute("d", markerOutline(stroke.points, count, stroke.width, stroke.pressure));
          element.dataset.done = "part";
        } else if (element.dataset.done !== "empty") {
          element.setAttribute("d", "");
          element.dataset.done = "empty";
        }
      }

      const active = timeline.strokes.find((stroke) => !stroke.noPen && t >= stroke.t0 && t < stroke.t1);
      const pen = penRef.current;
      if (pen) {
        if (active) {
          const point = pointAt(active.points, (t - active.t0) / Math.max(1, active.t1 - active.t0));
          pen.setAttribute("transform", `translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`);
          pen.style.opacity = "1";
        } else {
          pen.style.opacity = "0";
        }
      }

      const span = timeline.captions.find((item) => t >= item.t0 && t < item.t1);
      if (span) setCaption(span.text);
    };

    const loop = (now: number) => {
      const delta = Math.min(120, now - previous);
      previous = now;
      time = Math.min(timeline.durationMs, time + delta);
      paint(time);
      if (!markedDone && time >= timeline.durationMs) {
        markedDone = true;
        setFinished(true);
      }
      if (time < timeline.durationMs) {
        frame = requestAnimationFrame(loop);
      }
    };

    paint(0);
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [timeline]);

  return (
    <div className="flex h-full flex-col gap-2 p-2">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">Doubt Answer</p>
          <p className="truncate text-[12px] font-semibold text-foreground">{content.question}</p>
        </div>
        <button
          type="button"
          onClick={onDone}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1D4ED8] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#1e40af]"
        >
          <Play className="h-3 w-3" /> Resume lesson
        </button>
      </div>
      <div className="overflow-hidden rounded-md border border-[#efe6d4] bg-[#FFFDF7]">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Doubt explanation board"
          className="block w-full"
          shapeRendering="geometricPrecision"
        >
          <rect width={W} height={H} fill="#FFFDF7" />
          <g style={{ mixBlendMode: "multiply" }}>
            {timeline.strokes.map((stroke, index) => (
              <path
                key={stroke.key}
                ref={(element) => {
                  strokeRefs.current[index] = element;
                }}
                fill={stroke.color}
                stroke={stroke.color}
                strokeWidth={0.3}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={stroke.opacity}
                shapeRendering="geometricPrecision"
              />
            ))}
          </g>
          <g ref={penRef} style={{ opacity: 0 }} pointerEvents="none">
            <ellipse cx={0} cy={2.5} rx={5} ry={1.8} fill="#000000" opacity={0.16} />
            <g transform="scale(0.6) rotate(-30)">
              <polygon points="-1.9,0 1.9,0 2.1,-10 -2.1,-10" fill="#cfd3de" />
              <rect x={-5} y={-46} width={10} height={34} rx={3} fill="#26314f" />
              <rect x={-5} y={-14.6} width={10} height={3.4} fill="#d62d3a" />
            </g>
          </g>
        </svg>
      </div>
      <div className="rounded-md bg-[#eef4ff] px-2.5 py-2 text-[12px] leading-snug text-[#16161d]">
        {content.explanation || caption}
      </div>
      {finished ? (
        <p className="text-[11px] text-muted-foreground">
          Ask a follow-up below or click <span className="font-semibold text-[#1D4ED8]">Resume lesson</span> when ready.
        </p>
      ) : null}
    </div>
  );
}
