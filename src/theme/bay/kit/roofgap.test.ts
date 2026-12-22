import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { createWorld } from '../../../world';
import type { QGeo } from '../../../render/tiers';
import { bendField } from '../../../render/bend';
import { roundQuadrant, roundUnit } from './round';
import { setShells } from './roof2';

setShells(false); // (these check the per-cell templates the other worlds draw)

type Fill = (grid: { vertexCount: number; terrain: Uint8Array }, occ: { addHouse(v: number): boolean; floors(v: number): number }, nbrs: (v: number) => number[]) => void;

/**
 * Roofs close over each other (issue #27): the surface just either side of the border between two pitched roofs of the same height must be at the same height, to within what the
 * slope explains. A step there is an open crack, through which the ground shows from an oblique view (the green slivers between neighbouring roofs: a mansard profile on one corner
 * and none on the neighbour that shares its hip). The base surfaces (slab or baked cells; not the shingle relief) of the built town at one tier are laid onto a plan grid (highest surface per pixel) and sampled along every shared arm.
 */
const RES = 0.01, STEP = 0.1; // (the cracks this finds are 0.13 and more; the plan grid and the rounded cell centre of a steep hub roof account for the first 0.09)
async function gapScan(fill: Fill, tier: number, seed = 1): Promise<{ area: number; checked: number; spots: string[] }> {
  const w = createWorld(new Scene(), seed, 10, undefined, undefined, true), { grid, occ, town } = w, P = grid.positions;
  fill(grid, occ, (v) => { const out = new Set<number>(); for (const q of grid.vertexQuads[v]!) for (let k = 0; k < 4; k++) if (grid.quads[q * 4 + k] === v) { out.add(grid.quads[q * 4 + (k + 1) % 4]!); out.add(grid.quads[q * 4 + (k + 3) % 4]!); } return [...out]; });
  town.rebuildAll();
  town.pinTier(tier);
  town.flush();
  const parts = (town as unknown as { qGeo: (QGeo | undefined)[][] }).qGeo[tier]!.filter(Boolean) as QGeo[];
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (const g of parts) for (let i = 0; i < g.pos.length; i += 3) { x0 = Math.min(x0, g.pos[i]!); x1 = Math.max(x1, g.pos[i]!); z0 = Math.min(z0, g.pos[i + 2]!); z1 = Math.max(z1, g.pos[i + 2]!); }
  const W = Math.ceil((x1 - x0) / RES) + 3, H = Math.ceil((z1 - z0) / RES) + 3, top = new Float32Array(W * H).fill(-1);
  const BIN = 0.2, tris: Float32Array[] = [], bins = new Map<number, number[]>(), key = (a: number, b: number) => a * 100003 + b;
  for (const g of parts) for (let i = 0; i + 8 < g.pos.length; i += 9) {
    const t = g.pos.slice(i, i + 9), id = tris.push(t) - 1;
    const ax = t[0]!, ay = t[1]!, az = t[2]!, bx = t[3]!, by = t[4]!, bz = t[5]!, cx = t[6]!, cy = t[7]!, cz = t[8]!;
    const bx0 = Math.floor(Math.min(ax, bx, cx) / BIN), bx1 = Math.floor(Math.max(ax, bx, cx) / BIN), bz0 = Math.floor(Math.min(az, bz, cz) / BIN), bz1 = Math.floor(Math.max(az, bz, cz) / BIN);
    for (let a = bx0; a <= bx1; a++) for (let b = bz0; b <= bz1; b++) (bins.get(key(a, b)) ?? bins.set(key(a, b), []).get(key(a, b))!).push(id);
    // The base surface only (slab, baked cells, deck): shingles, rims and caps (smooth-normal classes 2 and 3) are relief standing a few centimetres proud of it, not part of the roof's closure.
    if (Math.max(g.sm[i / 3]!, g.sm[i / 3 + 1]!, g.sm[i / 3 + 2]!) >= 2) continue;
    const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
    if (ny < 1e-9 || ny < 0.01 * Math.hypot(bx - ax, by - ay, bz - az) * Math.hypot(cx - ax, cy - ay, cz - az) || Math.min(ay, by, cy) < 0.3) continue; // front-facing and at roof height only
    const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    for (let iz = Math.floor((Math.min(az, bz, cz) - z0) / RES); iz <= Math.ceil((Math.max(az, bz, cz) - z0) / RES); iz++) for (let ix = Math.floor((Math.min(ax, bx, cx) - x0) / RES); ix <= Math.ceil((Math.max(ax, bx, cx) - x0) / RES); ix++) {
      const x = x0 + (ix + 0.5) * RES, z = z0 + (iz + 0.5) * RES;
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d, l3 = 1 - l1 - l2;
      if (l1 >= -1e-6 && l2 >= -1e-6 && l3 >= -1e-6) { const y = l1 * ay + l2 * by + l3 * cy; if (y > top[iz * W + ix]!) top[iz * W + ix] = y; }
    }
  }
  // Borders between two pitched roofs of the same height: the arm of a quad between corner k and corner k + 1 (from the centre to the edge midpoint). The surface just either side of it
  // must be at the same height (to within what the slope explains), else the two roofs meet in a step and the ground shows through from the side.
  const at = (x: number, z: number) => { const ix = Math.floor((x - x0) / RES), iz = Math.floor((z - z0) / RES); return top[iz * W + ix]!; };
  const groups = new Map<string, { n: number; x: number; z: number; dh: number; fs: string }>();
  let cracks = 0, checked = 0;
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) {
    const a = grid.quads[q * 4 + k]!, b = grid.quads[q * 4 + (k + 1) % 4]!;
    if (occ.floors(a) === 0 || occ.floors(a) !== occ.floors(b) || town.roofPlan.terrace(a) || town.roofPlan.terrace(b)) continue;
    const pt = (i: number) => [P[grid.quads[q * 4 + (i + 4) % 4]! * 2]!, -P[grid.quads[q * 4 + (i + 4) % 4]! * 2 + 1]!] as const;
    const A = pt(k), B = pt(k + 1), C = pt(k + 2), D = pt(k - 1);
    const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], O = [(A[0] + B[0] + C[0] + D[0]) / 4, (A[1] + B[1] + C[1] + D[1]) / 4];
    const L = Math.hypot(M[0]! - O[0]!, M[1]! - O[1]!), onx = -(M[1]! - O[1]!) / L, onz = (M[0]! - O[0]!) / L, off = 0.006;
    // The side of a: the one the vertex a lies on.
    const sa = Math.sign((A[0] - O[0]!) * onx + (A[1] - O[1]!) * onz) || 1;
    // The arm is not on the straight line: a cell whose centre corner is rounded (round.ts) moves the points near the centre, and the bend that smooths outlines across cells (render/bend.ts)
    // moves the points of the cell's centre lines sideways. The sample points follow the arm to where the geometry put it.
    const vid = [0, 1, 2, 3].map((i) => grid.quads[q * 4 + i]!), gx = vid.map((v) => P[v * 2]!), gy = vid.map((v) => P[v * 2 + 1]!), bend = bendField(grid, q, vid, gx, gy);
    const fl = occ.floors(a), st = vid.map((v) => (occ.floors(v) > fl ? 2 : occ.floors(v) === fl ? 1 : 0)) as unknown as [number, number, number, number], rk = roundQuadrant(st);
    const d = [0, 0], mu = [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]][k]!;
    // Where the geometry puts the arm point at fraction f, and the arm's direction there (the normal to sample along is perpendicular to the arm as it is, not as it was).
    const place = (f: number): [number, number] => {
      let [X, Y] = [0.5 + (mu[0]! - 0.5) * f, 0.5 + (mu[1]! - 0.5) * f];
      if (rk >= 0) [X, Y] = roundUnit(rk, X, Y);
      bend?.(X, Y, d);
      const wgt = [(1 - X) * (1 - Y), X * (1 - Y), X * Y, (1 - X) * Y];
      return [wgt.reduce((t, w, j) => t + w * gx[j]!, 0) + (d[0] ?? 0), -wgt.reduce((t, w, j) => t + w * gy[j]!, 0) - (d[1] ?? 0)];
    };
    for (let i = 1; i < 10; i++) {
      const f = i / 10, [x, z] = place(f), [x1, z1] = place(f + 0.02), [x0, z0] = place(f - 0.02), tl = Math.hypot(x1 - x0, z1 - z0);
      let nx = -(z1 - z0) / tl, nz = (x1 - x0) / tl;
      if (nx * onx + nz * onz < 0) { nx = -nx; nz = -nz; }
      // Each side is extrapolated to the border from two samples (off and 2 off away): a steep roof (a tall hub) meeting a shallow one is a crease, not a crack, and only a step shows in the extrapolated
      // heights. The plan grid has a pixel of RES, which on a slope of g is a height error of g RES (and 3 times that after extrapolating), so that is added to the allowed step.
      const side = (m: number) => { const h1 = at(x + nx * off * sa * m, z + nz * off * sa * m), h2 = at(x + nx * off * sa * 2 * m, z + nz * off * sa * 2 * m); return h1 < 0 || h2 < 0 ? null : { h: 2 * h1 - h2, g: Math.abs(h1 - h2) / off }; };
      const A_ = side(1), B_ = side(-1);
      if (!A_ || !B_) continue;
      const ha = A_.h, hb = B_.h, tol = STEP + 3 * RES * Math.max(A_.g, B_.g);
      checked++;
      if (Math.abs(ha - hb) <= tol) continue;
      cracks++;
      const g = groups.get(`${a}-${b}`) ?? { n: 0, x: 0, z: 0, dh: 0, fs: '' }; g.fs += `${f.toFixed(1)}:${ha.toFixed(2)}/${hb.toFixed(2)} `; g.n++; g.x += x; g.z += z; g.dh = Math.max(g.dh, Math.abs(ha - hb)); groups.set(`${a}-${b}`, g);
    }
  }
  const kind = (v: number) => { const r = town.roofPlan.roof(v); return `${r.kind}${r.valleys.length ? '+valley' : ''}${r.wide >= 0 ? '+wide' : ''}${r.prof ? '+prof' : ''}${r.half ? '+half' : ''} r${r.rise.toFixed(2)}`; };
  const out = [...groups].sort((a, b) => b[1].n - a[1].n).map(([k, e]) => { const [a, b] = k.split('-').map(Number) as [number, number]; return `${k} (${(e.x / e.n).toFixed(2)}, ${(-e.z / e.n).toFixed(2)}) ${e.n} samples, step ${e.dh.toFixed(2)}, ${occ.floors(a)} floors: ${kind(a)} | ${kind(b)}, hubs ${town.roofPlan.hub(a)} ${town.roofPlan.hub(b)} f ${e.fs}`; });
  w.dispose();
  return { checked, area: cracks / Math.max(1, checked), spots: [`${cracks} of ${checked} border samples differ`, ...out.slice(0, 24)] };
}

