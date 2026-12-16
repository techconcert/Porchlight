import { rules } from '../rules';
import { Frame, Kit, mid, P, rnd, SLOT, type V3 } from '../../../modules/kit';
import type { RoofSurf } from './roof';
import type { NV } from '../../../modules/kit';
import type { States } from '../../../modules/select';
import { extras } from './extras';
import { habRoof } from './hab';

const { copeH: TERRACE_COPE_H, copeOver: TERRACE_COPE_OVER, railH: TERRACE_RAIL_H, propChance: TERRACE_PROP_CHANCE } = rules.terrace;

/**
 * Terrace (step rule, spec 2.3): the top of a lower section that touches a taller one is a flat deck of cobble flags,
 * with a rounded coping band (roof-tile colour, cream line under it) and a thin dark iron rail on every side that
 * faces open space, and about one small prop per deck quadrant. The tall wall stands out of the deck; nothing slopes up into it.
 * Authored per roof corner (a quadrant of the cell), in metres, like the other parts.
 */
const FLAGS = 5; // flagstones per quadrant side
const GAP = 0.012; // mortar joint, in s/t units
const WALL_FOOT = 0.06;
const COPE_W = TERRACE_COPE_H * 1.2;
// Coping cross-section [offset out from the border, height, shade]: a soft cap bead, inner face first, ending under the overhang.
const PROFILE: [number, number, number][] = [
  [-0.018, 0, 0.9], [-0.018, COPE_W * 0.65, 1.0], [-0.008, TERRACE_COPE_H, 1.12], [0.012, TERRACE_COPE_H, 1.12],
  [TERRACE_COPE_OVER * 0.8, TERRACE_COPE_H * 0.72, 1.05], [TERRACE_COPE_OVER, TERRACE_COPE_H * 0.27, 0.9], [TERRACE_COPE_OVER * 0.95, -0.012, 0.6],
];
const MID_PROFILE = [0, 2, 3, 5, 6];
const sign = (a: number, b: number) => Math.sign(b - a);

