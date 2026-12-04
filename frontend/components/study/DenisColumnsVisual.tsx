"use client";

// ============================================================
// Denis three-column concept — clinical illustration
//
// A conceptual diagram of spinal stability, not a replacement for the 3D
// vertebral model (SpineLab). Two views: lateral, showing which structures
// belong to each of the three columns; and axial, showing how the columns
// divide the vertebral body and arch. The burst-fracture stage displaces the
// middle column fragment into the canal.
// ============================================================

import { cn } from "@/lib/utils";

interface DenisProps {
  activeStageId: string;
  selectedPartId: string | null;
  onSelectPart: (partId: string) => void;
}

const COLUMN_COLOURS = {
  anterior: { fill: "#164E63", stroke: "#38BDF8", label: "Anterior column" },
  middle: { fill: "#7F1D1D", stroke: "#F87171", label: "Middle column" },
  posterior: { fill: "#4C1D95", stroke: "#C4B5FD", label: "Posterior column" },
};

export default function DenisColumnsVisual({
  activeStageId,
  selectedPartId,
  onSelectPart,
}: DenisProps) {
  const burst = activeStageId === "burst-fracture";

  const fillFor = (column: keyof typeof COLUMN_COLOURS, base: string) =>
    selectedPartId === `${column}-column` ? "#F59E0B" : base;

  const strokeFor = (column: keyof typeof COLUMN_COLOURS) =>
    selectedPartId === `${column}-column`
      ? "#FDE68A"
      : COLUMN_COLOURS[column].stroke;

  return (
    <div className="w-full h-full bg-slate-950 text-slate-100 p-2 flex flex-col gap-1.5 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-1 px-1">
        <span className="text-[11px] font-semibold text-sky-300">
          Denis three-column concept — lateral and axial views
        </span>
        <span
          className={cn(
            "rounded px-1.5 py-0.5 text-[10px] font-mono font-bold",
            burst ? "bg-red-950 text-red-300" : "bg-emerald-950 text-emerald-300"
          )}
        >
          {burst ? "Two columns failed → unstable" : "Intact segment → stable"}
        </span>
      </div>

      {/* Stacked panels keep both views on screen without horizontal clipping. */}
      <svg
        viewBox="0 0 900 430"
        className="w-full h-full shrink-0"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label="Denis three-column classification of the thoracolumbar spine"
      >
        {/* ── Panel A: lateral ─────────────────────────────── */}
        <text x="26" y="18" fill="#94A3B8" fontSize="14" fontWeight="bold">
          A · Lateral view
        </text>

        {[70, 180, 290].map((top, index) => {
          const h = 66;
          const isTarget = burst && index === 1;
          return (
            <g key={top}>
              {/* Disc above the body */}
              {index > 0 && (
                <g>
                  <rect x="92" y={top - 16} width="150" height="13" rx="5" fill="#334155" stroke="#64748B" strokeWidth="0.8" />
                  <line x1="92" y1={top - 9.5} x2="242" y2={top - 9.5} stroke="#94A3B8" strokeWidth="0.7" strokeDasharray="3 3" />
                </g>
              )}

              {/* Anterior column: ALL + anterior two-thirds of the body */}
              <g className="cursor-pointer" onClick={() => onSelectPart("anterior-column")}>
                <path
                  d={`M 92 ${top + 6} Q 84 ${top + h / 2} 92 ${top + h - 6} L 190 ${top + h} L 190 ${top} Z`}
                  fill={fillFor("anterior", COLUMN_COLOURS.anterior.fill)}
                  stroke={strokeFor("anterior")}
                  strokeWidth={selectedPartId === "anterior-column" ? 2.2 : 1.2}
                />
                <path
                  d={`M 88 ${top + 2} L 88 ${top + h - 2}`}
                  stroke="#38BDF8"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </g>

              {/* Middle column: posterior third of body + posterior annulus + PLL */}
              <g
                className="cursor-pointer"
                onClick={() => onSelectPart("middle-column")}
                transform={isTarget ? "translate(-9 0)" : undefined}
              >
                <rect
                  x="190"
                  y={top}
                  width="34"
                  height={h}
                  fill={isTarget ? "#B91C1C" : fillFor("middle", COLUMN_COLOURS.middle.fill)}
                  stroke={isTarget ? "#FCA5A5" : strokeFor("middle")}
                  strokeWidth={isTarget ? 2.4 : 1.2}
                />
                <line x1="225" y1={top} x2="225" y2={top + h} stroke="#F87171" strokeWidth="2.2" />
              </g>

              {/* Vertebral canal and cord */}
              <rect x="228" y={top - 2} width="30" height={h + 4} fill="#0F172A" />
              <line
                x1="243"
                y1={top + 1}
                x2="243"
                y2={top + h - 1}
                stroke="#FDE047"
                strokeWidth={isTarget ? 7 : 5}
                strokeLinecap="round"
                opacity="0.85"
              />

              {/* Posterior column: pedicle, lamina, facet, spinous process, ligaments */}
              <g className="cursor-pointer" onClick={() => onSelectPart("posterior-column")}>
                <path
                  d={`M 224 ${top + 8} L 250 ${top + 4} L 300 ${top + 12} L 300 ${top + 22} L 250 ${top + 22} Z`}
                  fill={fillFor("posterior", COLUMN_COLOURS.posterior.fill)}
                  stroke={strokeFor("posterior")}
                  strokeWidth={selectedPartId === "posterior-column" ? 2.2 : 1.2}
                />
                <path
                  d={`M 300 ${top + 12} L 356 ${top + 26} L 356 ${top + 34} L 300 ${top + 24} Z`}
                  fill={fillFor("posterior", COLUMN_COLOURS.posterior.fill)}
                  stroke={strokeFor("posterior")}
                  strokeWidth={selectedPartId === "posterior-column" ? 2.2 : 1.2}
                />
                <circle cx="300" cy={top + 17} r="6" fill="#0B1120" stroke={strokeFor("posterior")} strokeWidth="1.2" />
              </g>

              {/* Level label */}
              <text x="58" y={top + h / 2 + 4} fill="#94A3B8" fontSize="13">
                {index === 0 ? "T11" : index === 1 ? "T12" : "L1"}
              </text>
            </g>
          );
        })}

        {/* Ligament leaders */}
        <g stroke="#64748B" strokeWidth="0.8" fill="none">
          <path d="M 86 62 L 62 54" />
          <path d="M 227 352 L 258 372" />
        </g>
        <text x="10" y="48" fill="#38BDF8" fontSize="12">ALL</text>
        <text x="258" y="390" fill="#F87171" fontSize="12">PLL</text>
        <text x="140" y="408" fill="#94A3B8" fontSize="12">Intervertebral disc (annulus + nucleus)</text>

        {burst && (
          <g>
            <path d="M 172 214 L 214 214" stroke="#FCA5A5" strokeWidth="2" markerEnd="url(#arrowRed)" />
            <text x="40" y="426" fill="#FCA5A5" fontSize="12" fontWeight="bold">
              Middle-column fragment retropulsed into the canal (burst fracture)
            </text>
          </g>
        )}

        {/* ── Panel B: axial ──────────────────────────────── */}
        <g transform="translate(462 22)">
          <text x="0" y="0" fill="#94A3B8" fontSize="14" fontWeight="bold">
            B · Axial view (superior)
          </text>

          {/* Vertebral body: anterior two-thirds / posterior third.
              Anterior is up, so the canal and arch lie below the body. */}
          <g className="cursor-pointer" onClick={() => onSelectPart("anterior-column")}>
            <ellipse
              cx="138"
              cy="106"
              rx="76"
              ry="50"
              fill={fillFor("anterior", COLUMN_COLOURS.anterior.fill)}
              stroke={strokeFor("anterior")}
              strokeWidth={selectedPartId === "anterior-column" ? 2.4 : 1.3}
            />
            <text x="96" y="92" fill="#BAE6FD" fontSize="12" fontWeight="bold">Anterior 2/3</text>
          </g>
          <g className="cursor-pointer" onClick={() => onSelectPart("middle-column")}>
            <path
              d="M 62 106 Q 62 156 138 156 Q 214 156 214 106 L 188 106 Q 188 138 138 138 Q 88 138 88 106 Z"
              fill={burst ? "#B91C1C" : fillFor("middle", COLUMN_COLOURS.middle.fill)}
              stroke={burst ? "#FCA5A5" : strokeFor("middle")}
              strokeWidth={burst ? 2.4 : 1.3}
            />
            <text x="90" y="150" fill="#FECACA" fontSize="11">posterior 1/3</text>
          </g>

          {/* Canal and cord, posterior to the body */}
          <circle cx="138" cy="190" r="26" fill="#0F172A" stroke="#475569" strokeWidth="1" />
          <circle cx="138" cy="190" r="10" fill="#FEF3C7" opacity="0.85" />
          <text x="176" y="216" fill="#FDE047" fontSize="11">cord</text>

          {/* Posterior arch: pedicles, laminae, facets, transverse, spinous */}
          <g className="cursor-pointer" onClick={() => onSelectPart("posterior-column")}>
            <rect x="98" y="160" width="18" height="46" fill={fillFor("posterior", "#4C1D95")} stroke={strokeFor("posterior")} strokeWidth="1.1" />
            <rect x="160" y="160" width="18" height="46" fill={fillFor("posterior", "#4C1D95")} stroke={strokeFor("posterior")} strokeWidth="1.1" />
            <path
              d="M 102 206 L 138 248 L 174 206 L 158 206 L 138 228 L 118 206 Z"
              fill={fillFor("posterior", COLUMN_COLOURS.posterior.fill)}
              stroke={strokeFor("posterior")}
              strokeWidth={selectedPartId === "posterior-column" ? 2.4 : 1.3}
            />
            <path
              d="M 130 244 L 146 244 L 150 280 L 132 280 Z"
              fill={fillFor("posterior", COLUMN_COLOURS.posterior.fill)}
              stroke={strokeFor("posterior")}
              strokeWidth="1.1"
            />
            <ellipse cx="44" cy="140" rx="22" ry="9" fill={fillFor("posterior", "#4C1D95")} stroke={strokeFor("posterior")} strokeWidth="1" />
            <ellipse cx="232" cy="140" rx="22" ry="9" fill={fillFor("posterior", "#4C1D95")} stroke={strokeFor("posterior")} strokeWidth="1" />
            <circle cx="104" cy="172" r="7" fill="#0B1120" stroke={strokeFor("posterior")} strokeWidth="1.1" />
            <circle cx="172" cy="172" r="7" fill="#0B1120" stroke={strokeFor("posterior")} strokeWidth="1.1" />
            <text x="240" y="124" fill="#C4B5FD" fontSize="11">transverse</text>
            <text x="180" y="278" fill="#C4B5FD" fontSize="11">spinous</text>
          </g>

          {/* Burst fragment intruding into the canal */}
          {burst && (
            <g>
              <path d="M 120 158 L 158 162 L 150 186 L 124 180 Z" fill="#7F1D1D" stroke="#FCA5A5" strokeWidth="1.4" />
              <path d="M 210 168 L 162 174" stroke="#FCA5A5" strokeWidth="1.6" markerEnd="url(#arrowRed)" />
              <text x="198" y="160" fill="#FECACA" fontSize="11">retropulsion</text>
            </g>
          )}

          {/* Column brackets */}
          <g fontSize="11.5" fill="#E2E8F0">
            <line x1="20" y1="58" x2="20" y2="154" stroke="#38BDF8" strokeWidth="2" />
            <text x="4" y="44" fill="#7DD3FC">Anterior</text>
            <line x1="326" y1="112" x2="326" y2="158" stroke="#F87171" strokeWidth="2" />
            <text x="334" y="140" fill="#FCA5A5">Middle</text>
            <line x1="326" y1="186" x2="326" y2="280" stroke="#C4B5FD" strokeWidth="2" />
            <text x="334" y="238" fill="#C4B5FD">Posterior</text>
          </g>
        </g>

        <defs>
          <marker id="arrowRed" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 z" fill="#FCA5A5" />
          </marker>
        </defs>

        {/* Legend / teaching strip */}
        <g transform="translate(462 320)">
          <text x="0" y="0" fill="#94A3B8" fontSize="13" fontWeight="bold">
            What each column contains
          </text>
          {[
            ["#38BDF8", "Anterior", "ALL · anterior 2/3 of body · anterior annulus"],
            ["#F87171", "Middle", "PLL · posterior 1/3 of body · posterior annulus"],
            ["#C4B5FD", "Posterior", "pedicles, laminae, facets, spinous process, posterior ligaments"],
          ].map(([colour, name, contents], index) => (
            <g key={name} transform={`translate(0 ${18 + index * 21})`}>
              <rect x="0" y="0" width="12" height="12" rx="2" fill={colour} />
              <text x="18" y="11" fill="#E2E8F0" fontSize="12" fontWeight="bold">{name}</text>
              <text x="96" y="11" fill="#94A3B8" fontSize="11">{contents}</text>
            </g>
          ))}
          <text x="0" y="96" fill="#94A3B8" fontSize="11">
            Instability needs failure of ≥2 columns, one of which is the middle column.
          </text>
        </g>
      </svg>

      <p className="px-1 text-[10px] leading-relaxed text-slate-400">
        Conceptual clinical diagram of the Denis classification — click a column to read its contents. The
        interactive bony anatomy is in Anatomy → Vertebral Column &amp; Spinal Cord.
      </p>
    </div>
  );
}
