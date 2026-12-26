// Roof regions of a town and their plan (split from render/domes.ts, shared with render/shells.ts): touching cells of one storey count and deck height, the signed distance to their outline, the membrane (vault) solved over it,
// the outline as smooth closed loops, and one merged mesh that shows each unit at the level of detail its distance asks for.
import { Box3, BufferAttribute, DynamicDrawUsage, Frustum, Mesh, Uint32BufferAttribute, Vector3, type BufferGeometry, type Material } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { FLOOR_HEIGHT } from '../config';
import { solveVault } from './vault';

/** SP is the sample lattice of the plan. */
export const BLUR = 6, SP = 0.06, DMAX = 0.6, BK = 0.9, SEG_EPS = 1e-9;

export interface LoopPoint { x: number; z: number; nx: number; nz: number }
export interface Loop { len: number; at: (s: number) => LoopPoint }
/** A closed outline as a smooth curve by arc length, with outward normals that turn continuously. */
export function makeLoop(ring: [number, number][], outward: (x: number, z: number) => [number, number]): Loop {
  const n = ring.length;
  let p = ring;
  for (let pass = 0; pass < 3; pass++) p = p.map((q, i): [number, number] => [(p[(i + n - 1) % n]![0] + 2 * q[0] + p[(i + 1) % n]![0]) / 4, (p[(i + n - 1) % n]![1] + 2 * q[1] + p[(i + 1) % n]![1]) / 4]);
  // (normals: the chord across two points each side, turned to point out of the footprint)
  let flips = 0;
  const nr = p.map((q, i): [number, number] => { const a = p[(i + n - 2) % n]!, b = p[(i + 2) % n]!, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, o = outward(q[0], q[1]); flips += (dz / l) * o[0] - (dx / l) * o[1]; return [dz / l, -dx / l]; });
  const sign = flips < 0 ? -1 : 1, cum = [0];
  for (let i = 0; i < n; i++) cum.push(cum[i]! + Math.hypot(p[(i + 1) % n]![0] - p[i]![0], p[(i + 1) % n]![1] - p[i]![1]));
  const len = cum[n]!;
  return {
    len,
    at(s: number): LoopPoint {
      s = ((s % len) + len) % len;
      let lo = 0, hi = n;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m]! <= s) lo = m; else hi = m; }
      const j = (lo + 1) % n, t = (s - cum[lo]!) / (cum[lo + 1]! - cum[lo]! || 1), nx = (nr[lo]![0] * (1 - t) + nr[j]![0] * t) * sign, nz = (nr[lo]![1] * (1 - t) + nr[j]![1] * t) * sign, l = Math.hypot(nx, nz) || 1;
      return { x: p[lo]![0] + (p[j]![0] - p[lo]![0]) * t, z: p[lo]![1] + (p[j]![1] - p[lo]![1]) * t, nx: nx / l, nz: nz / l };
    },
  };
}

export interface Region { cells: number[]; f: number; base: number; tall: Set<number> }
/** Everything is built three times (full, mid, far) and kept by unit: a region's hull and glass as one, its interior in squares of the plan. */
export type Levels = [BufferGeometry[], BufferGeometry[], BufferGeometry[]];
/** A unit of the merged mesh: its index range at each level, its bounds and the level shown (-1 out of view). */
interface Unit { start: number[]; count: number[]; box: Box3; tier: number; show: number }
export interface Sel { mesh: Mesh; units: Unit[]; all: Uint32Array }

