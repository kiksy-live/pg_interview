"use client";

// ============================================================
// SpriteLabel — an anatomical label drawn into a canvas texture.
//
// Why this exists instead of drei's <Html>:
//   1. <Html> mounts a *second* React root with react-dom/client and calls
//      `root.unmount()` synchronously from a useLayoutEffect cleanup. When the
//      surrounding viewer unmounts (topic change, tab switch, isolate toggle)
//      that unmount happens while React is still rendering/committing, so
//      React 19 logs:
//        "Attempted to synchronously unmount a root while React was already
//         rendering."
//      A <sprite> lives inside the R3F scene graph, so there is no second root
//      to unmount at all.
//   2. HTML overlays did not scale predictably with camera distance; a sprite
//      is a normal scene object and moves with the camera.
//
// Same pattern as the labels in study/ThreeDScene.tsx and
// anatomy/HeartDatasetViewer.tsx.
// ============================================================

import { useEffect, useMemo } from "react";
import * as THREE from "three";

const FONT_SIZE = 44;
const PAD_X = 20;
const PAD_Y = 12;
const FONT = `600 ${FONT_SIZE}px system-ui, -apple-system, "Segoe UI", sans-serif`;

function buildLabelTexture(text: string, selected: boolean) {
  const measure = document.createElement("canvas").getContext("2d");
  if (!measure) return null;
  measure.font = FONT;
  const width = Math.ceil(measure.measureText(text).width) + PAD_X * 2;
  const height = FONT_SIZE + PAD_Y * 2;

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.font = FONT;
  ctx.fillStyle = selected ? "rgba(245, 158, 11, 0.96)" : "rgba(15, 23, 42, 0.88)";
  const radius = height / 2;
  ctx.beginPath();
  ctx.moveTo(radius, 0);
  ctx.lineTo(width - radius, 0);
  ctx.arc(width - radius, radius, radius, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(radius, height);
  ctx.arc(radius, radius, radius, Math.PI / 2, -Math.PI / 2);
  ctx.closePath();
  ctx.fill();

  // A thin rim keeps the pill legible over bright bone.
  ctx.strokeStyle = selected ? "rgba(253, 230, 138, 0.9)" : "rgba(148, 163, 184, 0.55)";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = selected ? "#451A03" : "#F8FAFC";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, width / 2, height / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return { texture, aspect: width / height };
}

interface SpriteLabelProps {
  position: [number, number, number];
  text: string;
  /** World-space height of the pill; tune per scene scale. */
  height: number;
  selected?: boolean;
  onClick?: () => void;
}

export default function SpriteLabel({
  position,
  text,
  height,
  selected = false,
  onClick,
}: SpriteLabelProps) {
  const label = useMemo(() => buildLabelTexture(text, selected), [text, selected]);

  useEffect(() => {
    return () => label?.texture.dispose();
  }, [label]);

  if (!label) return null;

  return (
    <sprite
      position={position}
      scale={[height * label.aspect, height, 1]}
      renderOrder={10}
      onClick={(event: { stopPropagation: () => void }) => {
        if (!onClick) return;
        event.stopPropagation();
        onClick();
      }}
    >
      <spriteMaterial
        map={label.texture}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  );
}
