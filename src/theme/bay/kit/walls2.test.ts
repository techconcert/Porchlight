import { describe, expect, it } from 'vitest';
import { Kit, Tris, type NV, type V3 } from '../../../modules/kit';
import { FLOOR_HEIGHT, QUAD } from '../../../config';
import { gableShell, gableTop, GABLE_TUCK, wallShell, type ArmFrame, type ShellHole } from './walls2';

const LM = QUAD / 2, ZT = FLOOR_HEIGHT, DEPTH = 0.054;
/** Kit stores cell units: back to metres. */
const metres = (p: number[]): V3 => [p[0]! * QUAD, p[1]! * QUAD, p[2]! * FLOOR_HEIGHT];
/** A straight arm along x with a swelling wall (y is out of the wall). */
const bulge = (s: number, z: number) => 0.02 * (1 - (1 - s / LM) ** 2) * Math.sin((Math.PI * z) / ZT);
const frame: ArmFrame = { Pt: (s, o, z) => [s, o + bulge(s, z), z], wn: () => [0, 1, 0] as NV, LM, turn: 0, U3: [1, 0, 0], N3: [0, 1, 0] };
const arch = (a1: number, a2: number, z1: number): ShellHole => {
  const r = (a2 - a1) / 2, m = (a1 + a2) / 2;
  return { a1, a2, z0: 0, top: (s) => z1 - r + Math.sqrt(Math.max(0, r * r - (s - m) ** 2)), cuts: Array.from({ length: 7 }, (_, i) => m + r * Math.cos(Math.PI * (1 - (i + 1) / 8))) };
};

/** Edges used by exactly one triangle, as point pairs; also the largest number of triangles sharing an edge. */
function edges(T: Tris) {
  const key = (i: number) => T.pos.slice(i * 3, i * 3 + 3).map((v) => Math.round(v * 1e6)).join(',');
  const m = new Map<string, { n: number; a: V3; b: V3 }>();
  for (let t = 0; t < T.slot.length; t++) for (let k = 0; k < 3; k++) {
    const i = t * 3 + k, j = t * 3 + ((k + 1) % 3), id = [key(i), key(j)].sort().join('|');
    const e = m.get(id) ?? { n: 0, a: metres(T.pos.slice(i * 3, i * 3 + 3)), b: metres(T.pos.slice(j * 3, j * 3 + 3)) };
    e.n++; m.set(id, e);
  }
  return { open: [...m.values()].filter((e) => e.n === 1), max: Math.max(...[...m.values()].map((e) => e.n)) };
}

const cases: [string, ShellHole | null, number][] = [
  ['blind wall', null, 0.2],
  ['window', { a1: 0.31, a2: 0.64, z0: 0.24, top: () => 0.515, cuts: [] }, 0],
  ['ground window on the plinth line', { a1: 0.31, a2: 0.64, z0: 0.2, top: () => 0.475, cuts: [] }, 0.2],
  ['arched door', arch(0.31, 0.64, 0.5), 0.2],
];

describe('kit v2 wall shell', () => {
  for (const [name, hole, zb] of cases) for (const zStep of [0.14, 9]) it(`${name} is watertight apart from its rim (rows ${zStep})`, () => {
    const T = new Tris();
    wallShell(new Kit(T), frame, { zb, zt: ZT, hole, depth: DEPTH, slot: 0, shade: () => 1, sStep: 0.2, zStep });
    const { open, max } = edges(T);
    expect(max).toBe(2);
    const on = (e: { a: V3; b: V3 }, f: (p: V3) => boolean) => f(e.a) && f(e.b);
    const near = (x: number, y: number) => Math.abs(x - y) < 1e-4;
    // open edges may only be: the foot and head of the wall, the two arm ends, and the inner rim of the reveals (where the glass or door closes them)
    const stray = open.filter((e) => !(on(e, (p) => near(p[2], zb)) || on(e, (p) => near(p[2], ZT)) || on(e, (p) => near(p[0], 0)) || on(e, (p) => near(p[0], LM))
      || on(e, (p) => p[1] < -0.02) || (hole && (near(e.a[0], e.b[0]) && near(e.a[2], e.b[2]) && (near(e.a[0], hole.a1) || near(e.a[0], hole.a2))))));
    expect(stray).toEqual([]);
    // a window has a sill, even on the plinth line (without it one looks into the building)
    if (hole && hole.z0 > 0) expect(open.some((e) => on(e, (p) => near(p[2], hole.z0) && p[1] < -0.02))).toBe(true);
  });
});

describe('kit v2 gable', () => {
  it('stands on the floor line, stops under the roof and never dips into the storey below', () => {
    const T = new Tris(), H = 0.5;
    gableShell(new Kit(T), (u) => [u * LM, 0, H * (1 - u)], [0, 1, 0], 0, 6, 6); // (the eave end has height 0)
    const z = Array.from({ length: T.pos.length / 3 }, (_, i) => metres(T.pos.slice(i * 3, i * 3 + 3))[2]);
    expect(Math.min(...z)).toBeGreaterThanOrEqual(-1e-6);
    expect(Math.max(...z)).toBeCloseTo(H - GABLE_TUCK, 5);
    expect(gableTop(0)).toBe(0);
  });
});