/** `crenel`: the open borders carry a low stone parapet with rounded-chamfer merlons instead of the coping and iron rail (Hearthmoor keeps). */
export function terraceCorner(K: Kit, S: RoofSurf, c: States, k: number, terr: number, seed: number, lod: boolean, crenel = false): void {
  const k1 = (k + 1) % 4, k2 = (k + 2) % 4, k3 = (k + 3) % 4;
  const A = P[k]!, Ma = mid(k), Mb = mid(k3);
  const dirS: V3 = [sign(A[0], Ma[0]), sign(A[1], Ma[1]), 0], dirT: V3 = [sign(A[0], Mb[0]), sign(A[1], Mb[1]), 0];
  const openS = c[k1] === 0, openT = c[k3] === 0, wallS = c[k1] === 2, wallT = c[k3] === 2;
  const isTerr = (j: number) => ((terr >> j) & 1) === 1;
  const id = (seed * 131 + k * 17) * 1009 + 77;
  const up: V3 = [0, 0, 1];
  const slot = SLOT.ROOF + k;
  if (extras().hab || extras().hull) return habRoof(K, S, c, k, seed, lod); // (Red Dust: a printed dome, no deck or parapet)
  // Deck: tier 2 = 2 x 2 flat flags, tier 1 = 4 x 4 flags as single quads, tier 0 = pillowed cobble flags, all on a dark mortar bed. Darker against a tall wall.
  // A courtyard deck (pitched roofs of its own height round it, a light well) darkens a little towards those roofs, so it reads as sunk between them.
  const roofS = c[k1] === 1 && !isTerr(k1), roofT = c[k3] === 1 && !isTerr(k3);
  const ao = (s: number, t: number) => ((wallS && s >= 1) || (wallT && t >= 1) ? 0.7 : (roofS && s >= 1) || (roofT && t >= 1) ? 0.78 : 1);
  // The far copy keeps the pattern too, in 2 x 2 flags (a tall stack is mostly far-copy columns, and a plain slab there read as a bare roof).
  const mud = !!extras().mud;
  if (mud) {
    // A trodden-earth roof floor: one plain slab (no flags), a touch darker against a tall wall.
    const z = lod ? -0.012 : -0.006, es = wallS ? WALL_FOOT : 0, et = wallT ? WALL_FOOT : 0;
    K.quad([...S.xy(0, 0), z], [...S.xy(1 + es, 0), z], [...S.xy(1 + es, 1 + et), z], [...S.xy(0, 1 + et), z], slot, up, [0.95 * ao(0, 0), 0.95 * ao(1, 0), 0.95 * ao(1, 1), 0.95 * ao(0, 1)]); // (the roof colour of the corner, an earth tone in Palm Oasis; not STEP, which a strongly twisted far quad drops)
  } else {
    const z = lod ? -0.012 : -0.006, F = lod ? 2 : FLAGS;
    // The mortar bed runs a little under a tall wall (WALL_FOOT, in s / t units): the wall base and the deck edge are cut into arcs separately by the corner rounding, and where the chords differ a hairline let the meadow show through.
    const es = wallS ? WALL_FOOT : 0, et = wallT ? WALL_FOOT : 0;
    K.quad([...S.xy(0, 0), z], [...S.xy(1 + es, 0), z], [...S.xy(1 + es, 1 + et), z], [...S.xy(0, 1 + et), z], crenel ? SLOT.STEP : SLOT.PLANK, up, [0.66, 0.66, 0.66, 0.66]); // mortar bed: the same sand-stone, just a little darker, so the joints stay quiet
    // Grid nodes: interior ones are nudged a little (shared by the four flags round them), so the flags are slightly irregular; the quadrant border stays straight so neighbours meet.
    const node = (a: number, b: number): [number, number] => {
      if (a === 0 || b === 0 || a === F || b === F) return [a / F, b / F];
      return [a / F + (rnd(id, 200 + a * 11 + b) - 0.5) * 0.3 / F, b / F + (rnd(id, 300 + a * 11 + b) - 0.5) * 0.3 / F];
    };
    for (let i = 0; i < F; i++) for (let j = 0; j < F; j++) {
      const g = lod ? GAP * 1.2 : GAP * 1.1, cs = [node(i, j), node(i + 1, j), node(i + 1, j + 1), node(i, j + 1)];
      const cx = (cs[0]![0] + cs[2]![0]) / 2, cy = (cs[0]![1] + cs[2]![1]) / 2;
      const inw = (c: [number, number]): [number, number] => [c[0] + Math.sign(cx - c[0]) * g, c[1] + Math.sign(cy - c[1]) * g];
      const [[s0, t0], [s1, t1], [s2, t2], [s3, t3]] = cs.map(inw) as [[number, number], [number, number], [number, number], [number, number]];
      // Warm sand-stone paving (R5 #89): one calm tone with a small per-flag variation, never the slate periwinkle.
      const pave = crenel ? SLOT.STEP : SLOT.PLANK, tone = 0.94 + 0.1 * rnd(id, i * 7 + j);
      const ring: V3[] = [S.p3(s0, t0), S.p3(s1, t1), S.p3(s2, t2), S.p3(s3, t3)];
      const edge = (a: number, b: number) => 0.9 * ao(a, b);
      const sh = [edge(i / F, j / F) * tone, edge((i + 1) / F, j / F) * tone, edge((i + 1) / F, (j + 1) / F) * tone, edge(i / F, (j + 1) / F) * tone];
      if (K.mid || lod) { K.quad(ring[0]!, ring[1]!, ring[2]!, ring[3]!, pave, up, sh as [number, number, number, number]); continue; }
      const m = S.p3(cx, cy);
      K.fan(ring, [m[0], m[1], m[2] + 0.006], pave, up, sh, tone * 1.06);
    }
  }

  // One band (coping + rail) along an open border: s-border runs along t, t-border along s. `ext` carries the band past the centre to fill an outer rim corner.
  const line = (alongS: boolean, u: number): V3 => (alongS ? S.p3(1, u) : S.p3(u, 1));
  const band = (alongS: boolean, ext: number) => {
    const o = alongS ? dirS : dirT, end = 1 + ext, n = K.mid ? 1 : 2;
    const prof = K.mid ? MID_PROFILE.map((i) => PROFILE[i]!) : PROFILE; // tier 1: a four-segment cap
    const at = (u: number, off: number, z: number): V3 => { const p = line(alongS, u); return [p[0] + o[0] * off, p[1] + o[1] * off, z]; };
    if (mud) {
      // A low rounded mud parapet in the wall colour along the open border (no coping, no rail).
      const a = at(0, 0, 0), b = at(end, 0, 0);
      K.beam(a, b, up, 0.1, 0.06, SLOT.WALL + k, 1.0, 0.025);
      if (!lod && !K.mid && rnd(id, 60 + (alongS ? 1 : 0)) < 0.3) { // a water spout: a short wooden chute through the parapet
        const sa = at(0.5, -0.03, 0.045), sb = at(0.5, 0.1, 0.03);
        K.beam(sa, sb, up, 0.034, 0.018, SLOT.TIMBER, 0.9, 0.006);
      }
      return;
    }
    if (crenel) {
      // Parapet wall (a low rounded strip along the border) with merlons standing on it, three to a border (the neighbouring cell's half keeps the spacing).
      const stone = SLOT.STONEB + k, off = 0.0, a = at(0, off, 0), b = at(end, off, 0);
      K.beam(a, b, up, 0.13, 0.07, stone, 0.95, 0.02);
      const m = Math.round(3 * end + 0.01);
      for (let i = 0; i < m; i++) { const p = at((i + 0.5) / 3, off, 0); if ((i + 0.5) / 3 <= end + 0.05) K.prism(p[0], p[1], 0.07, 0.05, 0.145, stone, 0.026, 1); }
      return;
    }
    if (lod) {
      const a = TERRACE_COPE_OVER;
      K.quad(at(0, -0.018, TERRACE_COPE_H), at(end, -0.018, TERRACE_COPE_H), at(end, a, TERRACE_COPE_H), at(0, a, TERRACE_COPE_H), slot, up, [1.1, 1.1, 1.1, 1.1]);
      return; // no rail in the far copy: from there it only reads as a thin dark outline stroke (R5 #93)
    }
    for (let i = 0; i < n; i++) {
      const u0 = (i / n) * end, u1 = ((i + 1) / n) * end;
      for (let q = 0; q + 1 < prof.length; q++) {
        const [o0, z0, s0] = prof[q]!, [o1, z1, s1] = prof[q + 1]!;
        K.quad(at(u0, o0, z0), at(u1, o0, z0), at(u1, o1, z1), at(u0, o1, z1), slot, [o[0] * -(z1 - z0) , o[1] * -(z1 - z0), o1 - o0], [s0, s0, s1, s1]);
      }
      // Cream line under the overhang.
      const lo = TERRACE_COPE_OVER * 0.95;
      K.quad(at(u0, lo, -0.012), at(u1, lo, -0.012), at(u1, lo, -0.03), at(u0, lo, -0.03), SLOT.LINE, o, [0.9, 0.9, 0.7, 0.7]);
    }
    // Thin iron rail: posts standing on the cap, a top rail and a mid rail (posts at half steps so the two halves of a border across a cell edge keep one spacing).
    const iron = SLOT.RAIL, h = TERRACE_RAIL_H, base = TERRACE_COPE_H, hw = 0.009, off = 0.004;
    const post = (u: number) => {
      const p = line(alongS, u), f = new Frame([p[0] + o[0] * off, p[1] + o[1] * off, 0], 1, 0);
      K.box(f, [-hw, -hw, base - 0.004], [hw, hw, h], iron, 1, 'b');
    };
    const posts = 3;
    for (let i = 0; i < posts; i++) post((i + 0.5) / posts);
    for (const zr of [h - 0.006, h * 0.55]) {
      const a = at(0, off, zr), b = at(end, off, zr);
      K.beam(a, b, up, 0.018, 0.013, iron, 1.15, 0.005);
    }
  };
  const post = (u: [number, number]) => {
    const p = S.p3(u[0], u[1]), hw = 0.009;
    K.box(new Frame([p[0], p[1], 0], 1, 0), [-hw, -hw, TERRACE_COPE_H - 0.004], [hw, hw, TERRACE_RAIL_H], SLOT.RAIL, 1, 'b');
  };
  // A deck beside a pitched roof of its own height (a courtyard roof garden): the arm's eave hangs over the border, so a timber rail (not black iron, which read as a hole outline from above) stands just inside the deck (no coping), at every tier.
  const inset = (alongS: boolean) => {
    const o = alongS ? dirS : dirT, off = -0.05, h = TERRACE_RAIL_H;
    const at = (u: number, z: number, d = off): V3 => { const p = line(alongS, u); return [p[0] + o[0] * d, p[1] + o[1] * d, z]; };
    if (lod) return;
    for (let i = 0; i < 3; i++) K.box(new Frame([...(at((i + 0.5) / 3, 0).slice(0, 2) as [number, number]), 0], 1, 0), [-0.009, -0.009, -0.004], [0.009, 0.009, h], SLOT.RAIL, 1, 'b');
    for (const zr of [h - 0.006, h * 0.55]) K.beam(at(0, zr), at(1, zr), up, 0.018, 0.013, SLOT.RAIL, 1.15, 0.005);
  };
  const pitched = (j: number) => c[j] === 1 && !isTerr(j);
  if (openS) band(true, openT ? TERRACE_COPE_OVER / 0.85 : 0); else if (pitched(k1)) inset(true);
  if (openT) band(false, 0); else if (pitched(k3)) inset(false);
  // Rim corner post at the centre: once per turn, and at the end of a rail against a wall or a roof (not doubled where the rail runs straight on into the next quadrant).
  if (!lod && !mud) {
    if (openS && openT) post([1, 1]);
    else if (openS || openT) {
      const other = openS ? k3 : k1;
      const straight = isTerr(other) && c[k2] === 0;
      if (!(straight && other < k)) post([1, 1]);
    }
  }

  // A keep top has no props: a slate roof (a flared pyramid on every vertex) stands inside the parapet, with a flagged wall-walk round it.
  if (crenel) { keepRoof(K, S, slot, lod, !!K.mid); return; }
  if (mud) {
    // Rooftop life, all cheap: the stepped parapet horn at an outer corner, a stair hut or upper room, a drying mat.
    if (lod) return;
    const slotW = SLOT.WALL + k;
    if (openS && openT && rnd(id, 64) < 0.3) { // a corner tower: tapered shaft, crenellated top with a rim of merlons, slit windows
      const h = S.p3(1, 1), x = h[0], y = h[1];
      K.prism(x, y, 0.22, 0, 0.4, slotW, 0.08, 0.96); K.prism(x, y, 0.18, 0.4, 0.82, slotW, 0.07, 1);
      K.prism(x, y, 0.205, 0.8, 0.88, slotW, 0.06, 1.02); // the overhanging gallery course
      for (const [mx, my] of (K.mid ? [[1, 0], [-1, 0], [0, 1], [0, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) as [number, number][]) K.prism(x + mx * 0.165, y + my * 0.165, 0.045, 0.88, 1.0, slotW, 0.02, 1.04);
      for (const [fx, fy, hh] of [[1, 0, 0.48], [0, 1, 0.62], [-1, 0, 0.62], [0, -1, 0.48]] as const) { const F = new Frame([x, y, 0], fx, fy); K.box(F, [0.17, -0.014, hh], [0.19, 0.014, hh + 0.14], SLOT.DARK, 0.6, 'bk'); }
    } else if (openS && openT) { const h = S.p3(1, 1); K.prism(h[0], h[1], 0.065, 0, 0.19 + 0.04 * rnd(id, 61), slotW, 0.03, 1); K.prism(h[0], h[1], 0.045, 0.19, 0.25 + 0.04 * rnd(id, 61), slotW, 0.02, 1.02); }
    else if ((openS || openT) && rnd(id, 62) < 0.5) { const h = S.p3(openS ? 1 : 0.9, openS ? 0.9 : 1); K.prism(h[0], h[1], 0.05, 0, 0.15, slotW, 0.022, 1); }
    if (!openS && !openT) return;
    const r1 = rnd(id, 63), ps = 0.3 + 0.2 * rnd(id, 2), pt = 0.3 + 0.2 * rnd(id, 3), [px, py] = S.xy(ps, pt);
    if (r1 < 0.2) { // a stair hut: a bigger rounded room with a tall dark doorway, palm-wood lintel and a parapet-like rim round the flat roof
      const F = new Frame([px, py, 0], dirS[0], dirS[1]);
      K.prism(px, py, 0.125, 0, 0.21, slotW, 0.04, 1); // rounded room walls
      K.box(F, [0.122, -0.04, 0], [0.128, 0.04, 0.15], SLOT.DARK, 0.7, 'bk'); // the doorway
      K.box(F, [0.12, -0.05, 0.148], [0.134, 0.05, 0.166], SLOT.TIMBER, 0.9, 'bk'); // palm-wood lintel
      K.prism(px, py, 0.138, 0.205, 0.228, slotW, 0.02, 1.03); // flat roof slab with a small overhang
      K.prism(px, py, 0.138, 0.228, 0.248, slotW, 0.02, 0.9); // low rim (a parapet like the main roof's)
    } else if (r1 < 0.5 && !K.mid) { // deck life: a mat or rug, a clay jar, a stack of palm wood
      const F = new Frame([px, py, 0], dirS[0], dirS[1]), v = Math.floor((r1 - 0.2) / 0.3 * 3);
      if (v === 0) K.box(F, [-0.07, -0.045, 0], [0.07, 0.045, 0.006], SLOT.AWNING, 1, 'b');
      else if (v === 1) { K.box(F, [-0.09, -0.06, 0], [0.09, 0.06, 0.005], SLOT.DOOR, 1, 'b'); K.box(F, [-0.06, -0.035, 0.005], [0.06, 0.035, 0.008], SLOT.AWNING, 1, 'b'); }
      else { K.prism(px, py, 0.026, 0, 0.07, SLOT.CHIMNEY, 0.012, 1.1); K.prism(px + 0.07, py + 0.02, 0.02, 0, 0.05, SLOT.CHIMNEY, 0.01, 1.1); K.box(F, [-0.1, -0.1, 0], [-0.04, -0.06, 0.03], SLOT.TIMBER, 0.9, 'bk'); }
    }
    return; // (no further deck furniture on a mud roof)
  }
  // Props: about one per quadrant, kept clear of the rail and the wall.
  if (lod || rnd(id, 1) >= TERRACE_PROP_CHANCE) return;
  const ps = 0.28 + 0.34 * rnd(id, 2), pt = 0.28 + 0.34 * rnd(id, 3);
  const [px, py] = S.xy(ps, pt);
  const kind = Math.floor(rnd(id, 4) * 10);
  if (kind < 4) bush(K, px, py, id);
  else if (kind < 7) barrel(K, px, py, id);
  else bench(K, px, py, rnd(id, 5) < 0.5 ? dirS : dirT, id);
}

/** Potted round bush: terracotta pot (6-sided, flared) and a low-poly leaf ball. */
function bush(K: Kit, x: number, y: number, id: number): void {
  const pr0 = 0.034, pr1 = 0.046, ph = 0.06, r = 0.075 + 0.012 * rnd(id, 6), cz = ph + r * 0.75;
  const ring = (rad: number, z: number): V3[] => Array.from({ length: 6 }, (_, i) => [x + rad * Math.cos((i / 6) * Math.PI * 2), y + rad * Math.sin((i / 6) * Math.PI * 2), z]);
  const a = ring(pr0, 0), b = ring(pr1, ph);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, m: V3 = [a[i]![0] + a[j]![0] - 2 * x, a[i]![1] + a[j]![1] - 2 * y, 0];
    K.quad(a[i]!, a[j]!, b[j]!, b[i]!, SLOT.CHIMNEY, m, [0.7, 0.7, 1, 1]);
  }
  // Leaf ball: two rings and a cap, rounded.
  const rings: [number, number][] = [[0.62, -0.1], [0.98, 0.45], [0.7, 0.92]];
  const L = rings.map(([rr, zz]) => Array.from({ length: 6 }, (_, i): V3 => [x + r * rr * Math.cos((i / 6) * Math.PI * 2 + 0.3), y + r * rr * Math.sin((i / 6) * Math.PI * 2 + 0.3), cz - r * 0.5 + r * 1.2 * zz]));
  for (let g = 0; g < 2; g++) for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, sh = 0.85 + 0.25 * g + 0.08 * rnd(id, 20 + i);
    K.quad(L[g]![i]!, L[g]![j]!, L[g + 1]![j]!, L[g + 1]![i]!, SLOT.LEAF, [Math.cos(((i + 0.5) / 6) * Math.PI * 2 + 0.3), Math.sin(((i + 0.5) / 6) * Math.PI * 2 + 0.3), 0.3], [sh * 0.8, sh * 0.8, sh, sh]);
  }
  const top: V3 = [x, y, cz - r * 0.5 + r * 1.2 * 1.05];
  K.fan(L[2]!, top, SLOT.LEAF, [0, 0, 1], new Array(6).fill(1.1), 1.2);
  K.fan(L[0]!.slice().reverse(), [x, y, cz - r * 0.5 - r * 0.12], SLOT.LEAF, [0, 0, -1], new Array(6).fill(0.6), 0.55);
}