/** One mesh over all units: the vertices of every level, and an index rewritten with the levels in use. */
export function selectable(units: Levels[], mat: Material, order: number): Sel {
  const parts: BufferGeometry[] = [], out: Unit[] = [];
  let at = 0, max = 0;
  for (const l of units) {
    const u: Unit = { start: [], count: [], box: new Box3(), tier: 1, show: -2 }, v = new Vector3();
    for (const lv of l) {
      u.start.push(at);
      for (const g of lv) {
        parts.push(g); at += g.index!.count;
        const p = g.getAttribute('position'), a = g.getAttribute('aAnchor') as BufferAttribute | undefined;
        for (let i = 0; i < p.count; i += 3) { v.fromBufferAttribute(p as BufferAttribute, i); if (a) { v.x += a.getX(i) * 64; v.y += a.getY(i) * 64; v.z += a.getZ(i) * 64; } u.box.expandByPoint(v); }
      }
      u.count.push(at - u.start[u.start.length - 1]!);
    }
    u.box.expandByScalar(0.4);
    max += Math.max(...u.count);
    out.push(u);
  }
  const g = mergeGeometries(parts, false);
  // The cached parts now read their vertices out of the merged buffers, so the town is held once, not twice.
  let base = 0;
  for (const part of parts) {
    const n = part.getAttribute('position').count;
    for (const [name, a] of Object.entries(part.attributes) as [string, BufferAttribute][]) a.array = (g.getAttribute(name).array as Float32Array).subarray(base * a.itemSize, (base + n) * a.itemSize);
    base += n;
  }
  const all = Uint32Array.from(g.index!.array), ix = new Uint32BufferAttribute(new Uint32Array(max), 1);
  ix.setUsage(DynamicDrawUsage);
  g.setIndex(ix);
  g.computeBoundingSphere();
  g.boundingSphere!.radius += 1; // (walking residents are stored round their own anchor)
  const m = new Mesh(g, mat);
  m.renderOrder = order; m.frustumCulled = false; m.raycast = () => {};
  g.setDrawRange(0, 0);
  return { mesh: m, units: out, all };
}

/** Pick each unit's level from the camera distance (with a little hysteresis) and the view, and rewrite the index when a choice changed. */
export function select(s: Sel, eye: Vector3, frustum: Frustum, near: number, mid: number): void {
  let changed = false;
  for (const u of s.units) {
    const d = u.box.distanceToPoint(eye), h = (t: number) => (u.tier <= t ? 1.05 : 0.95);
    u.tier = d < near * h(0) ? 0 : d < mid * h(1) ? 1 : 2;
    const show = frustum.intersectsBox(u.box) ? u.tier : -1;
    if (show !== u.show) { u.show = show; changed = true; }
  }
  if (!changed) return;
  const ix = s.mesh.geometry.index!, arr = ix.array as Uint32Array;
  let n = 0;
  for (const u of s.units) if (u.show >= 0) { arr.set(s.all.subarray(u.start[u.show]!, u.start[u.show]! + u.count[u.show]!), n); n += u.count[u.show]!; }
  s.mesh.geometry.setDrawRange(0, n);
  ix.clearUpdateRanges(); ix.addUpdateRange(0, n); ix.needsUpdate = true;
}

/** Roof regions: touching cells of the same storey count and deck height. `byStilts`: houses on stilts over the water are regions of their own (their walls start a storey up). */
export function roofRegions(grid: Grid, occ: Occupancy, byStilts = false): Region[] {
    // ---- roof regions: touching cells of the same storey count and deck height
    const base = new Map<number, number>(), reg = new Map<number, number>();
    for (let v = 0; v < grid.vertexCount; v++) {
      const f = occ.floors(v);
      if (f < 1 || grid.boundary[v]) continue;
      let bsum = 0, n = 0;
      for (const q of grid.vertexQuads[v]!) {
        const c = [0, 1, 2, 3].map((j) => grid.quads[q * 4 + j]!), sv = c.find((u) => occ.solid(u, f)), fv = c.find((u) => occ.floors(u) > 0);
        bsum += f * FLOOR_HEIGHT + (occ.relief ? occ.groundY(sv ?? fv ?? c[0]!) : 0); n++;
      }
      if (n) base.set(v, bsum / n);
    }
    const nb = (v: number) => { const out: number[] = []; for (const q of grid.vertexQuads[v]!) { const i = [0, 1, 2, 3].find((j) => grid.quads[q * 4 + j] === v)!; out.push(grid.quads[q * 4 + (i + 1) % 4]!, grid.quads[q * 4 + (i + 3) % 4]!); } return out; };
    const same = (a: number, b: number) => base.has(b) && occ.floors(a) === occ.floors(b) && (!byStilts || occ.stilted(a, 0) === occ.stilted(b, 0)) && Math.abs(base.get(a)! - base.get(b)!) < 0.02;
  const regions: Region[] = [];
    for (const v of base.keys()) {
      if (reg.has(v)) continue;
      const cells = [v], id = regions.length; reg.set(v, id);
      for (let i = 0; i < cells.length; i++) for (const u of nb(cells[i]!)) if (!reg.has(u) && same(cells[i]!, u)) { reg.set(u, id); cells.push(u); }
      let b = 0; for (const c of cells) b += base.get(c)!;
      const tall = new Set<number>(), hb = b / cells.length;
      for (const c of cells) for (const u of nb(c)) if (base.has(u) && base.get(u)! > hb + 0.1) tall.add(u);
      regions.push({ cells: cells.sort((a, c) => a - c), f: occ.floors(v), base: hb, tall });
    }
  return regions;
}

