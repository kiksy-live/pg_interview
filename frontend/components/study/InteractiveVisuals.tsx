"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import DenisSpineVisual from "@/components/anatomy/DenisScene";

interface InteractiveVisualsProps {
  modelType?:
    | "cardiac-cycle"
    | "skull-foramina"
    | "apoptosis-pathway"
    | "thoracolumbar-spine"
    | "spine-lab"
    | "eye-orbit"
    | "tetralogy-fallot";
  isPlaying: boolean;
  activeStageId: string;
  selectedPartId: string | null;
  onSelectPart: (partId: string) => void;
  onSelectStage: (stageId: string) => void;
  /** Bumped by the viewer's Reset View button (3D diagrams only). */
  resetSignal?: number;
}

// ── 1. Cardiac Cycle — Wiggers Diagram + Valve Synchronizer ─────────
function CardiacCycleVisual({
  isPlaying,
  activeStageId,
  selectedPartId,
  onSelectPart,
  onSelectStage,
}: Omit<InteractiveVisualsProps, "modelType">) {
  const [progress, setProgress] = useState(0); // 0..100 across 0.8s cardiac cycle

  useEffect(() => {
    if (!isPlaying) {
      if (activeStageId === "isovolumetric-contraction") setProgress(14);
      else if (activeStageId === "ventricular-ejection") setProgress(35);
      else if (activeStageId === "isovolumetric-relaxation") setProgress(58);
      else setProgress(82);
      return;
    }
    const id = setInterval(() => {
      setProgress((p) => (p + 1.1) % 100);
    }, 50);
    return () => clearInterval(id);
  }, [isPlaying, activeStageId]);

  const phaseInfo =
    progress < 22
      ? {
          name: "Isovolumetric Contraction",
          sound: "S1 (Lub) — M1 + T1",
          mitral: "CLOSED",
          aortic: "CLOSED",
          lvP: "8 -> 80 mmHg",
          jvp: "c-wave",
        }
      : progress < 50
      ? {
          name: "Ventricular Ejection",
          sound: "Silent (Ejection murmur if AS)",
          mitral: "CLOSED",
          aortic: "OPEN",
          lvP: "80 -> 120 -> 100 mmHg",
          jvp: "x-descent",
        }
      : progress < 68
      ? {
          name: "Isovolumetric Relaxation",
          sound: "S2 (Dub) — A2 + P2",
          mitral: "CLOSED",
          aortic: "CLOSED",
          lvP: "100 -> 8 mmHg",
          jvp: "v-wave peak",
        }
      : {
          name: "Rapid Filling & Atrial Kick",
          sound: "S3 (filling) / S4 (atrial kick)",
          mitral: "OPEN",
          aortic: "CLOSED",
          lvP: "2 -> 8 mmHg",
          jvp: "y-descent -> a-wave",
        };

  const cursorX = 40 + (progress / 100) * 520;

  return (
    <div className="w-full h-full bg-slate-950 text-slate-100 p-3 sm:p-4 flex flex-col justify-between gap-2 overflow-y-auto">
      {/* Live Status Telemetry Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[11px]">
        <div className="rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1.5">
          <span className="text-slate-400 block text-[10px]">Current Phase</span>
          <span className="font-semibold text-blue-400 truncate block">
            {phaseInfo.name}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onSelectPart("mitral-valve")}
          className={cn(
            "rounded-lg border px-2.5 py-1.5 text-left transition-colors",
            selectedPartId === "mitral-valve"
              ? "bg-amber-950/60 border-amber-500"
              : "bg-slate-900 border-slate-800 hover:border-slate-700"
          )}
        >
          <span className="text-slate-400 block text-[10px]">Mitral Valve</span>
          <span
            className={cn(
              "font-mono font-bold",
              phaseInfo.mitral === "OPEN" ? "text-emerald-400" : "text-rose-400"
            )}
          >
            {phaseInfo.mitral}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onSelectPart("aortic-valve")}
          className={cn(
            "rounded-lg border px-2.5 py-1.5 text-left transition-colors",
            selectedPartId === "aortic-valve"
              ? "bg-amber-950/60 border-amber-500"
              : "bg-slate-900 border-slate-800 hover:border-slate-700"
          )}
        >
          <span className="text-slate-400 block text-[10px]">Aortic Valve</span>
          <span
            className={cn(
              "font-mono font-bold",
              phaseInfo.aortic === "OPEN" ? "text-emerald-400" : "text-rose-400"
            )}
          >
            {phaseInfo.aortic}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onSelectPart("right-atrium")}
          className={cn(
            "rounded-lg border px-2.5 py-1.5 text-left transition-colors",
            selectedPartId === "right-atrium"
              ? "bg-amber-950/60 border-amber-500"
              : "bg-slate-900 border-slate-800 hover:border-slate-700"
          )}
        >
          <span className="text-slate-400 block text-[10px]">Sound · JVP</span>
          <span className="font-mono font-semibold text-amber-300 truncate block">
            {phaseInfo.sound.split(" ")[0]} · {phaseInfo.jvp}
          </span>
        </button>
      </div>

      {/* Synchronized Wiggers Diagram SVG */}
      <svg viewBox="0 0 600 225" className="w-full flex-1 min-h-[150px]">
        {/* Phase background bands */}
        <rect
          x="40"
          y="10"
          width="114"
          height="195"
          fill="#1E3A8A"
          opacity={progress < 22 ? 0.28 : 0.08}
          className="cursor-pointer"
          onClick={() => onSelectStage("isovolumetric-contraction")}
        />
        <rect
          x="154"
          y="10"
          width="146"
          height="195"
          fill="#991B1B"
          opacity={progress >= 22 && progress < 50 ? 0.28 : 0.08}
          className="cursor-pointer"
          onClick={() => onSelectStage("ventricular-ejection")}
        />
        <rect
          x="300"
          y="10"
          width="94"
          height="195"
          fill="#78350F"
          opacity={progress >= 50 && progress < 68 ? 0.28 : 0.08}
          className="cursor-pointer"
          onClick={() => onSelectStage("isovolumetric-relaxation")}
        />
        <rect
          x="394"
          y="10"
          width="166"
          height="195"
          fill="#065F46"
          opacity={progress >= 68 ? 0.28 : 0.08}
          className="cursor-pointer"
          onClick={() => onSelectStage("ventricular-filling")}
        />

        {/* Grid lines */}
        <line x1="40" y1="125" x2="560" y2="125" stroke="#334155" strokeDasharray="3 3" />
        <line x1="40" y1="170" x2="560" y2="170" stroke="#334155" strokeDasharray="3 3" />

        {/* Labels */}
        <text x="8" y="34" fill="#94A3B8" fontSize="9">120</text>
        <text x="12" y="75" fill="#94A3B8" fontSize="9">80</text>
        <text x="12" y="122" fill="#94A3B8" fontSize="9">10</text>
        <text x="8" y="160" fill="#38BDF8" fontSize="9">Vol</text>
        <text x="8" y="196" fill="#FBBF24" fontSize="9">JVP</text>

        {/* Aortic Pressure Curve (Dicrotic notch at x=300) */}
        <path
          d="M 40 72 L 154 72 C 185 30, 240 24, 300 58 L 312 48 C 350 60, 460 68, 560 72"
          fill="none"
          stroke="#F87171"
          strokeWidth="2.5"
        />
        <text x="200" y="24" fill="#F87171" fontSize="9" fontWeight="bold">
          Aortic Pressure (Dicrotic Notch = A2)
        </text>

        {/* Left Ventricular Pressure Curve */}
        <path
          d="M 40 116 L 90 116 C 115 110, 140 85, 154 72 C 185 26, 240 22, 300 60 C 330 98, 360 116, 394 120 L 560 116"
          fill="none"
          stroke="#60A5FA"
          strokeWidth="2.5"
        />
        <text x="72" y="102" fill="#60A5FA" fontSize="9" fontWeight="bold">
          LV Pressure
        </text>

        {/* LV Volume Curve */}
        <path
          d="M 40 142 L 154 142 C 200 155, 250 172, 300 174 L 394 174 C 430 150, 480 146, 560 142"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="2"
        />

        {/* JVP (a, c, v) */}
        <path
          d="M 40 194 L 68 182 L 90 194 L 118 184 L 165 198 L 285 180 L 340 198 L 520 194 L 542 182 L 560 194"
          fill="none"
          stroke="#FBBF24"
          strokeWidth="1.8"
        />
        <text x="64" y="179" fill="#FBBF24" fontSize="9">a</text>
        <text x="115" y="180" fill="#FBBF24" fontSize="9">c</text>
        <text x="282" y="177" fill="#FBBF24" fontSize="9">v</text>

        {/* S1 & S2 markers */}
        <circle cx="95" cy="212" r="7" fill="#3B82F6" />
        <text x="90" y="215" fill="#FFF" fontSize="8" fontWeight="bold">S1</text>
        <circle cx="300" cy="212" r="7" fill="#EF4444" />
        <text x="295" y="215" fill="#FFF" fontSize="8" fontWeight="bold">S2</text>

        {/* Live Playhead */}
        <line
          x1={cursorX}
          y1="10"
          x2={cursorX}
          y2="215"
          stroke="#F59E0B"
          strokeWidth="2"
        />
        <circle cx={cursorX} cy="10" r="4" fill="#F59E0B" />
      </svg>
    </div>
  );
}

