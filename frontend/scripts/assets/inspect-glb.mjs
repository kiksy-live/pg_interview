#!/usr/bin/env node
/**
 * GLB inspector — dependency-free geometry report.
 *
 * Usage:
 *   node scripts/assets/inspect-glb.mjs <file.glb> [--json out.json] [--pretty]
 *
 * Reports only what is actually present in the file: binary chunk validation,
 * SHA-256, asset generator, scene graph, per-primitive triangle/vertex counts,
 * material/texture/image inventory, extensions, animations, and world-space
 * bounds derived from accessor min/max. Nothing is inferred or estimated.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, statSync } from "node:fs";
import { basename, resolve } from "node:path";

const GLB_MAGIC = 0x46546c67; // "glTF"
const CHUNK_JSON = 0x4e4f534a;
const CHUNK_BIN = 0x004e4942;

function fail(msg) {
  console.error(`inspect-glb: ${msg}`);
  process.exit(1);
}

function parseGlb(buf) {
  if (buf.length < 20) fail("file too small to be a GLB");
  if (buf.readUInt32LE(0) !== GLB_MAGIC) fail("not a GLB (bad magic)");
  const version = buf.readUInt32LE(4);
  if (version !== 2) fail(`unsupported GLB version ${version}`);
  const declaredLength = buf.readUInt32LE(8);
  let offset = 12;
  let json = null;
  let binLength = 0;
  while (offset + 8 <= buf.length) {
    const chunkLength = buf.readUInt32LE(offset);
    const chunkType = buf.readUInt32LE(offset + 4);
    const start = offset + 8;
    const end = start + chunkLength;
    if (end > buf.length) fail("chunk extends past end of file");
    if (chunkType === CHUNK_JSON) {
      json = JSON.parse(buf.subarray(start, end).toString("utf8").replace(/\0+$/, ""));
    } else if (chunkType === CHUNK_BIN) {
      binLength = chunkLength;
    }
    offset = end;
    if (offset % 4 !== 0) offset += 4 - (offset % 4);
  }
  if (!json) fail("no JSON chunk found");
  return { json, version, declaredLength, binLength };
}

// Column-major 4x4 multiplication, glTF convention.
function mul(a, b) {
  const out = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) sum += a[k * 4 + r] * b[c * 4 + k];
      out[c * 4 + r] = sum;
    }
  }
  return out;
}

function trsMatrix(node) {
  if (Array.isArray(node.matrix) && node.matrix.length === 16) return node.matrix.slice();
  const [tx, ty, tz] = node.translation ?? [0, 0, 0];
  const [qx, qy, qz, qw] = node.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = node.scale ?? [1, 1, 1];
  const x2 = qx + qx, y2 = qy + qy, z2 = qz + qz;
  const xx = qx * x2, xy = qx * y2, xz = qx * z2;
  const yy = qy * y2, yz = qy * z2, zz = qz * z2;
  const wx = qw * x2, wy = qw * y2, wz = qw * z2;
  return [
    (1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0,
    (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0,
    (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0,
    tx, ty, tz, 1,
  ];
}

function transformPoint(m, p) {
  const [x, y, z] = p;
  return [
    m[0] * x + m[4] * y + m[8] * z + m[12],
    m[1] * x + m[5] * y + m[9] * z + m[13],
    m[2] * x + m[6] * y + m[10] * z + m[14],
  ];
}

function main() {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith("--"));
  if (!file) fail("usage: inspect-glb.mjs <file.glb> [--json out.json] [--pretty]");
  const jsonOut = args.includes("--json") ? args[args.indexOf("--json") + 1] : null;
  const pretty = args.includes("--pretty");
  const abs = resolve(file);

  const buf = readFileSync(abs);
  const { json, version, declaredLength, binLength } = parseGlb(buf);
  const sha256 = createHash("sha256").update(buf).digest("hex");

  const nodes = json.nodes ?? [];
  const meshes = json.meshes ?? [];
  const accessors = json.accessors ?? [];
  const materials = json.materials ?? [];
  const textures = json.textures ?? [];
  const images = json.images ?? [];
  const scenes = json.scenes ?? [];

  // World matrices for every node, including parent chains.
  const parents = new Map();
  nodes.forEach((n, i) => (n.children ?? []).forEach((c) => parents.set(c, i)));
  const worldCache = new Map();
  const worldOf = (idx) => {
    if (worldCache.has(idx)) return worldCache.get(idx);
    const local = trsMatrix(nodes[idx]);
    const parent = parents.get(idx);
    const world = parent === undefined ? local : mul(worldOf(parent), local);
    worldCache.set(idx, world);
    return world;
  };

  const usedAccessors = new Set();
  const meshReports = [];
  let totalTriangles = 0;
  let totalVertices = 0;
  const globalMin = [Infinity, Infinity, Infinity];
  const globalMax = [-Infinity, -Infinity, -Infinity];

  meshes.forEach((mesh, mi) => {
    const prims = [];
    for (const prim of mesh.primitives ?? []) {
      const mode = prim.mode ?? 4;
      const positionAccessor = prim.attributes?.POSITION;
      const posAcc = positionAccessor !== undefined ? accessors[positionAccessor] : undefined;
      const vertexCount = posAcc?.count ?? 0;
      const indexAccessor = prim.indices !== undefined ? accessors[prim.indices] : undefined;
      const indexCount = indexAccessor?.count ?? vertexCount;
      let triangles = 0;
      if (mode === 4) triangles = Math.floor(indexCount / 3);
      else if (mode === 5 || mode === 6) triangles = Math.max(0, indexCount - 2);
      totalTriangles += triangles;
      totalVertices += vertexCount;
      if (positionAccessor !== undefined) usedAccessors.add(positionAccessor);
      if (prim.indices !== undefined) usedAccessors.add(prim.indices);
      for (const accIdx of Object.values(prim.attributes ?? {})) usedAccessors.add(accIdx);
      if (prim.indices !== undefined) usedAccessors.add(prim.indices);
      prims.push({
        mode,
        attributes: Object.keys(prim.attributes ?? {}),
        vertices: vertexCount,
        triangles,
        material: prim.material !== undefined ? materials[prim.material]?.name ?? `material_${prim.material}` : null,
        hasNormals: Boolean(prim.attributes?.NORMAL),
        hasUVs: Boolean(prim.attributes?.TEXCOORD_0),
        hasTangents: Boolean(prim.attributes?.TANGENT),
        morphTargets: (prim.targets ?? []).length,
      });
    }
    meshReports.push({
      index: mi,
      name: mesh.name ?? `mesh_${mi}`,
      primitives: prims,
      triangles: prims.reduce((s, p) => s + p.triangles, 0),
      vertices: prims.reduce((s, p) => s + p.vertices, 0),
    });
  });

  // Node -> mesh instance map, with world-space bounds.
  const nodeReports = [];
  nodes.forEach((node, idx) => {
    const world = worldOf(idx);
    let bounds = null;
    if (node.mesh !== undefined) {
      const mesh = meshes[node.mesh];
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (const prim of mesh?.primitives ?? []) {
        const posIdx = prim.attributes?.POSITION;
        if (posIdx === undefined) continue;
        const acc = accessors[posIdx];
        if (!acc?.min || !acc?.max) continue;
        for (let i = 0; i < 8; i++) {
          const corner = [
            i & 1 ? acc.max[0] : acc.min[0],
            i & 2 ? acc.max[1] : acc.min[1],
            i & 4 ? acc.max[2] : acc.min[2],
          ];
          const p = transformPoint(world, corner);
          for (let k = 0; k < 3; k++) {
            min[k] = Math.min(min[k], p[k]);
            max[k] = Math.max(max[k], p[k]);
          }
        }
      }
      if (min[0] !== Infinity) {
        bounds = { min, max };
        for (let k = 0; k < 3; k++) {
          globalMin[k] = Math.min(globalMin[k], min[k]);
          globalMax[k] = Math.max(globalMax[k], max[k]);
        }
      }
    }
    nodeReports.push({
      index: idx,
      name: node.name ?? `node_${idx}`,
      mesh: node.mesh !== undefined ? meshReports[node.mesh]?.name ?? `mesh_${node.mesh}` : null,
      children: node.children ?? [],
      translation: node.translation ?? null,
      rotation: node.rotation ?? null,
      scale: node.scale ?? null,
      hasMatrix: Array.isArray(node.matrix),
      boundsWorld: bounds,
    });
  });

  const size = (min, max) =>
    min[0] === Infinity ? null : [max[0] - min[0], max[1] - min[1], max[2] - min[2]];

  const report = {
    inspector: "scripts/assets/inspect-glb.mjs",
    file: {
      name: basename(abs),
      path: abs.replace(/\\/g, "/"),
      bytes: statSync(abs).size,
      sha256,
    },
    container: {
      glbVersion: version,
      declaredLength,
      binChunkBytes: binLength,
      lengthMatchesFile: declaredLength === buf.length,
    },
    asset: {
      generator: json.asset?.generator ?? "unknown",
      version: json.asset?.version ?? "unknown",
      copyright: json.asset?.copyright ?? null,
    },
    scene: {
      sceneCount: scenes.length,
      defaultScene: json.scene ?? null,
      rootNodes: scenes[json.scene ?? 0]?.nodes ?? [],
    },
    totals: {
      nodes: nodes.length,
      meshes: meshes.length,
      primitives: meshReports.reduce((s, m) => s + m.primitives.length, 0),
      triangles: totalTriangles,
      vertices: totalVertices,
      materials: materials.length,
      textures: textures.length,
      images: images.length,
      animations: (json.animations ?? []).length,
      skins: (json.skins ?? []).length,
      accessors: accessors.length,
      usedAccessors: usedAccessors.size,
      unusedAccessors: accessors.length - usedAccessors.size,
    },
    extensions: {
      used: json.extensionsUsed ?? [],
      required: json.extensionsRequired ?? [],
    },
    bounds: {
      minWorld: globalMin[0] === Infinity ? null : globalMin,
      maxWorld: globalMax[0] === Infinity ? null : globalMax,
      sizeWorld: size(globalMin, globalMax),
      units: "as authored (glTF metres by specification unless the asset states otherwise)",
    },
    materials: materials.map((m, i) => ({
      index: i,
      name: m.name ?? `material_${i}`,
      baseColorFactor: m.pbrMetallicRoughness?.baseColorFactor ?? null,
      metallic: m.pbrMetallicRoughness?.metallicFactor ?? null,
      roughness: m.pbrMetallicRoughness?.roughnessFactor ?? null,
      hasBaseColorTexture: m.pbrMetallicRoughness?.baseColorTexture !== undefined,
      hasNormalTexture: m.normalTexture !== undefined,
      doubleSided: Boolean(m.doubleSided),
      alphaMode: m.alphaMode ?? "OPAQUE",
    })),
    images: images.map((img, i) => ({
      index: i,
      name: img.name ?? `image_${i}`,
      mimeType: img.mimeType ?? null,
      uri: img.uri ?? null,
      embedded: img.bufferView !== undefined,
      bytes: img.bufferView !== undefined ? json.bufferViews?.[img.bufferView]?.byteLength ?? null : null,
    })),
    nodes: nodeReports,
    meshes: meshReports,
  };

  const text = JSON.stringify(report, null, pretty ? 2 : 0);
  if (jsonOut) writeFileSync(resolve(jsonOut), JSON.stringify(report, null, 2) + "\n");
  if (!jsonOut || pretty) console.log(text);
  else console.log(`Wrote ${jsonOut}`);
}

main();
