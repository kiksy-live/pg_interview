import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Box,
  CircleAlert,
  ExternalLink,
  FileCheck2,
  Layers,
  ShieldAlert,
} from "lucide-react";
import { coverageBySubject, coverageTotals, topicCoverage } from "@/lib/assets/coverage";
import {
  LICENCES,
  MEDICAL_ASSETS,
  REQUIRED_HEART_STRUCTURES,
  ZANATOMY_STRUCTURE_AUDIT,
} from "@/data/assets/registry";
import { curriculumTotals, VIZ_LABELS } from "@/data/curriculum/inventory";
import { SUBJECTS } from "@pg/shared/data/kb/subjects";

export const metadata = {
  title: "Visual Library & Asset Governance — NEET PG / INI-CET",
  description:
    "Coverage across all 19 MBBS subjects, asset licence register and heart model comparison.",
};

const verdictStyles: Record<string, string> = {
  staged: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
  candidate: "bg-blue-100 text-blue-900 dark:bg-blue-900/40 dark:text-blue-200",
  "excluded-licence": "bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200",
  "excluded-geometry": "bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200",
  "requires-account": "bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
  "commercial-only": "bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200",
};

const presenceStyles: Record<string, string> = {
  segmented: "text-emerald-700 dark:text-emerald-400",
  partial: "text-amber-700 dark:text-amber-400",
  absent: "text-red-700 dark:text-red-400",
  unknown: "text-muted-foreground",
};

const fmt = (n: number | null) => (n === null ? "not measured" : n.toLocaleString("en-IN"));