// ── 2. Cranial Base & Skull Foramina Atlas ─────────────────────────
function SkullForaminaVisual({
  activeStageId,
  selectedPartId,
  onSelectPart,
}: Omit<InteractiveVisualsProps, "modelType" | "isPlaying" | "onSelectStage">) {
  const foramina = [
    { id: "optic-canal", cx: 255, cy: 76, label: "Optic Canal", sub: "CN II + Ophth. Art", fossa: "middle-fossa", color: "#38BDF8" },
    { id: "foramen-ovale", cx: 222, cy: 118, label: "Foramen Ovale", sub: "MALE (V3)", fossa: "middle-fossa", color: "#10B981" },
    { id: "foramen-spinosum", cx: 196, cy: 132, label: "F. Spinosum", sub: "MMA", fossa: "middle-fossa", color: "#EF4444" },
    { id: "jugular-foramen", cx: 242, cy: 174, label: "Jugular Foramen", sub: "CN IX, X, XI + IJV", fossa: "posterior-fossa", color: "#A855F7" },
  ];

  return (
    <div className="w-full h-full bg-slate-950 text-slate-100 p-3 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between text-[11px] px-1">
        <span className="text-slate-300 font-medium">
          Internal Cranial Base (Superior View) — Click any foramen
        </span>
        <span className="font-mono text-amber-400">
          {activeStageId === "middle-fossa"
            ? "Focus: Middle Cranial Fossa"
            : activeStageId === "posterior-fossa"
            ? "Focus: Posterior Cranial Fossa"
            : "All 3 Cranial Fossae"}
        </span>
      </div>

      <svg viewBox="0 0 600 245" className="w-full flex-1">
        {/* Cranial vault outline */}
        <ellipse cx="300" cy="124" rx="145" ry="108" fill="#1E293B" stroke="#475569" strokeWidth="2.5" />

        {/* Anterior Cranial Fossa */}
        <path
          d="M 185 78 Q 300 45 415 78 Q 360 95 300 88 Q 240 95 185 78 Z"
          fill="#0F172A"
          stroke="#334155"
        />
        <text x="300" y="54" textAnchor="middle" fill="#94A3B8" fontSize="10" fontWeight="bold">
          ANTERIOR CRANIAL FOSSA (Cribriform Plate - CN I)
        </text>

        {/* Middle Cranial Fossa / Sphenoid Butterfly */}
        <path
          d="M 162 118 Q 225 84 300 100 Q 375 84 438 118 Q 380 150 300 138 Q 220 150 162 118 Z"
          fill={activeStageId === "middle-fossa" ? "#1E3A8A" : "#172554"}
          opacity="0.7"
          stroke="#3B82F6"
          strokeWidth="1.5"
        />
        <text x="300" y="122" textAnchor="middle" fill="#93C5FD" fontSize="9" fontWeight="bold">
          Sella Turcica (Middle Fossa)
        </text>

        {/* Posterior Cranial Fossa */}
        <path
          d="M 176 160 Q 300 144 424 160 Q 385 218 300 222 Q 215 218 176 160 Z"
          fill={activeStageId === "posterior-fossa" ? "#4C1D95" : "#2E1065"}
          opacity="0.55"
          stroke="#8B5CF6"
          strokeWidth="1.5"
        />

        {/* Foramen Magnum */}
        <circle cx="300" cy="188" r="22" fill="#020617" stroke="#CBD5E1" strokeWidth="2" />
        <text x="300" y="191" textAnchor="middle" fill="#E2E8F0" fontSize="8" fontWeight="bold">
          F. Magnum
        </text>

        {/* Interactive Foramina (mirrored & labeled) */}
        {foramina.map((f) => {
          const isSel = selectedPartId === f.id;
          return (
            <g
              key={f.id}
              className="cursor-pointer"
              onClick={() => onSelectPart(f.id)}
            >
              {/* Symmetric partner on right */}
              <circle cx={600 - f.cx} cy={f.cy} r={isSel ? 7 : 5} fill={f.color} opacity="0.45" />
              {/* Primary clickable foramen */}
              <circle
                cx={f.cx}
                cy={f.cy}
                r={isSel ? 9 : 6.5}
                fill={f.color}
                stroke={isSel ? "#FBBF24" : "#FFFFFF"}
                strokeWidth={isSel ? 2.5 : 1.2}
              />
              <line x1={f.cx} y1={f.cy} x2={f.cx - 58} y2={f.cy} stroke={f.color} strokeWidth="1" strokeDasharray="2 2" />
              <rect x={f.cx - 178} y={f.cy - 12} width="118" height="24" rx="5" fill="#0F172A" stroke={isSel ? "#FBBF24" : f.color} strokeWidth="1.2" />
              <text x={f.cx - 119} y={f.cy - 1} textAnchor="middle" fill="#F8FAFC" fontSize="8.5" fontWeight="bold">
                {f.label}
              </text>
              <text x={f.cx - 119} y={f.cy + 9} textAnchor="middle" fill="#CBD5E1" fontSize="7.5">
                {f.sub}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ── 3. Apoptosis — Intrinsic vs Extrinsic Cascade ──────────────────
function ApoptosisVisual({
  isPlaying,
  activeStageId,
  selectedPartId,
  onSelectPart,
}: Omit<InteractiveVisualsProps, "modelType" | "onSelectStage">) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!isPlaying) return;
    const id = setInterval(() => setStep((s) => (s + 1) % 3), 1200);
    return () => clearInterval(id);
  }, [isPlaying]);

  return (
    <div className="w-full h-full bg-slate-950 text-slate-100 p-3 flex flex-col justify-between gap-2">
      <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] sm:text-[11px] px-1">
        <span className="text-orange-400 font-semibold">Intrinsic (Mitochondrial)</span>
        <span className="hidden sm:inline text-slate-400">Click any complex for NEET PG note</span>
        <span className="text-purple-400 font-semibold">Extrinsic (Death Receptor)</span>
      </div>

      <svg viewBox="0 0 600 230" className="w-full flex-1">
        {/* Intrinsic side */}
        <rect x="35" y="12" width="210" height="32" rx="6" fill="#1E293B" stroke="#475569" />
        <text x="140" y="31" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontWeight="bold">
          DNA Damage / ER Stress / p53
        </text>

        <line x1="140" y1="44" x2="140" y2="62" stroke={step === 0 ? "#F97316" : "#475569"} strokeWidth="2.5" />

        <g className="cursor-pointer" onClick={() => onSelectPart("mitochondria")}>
          <rect
            x="25"
            y="62"
            width="230"
            height="42"
            rx="16"
            fill={selectedPartId === "mitochondria" ? "#7C2D12" : "#431407"}
            stroke={selectedPartId === "mitochondria" || activeStageId === "intrinsic-trigger" ? "#F97316" : "#EA580C"}
            strokeWidth="2"
          />
          <text x="140" y="80" textAnchor="middle" fill="#FED7AA" fontSize="10" fontWeight="bold">
            Mitochondria: Bax/Bak Pore (Blocked by Bcl-2)
          </text>
          <text x="140" y="95" textAnchor="middle" fill="#FDBA74" fontSize="9">
            Releases Cytochrome c + Smac/DIABLO
          </text>
        </g>

        <line x1="140" y1="104" x2="140" y2="124" stroke={step === 1 ? "#3B82F6" : "#475569"} strokeWidth="2.5" />

        <g className="cursor-pointer" onClick={() => onSelectPart("apoptosome-complex")}>
          <rect
            x="30"
            y="124"
            width="220"
            height="38"
            rx="8"
            fill={selectedPartId === "apoptosome-complex" ? "#1E3A8A" : "#172554"}
            stroke={selectedPartId === "apoptosome-complex" || activeStageId === "apoptosome" ? "#60A5FA" : "#2563EB"}
            strokeWidth="2"
          />
          <text x="140" y="141" textAnchor="middle" fill="#DBEAFE" fontSize="10" fontWeight="bold">
            Apoptosome (Cyt c + APAF-1 + dATP)
          </text>
          <text x="140" y="154" textAnchor="middle" fill="#93C5FD" fontSize="9">
            Activates Initiator Caspase-9
          </text>
        </g>

        {/* Extrinsic side */}
        <rect x="355" y="12" width="210" height="32" rx="6" fill="#1E293B" stroke="#475569" />
        <text x="460" y="31" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontWeight="bold">
          FasL (CD95L) / TNF-alpha
        </text>

        <line x1="460" y1="44" x2="460" y2="62" stroke={step === 0 ? "#A855F7" : "#475569"} strokeWidth="2.5" />

        <g className="cursor-pointer" onClick={() => onSelectPart("fas-receptor")}>
          <rect
            x="345"
            y="62"
            width="230"
            height="42"
            rx="8"
            fill={selectedPartId === "fas-receptor" ? "#581C87" : "#3B0764"}
            stroke={selectedPartId === "fas-receptor" || activeStageId === "extrinsic-disc" ? "#C084FC" : "#7C3AED"}
            strokeWidth="2"
          />
          <text x="460" y="80" textAnchor="middle" fill="#F3E8FF" fontSize="10" fontWeight="bold">
            Fas (CD95) Death Receptor + FADD
          </text>
          <text x="460" y="95" textAnchor="middle" fill="#D8B4FE" fontSize="9">
            Forms DISC -&gt; Activates Caspase-8
          </text>
        </g>

        {/* Converging arrows to Executioner Caspase-3 */}
        <path d="M 140 162 L 140 176 L 260 184" fill="none" stroke={step === 2 ? "#10B981" : "#64748B"} strokeWidth="2.5" />
        <path d="M 460 104 L 460 176 L 340 184" fill="none" stroke={step === 2 ? "#10B981" : "#64748B"} strokeWidth="2.5" />

        <rect x="175" y="176" width="250" height="44" rx="10" fill="#064E3B" stroke="#10B981" strokeWidth="2" />
        <text x="300" y="195" textAnchor="middle" fill="#D1FAE5" fontSize="10.5" fontWeight="bold">
          Executioner Caspase-3 / 6 / 7
        </text>
        <text x="300" y="210" textAnchor="middle" fill="#6EE7B7" fontSize="9">
          180 bp DNA Laddering · Apoptotic Bodies · NO Inflammation
        </text>
      </svg>
    </div>
  );
}

// ── 4. Tetralogy of Fallot Hemodynamic Shunt ───────────────────────
function TetralogyFallotVisual({
  isPlaying,
  activeStageId,
  selectedPartId,
  onSelectPart,
}: Omit<InteractiveVisualsProps, "modelType" | "onSelectStage">) {
  const isSpell = activeStageId === "tet-spell";

  return (
    <div className="w-full h-full bg-slate-950 text-slate-100 p-3 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between text-[11px] px-1">
        <span className="font-semibold text-blue-400">
          {isSpell ? "Hypercyanotic Spell: Infundibular Spasm -> High R->L Shunt" : "4 Structural Components of TOF (Coeur en Sabot)"}
        </span>
      </div>

      <svg viewBox="0 0 600 230" className="w-full flex-1">
        {/* RV (Hypertrophied) */}
        <g className="cursor-pointer" onClick={() => onSelectPart("rvh")}>
          <path
            d="M 155 95 L 285 95 L 285 195 Q 155 205 140 140 Z"
            fill={selectedPartId === "rvh" ? "#1E40AF" : "#1E3A8A"}
            stroke="#60A5FA"
            strokeWidth="6"
          />
          <text x="210" y="152" textAnchor="middle" fill="#DBEAFE" fontSize="10" fontWeight="bold">
            RV Hypertrophy
          </text>
          <text x="210" y="166" textAnchor="middle" fill="#93C5FD" fontSize="8.5">
            (Boot-shaped apex)
          </text>
        </g>

        {/* LV */}
        <path d="M 315 95 L 435 95 Q 445 170 315 195 Z" fill="#7F1D1D" stroke="#F87171" strokeWidth="3" />
        <text x="372" y="152" textAnchor="middle" fill="#FEE2E2" fontSize="10" fontWeight="bold">LV</text>

        {/* Malaligned VSD gap */}
        <g className="cursor-pointer" onClick={() => onSelectPart("vsd-overriding")}>
          <rect x="285" y="135" width="30" height="60" fill="#334155" />
          <rect x="285" y="95" width="30" height="36" fill="#0F172A" stroke="#FBBF24" strokeDasharray="3 2" />
          <text x="300" y="116" textAnchor="middle" fill="#FDE68A" fontSize="8.5" fontWeight="bold">VSD</text>
        </g>

        {/* Overriding Aorta */}
        <g className="cursor-pointer" onClick={() => onSelectPart("vsd-overriding")}>
          <path d="M 272 95 L 272 28 L 328 28 L 328 95" fill="#991B1B" stroke="#F87171" strokeWidth="2.5" />
          <text x="300" y="52" textAnchor="middle" fill="#FFF" fontSize="9.5" fontWeight="bold">Overriding</text>
          <text x="300" y="65" textAnchor="middle" fill="#FFF" fontSize="9.5" fontWeight="bold">Aorta</text>
        </g>

        {/* Narrowed RVOT / Pulmonary Stenosis */}
        <g className="cursor-pointer" onClick={() => onSelectPart("rvot-stenosis")}>
          <path
            d={isSpell ? "M 175 95 L 188 28 L 210 28 L 222 95" : "M 165 95 L 182 28 L 215 28 L 232 95"}
            fill="#1D4ED8"
            stroke="#38BDF8"
            strokeWidth="2.5"
          />
          <text x="115" y="45" fill="#38BDF8" fontSize="9" fontWeight="bold">
            RVOT / Pulm. Stenosis
          </text>
          <text x="115" y="58" fill="#94A3B8" fontSize="8">
            {isSpell ? "(Severe spasm!)" : "(Determines cyanosis)"}
          </text>
        </g>

        {/* R -> L Shunt Arrow */}
        <path
          d="M 245 122 Q 290 112 300 78"
          fill="none"
          stroke="#A855F7"
          strokeWidth={isSpell ? "5" : "3"}
          strokeDasharray={isPlaying ? "6 4" : undefined}
        />
        <text x="455" y="108" fill="#D8B4FE" fontSize="9" fontWeight="bold">
          R -&gt; L Shunt into Aorta
        </text>
        <text x="455" y="122" fill="#94A3B8" fontSize="8">
          Squatting / Knee-chest increases SVR
        </text>
        <text x="455" y="134" fill="#94A3B8" fontSize="8">
          -&gt; decreases R-&gt;L shunt
        </text>
      </svg>
    </div>
  );
}

// ── 5. Denis 3-Column Spine & Burst Fracture ───────────────────────
// Real mesh scene: vertebrae, discs and ligaments come from
// /models/spine/denis-l1-l3.glb with the surfaces in lib/three/denis-materials.
// The 2D column diagram survives only as the asset-missing fallback inside it.
const SpineVisual = DenisSpineVisual;

// ── 6. Extraocular Muscles — Clinical H-Test & Nerve Palsy ─────────
function EyeOrbitVisual({
  selectedPartId,
  onSelectPart,
}: Omit<InteractiveVisualsProps, "modelType" | "isPlaying" | "activeStageId" | "onSelectStage">) {
  const vectors = [
    { id: "superior-oblique", x: 135, y: 165, label: "SO (CN IV)", sub: "Down & In · Intorsion", color: "#10B981" },
    { id: "lateral-rectus", x: 455, y: 112, label: "LR (CN VI)", sub: "Pure Abduction", color: "#38BDF8" },
    { id: "macula-fovea", x: 295, y: 112, label: "Macula & Fovea", sub: "Cones · CRAO Cherry-Red Spot", color: "#EF4444" },
  ];

  return (
    <div className="w-full h-full bg-slate-950 text-slate-100 p-3 flex flex-col justify-between gap-2">
      <div className="flex items-center justify-between text-[11px] px-1">
        <span className="font-semibold text-sky-400">
          Right Eye Clinical H-Test Vectors (LR6 SO4, rest CN3)
        </span>
      </div>

      <svg viewBox="0 0 600 225" className="w-full flex-1">
        {/* H-test frame */}
        <line x1="165" y1="45" x2="165" y2="180" stroke="#334155" strokeWidth="2" />
        <line x1="425" y1="45" x2="425" y2="180" stroke="#334155" strokeWidth="2" />
        <line x1="165" y1="112" x2="425" y2="112" stroke="#334155" strokeWidth="2" />

        {/* Static CN3 muscles */}
        <text x="165" y="34" textAnchor="middle" fill="#94A3B8" fontSize="9.5">IO (CN III) - Up &amp; In</text>
        <text x="425" y="34" textAnchor="middle" fill="#94A3B8" fontSize="9.5">SR (CN III) - Up &amp; Out</text>
        <text x="425" y="196" textAnchor="middle" fill="#94A3B8" fontSize="9.5">IR (CN III) - Down &amp; Out</text>
        <text x="115" y="115" textAnchor="middle" fill="#94A3B8" fontSize="9.5">MR (CN III)</text>

        {/* Central Globe */}
        <circle cx="295" cy="112" r="46" fill="#1E293B" stroke="#94A3B8" strokeWidth="2" />
        <circle cx="295" cy="112" r="20" fill="#1D4ED8" />

        {vectors.map((v) => {
          const isSel = selectedPartId === v.id;
          return (
            <g key={v.id} className="cursor-pointer" onClick={() => onSelectPart(v.id)}>
              <rect
                x={v.x - 75}
                y={v.y - 16}
                width="150"
                height="32"
                rx="8"
                fill="#0F172A"
                stroke={isSel ? "#FBBF24" : v.color}
                strokeWidth={isSel ? 2.5 : 1.5}
              />
              <text x={v.x} y={v.y - 2} textAnchor="middle" fill="#F8FAFC" fontSize="9.5" fontWeight="bold">
                {v.label}
              </text>
              <text x={v.x} y={v.y + 10} textAnchor="middle" fill="#CBD5E1" fontSize="8">
                {v.sub}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function InteractiveVisuals(props: InteractiveVisualsProps) {
  switch (props.modelType) {
    case "cardiac-cycle":
      return <CardiacCycleVisual {...props} />;
    case "skull-foramina":
      return <SkullForaminaVisual {...props} />;
    case "apoptosis-pathway":
      return <ApoptosisVisual {...props} />;
    case "tetralogy-fallot":
      return <TetralogyFallotVisual {...props} />;
    case "thoracolumbar-spine":
      return <SpineVisual {...props} resetSignal={props.resetSignal ?? 0} />;
    case "eye-orbit":
      return <EyeOrbitVisual {...props} />;
    default:
      // No catch-all visual: an unmapped model type must not silently render
      // the cardiac-cycle diagram for an unrelated topic.
      return null;
  }
}
