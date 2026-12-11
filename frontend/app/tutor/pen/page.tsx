"use client";

// ============================================================
// Pen debug page — /tutor/pen
//
// Writes a sample title and paragraph with the real pen engine at 1x, so the
// look, the pace and the pen cursor can be checked without a lesson. Play,
// pause, replay, speed and seek all drive PenText directly.
// ============================================================

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Pause, Play, RotateCcw } from "lucide-react";
import PenText from "@/components/tutor/PenText";
import { cn } from "@/lib/utils";

const TITLE = "The Glomerular Filter";
const SAMPLE =
  "Blood reaches each nephron through the afferent arteriole. The glomerulus filters plasma into the capsule: water, salts and glucose pass through; cells and large proteins stay in the blood. The efferent arteriole then carries the remaining blood away.";

export default function PenTestPage() {
  const [paused, setPaused] = useState(false);
  const [rate, setRate] = useState(1);
  const [run, setRun] = useState(0);
  // null = animate live; a number scrubs that fraction of the writing.
  const [scrub, setScrub] = useState<number | null>(null);

  const replay = () => {
    setScrub(null);
    setPaused(false);
    setRun((value) => value + 1);
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex items-center gap-2 border-b border-border px-3 py-2">
        <Link
          href="/tutor"
          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
          aria-label="Back to AI Live Tutor"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <p className="text-sm font-semibold">Pen test board</p>
        <p className="ml-auto text-[11px] text-muted-foreground">Sample paragraph, no lesson</p>
      </header>

      <div className="flex-1 p-3">
        <div className="overflow-hidden rounded-xl border border-border bg-white shadow-sm dark:bg-zinc-950">
          <svg
            viewBox="0 0 1000 600"
            role="img"
            aria-label="Pen test whiteboard"
            className="h-auto w-full"
          >
            <defs>
              <pattern id="pen-test-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#0f172a" strokeOpacity="0.07" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="1000" height="600" fill="url(#pen-test-grid)" />
            <PenText
              key={`title-${run}-${rate}`}
              text={TITLE}
              x={44}
              y={70}
              size={34}
              maxWidth={900}
              speed={rate}
              paused={paused}
              {...(scrub !== null ? { progress: scrub } : {})}
            />
            <path
              d="M 46 84 q 130 4 260 1 q 130 -3 250 2"
              fill="none"
              stroke="#DC2626"
              strokeWidth={3.4}
              strokeLinecap="round"
            />
            <PenText
              key={`body-${run}-${rate}`}
              text={SAMPLE}
              x={44}
              y={150}
              size={17}
              maxWidth={900}
              speed={rate}
              paused={paused}
              {...(scrub !== null ? { progress: scrub } : {})}
            />
          </svg>
        </div>
      </div>

      <div className="sticky bottom-0 border-t border-border bg-background/95 px-3 py-2 backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((value) => !value)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            onClick={replay}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Replay
          </button>

          <div className="flex items-center gap-1 rounded-lg border border-border px-1">
            {[0.75, 1, 1.25].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setRate(value);
                  setScrub(null);
                }}
                className={cn(
                  "rounded-md px-2 py-1 text-[11px] font-semibold",
                  rate === value ? "bg-[#1D4ED8] text-white" : "text-muted-foreground hover:bg-muted"
                )}
              >
                {value}x
              </button>
            ))}
          </div>

          <label className="ml-auto flex items-center gap-2 text-[11px] text-muted-foreground">
            Seek
            <input
              type="range"
              min={0}
              max={100}
              value={scrub === null ? 100 : Math.round(scrub * 100)}
              onChange={(event) => {
                setPaused(true);
                setScrub(Number(event.target.value) / 100);
              }}
              className="w-40 accent-[#1D4ED8]"
              aria-label="Seek through the writing"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
