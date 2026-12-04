// ============================================================
// Parametric anatomical surface toolkit
// ------------------------------------------------------------
// These are not primitive stand-ins: every structure is a lofted
// or swept surface whose cross-sections, wall thickness, valve
// leaflet geometry and vessel course are defined from published
// cardiac dimensions. 1 unit = 1 cm.
// ============================================================

import * as THREE from "three";

export const SEG = 44;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Deterministic organic modulation so surfaces are not mathematically smooth. */
export function organic(theta: number, t: number, seed = 0, amp = 1) {
  return (
    1 +
    amp *
      (0.026 * Math.sin(3 * theta + 2.1 * t + seed) +
        0.017 * Math.sin(7 * theta - 3.4 * t + seed * 1.7) +
        0.008 * Math.sin(11 * theta + 5.1 * t + seed * 0.6))
  );
}

export function catmull(points: THREE.Vector3[], samples: number) {
  const curve = new THREE.CatmullRomCurve3(points, false, "catmullrom", 0.4);
  return curve.getPoints(samples);
}

/** Build elliptical rings swept along a centreline with variable radii. */
export function ringsAlong(
  path: THREE.Vector3[],
  radiusAt: (t: number) => { x: number; z: number },
  segments = SEG,
  opts?: { seed?: number; amp?: number; bow?: (t: number) => THREE.Vector3 }
): THREE.Vector3[][] {
  const rings: THREE.Vector3[][] = [];
  const up = V(0, 1, 0);
  const ref = V(0, 0, 1);

  for (let i = 0; i < path.length; i += 1) {
    const t = path.length === 1 ? 0 : i / (path.length - 1);
    const prev = path[Math.max(0, i - 1)];
    const next = path[Math.min(path.length - 1, i + 1)];
    const tangent = next.clone().sub(prev).normalize();
    const base = Math.abs(tangent.dot(up)) > 0.94 ? ref : up;
    const side = new THREE.Vector3().crossVectors(base, tangent).normalize();
    const binormal = new THREE.Vector3().crossVectors(tangent, side).normalize();
    const centre = path[i].clone();
    if (opts?.bow) centre.add(opts.bow(t));
    const r = radiusAt(t);
    const ring: THREE.Vector3[] = [];
    for (let j = 0; j <= segments; j += 1) {
      const theta = (j / segments) * Math.PI * 2;
      const mod = organic(theta, t, opts?.seed ?? 0, opts?.amp ?? 1);
      ring.push(
        centre
          .clone()
          .addScaledVector(side, Math.cos(theta) * r.x * mod)
          .addScaledVector(binormal, Math.sin(theta) * r.z * mod)
      );
    }
    rings.push(ring);
  }
  return rings;
}