const hubs: Fill = (grid, occ, nbrs) => {
  for (let v = 0, n = 0; v < grid.vertexCount && n < 12; v++) {
    const arms = nbrs(v);
    if (grid.terrain[v] !== 0 || arms.length < 4 || arms.some((a) => grid.terrain[a] !== 0)) continue;
    for (const u of [v, ...arms]) occ.addHouse(u);
    n++; v += 12;
  }
};
/** The courtyard scene of docs/screenshots/b23-courtyard.png: six empty vertices, each ringed by one floor of houses. */
const courtyards: Fill = (grid, occ, nbrs) => {
  const P = (grid as unknown as { positions: Float32Array }).positions;
  const cands: number[] = [];
  for (let v = 0; v < grid.vertexCount; v++) { if (grid.terrain[v] !== 0) continue; const n = nbrs(v); if (n.length >= 4 && n.every((x) => grid.terrain[x] === 0 && nbrs(x).every((y) => grid.terrain[y] === 0))) cands.push(v); }
  cands.sort((a, b) => Math.hypot(P[a * 2]!, P[a * 2 + 1]!) - Math.hypot(P[b * 2]!, P[b * 2 + 1]!));
  const centres: number[] = [];
  for (const v of cands) if (centres.length < 6 && centres.every((u) => Math.hypot(P[u * 2]! - P[v * 2]!, P[u * 2 + 1]! - P[v * 2 + 1]!) > 9)) centres.push(v);
  const keep = new Set(centres);
  for (const c of centres) { const ring = new Set(nbrs(c)); for (const n of [...ring]) for (const m of nbrs(n)) ring.add(m); ring.delete(c); for (const u of ring) if (!keep.has(u) && grid.terrain[u] === 0 && occ.floors(u) === 0) occ.addHouse(u); }
};
/** Straight rows of houses (row gables with valleys), some with a taller block at one end, and an L of two rows. */
const rows: Fill = (grid, occ, nbrs) => {
  const P = (grid as unknown as { positions: Float32Array }).positions;
  const walk = (v: number, w: number, len: number): number[] => {
    const out = [v, w];
    while (out.length < len) {
      const a = out[out.length - 2]!, b = out[out.length - 1]!, dx = P[b * 2]! - P[a * 2]!, dy = P[b * 2 + 1]! - P[a * 2 + 1]!;
      let best = -1, bs = -2;
      for (const n of nbrs(b)) { if (n === a || grid.terrain[n] !== 0) continue; const ex = P[n * 2]! - P[b * 2]!, ey = P[n * 2 + 1]! - P[b * 2 + 1]!, sc = (dx * ex + dy * ey) / (Math.hypot(dx, dy) * Math.hypot(ex, ey)); if (sc > bs) { bs = sc; best = n; } }
      if (best < 0 || bs < 0.8) break;
      out.push(best);
    }
    return out;
  };
  let n = 0;
  for (let v = 0; v < grid.vertexCount && n < 10; v += 23) {
    if (grid.terrain[v] !== 0) continue;
    const w = nbrs(v).find((x) => grid.terrain[x] === 0); if (w === undefined) continue;
    const row = walk(v, w, 7);
    if (row.length < 5 || row.some((x) => occ.floors(x) > 0 || nbrs(x).some((y) => occ.floors(y) > 0 && !row.includes(y)))) continue;
    row.forEach((x, i) => { for (let f = 0; f < (n % 2 === 1 && i >= row.length - 2 ? 3 : 1 + (n % 3 === 2 ? 1 : 0)); f++) occ.addHouse(x); });
    n++;
  }
};
const mixed: Fill = (grid, occ) => { for (let v = 0; v < grid.vertexCount; v++) if (v % 3 !== 1) occ.addHouse(v); for (let v = 0; v < grid.vertexCount; v += 7) occ.addHouse(v); };

