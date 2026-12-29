import { Color } from 'three';
import { theme } from '../theme';

export interface Daylight {
  horizon: Color; top: Color; sun: Color; hemiSky: Color; hemiGround: Color; water: Color;
  sunI: number; hemiI: number;
  /** Tone mapping exposure. */
  exposure: number;
  /** Light direction (unit, from the origin towards the light): the sun by day, the moon by night. */
  dir: [number, number, number];
  /** Window light levels 0..1: homes light late and stay on until dawn, shops light at dusk and close dark. */
  home: number;
  shop: number;
  /** How far into the night the hour is (0 day, 1 night). By the clock only: rain and fog dim the sun but make no night (#249). */
  night: number;
}

export const newDaylight = (): Daylight => ({
  horizon: new Color(), top: new Color(), sun: new Color(), hemiSky: new Color(), hemiGround: new Color(), water: new Color(),
  sunI: 0, hemiI: 0, exposure: 1, dir: [0, 1, 0], home: 0, shop: 0, night: 0,
});

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const c = new Color();
const lerp = (out: Color, a: number, b: number, t: number) => out.set(a).lerp(c.set(b), t);

const river = new Color();
/**
 * The colour of streams, canals, pools and falls. They are drawn unlit, so round dawn and dusk, when the sun on the land is low or gone, the water's own tint (which is pale then)
 * stood out flat white. It deepens to a soft blue that dims with the town, with a hint of the warm sky: never white, never grey. Call it after the weather has graded `l`.
 * Under water it is left alone.
 */
export function riverColour(l: Daylight, hour: number): Color {
  river.copy(l.water);
  if (theme().sky.kind === 'waterSurface') return river;
  const h = ((hour % 24) + 24) % 24, low = Math.max(1 - smooth(0, 2.4, Math.abs(h - 6.2)), 1 - smooth(0, 2.6, Math.abs(h - 18.8)));
  // (blue first: a rose or horizon mix alone cancels the water's own hue into grey mauve)
  return river.lerp(c.set(0x1c7cc8), 0.72 * low).lerp(l.horizon, 0.08 * low).lerp(c.set(0xe8a088), 0.05 * low).multiplyScalar(1 - 0.26 * low);
}

/** Lighting and sky for an hour of the day (0..24), written into `out`. */
export function daylight(hour: number, out: Daylight): Daylight {
  const h = ((hour % 24) + 24) % 24;
  let i = theme().sky.keys.findIndex((k) => k.h > h) - 1;
  if (i < 0) i = theme().sky.keys.length - 2;
  const a = theme().sky.keys[i]!, b = theme().sky.keys[i + 1]!, t = smooth(0, 1, (h - a.h) / (b.h - a.h));
  lerp(out.horizon, a.horizon, b.horizon, t);
  lerp(out.top, a.top, b.top, t);
  lerp(out.sun, a.sun, b.sun, t);
  lerp(out.hemiSky, a.hemiSky, b.hemiSky, t);
  lerp(out.hemiGround, a.hemiGround, b.hemiGround, t);
  lerp(out.water, a.water, b.water, t);
  // The sun arcs from 6 to 18, the moon takes the opposite arc: at most 44 degrees high, from the front left of the opening view at noon, so roofs have a light and a shaded side
  // and shadows stretch at the golden hour. Light fades to zero as either touches the horizon, which hides the hand-over.
  const sy = Math.sin(((h - 6) / 12) * Math.PI), f = sy < 0 ? -1 : 1, hh = f < 0 ? (h + 12) % 24 : h;
  const az = (-24 - (hh - 12) * 12) * (Math.PI / 180), el = (18 + 26 * Math.abs(sy)) * (Math.PI / 180);
  out.dir = [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)];
  out.sunI = (a.sunI + (b.sunI - a.sunI) * t) * Math.min(1, Math.abs(sy) * 8);
  out.exposure = (a.exp ?? 1) + ((b.exp ?? 1) - (a.exp ?? 1)) * t;
  out.hemiI = a.hemiI + (b.hemiI - a.hemiI) * t;
  // The rig every world shares (docs/visual-guide.md 4): a soft key (about 2:1 lit to shade), a blue-grey sky fill in the shadows, and a night that is blue, never brown, whatever the world's keys say.
  // Under water (Kelp Hollow) the night stays the world's own, and the golden hour is filtered by the sea.
  const air = theme().sky.kind !== 'waterSurface';
  out.night = h < 12 ? 1 - smooth(5, 7, h) : smooth(18.8, 20.6, h);
  const night = air ? out.night : 0;
  const golden = air ? smooth(15.5, 17, h) * (1 - smooth(18.8, 20, h)) : 0; // honey: the low sun is stronger and warmer
  out.sun.lerp(c.set(0xffb45c), 0.35 * golden);
  out.exposure *= 1 + 0.14 * golden;
  out.sunI *= 1.08 - 0.08 * night + 0.35 * golden;
  out.hemiI *= 1.42 - 0.2 * night;
  out.hemiSky.lerp(c.set(0xc2c8d6), 0.4).lerp(c.set(0x86a0e8), 0.75 * night);
  out.hemiGround.lerp(c.set(0x56669c), 0.85 * night);
  out.sun.lerp(c.set(0xa4baf4), 0.7 * night);
  out.hemiI += (Math.max(out.hemiI, 1.8) - out.hemiI) * night;
  // A storybook night (#254): deep blue sky and sea, never grey or black, moonlight that reads on the roofs, and a little more exposure. All of it scales with the night: noon is untouched.
  out.horizon.lerp(c.set(0x3c5292), 0.5 * night);
  out.top.lerp(c.set(0x1c2c66), 0.5 * night);
  out.water.lerp(c.set(0x3a5c94), 0.4 * night);
  out.sunI *= 1 + 0.3 * night;
  out.exposure *= 1 + 0.12 * night;
  // Dawn and dusk hand the light from moon to sun at the horizon, where neither shines: the sky fill carries the town through (06:00 was nearly black).
  if (air) out.hemiI *= 1 + 0.5 * (1 - Math.min(1, Math.abs(sy) * 8));
  out.home = h < 12 ? 1 - smooth(5, 7, h) : smooth(18.3, 22, h);
  out.shop = h < 12 ? 0 : smooth(17.3, 19.2, h) * (1 - smooth(20, 21, h));
  return out;
}
