// Cloudrest (#203): an archipelago of floating islands instead of one island. A main island and 5 to 7 smaller ones round it, each with its own height (`lift`), over an open sea of cloud.
// The grid covers the whole disc (the player can raise new land anywhere in it). Pure: seeded, no Three.js, no theme.
import { LEVEL_H } from '../config';
import { makeRng } from './rng';

export interface Isle { x: number; y: number; r: number; lift: number }
export interface Archipelago { isles: Isle[]; /** Radius of the grid's disc. */ disc: number; field(x: number, y: number): number; /** Height step (in levels) of the isle nearest to (x, y). */ liftAt(x: number, y: number): number }

export function makeArchipelago(seed: number): Archipelago {
  const rng = makeRng(seed * 6007 + 41), main: Isle = { x: 0, y: 0, r: 15.5 + 2 * rng(), lift: 0 }, isles = [main];
  const n = 5 + Math.floor(rng() * 3), a0 = rng() * Math.PI * 2;
  const lifts = [6, -4, 4, -6, 7, -3, 5]; // (1 to 3.5 storeys: the heights must read from the overview)
  for (let i = lifts.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [lifts[i], lifts[j]] = [lifts[j]!, lifts[i]!]; }
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.3, r = 5.6 + 3 * rng(), d = main.r + r + 9 + 2 * rng();
    isles.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r, lift: lifts[i]! });
  }
  // neighbours never touch: at least 4 units of cloud between any two
  for (let i = 1; i < isles.length; i++) for (let j = 1; j < i; j++) {
    const p = isles[i]!, q = isles[j]!, gap = Math.hypot(p.x - q.x, p.y - q.y) - p.r - q.r;
    if (gap < 8) p.r = Math.max(4.2, p.r - (8 - gap));
  }
  const waves = isles.map(() => ({ a: rng() * 6.283, b: rng() * 6.283, c: rng() * 6.283 }));
  const edge = (k: number, x: number, y: number) => {
    const p = isles[k]!, w = waves[k]!, t = Math.atan2(y - p.y, x - p.x);
    return Math.hypot(x - p.x, y - p.y) - p.r * (1 + (k ? 1 : 0.6) * (0.09 * Math.sin(2 * t + w.a) + 0.07 * Math.sin(3 * t + w.b) + 0.045 * Math.sin(5 * t + w.c)));
  };
  const nearest = (x: number, y: number) => { let best = 0, bd = Infinity; for (let k = 0; k < isles.length; k++) { const d = edge(k, x, y); if (d < bd) { bd = d; best = k; } } return { best, bd }; };
  return {
    isles,
    disc: Math.max(...isles.map((p) => Math.hypot(p.x, p.y) + p.r)) + 6,
    field: (x, y) => nearest(x, y).bd,
    liftAt: (x, y) => isles[nearest(x, y).best]!.lift,
  };
}

/** World height of one lift step. */
export const LIFT_H = LEVEL_H;
