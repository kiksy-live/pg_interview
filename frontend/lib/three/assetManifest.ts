"use client";

// ============================================================
// Asset manifest
//
// The spine meshes and the HDRI are supplied as separate files. Probing each
// one with a HEAD request made an unsupplied asset log a failed request in the
// console, which broke the "zero console errors" rule. Instead the project
// ships /models/spine/manifest.json listing what is actually present, and the
// scene only requests a file whose name is declared there.
//
// Consequence: an asset that exists on disk but is not listed is treated as
// absent (deliberate — it keeps the console quiet and the UI honest), so list
// the file after preparing it. See docs/ASSETS.md.
// ============================================================

import { useEffect, useState } from "react";

export const DENIS_MANIFEST_URL = "/models/spine/manifest.json";

export interface AssetManifest {
  /** Filenames of supplied GLBs, e.g. ["denis-l1-l3.glb"] */
  models: string[];
  /** Supplied HDRI path, or null to use the lightformer studio. */
  hdri: string | null;
}

export type ManifestState =
  | { status: "loading" }
  | { status: "ready"; manifest: AssetManifest }
  | { status: "error" };

const EMPTY: AssetManifest = { models: [], hdri: null };

let cached: Promise<AssetManifest> | null = null;

function loadManifest(): Promise<AssetManifest> {
  if (cached) return cached;

  cached = fetch(DENIS_MANIFEST_URL, { cache: "no-store" })
    .then((response) => {
      if (!response.ok) return EMPTY;
      return response.json() as Promise<AssetManifest>;
    })
    .then((json) => ({
      models: Array.isArray(json?.models) ? json.models : [],
      hdri: typeof json?.hdri === "string" && json.hdri ? json.hdri : null,
    }))
    .catch(() => EMPTY);

  return cached;
}

export function useAssetManifest(): ManifestState {
  const [state, setState] = useState<ManifestState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    loadManifest().then((manifest) => {
      if (!cancelled) setState({ status: "ready", manifest });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}

/** Last path segment of a URL, so a manifest entry can be a bare filename. */
export function fileNameOf(url: string): string {
  const clean = url.split("?")[0].split("#")[0];
  return clean.slice(clean.lastIndexOf("/") + 1);
}

/** True when the manifest declares this model file as supplied. */
export function isModelSupplied(manifest: AssetManifest, url: string): boolean {
  const name = fileNameOf(url);
  return manifest.models.some((entry) => fileNameOf(entry) === name);
}
