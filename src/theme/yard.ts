// Yards and undergrowth (docs/visual-guide.md 7): the small rounded things that fill the lawn between houses. Bushes, flower clumps, grass tufts, hedges, fences, crates and barrels, vegetable beds, stepping stones
// and rocks, in a world's own greens, blooms and stone. Fences, barrels and crates come from the world's prop kit. Built at the origin, ground y = 0, long things along x.
import { Builder, V, RGB, col, mulc, rnd, blob } from './geo';
import { crown, tuft, type Tones } from './foliage';
import type { PropKit } from './types';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import type { PlacedYard } from '../town/props';

export const YARD = { bush: 0, flowers: 1, tuft: 2, hedge: 3, fence: 4, store: 5, bed: 6, stones: 7, rock: 8, bench: 9 } as const;
export interface YardStyle {
  greens: readonly Tones[];
  blooms: readonly number[];
  rock: number;
  /** Relative shares of the kinds (YARD order) beside homes and in open land. */
  home: readonly number[];
  open: readonly number[];
  /** Kinds of which a yard holds at most one in all: a composed garden, not a scatter of them. */
  single?: readonly number[];
  /** Share of free open vertices that get a few extra trees. */
  groves: number;
  /** Share of free open vertices left bare (clean snow between the yards). */
  bare?: number;
  /** Open ground as a few larger clusters with clean ground between (Red Dust): `bare` then holds beside homes too, a cluster has at most `home` or `open` things, each `scale` times the size. */
  clusters?: { home: number; open: number; scale: number };
  /** Yards are laid out as gardens (hedge at the back, a path to the door, beds or a bench or a flower border) and open land is planted in clumps, not scattered. */
  composed?: boolean;
  /** A world lays out its own undergrowth in place of the yards (Wildwood: the forest floor; Kelp Hollow: the reef). `taken`: vertices that already hold a tree, a garden, a courtyard, a plaza or a work site. */
  place?: (grid: Grid, occ: Occupancy, nbrs: number[][], taken: Set<number>) => PlacedYard[];
  /** Snow lies on bushes and hedges. */
  snow?: boolean;
  /** A world's own model in place of a kind (YARD index); returning false draws the shared one. */
  own?: Partial<Record<number, (b: Builder, v: number, lod: number) => void | false>>;
}

