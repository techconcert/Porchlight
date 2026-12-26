// The way from the map into a town (#239): its timings, and the sums for the zoom into the chosen land. No DOM, so it is unit tested.
// The map moves first (ui/picker.ts); the game camera settles as the map lifts (render/arrival.ts).
import type { Fit, Picture } from './worldmap';

export const ARRIVE = {
  /** The map comes down on the land in this time; the map does not lift before. */
  moveMs: 2400,
  /** Then it keeps creeping closer by `drift` over this long, so a slow load never looks frozen. */
  driftMs: 20_000, drift: 0.08,
  /** The game starts to load this long after Play: the move is on the compositor by then. */
  loadMs: 650,
  /** Names, title and outline are gone after this long. */
  clearMs: 450,
  /** The map fades as it grows by `liftGrow`. */
  fadeMs: 500, liftGrow: 0.07,
  /** The game camera starts `far` times as far out and `tilt` radians steeper, and settles in `settleMs`. */
  settleMs: 1100, far: 1.35, tilt: 0.16,
} as const;

/** The most screen (CSS) pixels one pixel of the painting is stretched to at the end of the move, and the range of the zoom. */
const SHARP = 1.6, LEAST = 1.5, MOST = 2.4;

export interface Zoom {
  /** The middle of the land, in the stage's own pixels: the transform origin. */
  origin: [number, number];
  /** How far it travels to the middle of the screen, and how much it grows. */
  dx: number; dy: number; scale: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The zoom into the land with middle `at` (core pixels) of picture `p`, fitted as `fit` on a `vw` x `vh` screen. The painting still fills the screen at the end. */
export function zoomFor(p: Picture, fit: Fit, at: readonly [number, number], vw: number, vh: number): Zoom {
  const { s } = fit, scale = clamp(SHARP / s, LEAST, MOST);
  const axis = (corner: number, a: number, off: number, full: number, view: number, aim: number) => {
    const c = corner + a * s; // (the land on screen now)
    const before = (a + off) * s, after = (full - off - a) * s; // (painting on each side of it)
    return clamp(aim - c, view - c - after * scale, before * scale - c);
  };
  return {
    origin: [at[0] * s, at[1] * s], scale,
    dx: axis(fit.x, at[0], p.off[0], p.full[0], vw, vw / 2),
    dy: axis(fit.y, at[1], p.off[1], p.full[1], vh, vh * 0.46), // (a little above the middle, clear of the panel)
  };
}

/** The easing of the move: it arrives still going at the drift's pace, so it never stops between the two. */
export function moveEasing(scale: number): string {
  const slope = (scale * ARRIVE.drift / ARRIVE.driftMs) / ((scale - 1) / ARRIVE.moveMs), x = 0.35;
  return `cubic-bezier(0.45, 0, ${x}, ${(1 - slope * (1 - x)).toFixed(4)})`;
}
