import Link from "next/link";
import { BookOpen, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6 text-center bg-[#F8FAFC] dark:bg-[#0B1120]">
      <div className="max-w-md w-full rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-4 shadow-sm">
        <div className="mx-auto h-12 w-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center text-[#1D4ED8]">
          <BookOpen className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            404 · Page Not Found
          </p>
          <h1 className="text-lg font-bold text-foreground">
            Could not find that study route
          </h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Jump back to the NEET PG / INI-CET Study Workspace, Past Year Question Bank, or Clinical Viva Simulator.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Link
            href="/study"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-[#1E40AF] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Study Workspace
          </Link>
          <Link
            href="/pyq"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border border-border bg-background hover:bg-muted transition-colors"
          >
            PYQ Bank
          </Link>
        </div>
      </div>
    </div>
  );
}
