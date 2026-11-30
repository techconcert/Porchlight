import { Color } from 'three';
import { SKY_KEYS as SKY_KEYS_OLD, SKY_KEYS_V2, STYLE_V2 } from '../config';

export interface Daylight {
  horizon: Color; top: Color; sun: Color; hemiSky: Color; hemiGround: Color; water: Color;
  sunI: number; hemiI: number;
  /** Tone mapping exposure (STYLE_V2 only). */
  exposure: number;
  /** Light direction (unit, from the origin towards the light): the sun by day, the moon by night. */
  dir: [number, number, number];
  /** Window light levels 0..1: homes light late and stay on until dawn, shops light at dusk and close dark. */
  home: number;
  shop: number;
}

export const newDaylight = (): Daylight => ({
  horizon: new Color(), top: new Color(), sun: new Color(), hemiSky: new Color(), hemiGround: new Color(), water: new Color(),
  sunI: 0, hemiI: 0, exposure: 1, dir: [0, 1, 0], home: 0, shop: 0,
});

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const c = new Color();
const lerp = (out: Color, a: number, b: number, t: number) => out.set(a).lerp(c.set(b), t);

/** Lighting and sky for an hour of the day (0..24), written into `out`. */
export function daylight(hour: number, out: Daylight): Daylight {
  const h = ((hour % 24) + 24) % 24;
  const SKY_KEYS = STYLE_V2 ? SKY_KEYS_V2 : SKY_KEYS_OLD;
  let i = SKY_KEYS.findIndex((k) => k.h > h) - 1;
  if (i < 0) i = SKY_KEYS.length - 2;
  const a = SKY_KEYS[i]!, b = SKY_KEYS[i + 1]!, t = smooth(0, 1, (h - a.h) / (b.h - a.h));
  lerp(out.horizon, a.horizon, b.horizon, t);
  lerp(out.top, a.top, b.top, t);
  lerp(out.sun, a.sun, b.sun, t);
  lerp(out.hemiSky, a.hemiSky, b.hemiSky, t);
  lerp(out.hemiGround, a.hemiGround, b.hemiGround, t);
  lerp(out.water, a.water, b.water, t);
  // The sun arcs over the sky from 6 to 18; the moon takes the opposite arc. Light fades to zero
  // as either touches the horizon, which hides the hand-over.
  const ang = ((h - 6) / 12) * Math.PI, sy = Math.sin(ang);
  const f = sy < 0 ? -1 : 1;
  const x = Math.cos(ang) * f, y = Math.max(Math.abs(sy), 0.18) * (STYLE_V2 ? 0.78 : 1), z = 0.4 * f;
  const n = Math.hypot(x, y, z);
  out.dir = [x / n, y / n, z / n];
  out.sunI = (a.sunI + (b.sunI - a.sunI) * t) * Math.min(1, Math.abs(sy) * (STYLE_V2 ? 8 : 4));
  out.exposure = (a.exp ?? 1) + ((b.exp ?? 1) - (a.exp ?? 1)) * t;
  out.hemiI = a.hemiI + (b.hemiI - a.hemiI) * t;
  out.home = h < 12 ? 1 - smooth(5, 7, h) : smooth(18.3, 22, h);
  out.shop = h < 12 ? 0 : smooth(17.3, 19.2, h) * (1 - smooth(20, 21, h));
  return out;
}
