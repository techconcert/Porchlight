// Hearthmoor buildings (R9-HM-02, #150; docs/specs/world-references.md): the Bay's cottage kit with a medieval look, through the `look` hooks of the Bay builders (src/theme/bay/kit; every option defaults to the Bay's output).
// One storey is a peasant cottage: hand-plastered wattle and daub (limewash or ochre) in a dark timber frame on a low rubble footing, steep thatch with a smoke louvre on the ridge, no chimney, no glass (small openings
// with plank shutters, open or closed), plank doors; no jetties and no terraces. Anything of two or more storeys is stone throughout (tower house, small keep: the engine marks it, BuildRules.tall) with slate roofs; a cluster
// of tall cells is a castle keep (crenellated tops, corner turrets, a banner). A lower roof beside a taller wall is a pitched lean-to (BuildRules.terraces false), never a deck.
import { FLOOR_HEIGHT, QUAD } from '../../../config';
import { Kit, P, SLOT, Tris, type Template, type V3 } from '../../../modules/kit';
import type { BuildingOpts, BuildLook } from '../../../modules/layout';
import type { States } from '../../../modules/select';
import { buildingTemplate, groundTemplate } from '../../bay/kit/build';
import type { PierOpts } from '../../../modules/layout';
import { roundQuadrant, roundUnit } from '../../bay/kit/round';
import { post } from '../../bay/kit/walls';
import { withExtras } from '../../bay/kit/extras';
import { shellOn } from '../../bay/kit/roof2';

const TURRET_R = 0.15;

/** One turret level: a smooth stone drum with a belt course at the top. */
function drum(K: Kit, x: number, y: number, z0: number, z1: number, slot: number): void {
  post(K, x, y, z0, z1, TURRET_R, TURRET_R * 0.97, slot, 0.97, false, true);
  post(K, x, y, z1 - 0.045, z1 - 0.005, TURRET_R * 1.07, TURRET_R * 1.05, slot, 1.08, false, true);
  if (!K.mid) for (let z = z0 + 0.1; z < z1 - 0.07; z += 0.1) post(K, x, y, z, z + 0.012, TURRET_R * 1.012, TURRET_R * 1.012, SLOT.MORTAR, 0.9, false, true); // mortar joints: the courses
}

/** Conical slate roof on a turret: a flared eave, two rings and a soft tip, smooth normals, a bead and a banner pole on request. */
function cone(K: Kit, x: number, y: number, z: number, slot: number, banner: number): void {
  const rings: [number, number][] = [[TURRET_R * 1.32, 0], [TURRET_R * 1.05, 0.1], [TURRET_R * 0.62, 0.22], [TURRET_R * 0.28, 0.33], [0.006, 0.4]];
  const N = 12, pt = (r: number, h: number, i: number): V3 => [x + r * Math.cos((i / N) * 2 * Math.PI), y + r * Math.sin((i / N) * 2 * Math.PI), z + h];
  for (let g = 0; g + 1 < rings.length; g++) for (let i = 0; i < N; i++) {
    const [r0, h0] = rings[g]!, [r1, h1] = rings[g + 1]!, j = i + 1, sl = (r0 - r1) / Math.max(1e-3, h1 - h0), nz = 0.5 + 0.2 * sl;
    const nv = (ii: number): V3 => { const t = (ii / N) * 2 * Math.PI; return [Math.cos(t), Math.sin(t), nz]; };
    const sh = 0.78 + 0.07 * g;
    K.quad(pt(r0, h0, i), pt(r0, h0, j), pt(r1, h1, j), pt(r1, h1, i), slot, [Math.cos(((i + 0.5) / N) * 2 * Math.PI), Math.sin(((i + 0.5) / N) * 2 * Math.PI), nz], [sh, sh, sh + 0.07, sh + 0.07], [nv(i), nv(j), nv(j), nv(i)]);
  }
  post(K, x, y, z + 0.38, z + 0.43, 0.02, 0.016, SLOT.STEP, 1.1, true, true);
  if (banner) {
    post(K, x, y, z + 0.4, z + 0.78, 0.007, 0.005, SLOT.TIMBER, 1, true, true);
    // the banner: a swallow-tailed cloth, gently waved (three columns), banner red
    const w = 0.2, h = 0.11, zt = z + 0.76, nc = 4, wave = (u: number) => 0.016 * Math.sin(u * 5.2);
    for (let c = 0; c < nc; c++) {
      const u0 = c / nc, u1 = (c + 1) / nc, hh = (u: number) => h * (1 - 0.34 * u * u), p = (u: number, v: number): V3 => [x + 0.008 + u * w, y + wave(u), zt - v * hh(u)];
      K.quad(p(u0, 0), p(u1, 0), p(u1, 1), p(u0, 1), SLOT.AWNINGB + 0, [0, 1, 0], [1.05, 1.05, 0.9, 0.9]);
      K.quad(p(u0, 0), p(u1, 0), p(u1, 1), p(u0, 1), SLOT.AWNINGB + 0, [0, -1, 0], [0.8, 0.8, 0.7, 0.7]);
    }
  }
}

