// The triangle budget of a picture (#247). What can be cut is chosen from what it would cost; what cannot (sea, town, trees, figures, shadows) is taken from the frames drawn.

/** Triangles a picture is steered under (the limit is 1.0M). */
export const BUDGET = 950_000;
/** A frame drawn over this trims the detail of trees and yards (#247), and with the rings all the way in takes leaner far trees (worlds with `leanTrees`); the peak of the frames under `PROP_RESTORE_UNDER` gives it back. */
export const PROP_TRIM_OVER = 970_000;
export const PROP_RESTORE_UNDER = 780_000;
/** Frames a peak is held for, at least: the shadow map is redrawn only every few frames (30 at rest), and only those frames show what a picture really costs. */
const HOLD = 40;

/** The largest value of the last HOLD to 2 x HOLD frames. */
export function createPeak() {
  let now = 0, was = 0, n = 0;
  return (v: number): number => {
    if (++n > HOLD) { was = now; now = v; n = 1; } else if (v > now) now = v;
    return Math.max(now, was);
  };
}

/**
 * Which of `steps` rings to use (0: full detail, the gentlest first): the first whose `cost` fits `allow`, going back to a fuller one only once it fits with a tenth to spare, so nothing flickers
 * while the camera glides.
 */
export function chooseRing(ring: number, steps: number, cost: (ring: number) => number, allow: number): number {
  while (ring < steps - 1 && cost(ring) > allow) ring++;
  while (ring > 0 && cost(ring - 1) < allow * 0.9) ring--;
  return ring;
}
