"use client";

// ============================================================
// Dev-only node audit for the Denis spine GLB
//
// The asset contract is node names, so a mistyped name is invisible in the
// viewport but breaks column membership. This panel lists every mesh node in
// the loaded file and flags the contract names that are missing and the nodes
// that are not part of the contract.
//
// Rendered only when NODE_ENV !== "production".
// ============================================================

import { useState } from "react";
import { cn } from "@/lib/utils";

interface DenisNodeAuditProps {
  url: string;
  /** Mesh node names found in the GLB. */
  present: string[];
  /** Contract nodes that were not found. */
  missing: string[];
  /** Nodes present in the GLB that the contract does not define. */
  unknown: string[];
}

export default function DenisNodeAudit({
  url,
  present,
  missing,
  unknown,
}: DenisNodeAuditProps) {
  const [open, setOpen] = useState(false);

  if (process.env.NODE_ENV === "production") return null;

  const hasIssue = missing.length > 0 || unknown.length > 0;

  return (
    <div className="pointer-events-none absolute inset-x-1.5 bottom-1.5 z-20 flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "pointer-events-auto inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold shadow",
          hasIssue
            ? "border-amber-400/70 bg-amber-950/90 text-amber-200"
            : "border-emerald-400/60 bg-emerald-950/90 text-emerald-200"
        )}
        aria-expanded={open}
      >
        DEV · nodes {present.length}
        {missing.length > 0 && ` · ${missing.length} missing`}
        {unknown.length > 0 && ` · ${unknown.length} unknown`}
      </button>

      {open && (
        <div className="pointer-events-auto max-h-[38%] w-full max-w-[19rem] overflow-auto rounded border border-slate-700 bg-slate-950/95 p-1.5 font-mono text-[9.5px] leading-tight text-slate-300 shadow-lg">
          <p className="mb-1 truncate text-slate-400" title={url}>
            {url}
          </p>

          <p className="mt-1 font-semibold text-emerald-300">
            Present ({present.length})
          </p>
          <ul className="mb-1">
            {present.length === 0 && <li className="text-slate-500">none</li>}
            {present.map((name) => (
              <li key={name} className="truncate">
                {name || "(unnamed mesh)"}
              </li>
            ))}
          </ul>

          <p className="mt-1 font-semibold text-amber-300">
            Missing ({missing.length})
          </p>
          <ul className="mb-1">
            {missing.length === 0 && <li className="text-slate-500">none</li>}
            {missing.map((name) => (
              <li key={name} className="truncate">
                {name}
              </li>
            ))}
          </ul>

          <p className="mt-1 font-semibold text-sky-300">
            Unknown ({unknown.length})
          </p>
          <ul>
            {unknown.length === 0 && <li className="text-slate-500">none</li>}
            {unknown.map((name) => (
              <li key={name} className="truncate">
                {name || "(unnamed mesh)"}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
