import { Color } from 'three';
import { themed } from '../theme';

const colours = themed(({ palette: { ground: g } }) => ({ base: new Color(g.grass), warm: new Color(g.warm), cool: new Color(g.cool) }));

/** Meadow colour at a world position: a very gentle low-frequency drift between a warmer and a cooler tone. */
export function meadowColor(x: number, z: number, out = new Color()): Color {
  const n = Math.sin(x * 0.23 + 1.3) * Math.sin(z * 0.19 + 0.7) + 0.6 * Math.sin(x * 0.11 - z * 0.14 + 2.1);
  const { base, warm, cool } = colours();
  return out.copy(base).lerp(n > 0 ? warm : cool, Math.min(1, Math.abs(n) * 0.9));
}