export default function LibraryPage() {
  const totals = coverageTotals();
  const studyTopicCount = SUBJECTS.reduce((n, subject) => n + subject.topics.length, 0);
  const subjects = coverageBySubject();
  const rows = topicCoverage();
  const curriculum = curriculumTotals();
  const auditPresent = ZANATOMY_STRUCTURE_AUDIT.filter((a) => a.presence === "segmented").length;
  const auditPartial = ZANATOMY_STRUCTURE_AUDIT.filter((a) => a.presence === "partial").length;
  const auditAbsent = ZANATOMY_STRUCTURE_AUDIT.filter((a) => a.presence === "absent").length;

  const unmet = rows.filter((r) => !r.resource);

  return (
    <div className="h-full overflow-y-auto bg-background">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:py-10 space-y-8">
        {/* Header */}
        <header className="space-y-3">
          <Link
            href="/study"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to study workspace
          </Link>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 rounded-lg bg-[#1D4ED8]/10 p-2 text-[#1D4ED8] dark:text-blue-300">
              <Layers className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
                Visual library &amp; asset governance
              </h1>
              <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
                Every topic in the 19-subject planning inventory, whether it has a functioning
                visual resource, and the verified licence position of each candidate asset. This
                is a separate list from the {studyTopicCount}-topic study knowledge base, so the
                percentages below are not study-workspace progress. Coverage is deliberately
                strict: only medically reviewed resources can ever count as complete, and none are
                reviewed yet.
              </p>
            </div>
          </div>
        </header>

        {/* Honest status banner */}
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>{totals.published} of {totals.topics}</strong> inventoried topics have a
            published visual resource ({totals.resourcePct}% coverage), against the separate
            {" "}<strong>{studyTopicCount}</strong> topics students actually study, and{" "}
            <strong>0</strong> have clinician sign-off. Nothing on this page is a claim of medical
            accuracy. The Z-Anatomy segmented dataset is now integrated with attribution and a
            CC BY-SA notice; it is not clinically reviewed and six required structures are absent.
          </p>
        </div>

        {/* Headline stats */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {[
            { label: "Subjects", value: totals.subjects, icon: BookOpen },
            { label: "Chapters", value: totals.chapters, icon: Layers },
            { label: "Topics inventoried", value: totals.topics, icon: FileCheck2 },
            { label: "Topic resources live", value: totals.published, icon: Box },
            { label: "Medically verified", value: totals.medicallyVerified, icon: BadgeCheck },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-xl border border-border bg-card p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  {label}
                </span>
                <Icon className="h-4 w-4 text-muted-foreground/70" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
                {value.toLocaleString("en-IN")}
              </p>
            </div>
          ))}
        </section>

        {/* Subject coverage */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">Coverage by subject</h2>
              <p className="text-xs text-muted-foreground">
                Independent of uploaded model count: a topic counts only when a resource is live.
              </p>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {curriculum.highYield.toLocaleString("en-IN")} high-yield topics flagged
            </p>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="bg-muted/50 text-[10px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Subject</th>
                  <th className="px-3 py-2.5 font-semibold">Phase</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Chapters</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Topics</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Resources</th>
                  <th className="px-3 py-2.5 font-semibold">Coverage</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Verified</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {subjects.map((s) => (
                  <tr key={s.id} className="align-middle">
                    <td className="px-3 py-2 font-medium text-foreground">{s.name}</td>
                    <td className="px-3 py-2 capitalize text-muted-foreground">{s.phase}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{s.chapters}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{s.topics}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {s.withResource}
                      {s.blocked > 0 && (
                        <span className="ml-1 text-[10px] text-amber-600 dark:text-amber-400">
                          ({s.blocked} blocked)
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-[#1D4ED8]"
                            style={{ width: `${Math.max(s.resourcePct, s.withResource > 0 ? 4 : 0)}%` }}
                          />
                        </div>
                        <span className="tabular-nums text-muted-foreground">{s.resourcePct}%</span>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                      {s.medicallyVerified}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Heart asset comparison */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Heart candidates — licence and geometry
              </h2>
              <p className="text-xs text-muted-foreground">
                Measured values come from the downloaded file or the live catalogue record;
                unmeasured fields say so. Only the Z-Anatomy dataset is integrated, and it is not
                clinically verified.
              </p>
            </div>
            <Link
              href="/library/heart-dataset"
              className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF]"
            >
              Open segmented dataset
              <ExternalLink className="h-3 w-3" />
            </Link>
          </div>

          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[980px] text-left text-xs">
              <thead className="bg-muted/50 text-[10px] uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-3 py-2.5 font-semibold">Candidate</th>
                  <th className="px-3 py-2.5 font-semibold">Licence</th>
                  <th className="px-3 py-2.5 font-semibold">Commercial</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Triangles</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Size</th>
                  <th className="px-3 py-2.5 font-semibold">Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {MEDICAL_ASSETS.map((asset) => {
                  const licence = LICENCES[asset.licenceId];
                  return (
                    <tr key={asset.id}>
                      <td className="px-3 py-2.5">
                        <p className="font-medium text-foreground">{asset.title}</p>
                        <p className="text-[11px] text-muted-foreground">{asset.creator}</p>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                          {asset.licenceId}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 capitalize text-muted-foreground">
                        {licence.commercialUse}
                        {licence.shareAlike && (
                          <span className="ml-1 text-[10px] text-amber-600 dark:text-amber-400">
                            share-alike
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {fmt(asset.geometry.triangles)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {asset.geometry.bytes
                          ? `${(asset.geometry.bytes / 1_000_000).toFixed(1)} MB`
                          : "unknown"}
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            verdictStyles[asset.verdict] ?? "bg-muted text-foreground"
                          }`}
                        >
                          {asset.verdict.replace(/-/g, " ")}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                Licence blockers
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                Visible Heart Lab scans are CC BY-NC and excluded. Sketchfab downloads require an
                authenticated account. Z-Anatomy is CC BY-SA 4.0: the shipped mesh stays under that
                licence with attribution, and legal review of redistribution is still advised.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <Box className="h-3.5 w-3.5 text-blue-600" />
                Geometry blockers
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                The public-domain Visible Human heart is one fused mesh with the lungs and vessels, so
                it cannot support per-structure teaching. NIH heart-library cases are pathology, not
                normal anatomy.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
                Review gap
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                No clinical reviewer has signed any asset or description. Technical validation is
                tracked separately from medical validation throughout.
              </p>
            </div>
          </div>
        </section>

        {/* 25-structure audit */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Z-Anatomy audit against the 25 required structures
              </h2>
              <p className="text-xs text-muted-foreground">
                {auditPresent} segmented · {auditPartial} partial · {auditAbsent} absent
              </p>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {REQUIRED_HEART_STRUCTURES.length} structures required by the brief
            </p>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ZANATOMY_STRUCTURE_AUDIT.map((row) => (
              <div
                key={row.structure}
                className="rounded-lg border border-border bg-card px-3 py-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-foreground">{row.structure}</p>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wide ${presenceStyles[row.presence]}`}
                  >
                    {row.presence}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{row.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Visualisation mix */}
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Visualisation categories assigned
            </h2>
            <p className="text-xs text-muted-foreground">
              Every invented topic has a category; this is an assignment, not implementation.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {(Object.entries(curriculum.byViz) as [string, number][])
              .sort((a, b) => b[1] - a[1])
              .map(([viz, count]) => (
                <div
                  key={viz}
                  className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2"
                >
                  <span className="text-xs text-foreground">
                    {VIZ_LABELS[viz as keyof typeof VIZ_LABELS] ?? viz}
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                    {count}
                  </span>
                </div>
              ))}
          </div>
        </section>

        {/* Unmet topics sample */}
        <section className="space-y-3">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Highest-priority unmet visuals
            </h2>
            <p className="text-xs text-muted-foreground">
              {unmet.length.toLocaleString("en-IN")} topics have no resource yet. This sample shows
              high-yield topics with no published visual.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card divide-y divide-border">
            {unmet
              .filter((r) => r.highYield)
              .slice(0, 12)
              .map((r) => (
                <div
                  key={`${r.subjectId}-${r.chapter}-${r.title}`}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-foreground">{r.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {r.subjectName} · {r.chapter}
                    </p>
                  </div>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    {VIZ_LABELS[r.viz]}
                  </span>
                </div>
              ))}
          </div>
        </section>

        <footer className="border-t border-border pt-4 text-[11px] leading-relaxed text-muted-foreground">
          <p>
            Curriculum inventory: {curriculum.subjects} subjects, {curriculum.chapters} chapters,{" "}
            {curriculum.topics} topics, authored from the standard Indian MBBS structure. NEET-PG and
            INI-CET publish no single official topic list, so this is a planning scaffold, not an
            official syllabus.
          </p>
          <p className="mt-1">
            Asset attribution: Z-Anatomy — The libre 3D atlas of anatomy — CC BY-SA 4.0
            (integrated, mesh remains share-alike); BodyParts3D via open-anatomy-3d — CC BY 4.0.
          </p>
        </footer>
      </div>
    </div>
  );
}
