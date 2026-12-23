import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { createWorld, type World } from '../world';
import { vertexNeighbors } from '../grid/grid';
import { generateTown } from '../town/generate';
import { groundTemplate } from '../theme/testing';
import { SLOT, type Template } from '../modules/kit';
import { PLINTH_SLOT, Plinth } from './plinth';
import { ALL_LINES, creaseMask, frameOf, KEEP_WHOLE, refineTemplate } from './slope';
import { ROAD_STEP, TERRAIN_SEG } from '../config';
import { latticeField } from '../grid/terrain';

/** R4.8 (#55): roads, kerbs, sidewalks and lane lines on slopes ride the plinth's own triangles (render/slope.ts); a road edge steps at most one level. */
const SEEDS = [1, 2, 3, 4, 5];
const PERMS = [[0, 1, 2, 3], [1, 2, 3, 0], [2, 3, 0, 1], [3, 0, 1, 2], [0, 3, 2, 1], [3, 2, 1, 0], [2, 1, 0, 3], [1, 0, 3, 2]];

function town(seed: number): World {
  const w = createWorld(new Scene(), seed, 10);
  generateTown(w.grid, w.occ, vertexNeighbors(w.grid), seed);
  w.town.rebuildAll(); w.town.update(0); w.town.flush(); w.data.update();
  return w;
}

/** The plinth triangle (cell and side of its diagonal) that frame point (x, y) lies in, or -1 on a diagonal or lattice line. */
const triOf = (x: number, y: number, eps = 1e-6) => {
  const N = TERRAIN_SEG, px = x * N, py = y * N, i = Math.floor(px + eps), j = Math.floor(py + eps), fx = px - i, fy = py - j;
  return Math.abs(fx - fy) < eps ? -1 : (i * N + j) * 2 + (fx > fy ? 1 : 0);
};

