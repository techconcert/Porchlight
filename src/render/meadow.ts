import { Color } from 'three';
import { GROUND } from '../config';

const base = new Color(GROUND.grass), warm = new Color(GROUND.warm), cool = new Color(GROUND.cool), EDGE = new Color(GROUND.edge);

/** Meadow colour at a world position: a very gentle low-frequency drift between a warmer and a cooler tone. */
export function meadowColor(x: number, z: number, out = new Color()): Color {
  const n = Math.sin(x * 0.23 + 1.3) * Math.sin(z * 0.19 + 0.7) + 0.6 * Math.sin(x * 0.11 - z * 0.14 + 2.1);
  return out.copy(base).lerp(n > 0 ? warm : cool, Math.min(1, Math.abs(n) * 0.9));
}

/** The island rim: meadow blended toward the darker grass edge that sits on the soil. */
export const rimTone = (c: Color): Color => c.lerp(EDGE, 0.55);