/** Barrel: bulged 6-sided staves with a lid. */
function barrel(K: Kit, x: number, y: number, id: number): void {
  const zs = [0, 0.048, 0.096], rs = [0.045, 0.06, 0.048];
  const ring = (i: number): V3[] => Array.from({ length: 6 }, (_, j) => [x + rs[i]! * Math.cos((j / 6) * Math.PI * 2), y + rs[i]! * Math.sin((j / 6) * Math.PI * 2), zs[i]!]);
  const R = [ring(0), ring(1), ring(2)];
  for (let g = 0; g < 2; g++) for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, sh = 0.9 + 0.2 * rnd(id, 30 + i);
    K.quad(R[g]![i]!, R[g]![j]!, R[g + 1]![j]!, R[g + 1]![i]!, SLOT.TIMBER, [Math.cos(((i + 0.5) / 6) * Math.PI * 2), Math.sin(((i + 0.5) / 6) * Math.PI * 2), 0], [sh * (g ? 1 : 0.7), sh * (g ? 1 : 0.7), sh, sh]);
  }
  K.fan(R[2]!, [x, y, zs[2]! + 0.004], SLOT.DOOR, [0, 0, 1], new Array(6).fill(0.95), 1.05);
}

/** Bench: oak seat on two timber end slabs, along `dir`. */
function bench(K: Kit, x: number, y: number, dir: V3, id: number): void {
  const F = new Frame([x, y, 0], dir[0], dir[1]), t = 0.9 + 0.2 * rnd(id, 7);
  K.box(F, [-0.11, -0.036, 0.044], [0.11, 0.036, 0.058], SLOT.DOOR, t, 'b');
  for (const e of [-0.088, 0.072]) K.box(F, [e, -0.032, 0], [e + 0.016, 0.032, 0.044], SLOT.TIMBER, 1, 'bt');
}

