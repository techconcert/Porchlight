import { QUAD } from '../../../config';
import { clamp, Kit, norm, SLOT, type NV, type V3 } from '../../../modules/kit';
import type { RoofSurf } from './roof';

/**
 * Roof coverings and snow for worlds that ask for them (extras.ts; R10 Frostfjord): sod (lumpy turf), plank (standing seams), a thick snow cap that overhangs the eaves, and a hoist beam on a gable.
 * The Bay never calls any of this.
 */
const HALF = QUAD * 0.5;
const UP: V3 = [0, 0, 1];
const sstep = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Smooth value noise stand-in: a few sines, in -1..1. */
const wob = (a: number, b: number, id: number) => (Math.sin(a * 11.3 + id) + Math.sin(b * 9.1 - id * 1.7) + Math.sin((a + b) * 7.3 + id * 0.6)) / 3;

/** Sod or plank covering of one roof corner, laid over the deck (a grid on the surface: planks run down the slope, the turf is lumpy and mottled). */
export function coverRoof(K: Kit, S: RoofSurf, NF: (s: number, t: number) => NV, kind: 'sod' | 'plank', slot: number, aoAt: (p: V3) => number, id: number): void {
  const { sMax, tMax } = S;
  const hip = S.eaveS && S.eaveT, slopeUp = S.upS || S.upT, alongT = slopeUp ? S.upT : S.eaveT && !S.eaveS;
  const uMax = hip ? Math.min(sMax, tMax) : alongT ? sMax : tMax;
  const uOf = (s: number, t: number) => (hip ? Math.min(s, t) : alongT ? s : t);
  const pw = 0.13, planks = Math.max(1, Math.round((uMax * HALF) / pw));
  const nS = K.mid ? 4 : 8, nT = nS;
  // For planks the axis across the planks gets the seam grid (2 vertices per plank), the other a few rows for the curve of the roof.
  const ns = kind === 'plank' ? (hip || alongT ? planks * 2 : 4) : nS, nt = kind === 'plank' ? (hip || !alongT ? planks * 2 : 4) : nT;
  const node = (i: number, j: number) => {
    const s = (i / ns) * sMax, t = (j / nt) * tMax, p = S.p3(s, t), bump = Math.sin((Math.PI * i) / ns) * Math.sin((Math.PI * j) / nt);
    let lift = 0.004, sh: number;
    if (kind === 'sod') {
      const w = wob(s, t, id), w2 = wob(t * 1.7, s * 2.1, id + 5);
      lift = 0.01 + bump * (0.011 + 0.01 * w);
      sh = (0.84 + 0.2 * w2 + 0.1 * w) * (0.88 + 0.12 * bump);
    } else {
      const f = (uOf(s, t) * HALF) / ((uMax * HALF) / planks), tri = 1 - Math.abs(2 * (f - Math.floor(f)) - 1); // 0 on a seam, 1 mid plank
      lift = 0.006 + 0.004 * tri;
      sh = (0.74 + 0.34 * sstep(0, 0.7, tri)) * (0.97 + 0.05 * wob(Math.floor(f) * 1.3, 0, id));
    }
    const q: V3 = [p[0], p[1], p[2] + lift];
    return { p: q, n: NF(s, t), sh: sh * aoAt(q) * (0.85 + 0.15 * clamp(p[2] / 1.2 + 0.2)) };
  };
  const g = Array.from({ length: ns + 1 }, (_, i) => Array.from({ length: nt + 1 }, (_, j) => node(i, j)));
  for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) {
    const a = g[i]![j]!, b = g[i + 1]![j]!, c = g[i + 1]![j + 1]!, d = g[i]![j + 1]!;
    K.quad(a.p, b.p, c.p, d.p, slot, UP, [a.sh, b.sh, c.sh, d.sh], [a.n, b.n, c.n, d.n]);
  }
}

/** One station along an axis of the snow cap: its surface parameter `p`, height of the snow above the roof there, and how far it hangs out past the edge (metres). */
interface Stn { p: number; up: number; out: number; edge: boolean }
const T0 = 0.056;
/** The bead over a free edge, from the end of the plateau round the lip to under the rim: [metres in from the edge, up, out]. */
const BEAD: readonly [number, number, number][] = [[0.034, T0, 0], [0, 0.046, 0.02], [0, 0.026, 0.05], [0, -0.004, 0.06], [0, -0.034, 0.048], [0, -0.05, 0.022]];

function axis(max: number, free: boolean, mid: boolean): Stn[] {
  const w = 0.075 / HALF, n = mid ? 2 : 4, out: Stn[] = [];
  if (!free) { const m = mid ? 3 : 5; for (let i = 0; i <= m; i++) out.push({ p: (i / m) * max, up: T0, out: 0, edge: false }); return out; }
  for (let i = 0; i <= n; i++) out.push({ p: (i / n) * (max - w), up: T0, out: 0, edge: false });
  for (const [ds, up, o] of BEAD) out.push({ p: ds > 0 ? max - ds / HALF : max, up, out: o, edge: ds === 0 });
  return out;
}

/**
 * Snow cap of one roof corner: a thick, soft layer following the roof (T0 thick, a little lumpy in the middle of each corner and exactly T0 on shared borders), curling over free eaves and rakes as a rounded bead that overhangs the rim.
 * `freeS` and `freeT`: the s or t border is a free edge (eave or rake); `outS` and `outT` the horizontal direction away from the roof there. Slot SNOWCAP: the season shader draws it in the snow colour and hides it when no snow lies.
 */
