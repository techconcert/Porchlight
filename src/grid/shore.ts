import { ISLAND_SCALE, LEGACY_RIM, QUAD } from '../config';
import { makeRng } from './rng';

/**
 * The coastline (docs/specs/v3-infinity-island.md 1): one seeded scalar field, negative on land, zero at the waterline, growing seaward (distance-like, not an exact distance).
 * It is the smooth minimum of the v2 disc (r - LEGACY_RIM) and a noise coastline (lobes and bays outside the disc, plus a curved spit), and a smooth minimum is never above its inputs,
 * so noise can only add land: the island is never smaller than the old disc. Pure: no Three.js, no grid.
 */
export type ShoreField = (x: number, y: number) => number;

const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Polynomial smooth minimum: never larger than min(a, b). */
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
function segDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy || 1, t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / l));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

/** How far lobes push the coast out beyond the disc at most, and the spit's reach beyond the disc and its half width (world units). */
const EXTRA_MAX = 7, SPIT_LEN = 13, SPIT_HALF_W = 2.1, SPIT_STEPS = 6;

/** The land never ends inside LEGACY_RIM + one quad (a margin, so the number of buildable vertices cannot fall below the v2 island's whatever the quad layout). */
export const LAND_RIM = LEGACY_RIM + QUAD;

export function makeShore(seed: number, rim = LAND_RIM, scale = ISLAND_SCALE): ShoreField {
  const rng = makeRng(seed * 7919 + 13);
  // Periodic smooth noise of the angle: K random values, cosine-interpolated (two octaves).
  const octave = (K: number) => { const v = Array.from({ length: K }, () => rng()); return (phi: number) => { const u = (((phi / (Math.PI * 2)) % 1) + 1) % 1 * K, i = Math.floor(u), f = u - i, t = f * f * (3 - 2 * f); return v[i % K]! * (1 - t) + v[(i + 1) % K]! * t; }; };
  const n1 = octave(5), n2 = octave(11);
  const extra = (phi: number) => EXTRA_MAX * sstep(0.38, 0.78, 0.7 * n1(phi) + 0.3 * n2(phi)); // zero in the bays, up to EXTRA_MAX on a lobe
  // The spit: a curved polyline leaving the rim at a seeded angle and bending out to sea.
  const a0 = rng() * Math.PI * 2, bend = (rng() < 0.5 ? -1 : 1) * (0.07 + 0.05 * rng());
  const spit: [number, number][] = [];
  for (let i = 0; i <= SPIT_STEPS; i++) { const a = a0 + bend * i, r = rim - 1.5 + ((SPIT_LEN + 1.5) * i) / SPIT_STEPS; spit.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const s = scale; // the whole field is scaled about the origin, so lobes, bays and the spit grow together
  const field: ShoreField = (x, y) => {
    const base = Math.hypot(x, y) - rim - extra(Math.atan2(y, x));
    let d = Infinity;
    for (let i = 0; i + 1 < spit.length; i++) d = Math.min(d, segDist(x, y, spit[i]![0], spit[i]![1], spit[i + 1]![0], spit[i + 1]![1]));
    return smin(base, d - SPIT_HALF_W, 3);
  };
  return (x, y) => s * field(x / s, y / s);
}
