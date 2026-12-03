import { describe, expect, it } from 'vitest';
import { Scene } from 'three';
import { createWorld } from '../world';
import { groundSpec } from '../render/town/specs';
import { LAND, type Grid } from '../grid/grid';
import { WATER_Y } from '../config';
import { groundTemplate } from '../modules/build';
import { waterLayer, sandAt } from '../modules/ground';
import { pickGround, type States } from '../modules/select';
import { SLOT, sandMix, Tris, type Template } from '../modules/kit';

const nbrsOf = (g: Grid, v: number) => { const o = new Set<number>(); for (const q of g.vertexQuads[v]!) for (let k = 0; k < 4; k++) if (g.quads[q * 4 + k] === v) { o.add(g.quads[q * 4 + (k + 1) % 4]!); o.add(g.quads[q * 4 + (k + 3) % 4]!); } return [...o]; };
const hash = (T: Tris) => { let h = 2166136261; for (const a of [T.pos, T.slot, T.shade]) for (const x of a) { h ^= Math.round(x * 1e6) | 0; h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; };
const verts = (t: Template, slots: number[]) => { const out: { p: number[]; f: number; slot: number }[] = []; for (let i = 0; i < t.slot.length; i++) if (slots.includes(t.slot[i]!)) for (let j = 0; j < 3; j++) out.push({ p: Array.from(t.pos.subarray(i * 9 + j * 3, i * 9 + j * 3 + 3)), f: sandMix(t.shade[i * 3 + j]!), slot: t.slot[i]! }); return out; };

describe('river mouths: the stone banks ease into the beach (#60)', () => {
  it('inland banks are unchanged: a river cell with no mouth near it builds exactly what it did before the blend (checksum of positions, slots and shades; #62 added smooth normals, which are not hashed, and gave the waterfall cheek the bank stone slot, and finer fall sampling (band 12, run-up 10); both changed the fall 5 sum; the pond and bend water fans gained edge stations, which changed the 3,0,0,0 and 3,3,3,0 sums; #63 moved the mortar plane 1.2 cm back, which changed the fall 5 sum again)', () => {
    const sts: [number[], number, number][] = [[[3, 3, 0, 0], 0, 1225712669], [[3, 3, 0, 0], 5, 3146943884], [[3, 0, 0, 0], 0, 2354945449], [[3, 3, 3, 0], 0, 1871716317]];
    for (const [st, fall, sum] of sts) { const T = new Tris(); waterLayer(T, st as unknown as States, fall, 0); expect(hash(T), `${st.join()} fall ${fall}`).toBe(sum); }
  });

  it('a river cell beside a mouth carries the blend: no stone wall, the sand mix rises toward the mouth in small steps, and the slope never leaves the water below or the ground above', () => {
    const t = groundTemplate([3, 3, 0, 0] as unknown as States, 0, 0, undefined, 0, 0, 6); // (corner 1 is the mouth vertex, corner 0 its river neighbour)
    expect(Array.from(t.pos).every(Number.isFinite)).toBe(true);
    const bank = verts(t, [SLOT.BANKMIX, SLOT.BANKWET]);
    expect(bank.length).toBeGreaterThan(30);
    expect(verts(t, [SLOT.STONE]).length, 'every bank piece of the stretch is a blend piece').toBe(0);
    for (const b of bank) { expect(b.p[2]!, 'above the ground').toBeLessThanOrEqual(1e-9); expect(b.p[2]!, 'below the wall foot').toBeGreaterThanOrEqual(WATER_Y - 0.031); expect(b.f).toBeGreaterThanOrEqual(0); expect(b.f).toBeLessThanOrEqual(1); }
    const fs = bank.map((b) => b.f);
    expect(Math.max(...fs), 'the mouth end is sand').toBeGreaterThan(0.97);
    expect(Math.min(...fs), 'the far end is still half stone').toBeLessThan(0.55);
    expect(Math.min(...fs)).toBeGreaterThan(sandAt(2.55) - 1e-6);
    for (let i = 0; i < t.slot.length; i++) {
      if (t.slot[i] !== SLOT.BANKMIX && t.slot[i] !== SLOT.BANKWET) continue;
      const m = [0, 1, 2].map((j) => sandMix(t.shade[i * 3 + j]!));
      expect(Math.max(...m) - Math.min(...m), 'no hard line in the colour along the bank').toBeLessThan(0.1);
    }
    // The meadow beside the bank takes the strip: some meadow vertices are sand, the rest are plain.
    const meadow = verts(t, [SLOT.MEADOW]);
    expect(meadow.some((m) => m.f > 0.9) && meadow.some((m) => m.f === 0)).toBe(true);
    for (const m of meadow) expect(m.f).toBeLessThanOrEqual(1);
  });

  it('a bend in the last stretch (fillet, house ring, pond arc) blends too: finite, no stone left, no gap in the sand mix', () => {
    const cases: [number[], number][] = [[[3, 3, 3, 0], 1 + 2 * 4 + 3 * 16], [[0, 3, 0, 0], 4], [[3, 0, 0, 0], 2], [[3, 3, 3, 1], 1 + 2 * 4 + 3 * 16]];
    for (const [st, blend] of cases) {
      const t = groundTemplate(st as unknown as States, 0, 0, undefined, 0, 0, blend);
      expect(Array.from(t.pos).every(Number.isFinite), st.join()).toBe(true);
      expect(verts(t, [SLOT.BANKMIX]).length, `${st.join()} blends`).toBeGreaterThan(0);
      for (let i = 0; i < t.slot.length; i++) {
        if (t.slot[i] !== SLOT.BANKMIX && t.slot[i] !== SLOT.BANKWET) continue;
        const m = [0, 1, 2].map((j) => sandMix(t.shade[i * 3 + j]!));
        expect(Math.max(...m) - Math.min(...m), `${st.join()} no hard line`).toBeLessThan(0.2);
      }
    }
  });

  it('at a real mouth the river tile meets the taper with no gap, the taper flattens into the ground, and the town gives only the cells near the mouth the blend', () => {
    let checked = 0;
    for (const seed of [1, 2, 3, 4]) {
      const w = createWorld(new Scene(), seed, 10), { grid: g, occ, town } = w;
      const mouths = Array.from({ length: g.vertexCount }, (_, v) => v).filter((v) => occ.mouthSea(v) >= 0);
      for (const v of mouths.slice(0, 12)) {
        const sea = occ.mouthSea(v);
        if (!occ.addRiver(v)) continue;
        const u = nbrsOf(g, v).find((n) => n !== sea && occ.canAdd(n, 'river') && !g.vertexQuads[n]!.some((q) => [0, 1, 2, 3].some((k) => g.quads[q * 4 + k] === sea))); // (a river straight in from the shore: its neighbour is not beside the sea)
        if (u === undefined || !occ.addRiver(u)) { occ.removeTop(v); continue; }
        town.rebuildAll();
        const P = g.positions;
        const world = (q: number, perm: readonly number[]) => { const vid = [0, 1, 2, 3].map((k) => g.quads[q * 4 + perm[k]!]!); return (p: number[]): number[] => { const X = p[0]!, Y = p[1]!, wt = [(1 - X) * (1 - Y), X * (1 - Y), X * Y, (1 - X) * Y]; return [wt.reduce((a, c, k) => a + c * P[vid[k]! * 2]!, 0), -wt.reduce((a, c, k) => a + c * P[vid[k]! * 2 + 1]!, 0), p[2]!]; }; };
        const blendOf = (vid: number[]) => vid.reduce((m, x, k) => m + (x === v ? 1 : x === u ? 2 : 0) * 4 ** k, 0);
        const near = (a: number[], b: number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) < 1e-5;
        const tileQ = g.vertexQuads[v]!.filter((q) => [0, 1, 2, 3].some((k) => g.quads[q * 4 + k] === u)), mouthQ = g.vertexQuads[v]!.filter((q) => [0, 1, 2, 3].some((k) => g.quads[q * 4 + k] === sea));
        for (const q of mouthQ) {
          const st = [0, 1, 2, 3].map((k) => occ.ground(g.quads[q * 4 + k]!)) as unknown as States, pick = pickGround(st), tm = groundTemplate(pick.canon), wm = world(q, pick.perm);
          const taper = verts(tm, [SLOT.BANKMIX, SLOT.BANKWET]).map((b) => wm(b.p));
          expect(taper.length, `seed ${seed} mouth cell ${q} has its taper`).toBeGreaterThan(0);
          // The taper's start sits on the cell edge to the land neighbour: the tile cell across that edge has the very same bank profile there.
          const a = [0, 1, 2, 3].map((k) => g.quads[q * 4 + k]!).find((c) => c !== v && c !== sea && nbrsOf(g, v).includes(c) && g.terrain[c] === LAND && c !== u)!;
          const mid = [(P[v * 2]! + P[a * 2]!) / 2, -(P[v * 2 + 1]! + P[a * 2 + 1]!) / 2];
          const start = taper.filter((p) => Math.hypot(p[0]! - mid[0]!, p[1]! - mid[1]!) < 0.2);
          expect(start.length).toBeGreaterThan(0);
          const tileAcross = tileQ.find((tq) => [0, 1, 2, 3].some((k) => g.quads[tq * 4 + k] === a));
          if (tileAcross === undefined) continue;
          const stT = [0, 1, 2, 3].map((k) => occ.ground(g.quads[tileAcross * 4 + k]!)) as unknown as States, pT = pickGround(stT), vidT = [0, 1, 2, 3].map((k) => g.quads[tileAcross * 4 + pT.perm[k]!]!);
          const tt = groundTemplate(pT.canon, 0, 0, undefined, 0, 0, blendOf(vidT)), wt = world(tileAcross, pT.perm);
          const tile = verts(tt, [SLOT.BANKMIX, SLOT.BANKWET]).map((b) => wt(b.p));
          const onCut = start.filter((p) => Math.hypot(p[0]! - mid[0]!, p[1]! - mid[1]!) < 0.2 && tile.some((t2) => Math.hypot(t2[0]! - p[0]!, t2[1]! - p[1]!) < 1e-5));
          expect(onCut.length, `seed ${seed} the bank profile continues across the cut`).toBeGreaterThan(2);
          for (const p of onCut) expect(tile.some((t2) => near(t2, p)), `seed ${seed} no step in the bank at the cut`).toBe(true);
          // The taper ends flat on the ground: its farthest vertices lie within a hand of the ground's level.
          const dir = [P[sea * 2]! - P[v * 2]!, -(P[sea * 2 + 1]! - P[v * 2 + 1]!)], dl = Math.hypot(dir[0]!, dir[1]!), along = (p: number[]) => ((p[0]! - mid[0]!) * dir[0]! + (p[1]! - mid[1]!) * dir[1]!) / dl;
          const tops = taper.filter((p2) => p2[2]! > -1e-9), tip = tops.reduce((m, p2) => (along(p2) > along(m) ? p2 : m)), end = along(tip);
          for (const p of taper.filter((p2) => Math.hypot(p2[0]! - tip[0]!, p2[1]! - tip[1]!) < 0.012)) expect(p[2]!, 'the tip is flat on the ground').toBeGreaterThan(-0.006);
          expect(end, 'the taper runs on a short way into the mouth cell').toBeGreaterThan(0.2);
        }
        // The town: the cell beside the mouth carries the blend in its key, a cell with no river corner near does not.
        const spec = (q: number) => { const st = [0, 1, 2, 3].map((k) => occ.ground(g.quads[q * 4 + k]!)) as unknown as States, pick = pickGround(st), vid = [0, 1, 2, 3].map((k) => g.quads[q * 4 + pick.perm[k]!]!); return groundSpec(town.ctx, q, pick, vid, 0).key; };
        for (const q of tileQ) expect(spec(q), `seed ${seed} tile ${q}`).toContain(':m');
        const far = Array.from({ length: g.quadCount }, (_, q) => q).find((q) => ![0, 1, 2, 3].some((k) => occ.hasRiver(g.quads[q * 4 + k]!)));
        expect(spec(far!)).not.toContain(':m');
        checked++;
        occ.removeTop(u); occ.removeTop(v);
        if (checked >= 6) break;
      }
      w.dispose();
      if (checked >= 6) break;
    }
    expect(checked).toBeGreaterThan(2);
  }, 240000);
});