/** A point of a cut through the plan: signed distance `d` to the outline; `on` marks the cut line it lies on. */
export type PV = { x: number; z: number; d: number; on: number };
export type Plan = ReturnType<typeof planRegion>;

/** The plan of one region, in (x, z) with z = -grid y. The outline lies `inset` inside an open wall line and on the line itself against a taller neighbour. */
export function planRegion(grid: Grid, reg: Region, inset: number, blur = BLUR) {
  const inReg = new Set(reg.cells), P = grid.positions;
  // ---- outline: quadrant polygons (vertex, edge mid, centre, edge mid) of every cell, and the wall segments (mid to centre) where the neighbour is not in the region
  const quads: number[][] = [], segs: number[][] = [];
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9;
  for (const v of reg.cells) {
    const vx = P[v * 2]!, vz = -P[v * 2 + 1]!;
    for (const q of grid.vertexQuads[v]!) {
      const c = [0, 1, 2, 3].map((j) => grid.quads[q * 4 + j]!), i = c.indexOf(v), u1 = c[(i + 1) % 4]!, u2 = c[(i + 2) % 4]!, u3 = c[(i + 3) % 4]!;
      const X = (u: number) => P[u * 2]!, Z = (u: number) => -P[u * 2 + 1]!;
      const ax = (vx + X(u1)) / 2, az = (vz + Z(u1)) / 2, bx = (vx + X(u3)) / 2, bz = (vz + Z(u3)) / 2, cx = (vx + X(u1) + X(u2) + X(u3)) / 4, cz = (vz + Z(u1) + Z(u2) + Z(u3)) / 4;
      quads.push([vx, vz, ax, az, cx, cz, bx, bz]);
      if (!inReg.has(u1)) segs.push([ax, az, cx, cz, reg.tall.has(u1) || reg.tall.has(u2) ? 0 : inset]);
      if (!inReg.has(u3)) segs.push([cx, cz, bx, bz, reg.tall.has(u3) || reg.tall.has(u2) ? 0 : inset]);
      for (const [x, z] of [[vx, vz], [ax, az], [cx, cz], [bx, bz]] as const) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z); }
    }
  }
  // ---- buckets
  const bq = new Map<number, number[]>(), bs = new Map<number, number[]>(), bk = (x: number, z: number) => Math.floor(x / BK) * 8192 + Math.floor(z / BK);
  const put = (m: Map<number, number[]>, i: number, x0: number, z0: number, x1: number, z1: number, pad: number) => {
    for (let bx = Math.floor((x0 - pad) / BK); bx <= Math.floor((x1 + pad) / BK); bx++) for (let bz = Math.floor((z0 - pad) / BK); bz <= Math.floor((z1 + pad) / BK); bz++) { const k = bx * 8192 + bz, a = m.get(k); if (a) a.push(i); else m.set(k, [i]); }
  };
  quads.forEach((q, i) => put(bq, i, Math.min(q[0]!, q[2]!, q[4]!, q[6]!), Math.min(q[1]!, q[3]!, q[5]!, q[7]!), Math.max(q[0]!, q[2]!, q[4]!, q[6]!), Math.max(q[1]!, q[3]!, q[5]!, q[7]!), 0));
  segs.forEach((s, i) => put(bs, i, Math.min(s[0]!, s[2]!), Math.min(s[1]!, s[3]!), Math.max(s[0]!, s[2]!), Math.max(s[1]!, s[3]!), DMAX));
  const inTri = (px: number, pz: number, ax: number, az: number, bx: number, bz: number, cx: number, cz: number) => {
    const d1 = (px - bx) * (az - bz) - (ax - bx) * (pz - bz), d2 = (px - cx) * (bz - cz) - (bx - cx) * (pz - cz), d3 = (px - ax) * (cz - az) - (cx - ax) * (pz - az);
    return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
  };
  /** Signed distance to the rim line (positive inside), capped at DMAX. */
  const sd = (x: number, z: number): number => {
    const k = bk(x, z), ql = bq.get(k), sl = bs.get(k);
    let inside = false;
    if (ql) for (const i of ql) { const q = quads[i]!; if (inTri(x, z, q[0]!, q[1]!, q[2]!, q[3]!, q[4]!, q[5]!) || inTri(x, z, q[0]!, q[1]!, q[4]!, q[5]!, q[6]!, q[7]!)) { inside = true; break; } }
    let d = DMAX;
    if (sl) for (const i of sl) {
      const s = segs[i]!, dx = s[2]! - s[0]!, dz = s[3]! - s[1]!, l2 = dx * dx + dz * dz + SEG_EPS, t = Math.max(0, Math.min(1, ((x - s[0]!) * dx + (z - s[1]!) * dz) / l2));
      const e = Math.hypot(x - s[0]! - dx * t, z - s[1]! - dz * t);
      d = Math.min(d, inside ? e - s[4]! : e + s[4]!);
    }
    return inside ? d : -d;
  };
  // ---- lattice of samples: the signed distance, blurred so that corners round off like the hull's, then the membrane solved over it
  const MARGIN = 6, i0 = Math.floor(minX / SP) - MARGIN, j0 = Math.floor(minZ / SP) - MARGIN, W = (Math.ceil((Math.ceil(maxX / SP) + MARGIN - i0) / 4)) * 4 + 1, Hh = (Math.ceil((Math.ceil(maxZ / SP) + MARGIN - j0) / 4)) * 4 + 1;
  const nodeSd = new Float32Array(W * Hh), tmp = new Float32Array(W * Hh);
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) nodeSd[j * W + i] = Math.max(-0.3, sd((i0 + i) * SP, (j0 + j) * SP));
  for (let pass = 0; pass < blur; pass++) {
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const k = j * W + i; tmp[k] = (nodeSd[j * W + Math.max(0, i - 1)]! + 2 * nodeSd[k]! + nodeSd[j * W + Math.min(W - 1, i + 1)]!) / 4; }
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const k = j * W + i; nodeSd[k] = (tmp[Math.max(0, j - 1) * W + i]! + 2 * tmp[k]! + tmp[Math.min(Hh - 1, j + 1) * W + i]!) / 4; }
  }
  const nodeU = solveVault(nodeSd, W, Hh, SP);
  const read = (a: Float32Array, x: number, z: number): number => {
    const fx = x / SP - i0, fz = z / SP - j0, i = Math.max(0, Math.min(W - 2, Math.floor(fx))), j = Math.max(0, Math.min(Hh - 2, Math.floor(fz))), tx = Math.max(0, Math.min(1, fx - i)), tz = Math.max(0, Math.min(1, fz - j));
    return (a[j * W + i]! * (1 - tx) + a[j * W + i + 1]! * tx) * (1 - tz) + (a[(j + 1) * W + i]! * (1 - tx) + a[(j + 1) * W + i + 1]! * tx) * tz;
  };
  const sdB = (x: number, z: number) => read(nodeSd, x, z);
  let uMax = 0, mx = 0, mz = 0;
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const u = nodeU[j * W + i]!; if (u > uMax) { uMax = u; mx = (i0 + i) * SP; mz = (j0 + j) * SP; } }
  const outward = (x: number, z: number): [number, number] => {
    const e = SP, gx = sdB(x + e, z) - sdB(x - e, z), gz = sdB(x, z + e) - sdB(x, z - e), l = Math.hypot(gx, gz) || 1; return [-gx / l, -gz / l];
  };
  /** The part of each lattice triangle with lo <= d <= hi (exact crossings, so the rim and band lines are clean polylines). `edge` receives the segments lying on d = lo. */
  const bands = (sp: number, levels: number[], tri: (p: PV, q: PV, r: PV) => void, edge?: (p: PV, q: PV) => void) => {
    const ci0 = Math.floor(minX / sp) - 1, ci1 = Math.ceil(maxX / sp) + 1, cj0 = Math.floor(minZ / sp) - 1, cj1 = Math.ceil(maxZ / sp) + 1, CW = ci1 - ci0 + 1, CH = cj1 - cj0 + 1, nodes: PV[] = [];
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const x = (ci0 + i) * sp, z = (cj0 + j) * sp; nodes.push({ x, z, d: sdB(x, z), on: -1 }); }
    const cut = (poly: PV[], lvl: number, sign: number, on: number): PV[] => {
      const out: PV[] = [];
      for (let e = 0; e < poly.length; e++) {
        const a = poly[e]!, b = poly[(e + 1) % poly.length]!, ia = (a.d - lvl) * sign >= 0, ib = (b.d - lvl) * sign >= 0;
        if (ia) out.push(a);
        if (ia !== ib) { const u = (lvl - a.d) / (b.d - a.d); out.push({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, d: lvl, on }); }
      }
      return out;
    };
    const stops = [0, ...levels, 99];
    const clip = (t: PV[]) => {
      const lo = Math.min(t[0]!.d, t[1]!.d, t[2]!.d), hi = Math.max(t[0]!.d, t[1]!.d, t[2]!.d);
      for (let b = 0; b < stops.length - 1; b++) {
        if (hi <= stops[b]! || lo >= stops[b + 1]!) continue;
        let poly = lo >= stops[b]! ? t : cut(t, stops[b]!, 1, b);
        if (hi > stops[b + 1]!) poly = cut(poly, stops[b + 1]!, -1, -1);
        for (let q = 1; q < poly.length - 1; q++) tri(poly[0]!, poly[q]!, poly[q + 1]!);
        if (b === 0 && edge) for (let e = 0; e < poly.length; e++) { const p = poly[e]!, q = poly[(e + 1) % poly.length]!; if (p.on === 0 && q.on === 0) edge(p, q); }
      }
    };
    for (let j = 0; j < CH - 1; j++) for (let i = 0; i < CW - 1; i++) {
      const a = nodes[j * CW + i]!, b = nodes[j * CW + i + 1]!, c = nodes[(j + 1) * CW + i + 1]!, d = nodes[(j + 1) * CW + i]!;
      if (a.d <= 0 && b.d <= 0 && c.d <= 0 && d.d <= 0) continue;
      clip([a, c, b]); clip([a, d, c]);
    }
  };
  /** The outline as closed smooth loops. */
  const loops = (): Loop[] => {
    const loops: Loop[] = [];
    {
      const key = (p: { x: number; z: number }) => `${Math.round(p.x * 1e4)},${Math.round(p.z * 1e4)}`;
      const pt = new Map<string, [number, number]>(), link = new Map<string, string[]>();
      bands(0.11, [], () => {}, (p, q) => {
        const a = key(p), b = key(q);
        if (a === b) return;
        pt.set(a, [p.x, p.z]); pt.set(b, [q.x, q.z]);
        for (const [m, n] of [[a, b], [b, a]] as const) { const l = link.get(m); if (l) l.push(n); else link.set(m, [n]); }
      });
      const seen = new Set<string>();
      for (const start of link.keys()) {
        if (seen.has(start)) continue;
        const ring: [number, number][] = [];
        for (let k: string | undefined = start; k; k = link.get(k)!.find((n) => !seen.has(n))) { seen.add(k); ring.push(pt.get(k)!); }
        if (ring.length >= 6) loops.push(makeLoop(ring, outward));
      }
    }
    return loops;
  };
  return { quads, segs, minX, maxX, minZ, maxZ, i0, j0, W, Hh, nodeSd, nodeU, read, sdB, uMax, mx, mz, outward, bands, loops };
}

