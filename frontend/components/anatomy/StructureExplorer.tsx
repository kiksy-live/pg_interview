"use client";

// ============================================================
// StructureExplorer — one exploration panel for every registered asset
//
// Search, region filters, per-structure visibility, isolation, label toggle
// and a full teaching panel (location, morphology, relations, attachments,
// blood/nerve supply, function, clinical, exam, high-yield). It is driven
// entirely by a StructureRegistry, so the atlas, the segmented heart and any
// future organ registry get identical behaviour instead of each viewer growing
// its own hard-coded list.
//
// The panel never offers selection for a structure the asset does not
// separate: those are listed separately under "not separately selectable".
// ============================================================

import { useMemo, useState, type ReactNode } from "react";
import { Eye, EyeOff, Focus, Info, RotateCcw, Search, Tags } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  getStructure,
  searchStructures,
  structuresFor,
  structureRegions,
  type StructureEntry,
  type StructureRegistry,
} from "@pg/shared/data/kb/structureRegistry";

interface StructureExplorerProps {
  registry: StructureRegistry;
  /** Mesh ids this topic actually shows. */
  ids: string[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  hiddenIds: string[];
  onToggleHidden: (id: string) => void;
  isolatedId?: string | null;
  onToggleIsolate?: (id: string | null) => void;
  labelsOn?: boolean;
  onToggleLabels?: () => void;
  onShowAll?: () => void;
  /** Extra actions for the selected structure (e.g. "Pin to Important Points"). */
  actions?: ReactNode;
  /** Vertical space for the list; the panel scrolls inside it. */
  listClassName?: string;
  className?: string;
}

const FIELDS: Array<{
  key: keyof StructureEntry;
  label: string;
}> = [
  { key: "location", label: "Location" },
  { key: "morphology", label: "Morphology" },
  { key: "relations", label: "Relations" },
  { key: "attachments", label: "Attachments" },
  { key: "bloodSupply", label: "Blood supply" },
  { key: "nerveSupply", label: "Nerve supply" },
  { key: "function", label: "Function" },
  { key: "clinical", label: "Clinical" },
  { key: "exam", label: "Exam point" },
  { key: "highYield", label: "High-yield" },
];

export default function StructureExplorer({
  registry,
  ids,
  selectedId,
  onSelect,
  hiddenIds,
  onToggleHidden,
  isolatedId = null,
  onToggleIsolate,
  labelsOn = true,
  onToggleLabels,
  onShowAll,
  actions,
  listClassName,
  className,
}: StructureExplorerProps) {
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState<string | null>(null);

  const entries = useMemo(() => structuresFor(registry, ids), [registry, ids]);
  const regions = useMemo(() => structureRegions(entries), [entries]);
  const visible = useMemo(() => {
    const inRegion = region
      ? entries.filter((entry) => entry.region === region)
      : entries;
    return searchStructures(inRegion, query);
  }, [entries, region, query]);

  const selected = getStructure(registry, selectedId);
  const hidden = useMemo(() => new Set(hiddenIds), [hiddenIds]);
  const unregistered = ids.filter((id) => !getStructure(registry, id));

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-3.5 space-y-3",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Structure explorer · {entries.length}
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {onToggleLabels && (
            <button
              type="button"
              onClick={onToggleLabels}
              aria-pressed={labelsOn}
              className={cn(
                "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors",
                labelsOn
                  ? "bg-blue-50 dark:bg-blue-950/60 border-[#1D4ED8] text-[#1D4ED8] dark:text-blue-300"
                  : "bg-card border-border text-muted-foreground"
              )}
              title="Show or hide the 3D anatomical labels"
            >
              <Tags className="w-3 h-3" />
              Labels
            </button>
          )}
          {onShowAll && (
            <button
              type="button"
              onClick={onShowAll}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-border bg-card text-muted-foreground hover:text-foreground"
              title="Show every structure again"
            >
              <RotateCcw className="w-3 h-3" />
              Show all
            </button>
          )}
          {onToggleIsolate && (
            <button
              type="button"
              onClick={() => {
                const target =
                  selectedId && ids.includes(selectedId) ? selectedId : ids[0];
                onToggleIsolate(isolatedId ? null : target ?? null);
              }}
              disabled={!selected}
              className={cn(
                "inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors disabled:opacity-40",
                isolatedId
                  ? "bg-sky-50 dark:bg-sky-950/50 border-sky-400 text-sky-700 dark:text-sky-300"
                  : "bg-card border-border text-muted-foreground hover:text-foreground"
              )}
              title="Show only the selected structure"
            >
              <Focus className="w-3 h-3" />
              {isolatedId ? "Exit isolate" : "Isolate"}
            </button>
          )}
        </div>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-2 top-1/2 w-3.5 h-3.5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name, abbreviation, level or region…"
          className="w-full rounded-lg border border-border bg-background py-1.5 pl-7 pr-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
          aria-label="Search anatomical structures"
        />
      </div>

      {regions.length > 1 && (
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setRegion(null)}
            className={cn(
              "rounded-full border px-2 py-0.5 text-[10px] font-medium",
              region === null
                ? "border-[#1D4ED8] bg-blue-50 text-[#1D4ED8] dark:bg-blue-950/60 dark:text-blue-300"
                : "border-border text-muted-foreground hover:text-foreground"
            )}
          >
            All regions
          </button>
          {regions.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setRegion(name === region ? null : name)}
              className={cn(
                "rounded-full border px-2 py-0.5 text-[10px] font-medium",
                region === name
                  ? "border-[#1D4ED8] bg-blue-50 text-[#1D4ED8] dark:bg-blue-950/60 dark:text-blue-300"
                  : "border-border text-muted-foreground hover:text-foreground"
              )}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      <div className={cn("max-h-44 overflow-y-auto", listClassName)}>
        <ul className="flex flex-wrap gap-1.5">
          {visible.map((entry) => {
            const isHidden = hidden.has(entry.id);
            const isIsolated = isolatedId === entry.id;
            return (
              <li
                key={entry.id}
                className={cn(
                  "inline-flex items-center rounded-full border transition-colors",
                  selectedId === entry.id
                    ? "bg-amber-100 dark:bg-amber-900/40 border-amber-400"
                    : "bg-background border-border",
                  isHidden && "opacity-45",
                  isIsolated && "ring-1 ring-sky-400"
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelect(entry.id)}
                  className={cn(
                    "pl-2.5 pr-1 py-1 text-xs font-medium",
                    selectedId === entry.id
                      ? "text-amber-900 dark:text-amber-200"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  title={`${entry.label} · ${entry.region}`}
                >
                  {entry.label}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleHidden(entry.id)}
                  className="pr-1.5 pl-0.5 py-1 text-muted-foreground hover:text-foreground"
                  title={isHidden ? `Show ${entry.label}` : `Hide ${entry.label}`}
                  aria-label={isHidden ? `Show ${entry.label}` : `Hide ${entry.label}`}
                >
                  {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                </button>
                {onToggleIsolate && (
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(entry.id);
                      onToggleIsolate(isIsolated ? null : entry.id);
                    }}
                    className={cn(
                      "pr-2 pl-0.5 py-1",
                      isIsolated
                        ? "text-sky-600 dark:text-sky-300"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    title={`Isolate ${entry.label}`}
                    aria-label={`Isolate ${entry.label}`}
                  >
                    <Focus className="w-3 h-3" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {visible.length === 0 && (
          <p className="px-1 py-2 text-xs text-muted-foreground">
            No structure matches “{query}”.
          </p>
        )}
      </div>

      {selected ? (
        <div className="rounded-lg border border-amber-200 dark:border-amber-800/50 bg-amber-50/70 dark:bg-amber-950/20 p-3 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-semibold text-amber-950 dark:text-amber-100">
              {selected.label}
            </p>
            <span className="text-[10px] uppercase tracking-wide text-amber-800/80 dark:text-amber-300/80">
              {selected.kind} · {selected.region}
            </span>
          </div>
          {selected.aliases && selected.aliases.length > 0 && (
            <p className="text-[10.5px] text-amber-900/70 dark:text-amber-200/70">
              Also: {selected.aliases.join(", ")}
            </p>
          )}
          <dl className="space-y-1.5">
            {FIELDS.filter(({ key }) => Boolean(selected[key])).map(({ key, label }) => (
              <div key={key} className="grid gap-0.5 sm:grid-cols-[96px_minmax(0,1fr)] sm:gap-2">
                <dt className="text-[10.5px] font-semibold uppercase tracking-wide text-amber-800/80 dark:text-amber-300/80">
                  {label}
                </dt>
                <dd className="text-[11.5px] leading-relaxed text-amber-900/90 dark:text-amber-200/90">
                  {String(selected[key])}
                </dd>
              </div>
            ))}
          </dl>
          {actions}
        </div>
      ) : (
        <p className="rounded-lg border border-dashed border-border px-3 py-2 text-[11px] text-muted-foreground">
          Select a structure to read its location, relations, supply, function,
          clinical relevance and exam point.
        </p>
      )}

      {unregistered.length > 0 && (
        <p className="flex items-start gap-1.5 text-[10px] leading-relaxed text-muted-foreground">
          <Info className="w-3 h-3 shrink-0 mt-0.5" />
          {unregistered.length} structure{unregistered.length === 1 ? "" : "s"} in
          this view {unregistered.length === 1 ? "has" : "have"} no registry entry
          yet: {unregistered.join(", ")}.
        </p>
      )}

      {registry.annotationOnly && registry.annotationOnly.length > 0 && (
        <details className="text-[10px] leading-relaxed text-muted-foreground">
          <summary className="cursor-pointer font-medium">
            Not separately selectable in this asset ({registry.annotationOnly.length})
          </summary>
          <ul className="mt-1 list-disc pl-4 space-y-0.5">
            {registry.annotationOnly.map((item) => (
              <li key={item.id}>
                <span className="font-medium text-foreground/80">{item.label}:</span>{" "}
                {item.note}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