/** Build one yard thing: variant 0 or 1, lod 0 near, 1 far. */
export function yardModel(b: Builder, p: PropKit, st: YardStyle, kind: number, v: number, lod: number): void {
  const tone = st.greens[v % st.greens.length]!, g: Tones = [tone[0], mulc(tone[1], 0.9), [(tone[1][0] + tone[2][0]) / 2, (tone[1][1] + tone[2][1]) / 2, (tone[1][2] + tone[2][2]) / 2]], snowy: Tones = st.snow ? [g[0], g[1], col(0xe4ecf2)] : g;
  // (far away a mound is a plain lumpy dome of a few dozen triangles)
  const mound = (x: number, z: number, r: number, h: number, seed: number, fleck?: RGB) => {
    if (!lod) { crown(b, [x, h * 0.6, z], [r, h, r], { seed, lod: 1, tones: snowy, lobes: 8, tufts: 44, fleck }); return; }
    b.leaf = 1;
    blob(b, [x, h * 0.55, z], [r, h, r], (i, j) => mulc(i < 2 ? (fleck && j % 2 ? fleck : snowy[2]) : i < 3 ? snowy[1] : snowy[0], 0.9 + 0.2 * rnd(seed, i, j)), { rows: 4, cols: 6, rot: seed });
    b.leaf = 0;
  };
  const own = st.own?.[kind];
  if (own && own(b, v, lod) !== false) return;
  const flower = st.blooms.length ? col(st.blooms[v % st.blooms.length]!) : undefined;
  if (kind === YARD.bush) {
    mound(0, 0, 0.17, 0.16, 61 + v, v ? flower : undefined);
    mound(0.16, 0.07, 0.11, 0.1, 63 + v);
  } else if (kind === YARD.hedge) {
    for (let i = 0; i < (lod ? 2 : 4); i++) mound(-0.33 + i * 0.22 * (lod ? 3 : 1) + (lod ? 0.11 : 0), (rnd(v, i) - 0.5) * 0.04, lod ? 0.24 : 0.14, 0.14 + 0.02 * rnd(v, i, 1), 70 + i + v * 5);
  } else if (kind === YARD.flowers) {
    const n = lod ? 5 : 11;
    b.leaf = 1;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + v, r = 0.2 * Math.sqrt((i + 0.4) / n), x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.07 + 0.05 * rnd(v, i);
      tuft(b, [x, 0.02, z], [Math.cos(a) * 0.6, 0.7, Math.sin(a) * 0.6], 0.13, g[1]);
      const c = col(st.blooms[(v * 2 + (i % 2)) % st.blooms.length] ?? 0xffffff);
      b.leaf = 0;
      if (lod) tuft(b, [x, h, z], [0, 1, 0.05], 0.1, c); else blob(b, [x, h, z], [0.038, 0.026, 0.038], (j) => mulc(c, j === 0 ? 1.12 : 0.9), { rows: 2, cols: 6 });
      b.leaf = 1;
    }
    b.leaf = 0;
  } else if (kind === YARD.tuft) {
    b.leaf = 1;
    const n = lod ? 4 : 9;
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996 + v * 2, r = 0.09 * Math.sqrt(i / n), at: V = [Math.cos(a) * r, 0, Math.sin(a) * r];
      tuft(b, [at[0], 0.03 + 0.03 * rnd(v, i), at[2]], [Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35], 0.11 + 0.06 * rnd(v, i, 2), mulc(g[2], 0.72 + 0.25 * rnd(v, i, 3)));
    }
    b.leaf = 0;
  } else if (kind === YARD.fence) {
    p.fence(b, -0.34, 0.34, 0, 0.34, 0.34, lod * 2);
  } else if (kind === YARD.store) {
    if (v) { p.barrel(b, -0.08, 0, lod * 2); p.barrel(b, 0.09, 0.05, lod * 2); } else { p.crate(b, -0.09, 0, 0, 0.16); p.crate(b, 0.09, 0, 0.04, 0.13); p.barrel(b, 0.02, -0.13, lod * 2); }
  } else if (kind === YARD.bed) {
    if (!lod) p.vegBed(b, 0, 0, 0.6, 0.38, 0);
    else { blob(b, [0, 0, 0], [0.32, 0.03, 0.2], () => col(0x8a6444), { rows: 2, cols: 6 }); b.leaf = 1; for (let i = 0; i < 6; i++) tuft(b, [-0.2 + (i % 3) * 0.2, 0.05, i < 3 ? -0.09 : 0.09], [0, 1, 0.1], 0.14, g[1 + (i % 2)]!); b.leaf = 0; }
  } else if (kind === YARD.bench) {
    p.bench(b, 0, 0, lod * 2);
  } else if (kind === YARD.stones) {
    const c = col(st.rock);
    for (let i = 0; i < 4; i++) blob(b, [-0.27 + i * 0.18, 0.004, (rnd(v, i) - 0.5) * 0.09], [0.072, 0.018, 0.064], (j) => mulc(c, j === 0 ? 1.18 : 0.92 + 0.14 * rnd(v, i, 1)), { rows: 2, cols: lod ? 5 : 8, rot: i });
  } else {
    const c = col(st.rock);
    blob(b, [0, 0.04, 0], [0.13, 0.09, 0.11], (j) => mulc(c, 1.15 - 0.08 * j), { rows: lod ? 3 : 4, cols: lod ? 5 : 9, rot: v });
    if (lod) return;
    blob(b, [0.13, 0.02, 0.06], [0.06, 0.045, 0.055], (j) => mulc(c, 1.05 - 0.08 * j), { rows: 2, cols: 6 });
    b.leaf = 1;
    for (let i = 0; i < 4; i++) { const a = i * 1.7; tuft(b, [Math.cos(a) * 0.13 - 0.02, 0.03, Math.sin(a) * 0.11], [Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4], 0.1, g[1]); }
    b.leaf = 0;
  }
}