/** Triangles of shells or domes in one picture above which a town counts as packed: Generate Town and ordinary building stay well under it (#247). */
const PACKED = 800_000;
/** How far a packed town may pull its rings in, gentlest first: the near and mid ring as shares of their normal size. */
const RINGS: [near: number, mid: number][] = [[1, 1], [0.7, 0.7], [0.5, 0.5], [0, 0.7], [0, 0.35]]; // (near 0: even the closest block takes the middle level; the far level never comes close)

/** Triangles the meshes would draw with rings `near` and `mid` (nothing is written). */
function cost(meshes: Sel[], eye: Vector3, frustum: Frustum, near: number, mid: number): number {
  let n = 0;
  for (const s of meshes) for (const u of s.units) {
    if (!frustum.intersectsBox(u.box)) continue;
    const d = u.box.distanceToPoint(eye);
    n += u.count[d < near ? 0 : d < mid ? 1 : 2]!;
  }
  return n / 3;
}

/** `select` for a world's meshes at ring step `i` (0 to begin with); the answer is the step for the next frame. A packed town pulls its rings in until it is under `packed`, any other keeps them (#247, #250). */
export function selectRings(meshes: Sel[], eye: Vector3, frustum: Frustum, near: number, mid: number, i: number, packed = PACKED): number {
  const at = (k: number) => cost(meshes, eye, frustum, near * RINGS[k]![0], mid * RINGS[k]![1]);
  while (i < RINGS.length - 1 && at(i) > packed) i++;
  while (i > 0 && at(i - 1) < packed * 0.9) i--; // (the gap keeps it from flickering)
  for (const s of meshes) select(s, eye, frustum, near * RINGS[i]![0], mid * RINGS[i]![1]);
  return i;
}
