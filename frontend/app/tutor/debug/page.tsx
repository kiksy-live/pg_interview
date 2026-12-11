"use client";

// ============================================================
// Pen debug page — the reference scene with the tuning panel open.
// Sliders: letters/s, jitter, slant, pressure, filter strength.
// ============================================================

import LiveTutorDemo from "@/components/live/LiveTutorDemo";
import { ALCOHOL_LESSON } from "@/components/live/alcoholLesson";

export default function LiveDebugPage() {
  return <LiveTutorDemo lesson={ALCOHOL_LESSON} defaultTuningOpen />;
}