export function snowCap(K: Kit, S: RoofSurf, NF: (s: number, t: number) => NV, freeS: boolean, freeT: boolean, outS: V3, outT: V3, aoAt: (p: V3) => number, id: number): void {
  const as = axis(S.sMax, freeS, K.mid), at = axis(S.tMax, freeT, K.mid);
  const pos = (a: Stn, b: Stn): V3 => {
    const p = S.p3(a.p, b.p), plateau = !a.edge && !b.edge && a.out === 0 && b.out === 0;
    const lump = plateau && a.up === T0 && b.up === T0 ? 1 + 0.28 * Math.sin(Math.PI * (a.p / S.sMax)) * Math.sin(Math.PI * (b.p / S.tMax)) * (0.55 + 0.45 * wob(a.p, b.p, id)) : 1;
    // Steep roof: the tiles lift off the slope along its normal, but the cap is offset straight up, which on a 60 degree pitch is half as thick along the normal, so tile edges poked through as dark slashes (seed 11 halls). Scale the rise so the thickness measured along the normal stays T0.
    const e = 0.02, p1 = S.p3(Math.min(a.p + e, S.sMax), b.p), p0 = S.p3(Math.max(a.p - e, 0), b.p), q1 = S.p3(a.p, Math.min(b.p + e, S.tMax)), q0 = S.p3(a.p, Math.max(b.p - e, 0));
    const ts = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], tt = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]];
    const nx = ts[1]! * tt[2]! - ts[2]! * tt[1]!, ny = ts[2]! * tt[0]! - ts[0]! * tt[2]!, nz = ts[0]! * tt[1]! - ts[1]! * tt[0]!;
    const cs = Math.abs(nz) / (Math.hypot(nx, ny, nz) || 1), steep = 1 / Math.max(cs, 0.42);
    const base = Math.min(a.up, b.up) * lump, up = base > 0 ? base * steep : base;
    return [p[0] + outS[0] * a.out + outT[0] * b.out, p[1] + outS[1] * a.out + outT[1] * b.out, p[2] + up];
  };
  const G = as.map((a) => at.map((b) => pos(a, b)));
  // In-plane normal of an axis' profile at station i (tangent from the neighbours): (dx, dz) -> up * dx - out * dz.
  const prof = (arr: Stn[], i: number, out: V3, line: (k: number) => V3): V3 => {
    const a = line(Math.max(0, i - 1)), b = line(Math.min(arr.length - 1, i + 1));
    const tx = (b[0] - a[0]) * out[0] + (b[1] - a[1]) * out[1], tz = b[2] - a[2];
    return norm([-out[0] * tz, -out[1] * tz, tx]);
  };
  const nrm = (i: number, j: number): NV => {
    const a = as[i]!, b = at[j]!, plain = (a.out === 0 && !a.edge && a.up === T0) && (b.out === 0 && !b.edge && b.up === T0);
    if (plain) { const n = NF(a.p, b.p); return n; }
    const nA = a.out !== 0 || a.up !== T0 || a.edge ? prof(as, i, outS, (k) => G[k]![j]!) : null;
    const nB = b.out !== 0 || b.up !== T0 || b.edge ? prof(at, j, outT, (k) => G[i]![k]!) : null;
    if (nA && nB) return norm([nA[0] + nB[0], nA[1] + nB[1], nA[2] + nB[2] - 1]) as NV;
    return (nA ?? nB)! as NV;
  };
  for (let i = 0; i + 1 < as.length; i++) for (let j = 0; j + 1 < at.length; j++) {
    const idx = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const;
    const ps = idx.map(([a, b]) => G[a]![b]!), ns = idx.map(([a, b]) => nrm(a, b));
    const dir = norm([ns[0]![0] + ns[2]![0], ns[0]![1] + ns[2]![1], ns[0]![2] + ns[2]![2]]);
    const sh = ps.map((p, m) => (ns[m]![2] < -0.2 ? 0.78 : 0.97 + 0.05 * wob(p[0] * 3, p[1] * 3, id)) * Math.max(0.82, aoAt(p))) as [number, number, number, number];
    K.quad(ps[0]!, ps[1]!, ps[2]!, ps[3]!, SLOT.SNOWCAP, dir, sh, ns as unknown as readonly [NV, NV, NV, NV]);
  }
}

/** Hoist beam at the apex of a gable end (wharf houses): a beam out over the street from the gable top, a brace under it, a pulley and a hook on a rope. `apex` is the centre line top of the gable, `out` the horizontal direction away from the wall, `ax` along the gable into this half. Each half draws its half of the beam (they meet on the centre line); the hook is drawn by one of the two. */
export function hoist(K: Kit, apex: V3, out: V3, ax: V3): void {
  const z = apex[2] - 0.085, len = 0.26, w = 0.024, c = 0.012;
  const at = (o: number, zz: number, lat = c): V3 => [apex[0] + ax[0] * lat + out[0] * o, apex[1] + ax[1] * lat + out[1] * o, zz];
  K.beam(at(0.004, z), at(len, z), UP, w, w, SLOT.TIMBER, 1, 0.006);
  K.beam(at(0.012, z - 0.14), at(len * 0.72, z - 0.012), UP, 0.016, 0.016, SLOT.TIMBER, 0.95, 0.004);
  if (ax[0] + ax[1] * 0.37 <= 0) return;
  const e = at(len - 0.02, z, 0);
  K.beam([e[0], e[1], e[2] - 0.004], [e[0], e[1], e[2] - 0.15], out, 0.005, 0.005, SLOT.IRON, 1, 0.001);
  K.beam([e[0], e[1], e[2] - 0.15], [e[0], e[1], e[2] - 0.185], out, 0.022, 0.022, SLOT.IRON, 1, 0.006);
  K.prism(e[0], e[1], 0.017, z - 0.012, z + 0.028, SLOT.IRON, 0.006, 1);
}