describe('refineTemplate', () => {
  // Real ground templates: every state combination with a road corner (stripes, bends, junctions, ends), and a bridge deck.
  const templates: Template[] = [];
  for (let code = 0; code < 81; code++) {
    const s = [code % 3, Math.floor(code / 3) % 3, Math.floor(code / 9) % 3, Math.floor(code / 27)] as unknown as [number, number, number, number];
    const st = s.map((x) => (x === 2 ? 2 : x)) as unknown as [number, number, number, number];
    if (st.some((x) => x === 2)) templates.push(groundTemplate(st, 5, 1));
  }
  templates.push(groundTemplate([4, 2, 2, 0]), groundTemplate([2, 4, 4, 2]));

  it('cuts every triangle into pieces that each lie inside one plinth triangle, keeping area and slots (all 8 placements)', () => {
    let pieces = 0, original = 0;
    for (const t of templates) for (const perm of PERMS) {
      const f = frameOf(perm), r = refineTemplate(t, f, ALL_LINES, KEEP_WHOLE);
      const area = (tp: Template, slot?: number) => { let a = 0; for (let i = 0; i < tp.slot.length; i++) if (slot === undefined || tp.slot[i] === slot) { const p = (j: number, c: number) => tp.pos[(i * 3 + j) * 3 + c]!; a += Math.abs((p(1, 0) - p(0, 0)) * (p(2, 1) - p(0, 1)) - (p(2, 0) - p(0, 0)) * (p(1, 1) - p(0, 1))) / 2; } return a; };
      for (const slot of new Set(t.slot)) expect(area(r, slot), `slot ${slot}`).toBeCloseTo(area(t, slot), 6);
      expect(r.slot.length).toBeGreaterThanOrEqual(t.slot.length);
      for (let i = 0; i < r.slot.length; i++) {
        if (KEEP_WHOLE.has(r.slot[i]!)) continue;
        const pt = (j: number) => { const X = r.pos[(i * 3 + j) * 3]!, Y = r.pos[(i * 3 + j) * 3 + 1]!; return [f.x0 + f.ax * X + f.ay * Y, f.y0 + f.bx * X + f.by * Y] as const; };
        const cx = (pt(0)[0] + pt(1)[0] + pt(2)[0]) / 3, cy = (pt(0)[1] + pt(1)[1] + pt(2)[1]) / 3, id = triOf(cx, cy, 1e-9);
        const ar = Math.abs((pt(1)[0] - pt(0)[0]) * (pt(2)[1] - pt(0)[1]) - (pt(2)[0] - pt(0)[0]) * (pt(1)[1] - pt(0)[1])) / 2;
        if (id < 0 || ar < 1e-7) continue; // (a degenerate piece: a sliver within float rounding of a cut)
        // Every corner is in the centroid's triangle or on its border: shrink the corner a hair towards the centroid and it must be inside.
        for (let j = 0; j < 3; j++) { const t = triOf(pt(j)[0] + (cx - pt(j)[0]) * 0.05, pt(j)[1] + (cy - pt(j)[1]) * 0.05, 1e-9); if (t >= 0) expect(t, `piece ${i} ${[0, 1, 2].map((q) => pt(q).map((v) => v.toFixed(6)).join(':')).join(' | ')} slot ${r.slot[i]}`).toBe(id); }
      }
      pieces += r.slot.length; original += t.slot.length;
    }
    expect(pieces).toBeGreaterThan(original);
  });

  it('cuts only along creases, and the pieces then sit exactly on the plinth (no chord error in the middle of a piece)', () => {
    const H = 0.325, patterns: [number, number, number, number][] = [[0, 0, 0, H], [0, 0, H, H], [0, H, 0, H], [0, H, H, 2 * H], [0, 0, 0, 2 * H], [0, H, 2 * H, H], [0, 0, 0, 0]];
    let cuts = 0, planar = 0;
    for (const h of patterns) {
      const mask = creaseMask(h);
      if (mask === 0) planar++; else cuts++;
      for (const t of templates) for (const perm of PERMS) {
        const f = frameOf(perm), r = mask ? refineTemplate(t, f, mask, KEEP_WHOLE) : t; // (the heights h are in the quad's own frame)
        for (let i = 0; i < r.slot.length; i++) {
          if (KEEP_WHOLE.has(r.slot[i]!)) continue;
          let sx = 0, sy = 0, sp = 0;
          for (let j = 0; j < 3; j++) {
            const X = r.pos[(i * 3 + j) * 3]!, Y = r.pos[(i * 3 + j) * 3 + 1]!, x = f.x0 + f.ax * X + f.ay * Y, y = f.y0 + f.bx * X + f.by * Y;
            sx += x / 3; sy += y / 3; sp += latticeField(...h, x, y) / 3;
          }
          expect(Math.abs(sp - latticeField(...h, sx, sy)), `pattern ${h.join(',')} piece ${i}`).toBeLessThan(5e-4);
        }
      }
    }
    expect(cuts).toBeGreaterThan(3);
    expect(planar).toBe(1); // (only the flat pattern is one plane)
    expect(creaseMask([0, 0, H, H])).toBe(0b101000); // (a plain ramp up the y axis creases across its slope only: the two outer y lines (the S-curve is straight through its middle))
    expect(creaseMask([0, 0, 0, 0])).toBe(0);
  }, 300_000);

  it('is the identity where nothing crosses a plinth edge (a template of one small face)', () => {
    const t: Template = { pos: Float32Array.from([0.1, 0.02, 0, 0.2, 0.02, 0, 0.2, 0.12, 0]), slot: Uint8Array.from([SLOT.ROAD]), shade: Float32Array.from([1, 1, 1]) };
    const r = refineTemplate(t, frameOf([0, 1, 2, 3]), ALL_LINES);
    expect(Array.from(r.pos)).toEqual(Array.from(t.pos));
    expect(r.slot.length).toBe(1);
  });

  it('latticeField is the smooth ground at every lattice point and linear inside each plinth triangle', () => {
    const h: [number, number, number, number] = [0, 0.325, 0.65, 0.325];
    for (let i = 0; i <= TERRAIN_SEG; i++) for (let j = 0; j <= TERRAIN_SEG; j++) {
      const x = i / TERRAIN_SEG, y = j / TERRAIN_SEG, sx = x * x * (3 - 2 * x), sy = y * y * (3 - 2 * y);
      expect(latticeField(...h, x, y)).toBeCloseTo((h[0] * (1 - sx) + h[1] * sx) * (1 - sy) + (h[3] * (1 - sx) + h[2] * sx) * sy, 9);
    }
    const a = latticeField(...h, 0.3, 0.1), b = latticeField(...h, 0.4, 0.15), c = latticeField(...h, 0.35, 0.125); // (one triangle: the midpoint of two points is the mean)
    expect(c).toBeCloseTo((a + b) / 2, 9);
  });
});