describe('roofs: no cracks between neighbouring roofs', () => {
  for (const [name, fill] of [['courtyards', courtyards], ['rows', rows], ['hubs', hubs], ['mixed town', mixed]] as const) for (const tier of [0, 1, 2]) {
    it(`${name}, tier ${tier}`, async () => {
      const r = await gapScan(fill, tier);
      expect(r.checked).toBeGreaterThan(200); // not vacuous
      expect(r.area, r.spots.join('\n')).toBe(0);
    }, 300_000);
  }
});

describe('roofs: no cracks over many grids (#45)', () => {
  // The fixtures on other grids (a mansard hip beside a gable, a tall hub beside half-gables, half-hip beside plain gable in one big town): seeds that failed before the fix are included.
  // The sweep is kept short for the suite (about a minute); widen the lists to hunt for new topologies.
  const sweeps = [['courtyards', courtyards, [2, 3]], ['rows', rows, [2]], ['hubs', hubs, [3]], ['mixed town', mixed, [7]]] as const;
  for (const [name, fill, seeds] of sweeps) it(`${name}, tier 0, grid seeds ${seeds.join(', ')}`, async () => {
    let checked = 0;
    for (const seed of seeds) {
      const r = await gapScan(fill, 0, seed);
      checked += r.checked;
      expect(r.area, `seed ${seed}\n${r.spots.join('\n')}`).toBe(0);
    }
    expect(checked).toBeGreaterThan(name === 'hubs' ? 200 : 700); // not vacuous
  }, 300_000);
  it('tier 2 (baked, distant), grid seed 3', async () => {
    for (const [name, fill] of [['courtyards', courtyards], ['rows', rows], ['hubs', hubs]] as const) {
      const r = await gapScan(fill, 2, 3);
      expect(r.area, `${name}\n${r.spots.join('\n')}`).toBe(0);
    }
  }, 300_000);
});
