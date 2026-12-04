"use client";

import Link from "next/link";
import { Box, ImageOff } from "lucide-react";

/**
 * Shown when a topic has no verified visualization of its own. This component
 * exists so that "no asset" is a visible, labelled state — never another
 * topic's organ model and never a claim of coverage.
 */
export default function VisualizationUnavailable({
  topicTitle,
  reason,
}: {
  topicTitle: string;
  reason?: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 rounded-lg bg-muted p-2 text-muted-foreground">
          <ImageOff className="h-4 w-4" />
        </span>
        <div className="min-w-0 space-y-1.5">
          <p className="text-sm font-semibold text-foreground">
            3D anatomical model is not yet available for this topic.
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {reason ??
              "No verified 3D model or simulation is mapped to this topic yet."}{" "}
            No substitute model is shown: another organ&apos;s asset is never reused here.
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">{topicTitle}</span> still keeps its
            lecture, notes, important points and PYQs.
          </p>
          <Link
            href="/library"
            className="inline-flex items-center gap-1.5 pt-1 text-[11px] font-semibold text-[#1D4ED8] hover:underline dark:text-blue-300"
          >
            <Box className="h-3 w-3" />
            See which topics have a verified visual
          </Link>
        </div>
      </div>
    </div>
  );
}
