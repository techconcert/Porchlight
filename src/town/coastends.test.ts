import { describe, expect, it } from 'vitest';
import { Color, Scene } from 'three';
import { createWorld } from '../world';
import { LAND, type Grid } from '../grid/grid';
import { SEA, type Occupancy } from '../grid/occupancy';
import { WATERLINE } from '../grid/seabed';
import { SEA_Y, WATER_Y } from '../config';
import { groundTemplate } from '../modules/build';
import { mouthCorner } from '../modules/ground';
import { pickGround, type States } from '../modules/select';
import { SLOT, type Template } from '../modules/kit';
import { GROUND_LIT } from '../render/town/shader';
import { MOUTH_AFTER, MOUTH_BACK, mouthChannel, mouthSd } from '../render/mouth';

const all = (g: Grid) => Array.from({ length: g.vertexCount }, (_, v) => v);
const nbrsOf = (g: Grid, v: number) => { const o = new Set<number>(); for (const q of g.vertexQuads[v]!) for (let k = 0; k < 4; k++) if (g.quads[q * 4 + k] === v) { o.add(g.quads[q * 4 + (k + 1) % 4]!); o.add(g.quads[q * 4 + (k + 3) % 4]!); } return [...o]; };
const seeds = [1, 2, 3, 4];

/** The land vertices a river may end at as a mouth, with the sea vertex it opens into. */
const mouths = (g: Grid, occ: Occupancy) => all(g).filter((v) => occ.mouthSea(v) >= 0).map((v) => [v, occ.mouthSea(v)] as const);

/** World (x, z) of the template point (X, Y) of quad q's ground cell whose canonical pick is `pick` (the cell's corners are those of the quad in the pick's order). */
const worldOf = (g: Grid, q: number, perm: readonly number[]) => {
  const vid = [0, 1, 2, 3].map((k) => g.quads[q * 4 + perm[k]!]!);
  return (X: number, Y: number): [number, number] => {
    const w = [(1 - X) * (1 - Y), X * (1 - Y), X * Y, (1 - X) * Y];
    return [w.reduce((a, c, k) => a + c * g.positions[vid[k]! * 2]!, 0), -w.reduce((a, c, k) => a + c * g.positions[vid[k]! * 2 + 1]!, 0)];
  };
};
const tris = (t: Template, slot: number) => { const out: number[][] = []; for (let i = 0; i < t.slot.length; i++) if (t.slot[i] === slot) out.push(Array.from(t.pos.subarray(i * 9, i * 9 + 9))); return out; };

