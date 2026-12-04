"use client";

import { useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  Crosshair,
  Eye,
  EyeOff,
  Focus,
  Info,
  Pin,
  Stethoscope,
  GraduationCap,
  Lightbulb,
  Microscope,
} from "lucide-react";
import type { HeartStructure } from "@/lib/anatomy/heart-types";
import { cn } from "@/lib/utils";

interface HeartInfoPanelProps {
  structure: HeartStructure | null;
  beginner: boolean;
  bookmarked: boolean;
  onBookmark: (id: string) => void;
  onIsolate: (id: string) => void;
  onToggleHidden: (id: string) => void;
  hidden: boolean;
  onFocus: (id: string) => void;
  onPin: (structure: HeartStructure) => void;
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof Info;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-1.5">
      <h4 className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
        <Icon className="h-3 w-3" />
        {title}
      </h4>
      <div className="text-[12px] leading-relaxed text-slate-200">{children}</div>
    </section>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item} className="flex gap-1.5">
          <span className="mt-[6px] h-1 w-1 shrink-0 rounded-full bg-slate-500" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function HeartInfoPanel({
  structure,
  beginner,
  bookmarked,
  onBookmark,
  onIsolate,
  onToggleHidden,
  hidden,
  onFocus,
  onPin,
}: HeartInfoPanelProps) {
  const [tab, setTab] = useState<"anatomy" | "clinical" | "exam">("anatomy");

  if (!structure) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-800">
          <Info className="h-5 w-5 text-slate-400" />
        </div>
        <p className="text-xs text-slate-400">
          Select a structure on the model or in the tree to read its anatomy,
          relations, function and exam facts.
        </p>
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-[11px] text-slate-400">
          Tip: enable <span className="text-slate-200">Labels</span> to click
          structures directly on the heart.
        </div>
      </div>
    );
  }

  const { facts } = structure;

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-800 px-3.5 pb-2.5 pt-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold leading-tight text-white">
              {structure.label}
            </h3>
            <p className="mt-0.5 text-[10px] italic text-slate-400">{facts.latin}</p>
          </div>
          <button
            type="button"
            onClick={() => onBookmark(structure.id)}
            title={bookmarked ? "Remove bookmark" : "Bookmark this structure"}
            className={cn(
              "rounded-md border p-1.5 transition-colors",
              bookmarked
                ? "border-amber-500/60 bg-amber-500/20 text-amber-300"
                : "border-slate-700 text-slate-400 hover:text-white"
            )}
          >
            {bookmarked ? (
              <BookmarkCheck className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1">
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-300">
            {structure.layer.replace("-", " ")}
          </span>
          <button
            type="button"
            onClick={() => onFocus(structure.id)}
            className="inline-flex items-center gap-1 rounded border border-slate-700 px-1.5 py-0.5 text-[9px] font-semibold text-slate-300 hover:border-sky-500 hover:text-sky-300"
          >
            <Crosshair className="h-2.5 w-2.5" /> Frame
          </button>
          <button
            type="button"
            onClick={() => onIsolate(structure.id)}
            className="inline-flex items-center gap-1 rounded border border-slate-700 px-1.5 py-0.5 text-[9px] font-semibold text-slate-300 hover:border-emerald-500 hover:text-emerald-300"
          >
            <Focus className="h-2.5 w-2.5" /> Isolate
          </button>
          <button
            type="button"
            onClick={() => onToggleHidden(structure.id)}
            className="inline-flex items-center gap-1 rounded border border-slate-700 px-1.5 py-0.5 text-[9px] font-semibold text-slate-300 hover:border-rose-500 hover:text-rose-300"
          >
            {hidden ? <Eye className="h-2.5 w-2.5" /> : <EyeOff className="h-2.5 w-2.5" />}
            {hidden ? "Show" : "Hide"}
          </button>
          <button
            type="button"
            onClick={() => onPin(structure)}
            className="inline-flex items-center gap-1 rounded border border-amber-600/50 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-amber-300 hover:bg-amber-500/20"
          >
            <Pin className="h-2.5 w-2.5" /> Notes
          </button>
        </div>

        <div className="mt-2.5 flex gap-0.5 rounded-lg bg-slate-900 p-0.5">
          {(
            [
              { id: "anatomy", label: "Anatomy", icon: Microscope },
              { id: "clinical", label: "Clinical", icon: Stethoscope },
              { id: "exam", label: "Exam", icon: GraduationCap },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1 rounded-md py-1 text-[10px] font-semibold transition-colors",
                tab === id
                  ? "bg-slate-700 text-white"
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              <Icon className="h-3 w-3" /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3.5 scrollbar-thin">
        {tab === "anatomy" && (
          <>
            <Section title="Location" icon={Crosshair}>
              {facts.location}
            </Section>
            <Section title="Shape & boundaries" icon={Info}>
              {facts.shape}
            </Section>
            <Section title="Internal features" icon={Microscope}>
              <Bullets items={facts.internalFeatures} />
            </Section>
            <Section title="Walls & relations" icon={Info}>
              <Bullets items={facts.wallsAndRelations} />
            </Section>
            {!beginner && (
              <>
                {facts.bloodSupply && (
                  <Section title="Arterial supply" icon={Stethoscope}>
                    {facts.bloodSupply}
                  </Section>
                )}
                {facts.venousDrainage && (
                  <Section title="Venous drainage" icon={Stethoscope}>
                    {facts.venousDrainage}
                  </Section>
                )}
                {facts.nerveSupply && (
                  <Section title="Nerve supply" icon={Stethoscope}>
                    {facts.nerveSupply}
                  </Section>
                )}
              </>
            )}
            <Section title="Function" icon={Info}>
              {facts.function}
            </Section>
            {facts.memoryAid && (
              <div className="rounded-lg border border-violet-700/50 bg-violet-950/40 p-2.5">
                <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-violet-300">
                  <Lightbulb className="h-3 w-3" /> Memory hook
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-violet-100">
                  {facts.memoryAid}
                </p>
              </div>
            )}
          </>
        )}

        {tab === "clinical" && (
          <>
            <Section title="Clinical importance" icon={Stethoscope}>
              <Bullets items={facts.clinical} />
            </Section>
            <div className="rounded-lg border border-amber-700/50 bg-amber-950/30 p-2.5">
              <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-amber-300">
                <Lightbulb className="h-3 w-3" /> NEET-PG high yield
              </p>
              <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-amber-100">
                {facts.highYield.map((item) => (
                  <li key={item} className="flex gap-1.5">
                    <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-amber-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}

        {tab === "exam" && (
          <>
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-1">
              <p className="px-2 pt-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Common examination questions
              </p>
              <div className="space-y-1.5 p-2">
                {facts.examQuestions.map((qa, idx) => (
                  <details
                    key={qa.q}
                    className="group rounded-md border border-slate-800 bg-slate-950/60 p-2"
                  >
                    <summary className="cursor-pointer list-none text-[11px] font-semibold text-slate-200 group-open:text-sky-300">
                      {idx + 1}. {qa.q}
                    </summary>
                    <p className="mt-1.5 border-t border-slate-800 pt-1.5 text-[11px] leading-relaxed text-slate-300">
                      {qa.a}
                    </p>
                  </details>
                ))}
              </div>
            </div>
            <p className="text-[10px] leading-relaxed text-slate-500">
              Content is written from standard anatomy and physiology references
              for exam revision. It is educational material, not a clinical
              decision aid.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