/** Corner turrets and banner of a castle keep, appended to a built cell: a stone drum at the rounded convex corner of a keep wall cell, and a conical slate top on a keep's top cell. */
function addTurrets(c: States, o: BuildingOpts, keep: number, T: Tris, mid: boolean): void {
  const rq = roundQuadrant(c);
  if (rq < 0 || !((keep >> rq) & 1) || c[rq] === 0) return;
  const wallLevel = c[rq] === 2, roofLevel = c[rq] === 1 && ![0, 1, 2, 3].some((k) => c[k] === 2);
  if (!wallLevel && !roofLevel) return;
  const K = new Kit(T);
  K.mid = mid;
  // The rounded corner (the map of round.ts) puts the cell centre's corner at the arc's apex; the drum stands a little inside it, so it bulges out of the arc like a buttress tower.
  const [ux, uy] = roundUnit(rq, 0.5, 0.5), inset = 0.03 / Math.SQRT2;
  const x = ux * QUAD + Math.sign(P[rq]![0] - 0.5) * inset, y = uy * QUAD + Math.sign(P[rq]![1] - 0.5) * inset;
  const slot = SLOT.STONEB + rq;
  if (wallLevel) drum(K, x, y, 0, FLOOR_HEIGHT, slot);
  else { drum(K, x, y, 0, FLOOR_HEIGHT * 0.5, slot); cone(K, x, y, FLOOR_HEIGHT * 0.5, SLOT.ROOF + rq, (o.seed ?? 0) % 2 === 0 ? 1 : 0); }
}

/** Template of a Hearthmoor building cell. */
export function building(c: States, variant: number, o: BuildingOpts = {}): Template {
  const tall = o.tall ?? { tower: 0, keep: 0 }, stone = tall.tower | tall.keep, seed = o.seed ?? 0;
  // The top cell of a keep corner is a crenellated deck.
  const topKeep = [0, 1, 2, 3].reduce((m, k) => m | (c[k] === 1 && (tall.keep >> k) & 1 ? 1 << k : 0), 0);
  const look: BuildLook = {
    stone: stone || undefined,
    frame: stone ? 0 : [2, 3, 2, 3][seed & 3]!,
    crenel: tall.keep ? true : undefined,
    roofed: shellOn() ? topKeep & ~(o.terr ?? 0) : 0, // (the town roofs these; `o.terr` are the real decks)
    rustic: true,
  };
  // Towers and keeps are roofed in slate (the engine passes the slate colour for their roofs; the style follows).
  const shingle = o.shingle?.map((s, k) => ((tall.tower >> k) & 1 ? 1 : s));
  const t = withExtras({ rustic: true }, () => buildingTemplate(c, variant, { ...o, look, shingle, porch: false, dormerP: 0, terr: (o.terr ?? 0) | topKeep }));
  if (!tall.keep) return t;
  // Turrets and the banner: a second small triangle soup appended to the cell (they need the rounded corner's final position).
  const T = new Tris();
  addTurrets(c, o, tall.keep, T, !!o.mid || !!o.lod);
  if (!T.slot.length) return t;
  const e = T.done(), n = t.slot.length * 3, m = e.slot.length * 3;
  const cat = <A extends Float32Array>(a: A, b: A | undefined, per: number, na: number, nb: number): Float32Array => { const out = new Float32Array((na + nb) * per); out.set(a, 0); if (b) out.set(b, na * per); return out; };
  const nrm = t.nrm || e.nrm ? cat(t.nrm ?? new Float32Array(n * 3), e.nrm ?? new Float32Array(m * 3), 3, n, m) : undefined;
  const fade = t.fade || e.fade ? cat(t.fade ?? new Float32Array(n * 4), e.fade ?? new Float32Array(m * 4), 4, n, m) : undefined;
  const slot = new Uint8Array(t.slot.length + e.slot.length); slot.set(t.slot, 0); slot.set(e.slot, t.slot.length);
  return { ...t, pos: cat(t.pos, e.pos, 3, n, m), slot, shade: cat(t.shade, e.shade, 1, n, m), nrm, fade };
}

/** Ground cell of an unpaved lane: packed earth with ruts, soft verge edges, no paint (the Bay's ground template with `unpaved`). */
export const ground = (states: States, lines = 0, apron = 0, pier?: PierOpts, head = 0, fall = 0): Template => groundTemplate(states, lines, apron, pier, head, fall, { unpaved: true });