/**
 * Roof of a keep top (Hearthmoor): one quadrant of a slate pyramid whose apex is the vertex (s = t = 0) and whose eave lies at ring EAVE, leaving a flat wall-walk between it and the parapet.
 * The profile is flared (steep at the top, easing out at the eave), the courses are rings with a darker joint, and the normals follow the height field so the four quadrants shade as one cone.
 */
const EAVE = 0.8, PEAK = 0.46;
function keepRoof(K: Kit, S: RoofSurf, slot: number, lod: boolean, mid: boolean): void {
  const n = lod ? 2 : mid ? 4 : 7, hAt = (m: number) => PEAK * Math.pow(Math.max(0, 1 - m / EAVE), 1.5);
  const o = S.p3(0, 0), px = S.p3(1, 0), py = S.p3(0, 1);
  const lenS = Math.hypot(px[0] - o[0], px[1] - o[1]) || 1, lenT = Math.hypot(py[0] - o[0], py[1] - o[1]) || 1;
  const pt = (s: number, t: number): V3 => { const p = S.p3(s, t); return [p[0], p[1], p[2] + hAt(Math.max(s, t)) + 0.004]; };
  // Surface normal at (s, t): the slope is along s in the s >= t half and along t in the other.
  const nrm = (s: number, t: number): [number, number, number] => {
    const m = Math.max(s, t), dh = -(PEAK * 1.5 * Math.pow(Math.max(0, 1 - m / EAVE), 0.5)) / EAVE; // dz per unit s (or t)
    const sd = s >= t, ux = sd ? px[0] - o[0] : py[0] - o[0], uy = sd ? px[1] - o[1] : py[1] - o[1], l = sd ? lenS : lenT, k = -dh / l;
    return [(ux / l) * k, (uy / l) * k, 1];
  };
  const N = (s: number, t: number): NV => { const v = nrm(s, t), l = Math.hypot(...v); const r: NV = [v[0] / l, v[1] / l, v[2] / l]; return r; };
  for (let i = 0; i < n; i++) {
    const m0 = (i / n) * EAVE, m1 = ((i + 1) / n) * EAVE, sh0 = 0.78 + 0.2 * (1 - i / n), sh1 = 0.78 + 0.2 * (1 - (i + 1) / n);
    const lip = i === n - 1 ? 0.6 : 1; // the eave course throws a soft shadow line
    const sa = [sh0, sh1 * lip, sh1 * lip, sh0] as [number, number, number, number];
    // s half: ring at s = m, t from 0 to m; t half mirrored.
    K.quad(pt(m0, 0), pt(m1, 0), pt(m1, m1), pt(m0, m0), slot, [0, 0, 1], sa, [N(m0, 0), N(m1, 0), N(m1, m1), N(m0, m0)]);
    K.quad(pt(0, m0), pt(m0, m0), pt(m1, m1), pt(0, m1), slot, [0, 0, 1], [sa[0], sa[3], sa[2], sa[1]], [N(0, m0), N(m0, m0), N(m1, m1), N(0, m1)]);
  }
  // A rolled ring at the eave (a lead drip edge): a thin dark band all along it.
  if (!lod && !mid) {
    const e = EAVE, z = (ss: number, tt: number): V3 => { const p = pt(ss, tt); return [p[0], p[1], p[2] - 0.006]; };
    K.quad(z(e, 0), z(e, e), pt(e + 0.03, e + 0.03), pt(e + 0.03, 0), SLOT.STEP, [0, 0, 1], [0.7, 0.7, 0.9, 0.9]);
    K.quad(z(0, e), pt(0, e + 0.03), pt(e + 0.03, e + 0.03), z(e, e), SLOT.STEP, [0, 0, 1], [0.7, 0.9, 0.9, 0.7]);
  }
}
