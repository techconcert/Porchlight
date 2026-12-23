/** A ball of a foliage mass: centre (x, y, z) from the crown's middle, radius. */
export type Ball = [number, number, number, number];

/** How far the union of `balls` reaches from the origin along the unit vector `u` (a soft maximum, so balls merge into one mass with rounded creases); never less than `core`. */
export function unionRadius(balls: readonly Ball[], u: readonly [number, number, number], core: number): number {
  let sum = Math.pow(core, 12);
  for (const [x, y, z, r] of balls) {
    const b = u[0] * x + u[1] * y + u[2] * z, d = b * b - (x * x + y * y + z * z) + r * r;
    if (d > 0 && b + Math.sqrt(d) > 0) sum += Math.pow(b + Math.sqrt(d), 12);
  }
  return Math.pow(sum, 1 / 12);
}
