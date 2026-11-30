import { Color } from 'three';
import { GROUND_V2, PALETTE, STYLE_V2 } from '../config';

const base = new Color(STYLE_V2 ? GROUND_V2.grass : PALETTE.meadow), warm = new Color(STYLE_V2 ? GROUND_V2.warm : 0xd3d49c), cool = new Color(STYLE_V2 ? GROUND_V2.cool : 0xbfd4a6);
const SAND = new Color(PALETTE.sand), EDGE = new Color(GROUND_V2.edge);

/** Meadow colour at a world position: a very gentle low-frequency drift between a warmer and a cooler tone. */
export function meadowColor(x: number, z: number, out = new Color()): Color {
  const n = Math.sin(x * 0.23 + 1.3) * Math.sin(z * 0.19 + 0.7) + 0.6 * Math.sin(x * 0.11 - z * 0.14 + 2.1);
  return out.copy(base).lerp(n > 0 ? warm : cool, Math.min(1, Math.abs(n) * (STYLE_V2 ? 0.9 : 0.7)));
}

/** The island rim: meadow blended toward sand (old look) or the darker grass edge that sits on the soil (STYLE_V2). */
export const rimTone = (c: Color): Color => c.lerp(STYLE_V2 ? EDGE : SAND, STYLE_V2 ? 0.55 : 0.6);
