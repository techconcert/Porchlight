import { describe, expect, it } from 'vitest';
import { area2, clipConvex, earClip, filletLoop, offsetPolygon, R_LARGE, R_MED, R_SMALL, RADII, wallRadius, type V2 } from './poly';
import { prism, sweepLoop, tubeSweep } from './mesh';
import { slabUnder, surfaceMesh } from './surface';
import { Checker, type Soup } from '../../qa/meshcheck';
import { SLOT } from '../kit';

const rect = (w: number, h: number): V2[] => [[0, 0], [w, 0], [w, h], [0, h]];
const L: V2[] = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]];
const distToSeg = (p: V2, a: V2, b: V2) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t); };
const distToLoop = (p: V2, loop: V2[]) => Math.min(...loop.map((a, i) => distToSeg(p, a, loop[(i + 1) % loop.length]!)));

describe('shell outline', () => {
  it('offsets edges exactly parallel at the distance, both ways, either winding', () => {
    for (const d of [0.08, -0.08]) for (const src of [rect(2, 1), [...rect(2, 1)].reverse(), L]) {
      const out = offsetPolygon(src, d), base = src;
      out.forEach((p, i) => { const q = out[(i + 1) % out.length]!; for (const t of [0.3, 0.7]) expect(distToLoop([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], base)).toBeCloseTo(Math.abs(d), 9); });
      expect(area2(out)).toBeGreaterThan(0);
    }
    expect(area2(offsetPolygon(rect(2, 1), 0.1))).toBeCloseTo(2.2 * 1.2, 9);
  });
  it('clips to a convex outline with exact cuts', () => {
    const c = clipConvex(rect(4, 2), [[1, -1], [3, -1], [3, 3], [1, 3]]);
    expect(area2(c)).toBeCloseTo(4, 12);
    expect(Math.min(...c.map((p) => p[0]))).toBe(1); expect(Math.max(...c.map((p) => p[0]))).toBe(3);
    expect(clipConvex(rect(1, 1), [[5, 5], [6, 5], [6, 6], [5, 6]])).toEqual([]);
    expect(area2(clipConvex(L, offsetPolygon(rect(2, 2), -0.5)))).toBeGreaterThan(0.5); // concave subject, convex clip
  });
  it('fillets with tangent arcs of the requested radius', () => {
    expect(RADII).toEqual([R_SMALL, R_MED, R_LARGE]);
    const f = filletLoop(rect(2, 1), R_MED);
    expect(area2(f)).toBeCloseTo(2 - 4 * R_MED * R_MED * (1 - Math.PI / 4), 3);
    const centres: V2[] = [[R_MED, R_MED], [2 - R_MED, R_MED], [2 - R_MED, 1 - R_MED], [R_MED, 1 - R_MED]];
    for (const p of f) { // every vertex is on an edge's straight part or on an arc of radius R_MED about a corner centre
      const onArc = centres.some((c) => Math.abs(Math.hypot(p[0] - c[0], p[1] - c[1]) - R_MED) < 1e-9), onEdge = [p[0], p[1], 2 - p[0], 1 - p[1]].some((d) => Math.abs(d) < 1e-9);
      expect(onArc || onEdge).toBe(true);
    }
    const lf = filletLoop(L, wallRadius); // concave corner gets the small radius
    expect(lf.some((p) => Math.abs(Math.hypot(p[0] - (1 + R_SMALL), p[1] - (1 + R_SMALL)) - R_SMALL) < 1e-9)).toBe(true);
    expect(filletLoop(rect(0.1, 1), R_LARGE).length).toBeGreaterThan(4); // an edge too short for the radius still rounds (reduced)
  });
  it('ear clips a concave loop to its full area', () => {
    const t = earClip(L); expect(t.length).toBe(4);
    expect(t.reduce((s, [a, b, c]) => s + area2([L[a]!, L[b]!, L[c]!]), 0)).toBeCloseTo(3, 12);
  });
});

