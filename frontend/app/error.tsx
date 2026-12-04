"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Route Error]", error);
  }, [error]);

  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6 text-center bg-[#F8FAFC] dark:bg-[#0B1120]">
      <div className="max-w-md w-full rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-4 shadow-sm">
        <div className="mx-auto h-12 w-12 rounded-xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-lg font-bold text-foreground">
            Something went wrong loading this view
          </h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Try reloading this screen or returning to the Study Workspace.
          </p>
          {error?.message && (
            <p className="mt-2 rounded-lg border border-border bg-muted/60 px-3 py-2 font-mono text-[11px] text-red-600 dark:text-red-300 break-words text-left">
              {error.message}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Try Again
          </button>
          <Link
            href="/study"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border border-border bg-background hover:bg-muted transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            Study Home
          </Link>
        </div>
      </div>
    </div>
  );
}
