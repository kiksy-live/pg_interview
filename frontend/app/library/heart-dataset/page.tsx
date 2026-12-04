import Link from "next/link";
import { ArrowLeft, CircleAlert, ExternalLink, ShieldAlert } from "lucide-react";
import HeartDatasetPanel from "@/components/anatomy/HeartDatasetPanel";
import { ZANATOMY_STRUCTURE_AUDIT } from "@/data/assets/registry";

export const metadata = {
  title: "Segmented heart dataset — anatomy review",
  description:
    "Eighteen real segmented cardiac structures from the Z-Anatomy atlas, with attribution and known limitations.",
};

const presenceStyles = {
  segmented: "text-emerald-700 dark:text-emerald-400",
  partial: "text-amber-700 dark:text-amber-400",
  absent: "text-red-700 dark:text-red-400",
  unknown: "text-muted-foreground",
} as const;

export default function HeartDatasetPage() {
  return (
    <div className="h-full overflow-y-auto bg-background">
      <div className="mx-auto max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:py-9">
        <header className="space-y-3">
          <Link
            href="/library"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to visual library
          </Link>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Segmented cadaveric heart dataset
            </h1>
            <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
              18 structures that are genuinely separated in the source dataset — four chambers,
              four valves (two incomplete), papillary muscles, great vessels and coronary vessels.
              Select, hide or isolate a structure to inspect it. This viewer is a dataset review
              surface; the guided laboratory remains the primary teaching model.
            </p>
          </div>
        </header>

        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Not clinically reviewed, and not a complete heart: chordae tendineae, separate septa,
            two valve leaflets, endocardial/epicardial layers, pericardium and the conduction
            system are absent. The surface is segmentation-grade, not a dissection photograph.
          </p>
        </div>

        <HeartDatasetPanel />

        <section className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-4">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              Licence &amp; attribution
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Z-Anatomy — The libre 3D atlas of anatomy — <strong>CC BY-SA 4.0</strong>. Gauthier
              Kervyn (design, 3D, anatomy), Marcin Zielinski (script); models derived from
              BodyParts3D. The mesh remains under CC BY-SA 4.0 and may be redistributed under that
              licence; the application code is unaffected. Licence text ships at{" "}
              <code className="rounded bg-muted px-1 py-0.5">
                /models/heart-zanatomy-LICENSE.txt
              </code>
              .
            </p>
            <a
              href="https://github.com/LluisV/Z-Anatomy"
              target="_blank"
              rel="noreferrer noopener"
              className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline dark:text-blue-300"
            >
              Source repository
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <h2 className="text-sm font-semibold text-foreground">Measured geometry</h2>
            <dl className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
              {[
                ["Triangles", "234,621"],
                ["Vertices", "123,767"],
                ["Meshes / nodes", "18 / 18"],
                ["Materials / textures", "10 / 0"],
                ["File size", "4.93 MB"],
                ["Bounds", "13.5 × 16.8 × 13.2 cm"],
              ].map(([term, value]) => (
                <div key={term} className="contents">
                  <dt className="text-muted-foreground">{term}</dt>
                  <dd className="tabular-nums text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Measured with <code>scripts/assets/inspect-glb.mjs</code>; SHA-256 recorded in{" "}
              <code>docs/heart-asset/geometry-report.json</code>.
            </p>
          </div>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-foreground">
            Coverage against the 25 required structures
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {ZANATOMY_STRUCTURE_AUDIT.map((row) => (
              <div key={row.structure} className="rounded-lg border border-border bg-card px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-foreground">{row.structure}</p>
                  <span
                    className={`text-[10px] font-bold uppercase ${presenceStyles[row.presence]}`}
                  >
                    {row.presence}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{row.note}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