describe('roads on slopes (5 generated towns)', () => {
  const worlds = SEEDS.map(town);

  it('every ground vertex of a road cell sits on or above the plinth beneath it: nothing is hidden, nothing floats off the ground', () => {
    for (let i = 0; i < SEEDS.length; i++) {
      const w = worlds[i]!, { grid, occ } = w, pl = new Plinth(grid, (v) => occ.groundY(v)), pp = pl.plinth.getAttribute('position').array as Float32Array;
      const qg = (w.town as unknown as { qGround: { pos: Float32Array }[] }).qGround;
      let checked = 0, sunk = 0, floating = 0, lowest = 1;
      for (let q = 0; q < grid.quadCount; q++) {
        if (pl.holes[q] || !qg[q] || ![0, 1, 2, 3].some((k) => occ.hasRoad(grid.quads[q * 4 + k]!)) || [0, 1, 2, 3].some((k) => occ.hasRiver(grid.quads[q * 4 + k]!)) || new Set([0, 1, 2, 3].map((k) => occ.level(grid.quads[q * 4 + k]!))).size < 2) continue;
        const P = qg[q]!.pos;
        for (let a = 0; a < P.length; a += 3) {
          const x = P[a]!, y = P[a + 1]!, z = P[a + 2]!;
          for (let t = 0; t < PLINTH_SLOT; t += 3) {
            const o = (q * PLINTH_SLOT + t) * 3, ax = pp[o]!, az = pp[o + 2]!, bx = pp[o + 3]!, bz = pp[o + 5]!, cx = pp[o + 6]!, cz = pp[o + 8]!, det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
            const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det, l3 = 1 - l1 - l2;
            if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
            const d = y - (l1 * pp[o + 1]! + l2 * pp[o + 4]! + l3 * pp[o + 7]!);
            checked++; lowest = Math.min(lowest, d);
            if (d < -0.006) sunk++;
            if (d > 0.0035 && d < 0.0105) floating++; // (authored heights start at 2 cm above the ground, apart from a few bevel rows; a vertex that should be on the ground but floats shows here)
            break;
          }
        }
      }
      expect(checked, `seed ${SEEDS[i]}`).toBeGreaterThan(5000);
      expect(sunk, `seed ${SEEDS[i]} lowest ${lowest}`).toBe(0);
      expect(floating / checked, `seed ${SEEDS[i]}`).toBeLessThan(0.005);
    }
  }, 300_000);

  it('connected road vertices differ by at most ROAD_STEP levels, and the ground rises at most one level step along every road edge', () => {
    for (let i = 0; i < SEEDS.length; i++) {
      const w = worlds[i]!, { roads } = w.data;
      let steps = 0;
      roads.adj.forEach((es, a) => es.forEach((e) => {
        const dl = Math.abs(w.occ.level(roads.vertex[a]!) - w.occ.level(roads.vertex[e.to]!));
        expect(dl, `seed ${SEEDS[i]} edge ${roads.vertex[a]}-${roads.vertex[e.to]}`).toBeLessThanOrEqual(ROAD_STEP);
        if (dl) steps++;
      }));
      expect(steps, `seed ${SEEDS[i]} has level steps`).toBeGreaterThan(0);
    }
  });
});
