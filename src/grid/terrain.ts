import { LEVEL_H } from '../config';

/** Smoothstep: zero slope at both ends, so the ground is C1 across quad edges. */
export function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * Ground height offset inside a quad from its four corner heights (corner order as the quad's vertices: h0 at (0,0), h1 at (1,0), h2 at (1,1), h3 at (0,1)),
 * at quad coordinates x, y in [0,1]. On an edge it depends only on that edge's two corners (neighbouring quads agree), and the gradient is 0 at every corner.
 */
export function groundField(h0: number, h1: number, h2: number, h3: number, x: number, y: number): number {
  const sx = smooth(x), sy = smooth(y);
  return (h0 * (1 - sx) + h1 * sx) * (1 - sy) + (h3 * (1 - sx) + h2 * sx) * sy;
}

/** Ground height of a level (level 1 is at y = 0). */
export function levelY(level: number): number {
  return (level - 1) * LEVEL_H;
}

/** Rule R1: adjacent vertices differ by at most one level, unless both are free meadow or both are river (`exempt`). */
export function levelPairOk(a: number, b: number, exempt: boolean): boolean {
  return exempt || Math.abs(a - b) <= 1;
}