/** Lathe a closed ring stack into a surface. */
export function loft(
  rings: THREE.Vector3[][],
  opts?: { capStart?: boolean; capEnd?: boolean }
): THREE.BufferGeometry {
  const rows = rings.length;
  const L = rings[0].length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < rows; i += 1) {
    for (let j = 0; j < L; j += 1) {
      const p = rings[i][j];
      positions.push(p.x, p.y, p.z);
      uvs.push(j / (L - 1), i / Math.max(1, rows - 1));
    }
  }

  for (let i = 0; i < rows - 1; i += 1) {
    for (let j = 0; j < L - 1; j += 1) {
      const a = i * L + j;
      const b = a + 1;
      const c = a + L;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  if (opts?.capStart) {
    const centre = new THREE.Vector3();
    rings[0].forEach((p) => centre.add(p));
    centre.multiplyScalar(1 / L);
    const idx = positions.length / 3;
    positions.push(centre.x, centre.y, centre.z);
    uvs.push(0.5, 0.5);
    for (let j = 0; j < L - 1; j += 1) indices.push(idx, j, j + 1);
  }
  if (opts?.capEnd) {
    const centre = new THREE.Vector3();
    rings[rows - 1].forEach((p) => centre.add(p));
    centre.multiplyScalar(1 / L);
    const idx = positions.length / 3;
    positions.push(centre.x, centre.y, centre.z);
    uvs.push(0.5, 0.5);
    const offset = (rows - 1) * L;
    for (let j = 0; j < L - 1; j += 1) indices.push(idx, offset + j + 1, offset + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Average the duplicated seam normals so no visible crease runs down the organ.
  const normals = geo.getAttribute("normal") as THREE.BufferAttribute;
  for (let i = 0; i < rows; i += 1) {
    const first = i * L;
    const last = first + L - 1;
    if (last >= normals.count) continue;
    const nx = (normals.getX(first) + normals.getX(last)) / 2;
    const ny = (normals.getY(first) + normals.getY(last)) / 2;
    const nz = (normals.getZ(first) + normals.getZ(last)) / 2;
    const len = Math.hypot(nx, ny, nz) || 1;
    normals.setXYZ(first, nx / len, ny / len, nz / len);
    normals.setXYZ(last, nx / len, ny / len, nz / len);
  }
  normals.needsUpdate = true;
  return geo;
}

export function mergeGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat: THREE.BufferGeometry[] = geos.map((g) =>
    g.index ? g.toNonIndexed() : g
  );
  let total = 0;
  for (const g of flat) total += g.getAttribute("position").count;
  const positions = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const uvs = new Float32Array(total * 2);
  let offset = 0;

  for (const g of flat) {
    const pos = g.getAttribute("position");
    if (!g.getAttribute("normal")) g.computeVertexNormals();
    const nor = g.getAttribute("normal");
    const uv = g.getAttribute("uv");
    for (let i = 0; i < pos.count; i += 1) {
      const o = (offset + i) * 3;
      positions[o] = pos.getX(i);
      positions[o + 1] = pos.getY(i);
      positions[o + 2] = pos.getZ(i);
      normals[o] = nor.getX(i);
      normals[o + 1] = nor.getY(i);
      normals[o + 2] = nor.getZ(i);
      const u = (offset + i) * 2;
      uvs[u] = uv ? uv.getX(i) : 0;
      uvs[u + 1] = uv ? uv.getY(i) : 0;
    }
    offset += pos.count;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.computeBoundingSphere();
  return geo;
}

/** Slightly displaced sphere shell used for atria and the pericardial sac. */
export function ellipsoidShell(
  centre: THREE.Vector3,
  radii: THREE.Vector3,
  wall: number,
  opts?: { seed?: number; amp?: number; segments?: number; rings?: number }
): THREE.BufferGeometry {
  const segments = opts?.segments ?? SEG;
  const ringsN = opts?.rings ?? 26;
  const amp = opts?.amp ?? 1;
  const seed = opts?.seed ?? 0;

  const build = (shrink: number) => {
    const rings: THREE.Vector3[][] = [];
    for (let i = 0; i <= ringsN; i += 1) {
      const lat = -Math.PI / 2 + (Math.PI * i) / ringsN;
      const ring: THREE.Vector3[] = [];
      for (let j = 0; j <= segments; j += 1) {
        const theta = (j / segments) * Math.PI * 2;
        const mod = organic(theta, lat, seed, amp);
        ring.push(
          V(
            centre.x + (radii.x - shrink) * Math.cos(lat) * Math.cos(theta) * mod,
            centre.y + (radii.y - shrink) * Math.sin(lat) * mod * 0.98,
            centre.z + (radii.z - shrink) * Math.cos(lat) * Math.sin(theta) * mod
          )
        );
      }
      rings.push(ring);
    }
    return rings;
  };

  const outer = build(0);
  const inner = build(wall);
  return mergeGeometries([
    loft(outer, { capStart: true, capEnd: true }),
    loft(inner, { capStart: true, capEnd: true }),
  ]);
}

/** A muscular shell with a real cavity: outer + inner surface joined at the base. */
export function chamberShell(
  base: THREE.Vector3,
  apex: THREE.Vector3,
  baseRing: { x: number; z: number },
  wallAt: (t: number) => number,
  opts?: { seed?: number; amp?: number; samples?: number; bow?: (t: number) => THREE.Vector3 }
): THREE.BufferGeometry {
  const samples = opts?.samples ?? 26;
  const path: THREE.Vector3[] = [];
  for (let i = 0; i < samples; i += 1) {
    const t = i / (samples - 1);
    path.push(base.clone().lerp(apex, t));
  }

  const profile = (t: number) =>
    Math.pow(Math.max(0, 1 - Math.pow(t, 1.45)), 0.55) *
    (0.9 + 0.16 * Math.sin(Math.PI * (0.2 + 0.7 * t)));

  const outerRings = ringsAlong(
    path,
    (t) => {
      const p = profile(t);
      return { x: baseRing.x * p, z: baseRing.z * p };
    },
    SEG,
    { seed: opts?.seed ?? 1, amp: opts?.amp ?? 1, bow: opts?.bow }
  );

  const innerRings = ringsAlong(
    path,
    (t) => {
      const p = profile(t);
      const wall = wallAt(t);
      return {
        x: Math.max(0.06, baseRing.x * p - wall),
        z: Math.max(0.06, baseRing.z * p - wall),
      };
    },
    SEG,
    { seed: (opts?.seed ?? 1) + 0.6, amp: (opts?.amp ?? 1) * 0.7, bow: opts?.bow }
  );

  const outer = loft(outerRings, { capStart: false, capEnd: true });
  const inner = loft(innerRings, { capStart: false, capEnd: true });

  // Annular rim joining inner and outer surfaces at the base (the valve plane).
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const L = SEG + 1;
  for (let j = 0; j < L; j += 1) {
    const o = outerRings[0][j];
    const n = innerRings[0][j];
    positions.push(o.x, o.y, o.z, n.x, n.y, n.z);
    uvs.push(j / (L - 1), 1, j / (L - 1), 0);
  }
  for (let j = 0; j < L - 1; j += 1) {
    const a = j * 2;
    indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const rim = new THREE.BufferGeometry();
  rim.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  rim.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  rim.setIndex(indices);
  rim.computeVertexNormals();

  return mergeGeometries([outer, inner, rim]);
}

/** Swept tube for vessels, coronaries, chordae and trabeculae. */
export function tube(
  points: THREE.Vector3[],
  radiusAt: (t: number) => number,
  opts?: { segments?: number; samples?: number; closedEnds?: boolean; seed?: number; amp?: number }
): THREE.BufferGeometry {
  const samples = opts?.samples ?? 40;
  const path = catmull(points, samples);
  const rings = ringsAlong(
    path,
    (t) => {
      const r = radiusAt(t);
      return { x: r, z: r };
    },
    opts?.segments ?? 18,
    { seed: opts?.seed ?? 2, amp: opts?.amp ?? 0.35 }
  );
  return loft(rings, {
    capStart: opts?.closedEnds ?? true,
    capEnd: opts?.closedEnds ?? true,
  });
}

/** Curved plate with real thickness (septa). */
export function plate(
  surface: (u: number, v: number) => THREE.Vector3,
  normal: THREE.Vector3,
  thickness: number,
  nu = 18,
  nv = 16
): THREE.BufferGeometry {
  const half = normal.clone().normalize().multiplyScalar(thickness / 2);
  const front: THREE.Vector3[][] = [];
  const back: THREE.Vector3[][] = [];
  for (let i = 0; i <= nu; i += 1) {
    const rowF: THREE.Vector3[] = [];
    const rowB: THREE.Vector3[] = [];
    for (let j = 0; j <= nv; j += 1) {
      const p = surface(i / nu, j / nv);
      rowF.push(p.clone().add(half));
      rowB.push(p.clone().sub(half));
    }
    front.push(rowF);
    back.push(rowB);
  }
  const f = loft(front, { capStart: false, capEnd: false });
  const b = loft(back.slice().reverse(), { capStart: false, capEnd: false });
  // Rim strips around the four edges.
  const rims: number[] = [];
  const pushQuad = (a: THREE.Vector3, b2: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    rims.push(a.x, a.y, a.z, b2.x, b2.y, b2.z, c.x, c.y, c.z);
    rims.push(b2.x, b2.y, b2.z, d.x, d.y, d.z, c.x, c.y, c.z);
  };
  for (let i = 0; i < nu; i += 1) {
    pushQuad(front[i][0], front[i + 1][0], back[i][0], back[i + 1][0]);
    pushQuad(front[i][nv], front[i + 1][nv], back[i][nv], back[i + 1][nv]);
  }
  for (let j = 0; j < nv; j += 1) {
    pushQuad(front[0][j], front[0][j + 1], back[0][j], back[0][j + 1]);
    pushQuad(front[nu][j], front[nu][j + 1], back[nu][j], back[nu][j + 1]);
  }
  const rimGeo = new THREE.BufferGeometry();
  rimGeo.setAttribute("position", new THREE.Float32BufferAttribute(rims, 3));
  rimGeo.computeVertexNormals();
  return mergeGeometries([f, b, rimGeo]);
}

/** A curved valve leaflet / semilunar cusp sheet in local XY, hanging toward -Z. */
export function leaflet(
  radius: number,
  startDeg: number,
  endDeg: number,
  depth: number,
  opts?: { coapt?: number; semilunar?: boolean; segments?: number; rings?: number }
): THREE.BufferGeometry {
  const nu = opts?.segments ?? 16;
  const nv = opts?.rings ?? 10;
  const coapt = opts?.coapt ?? 0.68;
  const semilunar = opts?.semilunar ?? false;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const start = (startDeg * Math.PI) / 180;
  const end = (endDeg * Math.PI) / 180;

  for (let i = 0; i <= nv; i += 1) {
    const v = i / nv;
    for (let j = 0; j <= nu; j += 1) {
      const u = j / nu;
      const ang = start + (end - start) * u;
      const edgeScallop = 1 - 0.05 * Math.sin(Math.PI * u * 3);
      const r =
        radius *
        (1 - coapt * Math.pow(v, semilunar ? 1.5 : 1.1)) *
        (semilunar ? 1 + 0.04 * Math.sin(Math.PI * v) : edgeScallop);
      const hang = semilunar
        ? -depth * Math.sin(Math.PI * Math.min(1, v * 0.72))
        : -depth * Math.pow(v, 0.92) * (0.6 + 0.4 * Math.sin(Math.PI * u));
      const camber = 0.035 * Math.sin(Math.PI * v) * Math.cos(ang);
      positions.push(r * Math.cos(ang), r * Math.sin(ang), hang + camber);
      uvs.push(u, v);
    }
  }
  for (let i = 0; i < nv; i += 1) {
    for (let j = 0; j < nu; j += 1) {
      const a = i * (nu + 1) + j;
      const b = a + 1;
      const c = a + nu + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Local point on a valve leaflet's free edge, used to attach chordae. */
export function leafletFreeEdgePoint(
  radius: number,
  angleDeg: number,
  depth: number,
  coapt = 0.68
): THREE.Vector3 {
  const a = (angleDeg * Math.PI) / 180;
  const r = radius * (1 - coapt);
  return V(r * Math.cos(a), r * Math.sin(a), -depth);
}