describe('river mouths (#38)', () => {
  it('a river may reach the coast only at a mouth: a land vertex with exactly one sea neighbour on a straight shore; nothing is built on the water beside it, and the last stretch takes no bridge', () => {
    let found = 0, refused = 0;
    for (const seed of seeds) {
      const w = createWorld(new Scene(), seed, 10), { grid: g, occ } = w;
      const coastal = all(g).filter((v) => occ.buildable(v) && g.vertexQuads[v]!.some((q) => [0, 1, 2, 3].some((k) => g.terrain[g.quads[q * 4 + k]!] !== LAND)));
      for (const v of coastal) {
        const wet = nbrsOf(g, v).filter((n) => g.terrain[n] !== LAND);
        expect(occ.canAdd(v, 'river'), `seed ${seed} vertex ${v}`).toBe(occ.mouthSea(v) >= 0);
        if (occ.mouthSea(v) >= 0) { found++; expect(wet.length).toBe(1); expect(occ.mouthSea(v)).toBe(wet[0]); } else refused++; // (a corner of the shore, a neck, a spit: no river)
      }
      const [v, sea] = mouths(g, occ)[0]!;
      expect(occ.ground(sea)).toBe(SEA);
      expect(occ.addRiver(v)).toBe(true);
      expect(occ.canAdd(v, 'road'), 'no bridge over the mouth').toBe(false);
      expect(occ.addRoad(v)).toBe(false);
      for (const n of [sea, ...g.vertexQuads[v]!.flatMap((q) => [0, 1, 2, 3].map((k) => g.quads[q * 4 + k]!))].filter((n) => g.terrain[n] !== LAND)) {
        expect(occ.canAdd(n, 'house'), `no house on ${n}`).toBe(false);
        expect(occ.canAdd(n, 'pier'), `no pier on ${n}`).toBe(false);
        expect(occ.canAdd(n, 'road'), `no causeway on ${n}`).toBe(false);
      }
      expect(occ.removeTop(v)).toBe(true);
      w.dispose();
    }
    expect(found).toBeGreaterThan(40);
    expect(refused).toBeGreaterThan(0);
  }, 60000);

  it('the river water is at sea level, continuous with the sea, and nothing dry lies across the mouth: the river tile runs to the channel, which runs out into the open sea', () => {
    let checked = 0;
    for (const seed of seeds) {
      const w = createWorld(new Scene(), seed, 10), { grid: g, occ } = w;
      expect(WATER_Y).toBe(SEA_Y);
      for (const [v, sea] of mouths(g, occ).slice(0, 30)) {
        expect(occ.addRiver(v)).toBe(true);
        const ch = mouthChannel(g, v, sea), quads = g.vertexQuads[v]!.filter((q) => [0, 1, 2, 3].some((k) => g.quads[q * 4 + k] === sea));
        expect(quads.length).toBe(2);
        for (const q of quads) {
          const st = [0, 1, 2, 3].map((k) => occ.ground(g.quads[q * 4 + k]!)) as unknown as States, pick = pickGround(st), t = groundTemplate(pick.canon);
          // The mouth cell builds no ground of its own: no water, sand or meadow, and the only stone is the short taper of the river's wall (the shore plane and the channel are the cell's ground).
          for (const slot of [SLOT.WATER, SLOT.SAND, SLOT.MEADOW]) expect(tris(t, slot).length, `quad ${q} slot ${slot}`).toBe(0);
          for (const tr of tris(t, SLOT.STONE)) expect(tr.every(Number.isFinite)).toBe(true);
        }
        // River side: from the river vertex to the edge midpoint where the old tile ended, and across to the water's edge on the cut-off, the channel is water (the river tile ends on the cell's edge to the land neighbour).
        {
          const P = g.positions, vx = P[v * 2]!, vz = -P[v * 2 + 1]!, wx = P[sea * 2]!, wz = -P[sea * 2 + 1]!;
          for (let i = 1; i < 20; i++) {
            const f = i / 20, x = vx + (wx - vx) * f * 0.5, z = vz + (wz - vz) * f * 0.5;
            expect(mouthSd(ch, x, z).sd, `seed ${seed} vertex ${v}: dry on the axis at ${f.toFixed(2)}`).toBeLessThan(0);
          }
          for (const q of quads) {
            const k = [0, 1, 2, 3].find((j) => g.quads[q * 4 + j] === v)!, n = [g.quads[q * 4 + (k + 1) % 4]!, g.quads[q * 4 + (k + 3) % 4]!].find((u) => u !== sea)!;
            const mx = (vx + P[n * 2]!) / 2, mz = (vz - P[n * 2 + 1]!) / 2;
            for (const f of [0.5, 0.9]) expect(mouthSd(ch, vx + (mx - vx) * f, vz + (mz - vz) * f).sd, `seed ${seed} vertex ${v}: dry across the river's end at ${f}`).toBeLessThan(0);
            expect(Math.abs(mouthSd(ch, mx, mz).sd), `the channel's edge is the river's edge at the cut-off`).toBeLessThan(0.15);
          }
        }
        // Sea side: from the channel's start to past the sea vertex, the axis and both sides at 0.8 of the radius are channel or open sea, never dry land.
        const L = Math.hypot(ch.bx - ch.ax, ch.bz - ch.az), dx = (ch.bx - ch.ax) / L, dz = (ch.bz - ch.az) / L;
        for (let i = 0; i <= 24; i++) {
          for (const s of [-1, 0, 1]) {
            // (from just past the river's end, on the axis; off the axis from one unit on, where the V-shaped end of a skewed quad's tile is surely behind)
            const h = (MOUTH_BACK + (s === 0 ? 0.05 : 1.2) + (i / 24) * (L - MOUTH_BACK - (s === 0 ? 0.05 : 1.2) - 1.5)) / L, r = ch.r0 * 0.8;
            const x = ch.ax + dx * h * L - dz * s * r, z = ch.az + dz * h * L + dx * s * r;
            const m = mouthSd(ch, x, z), water = m.sd < 0 || g.seabed.dist(x, -z) > WATERLINE;
            expect(water, `seed ${seed} vertex ${v}: dry at ${h.toFixed(2)} side ${s}`).toBe(true);
          }
        }
        // The far end of the channel (its rounded cap) is in the open sea, so it runs into it.
        expect(g.seabed.dist(ch.bx + dx * ch.r1 * 0.9, -(ch.bz + dz * ch.r1 * 0.9)), `seed ${seed} vertex ${v}: the channel ends on land`).toBeGreaterThan(WATERLINE);
        expect(MOUTH_AFTER).toBeGreaterThan(1);
        checked++;
        occ.removeTop(v);
      }
      w.dispose();
    }
    expect(checked).toBeGreaterThan(8);
  }, 120000);

  it('every cell pattern with a river beside the sea is finite and has water, and its flat sand strips lie at ground or ledge level', () => {
    const patterns: States[] = [[3, 5, 5, 0], [3, 5, 0, 0], [3, 0, 5, 5], [3, 3, 5, 5], [3, 5, 5, 5], [3, 3, 5, 0], [3, 5, 3, 0], [3, 0, 0, 5], [0, 3, 5, 5], [0, 3, 3, 5]];
    for (const st of patterns) {
      const t = groundTemplate(st);
      expect(t.pos.length, st.join()).toBe(t.slot.length * 9);
      expect(Array.from(t.pos).every(Number.isFinite), st.join()).toBe(true);
      for (const tr of tris(t, SLOT.SAND)) if (tr[2] === tr[5] && tr[5] === tr[8]) expect([0, -0.04].some((z) => Math.abs(tr[2]! - z) < 1e-6), 'a flat sand triangle is the rim (ground) or the ledge of the sand-coloured last stretch of the bank').toBe(true);
      // Closed: no triangle is degenerate, and no edge of the water, the bank, the sand or the meadow is shared by more than two triangles (a fold or a doubled strip).
      const q = (x: number) => Math.round(x * 1e5), key = (i: number) => `${q(t.pos[i]!)},${q(t.pos[i + 1]!)},${q(t.pos[i + 2]!)}`;
      for (const slot of [SLOT.WATER, SLOT.STONE, SLOT.SAND, SLOT.MEADOW]) {
        const uses = new Map<string, number>();
        for (let i = 0; i < t.slot.length; i++) {
          if (t.slot[i] !== slot) continue;
          const p = t.pos.subarray(i * 9, i * 9 + 9), a = [p[3]! - p[0]!, p[4]! - p[1]!, p[5]! - p[2]!], b = [p[6]! - p[0]!, p[7]! - p[1]!, p[8]! - p[2]!];
          expect(Math.hypot(a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!), `${st.join()} slot ${slot} triangle ${i} is degenerate`).toBeGreaterThan(1e-9);
          for (let j = 0; j < 3; j++) { const ka = key(i * 9 + j * 3), kb = key(i * 9 + ((j + 1) % 3) * 3), k = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`; uses.set(k, (uses.get(k) ?? 0) + 1); }
        }
        for (const [k, n] of uses) expect(n, `${st.join()} slot ${slot} edge ${k}`).toBeLessThanOrEqual(2);
      }
      if (st.includes(3) && st.includes(5) && ![0, 1, 2, 3].some((k) => mouthCorner(st, k))) expect(tris(t, SLOT.WATER).length, st.join()).toBeGreaterThan(0);
      if ([0, 1, 2, 3].some((k) => mouthCorner(st, k))) expect(tris(t, SLOT.WATER).length + tris(t, SLOT.SAND).length + tris(t, SLOT.MEADOW).length, `${st.join()} a mouth cell builds only the wall's taper`).toBe(0);
    }
  });
});

describe('road ends at the coast (#38)', () => {
  /** Build a lone road vertex at every coastal land vertex of the seed (one at a time) and report what end piece the town gives it. */
  function ends(seed: number, limit = 60) {
    const w = createWorld(new Scene(), seed, 10), { grid: g, occ, town } = w;
    const out: { v: number; kind: 'head' | 'quay' | 'none'; sea: number }[] = [];
    const coast = all(g).filter((v) => occ.buildable(v) && g.vertexQuads[v]!.some((q) => [0, 1, 2, 3].some((k) => g.terrain[g.quads[q * 4 + k]!] !== LAND))).slice(0, limit);
    for (const v of coast) {
      if (!occ.addRoad(v)) continue;
      town.rebuildAll();
      const e = town.endPieces(), quay = e.quay.find(([, r]) => r === v);
      out.push({ v, kind: quay ? 'quay' : e.head.includes(v) ? 'head' : 'none', sea: quay ? quay[0] : -1 });
      occ.removeTop(v);
      town.rebuildAll();
    }
    return { w, out };
  }

  it('a road that stops at the shore gets a turning head or a quay head by the vertex hash, never nothing; the quay is only where a causeway could stand, and demolishing or building beside it takes it away', () => {
    let heads = 0, quays = 0;
    for (const seed of seeds) {
      const { w, out } = ends(seed);
      const { grid: g, occ, town } = w;
      for (const e of out) {
        expect(e.kind, `seed ${seed} vertex ${e.v}`).not.toBe('none');
        if (e.kind === 'head') heads++;
        if (e.kind === 'quay') { quays++; expect(g.terrain[e.sea]).not.toBe(LAND); }
      }
      const q = out.find((e) => e.kind === 'quay');
      if (q) {
        occ.addRoad(q.v); town.rebuildAll();
        expect(town.endPieces().quay.some(([s]) => s === q.sea)).toBe(true);
        expect(occ.canAdd(q.sea, 'road'), 'the quay is not a road in the occupancy').toBe(true);
        expect(occ.addPier(q.sea)).toBe(true); town.rebuildAll(); // a pier on the sea vertex replaces the quay (the shore joint)
        expect(town.endPieces().quay.length).toBe(0);
        occ.removeTop(q.sea);
        occ.removeTop(q.v); town.rebuildAll();
        expect(town.endPieces().quay.length + town.endPieces().head.length).toBe(0);
      }
      w.dispose();
    }
    expect(heads).toBeGreaterThan(10);
    expect(quays).toBeGreaterThan(10);
  }, 240000);

  it('no road surface lies over sand beyond its end piece: the asphalt of a land road or a turning head stays inside the land (the quay head is the end piece that goes out over the water)', () => {
    let samples = 0, worst = -Infinity, quayOut = 0;
    for (const seed of seeds.slice(0, 3)) {
      const { w, out } = ends(seed, 30);
      const { grid: g, occ, town } = w;
      for (const e of out) {
        occ.addRoad(e.v); town.rebuildAll();
        for (const q of g.vertexQuads[e.v]!.concat(e.sea >= 0 ? g.vertexQuads[e.sea]! : [])) {
          const st = (town as unknown as { states(q: number, s: number): States }).states(q, 0), pick = pickGround(st), vid = [0, 1, 2, 3].map((k) => g.quads[q * 4 + pick.perm[k]!]!);
          const t = (town as unknown as { groundSpec(q: number, p: typeof pick, vid: number[], tier: number): { make(): Template } }).groundSpec(q, pick, vid, 0).make();
          const wo = worldOf(g, q, pick.perm);
          expect(Array.from(t.pos).every(Number.isFinite)).toBe(true);
          for (const tr of tris(t, SLOT.ROAD)) for (let j = 0; j < 3; j++) {
            const [x, z] = wo(tr[j * 3]!, tr[j * 3 + 1]!), s = g.seabed.dist(x, -z);
            samples++;
            if (e.kind === 'quay') { if (s > 0) quayOut++; continue; }
            worst = Math.max(worst, s);
            expect(s, `seed ${seed} road end ${e.v} (${e.kind}) asphalt at s=${s.toFixed(2)}`).toBeLessThan(0);
          }
        }
        occ.removeTop(e.v); town.rebuildAll();
      }
      w.dispose();
    }
    expect(samples).toBeGreaterThan(1000);
    expect(quayOut, 'the quay head does reach out beyond the land').toBeGreaterThan(0);
    expect(worst).toBeLessThan(0);
  }, 240000);

  it('every end-piece cell is finite; the turning head roundel is flush with the road (a hair above it) and inside the end quadrant', () => {
    for (const st of [[2, 0, 0, 0], [2, 2, 0, 0], [2, 0, 5, 5], [2, 2, 5, 5], [2, 0, 0, 5]] as States[]) for (const head of [1, 3, 15]) {
      const t = groundTemplate(st, 0, 0, undefined, head);
      expect(Array.from(t.pos).every(Number.isFinite), `${st.join()} head ${head}`).toBe(true);
      expect(Array.from(t.shade).every(Number.isFinite)).toBe(true);
    }
    const plain = groundTemplate([2, 0, 0, 0], 0), withHead = groundTemplate([2, 0, 0, 0], 0, 0, undefined, 1);
    expect(withHead.slot.length).toBeGreaterThan(plain.slot.length);
    for (const tr of tris(withHead, SLOT.LINE)) for (let j = 0; j < 3; j++) { expect(tr[j * 3]!).toBeGreaterThanOrEqual(-1e-9); expect(tr[j * 3 + 1]!).toBeGreaterThanOrEqual(-1e-9); expect(Math.hypot(tr[j * 3]!, tr[j * 3 + 1]!)).toBeLessThan(0.6); }
  });
});

describe('houses at the coast (#38): checked, nothing to fix', () => {
  it('the dual cell of every land vertex (where its walls and plinth stand) lies on the grass: its outline is inside the smooth land edge, with a margin before the sand starts', () => {
    let min = Infinity, n = 0;
    for (const seed of seeds) {
      const w = createWorld(new Scene(), seed, 10), { grid: g, occ } = w;
      for (const v of all(g)) {
        if (!occ.buildable(v)) continue;
        for (const q of g.vertexQuads[v]!) {
          const k = [0, 1, 2, 3].find((c) => g.quads[q * 4 + c] === v)!, P = (c: number) => [g.positions[g.quads[q * 4 + c % 4]! * 2]!, g.positions[g.quads[q * 4 + c % 4]! * 2 + 1]!];
          const a = P(k), b = P(k + 1), d = P(k + 3), c = [0, 1, 2, 3].map(P).reduce((m, p) => [m[0]! + p[0]! / 4, m[1]! + p[1]! / 4], [0, 0]);
          for (const [x, y] of [a, [(a[0]! + b[0]!) / 2, (a[1]! + b[1]!) / 2], [(a[0]! + d[0]!) / 2, (a[1]! + d[1]!) / 2], c]) { const s = g.seabed.dist(x!, y!); min = Math.min(min, -s); n++; }
        }
      }
      w.dispose();
    }
    expect(n).toBeGreaterThan(5000);
    expect(min, 'smallest distance from a dual cell outline to the land edge').toBeGreaterThan(0.05); // (over six seeds the tightest vertex is 9 cm, the typical one about half a metre)
  }, 120000);
});

describe('meadow tops match the shore plane and the plinth at every hour (#38 follow-up)', () => {
  it('the Town multiplies its meadow and sand tops by the very Color the scene tints the plinth and the shore plane with, so one night tint covers all three at any sun value', () => {
    const scene = new Scene(), ground = new Color(1, 1, 1);
    scene.userData.groundColor = ground; // (as render/scene.ts does)
    const w = createWorld(scene, 1, 10), glow = (w.town as unknown as { glow: { uGround: { value: Color } } }).glow;
    expect(GROUND_LIT).toBeGreaterThan(150); // (the shader's meadow test; water is 100, windows below 1)
    for (const sun of [0, 0.5, 1.1, 1.6, 2.2, 3]) {
      ground.setRGB(1, 1, 1).lerp(new Color(0.45, 0.55, 0.8), 1 - Math.min(1, Math.max(0, (sun - 1.1) / 1.1)));
      expect(glow.uGround.value, `sun ${sun}`).toBe(ground);
      expect(glow.uGround.value.toArray()).toEqual(ground.toArray());
    }
    w.dispose();
  });
});