describe('shell solids', () => {
  it('prism is closed, consistently wound and outward for either loop direction', () => {
    for (const src of [rect(2, 1), [...rect(2, 1)].reverse(), L, filletLoop(L, R_MED)]) {
      const m = prism(src, 0, 0.62).assertSolid('prism');
      expect(m.volume()).toBeCloseTo(Math.abs(area2(src)) * 0.62, 9);
    }
  });
  it('sweeps a section round a loop watertight, with the mitred width kept', () => {
    const prof: V2[] = [[0, 0], [0.05, 0], [0.05, 0.03], [0, 0.03]]; // a 0.05 x 0.03 bead
    for (const loop of [rect(2, 1), L, filletLoop(L, R_MED)]) {
      const m = sweepLoop(loop, prof, 0.5).assertSolid('sweep');
      const per = Math.abs(area2(offsetPolygon(loop, 0.05)) - area2(loop)) * 0.03; // ring volume between the loop and its 0.05 offset
      expect(m.volume()).toBeCloseTo(per, 9);
    }
  });
  it('tube sweep is closed and outward, open path capped, volume near pi r^2 L', () => {
    const r = 0.045, loop = filletLoop(rect(2, 1), R_MED, Math.PI / 16), path = loop.map(([x, z]) => [x, 0.3, z] as [number, number, number]);
    const ring = tubeSweep(path, r, 12, true).assertSolid('ring');
    const len = path.reduce((s, p, i) => { const q = path[(i + 1) % path.length]!; return s + Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); }, 0);
    expect(ring.volume() / (Math.PI * r * r * len)).toBeGreaterThan(0.95); expect(ring.volume() / (Math.PI * r * r * len)).toBeLessThan(1.02);
    tubeSweep([[0, 0, 0], [1, 0.3, 0], [1.5, 0.3, 1]], r, 8, false).assertSolid('ridge');
    tubeSweep([[0, 0, 0], [0, 1, 0]], r, 8, false).assertSolid('post');
  });
  it('flags open, mismatched and inward meshes', () => {
    const m = prism(rect(1, 1), 0, 1); m.idx.length -= 3; expect(() => m.assertSolid()).toThrow(/open/);
    const w = prism(rect(1, 1), 0, 1); w.idx[1] = [w.idx[2]!, w.idx[2] = w.idx[1]!][0]!; expect(() => w.assertSolid()).toThrow();
    const f = prism(rect(1, 1), 0, 1); f.flip(); expect(() => f.assertSolid()).toThrow(/inward/);
  });
  it('surface mesh follows the height field, faces up, has no T-junctions and its boundary is the outline', () => {
    const h = (x: number, z: number) => 0.3 + 0.1 * x - 0.05 * z, out = filletLoop(L, R_MED);
    const s = surfaceMesh(out, h, 0.18);
    for (let i = 0; i < s.vertexCount; i++) expect(s.pos[i * 3 + 1]).toBeCloseTo(h(s.pos[i * 3]!, s.pos[i * 3 + 2]!), 12);
    let ar = 0, up = 0; for (let i = 0; i < s.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map((k) => s.idx[i + k]! * 3) as [number, number, number], e1 = [0, 1, 2].map((k) => s.pos[b + k]! - s.pos[a + k]!), e2 = [0, 1, 2].map((k) => s.pos[c + k]! - s.pos[a + k]!); const ny = e1[2]! * e2[0]! - e1[0]! * e2[2]!; ar += Math.abs(ny) / 2; if (ny > 0) up++; }
    expect(up).toBe(s.idx.length / 3); expect(ar).toBeCloseTo(area2(out), 9);
    const { open, mismatched } = s.edgeReport(); expect(mismatched.length).toBe(0);
    for (const [a, b] of open) for (const v of [a, b]) expect(distToLoop([s.pos[v * 3]!, s.pos[v * 3 + 2]!], out)).toBeLessThan(1e-9); // boundary on the outline
    let maxE = 0; for (let i = 0; i < s.idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = s.idx[i + k]! * 3, b = s.idx[i + (k + 1) % 3]! * 3; maxE = Math.max(maxE, Math.hypot(s.pos[a]! - s.pos[b]!, s.pos[a + 2]! - s.pos[b + 2]!)); }
    expect(maxE).toBeLessThanOrEqual(0.18 + 1e-9);
    slabUnder(s, 0.012).assertSolid('slab');
  });
});

// A Soup of hand-made triangles: one wall quad, a beam end sunk in it (open edges, embedded) and a free-floating plank (open edges, not embedded).
function soupOf(tris: number[][][], slot: number | number[]): Soup {
  const n = tris.length, pos = new Float32Array(n * 9), nor = new Float32Array(n * 9).fill(0), col = new Float32Array(n * 9).fill(0.5);
  tris.forEach((t, i) => t.forEach((p, j) => p.forEach((c, k) => { pos[i * 9 + j * 3 + k] = c; })));
  return { n, pos, nor, col, slot: Uint8Array.from({ length: n }, (_, i) => (typeof slot === 'number' ? slot : slot[i]!)), cell: new Int32Array(n), cells: [{ q: 0, s: 1, kind: 'cell' }] };
}
describe('meshcheck kit v2 additions', () => {
  const w = { groundAt: () => -1 } as never, base = { world: 't', town: 0, win: 0, tier: 0 };
  it('bit-identity: shared vertices that differ in the last float bits are reported', () => {
    const tris = [[[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [1, 1, 0], [0, 1, 0]]];
    const ok = new Checker(soupOf(tris, 0), w, () => true, base); expect(ok.bitIdentity()).toBe(0);
    const bad = tris.map((t) => t.map((p) => [...p])); bad[1]![0]![0] = Math.fround(1 + 3e-5);
    const c = new Checker(soupOf(bad, 0), w, () => true, base); expect(c.bitIdentity()).toBe(1);
    expect(c.out[0]!.check).toBe('shared-edge');
  });
  it('relief with open edges buried in a closed shell reports `embedded`, loose relief reports a detail hole', () => {
    const cube = prism(rect(1, 1), 0, 1), tris: number[][][] = [], slots: number[] = [];
    for (let i = 0; i < cube.idx.length; i += 3) { tris.push([0, 1, 2].map((k) => [cube.pos[cube.idx[i + k]! * 3]!, cube.pos[cube.idx[i + k]! * 3 + 1]!, cube.pos[cube.idx[i + k]! * 3 + 2]!])); slots.push(SLOT.WALL); }
    const inside = [[0.4, 0.4, 0.4], [0.6, 0.4, 0.4], [0.5, 0.6, 0.4]], loose = [[2, 0.4, 0.4], [2.3, 0.4, 0.4], [2.15, 0.7, 0.4]];
    const run = (extra: number[][]) => { const c = new Checker(soupOf([...tris, extra], [...slots, SLOT.TIMBER]), w, () => true, base); c.edges(); return c.out; };
    const a = run(inside); expect(a.some((f) => f.check === 'embedded' && f.cls === 'in-shell')).toBe(true); expect(a.some((f) => f.check === 'hole')).toBe(false);
    const b = run(loose); expect(b.some((f) => f.check === 'embedded')).toBe(false); expect(b.some((f) => f.check === 'hole' && f.cls.endsWith('-detail'))).toBe(true);
  });
});
