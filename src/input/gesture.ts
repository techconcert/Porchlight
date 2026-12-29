// The pure part of the pointer input (no DOM, unit tested): how much a press may wobble, and the two-finger twist.

/** A press that moves farther than this is a drag, not a click or tap. A finger wobbles more than a mouse. */
export const slop = (pointerType: string): number => (pointerType === 'mouse' ? 6 : 12);

export const LONG_PRESS_MS = 500;

/** Presses that only closed something (the menu, the weather panel). The island hears them after the window does, and must not build or remove with them (#246). */
export const dismissals = new WeakSet<Event>();

export interface Pt { x: number; y: number }

export const moved = (from: Pt, to: Pt, pointerType: string): boolean => Math.hypot(to.x - from.x, to.y - from.y) > slop(pointerType);

/** Turn a twist must reach before the camera follows it, so a plain pinch does not swing the view. */
export const TWIST_DEAD = 0.14;

/** Two-finger twist: feed it both fingers on every move; returns the radians to turn now (positive: clockwise on screen). */
export function createTwist() {
  let last: number | null = null, sum = 0, on = false;
  return {
    reset() { last = null; sum = 0; on = false; },
    move(a: Pt, b: Pt): number {
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      if (last === null) { last = angle; return 0; }
      let d = angle - last;
      d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
      last = angle;
      if (on) return d;
      sum += d;
      if (Math.abs(sum) > TWIST_DEAD) on = true;
      return 0;
    },
  };
}
