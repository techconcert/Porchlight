// The joinery every world's vehicles are made with (#207): the vehicle frame, rounded bodies, turning wheels, arches, lamps, propellers and the people aboard. Only the joinery is shared: each world draws its own vehicles.
// A vehicle heads along +x with its wheels on y = 0, at three levels of detail (0 near, 1 mid, 2 far: the one the play view shows, so it keeps the same silhouette and colours in a few hundred triangles).
import { RIG, spin } from './creatures';
import { Builder, RGB, V, beam, blob, col, dome, mulc, circleSec, roundRect, sweep } from './geo';
import type { FigureBuilder } from './kits';
import { placeFigure } from './people';

/** Build `fn` in the vehicle's frame at (x, z) heading `yaw`, scaled by `k`. */
export function ride(b: Builder, g: Builder, x: number, z: number, yaw: number, k: number, fn: () => void): void {
  const xf = b.xf, gxf = g.xf, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const m = (p: V): V => [(p[0] * cs + p[2] * sn) * k + x, p[1] * k, (-p[0] * sn + p[2] * cs) * k + z];
  b.xf = (p) => xf(m(p)); g.xf = (p) => gxf(m(p));
  try { fn(); } finally { b.xf = xf; g.xf = gxf; }
}

/** Lit from above: a colour that is a little darker underneath, lighter on top. `top` and `h` the middle and half height. */
const shade = (c: RGB, mid: number, h: number) => (_t: number, _m: number, p: V): RGB => mulc(c, 0.9 + 0.16 * Math.max(-1, Math.min(1, (p[1] - mid) / Math.max(h, 0.001))));

/** A rounded box lying along x from x0 to x1, its middle at height y, `w` wide (z) and `h` tall; `r` the rounding. `taper(t)` scales the section along it. */
export function hullBox(b: Builder, x0: number, x1: number, y: number, w: number, h: number, r: number, c: RGB, lod: number, o: { z?: number; taper?: (t: number) => number; y1?: number } = {}): void {
  const z = o.z ?? 0, y1 = o.y1 ?? y, n = o.taper && lod < 2 ? 4 : o.taper ? 2 : 1;
  const path: V[] = Array.from({ length: n + 1 }, (_, i): V => [x0 + ((x1 - x0) * i) / n, y + ((y1 - y) * i) / n, z]);
  sweep(b, path, roundRect(w, h, r, lod === 0 ? 2 : 1), shade(c, (b.xf([0, (y + y1) / 2, 0]))[1], h / 2), { up: [0, 1, 0], round: Math.min(0.9, (r * 1.2) / Math.max(w, h) * 2), full: lod === 0, scale: o.taper });
}
/** A round bar through the points. */
export function rod(b: Builder, pts: V[], r: number, c: RGB, lod: number): void {
  const d = [pts[1]![0] - pts[0]![0], pts[1]![1] - pts[0]![1], pts[1]![2] - pts[0]![2]], vertical = Math.abs(d[1]!) > Math.hypot(d[0]!, d[2]!);
  sweep(b, pts, circleSec(r, lod === 0 ? 7 : lod === 1 ? 5 : 3), () => c, { up: vertical ? [1, 0, 0] : [0, 1, 0], round: 0.6 });
}
/** A squashed ball. */
export function pod(b: Builder, c: V, r: V, colr: RGB, lod: number, o: { rows?: number; cols?: number } = {}): void {
  blob(b, c, r, (i) => mulc(colr, 1.06 - 0.22 * (i / (o.rows ?? [5, 4, 3][lod]!))), { rows: o.rows ?? [5, 4, 3][lod]!, cols: o.cols ?? [11, 8, 6][lod]! });
}
/** A lamp lit at night (into the glow builder). */
export function lamp(g: Builder, c: V, r: number, colr: RGB, lod: number): void {
  blob(g, c, [r, r, r], () => colr, { rows: lod ? 2 : 4, cols: lod === 2 ? 4 : lod ? 6 : 10 });
}
export const LAMP = col(0xfff0c0), TAIL = col(0xe0443c), LANTERN = col(0xffbd60);

export interface WheelStyle { tyre: RGB; hub: RGB; /** Wooden wheel: an open rim with this many spokes (near); absent: a fat solid tyre. */ spokes?: number; width?: number }
/** A wheel with its hub at (x, r, z) that turns with the distance driven. The hub faces away from the middle (the sign of z; both faces for z = 0). */
export function wheel(b: Builder, x: number, z: number, r: number, st: WheelStyle, lod: number, y = r): void {
  const w = st.width ?? r * 0.6, faces = z === 0 ? [-1, 1] : [Math.sign(z)];
  spin(b, x, y, z, r, () => {
    if (st.spokes && lod < 2) {
      const n = [20, 12, 8][lod]!;
      sweep(b, Array.from({ length: n + 1 }, (_, i): V => [x + Math.cos((i / n) * Math.PI * 2) * r * 0.88, y + Math.sin((i / n) * Math.PI * 2) * r * 0.88, z]), lod === 0 ? roundRect(r * 0.24, w * 0.6, r * 0.08, 1) : circleSec(r * 0.13, lod === 1 ? 5 : 4), () => st.tyre, { up: [0, 0, 1], round: 0.3 });
      const k = lod === 0 ? st.spokes : lod === 1 ? Math.min(6, st.spokes) : 4;
      for (let i = 0; i < k / 2; i++) { const a = (i / k) * Math.PI * 2 + 0.3, dx = Math.cos(a) * r * 0.82, dy = Math.sin(a) * r * 0.82; beam(b, [x - dx, y - dy, z], [x + dx, y + dy, z], r * 0.11, r * 0.11, r * 0.04, () => mulc(st.tyre, 1.25), { up: [0, 0, 1] }); }
    } else {
      sweep(b, [[x, y, z - w / 2], [x, y, z + w / 2]], circleSec(r, [16, 12, 10][lod]!), (_t, m) => mulc(st.tyre, st.spokes ? 1.5 : lod === 0 && m % 2 ? 1.18 : 1), { up: [1, 0, 0], round: 0.28, full: lod === 0 });
    }
    for (const sg of faces) dome(b, [x, y, z + sg * (st.spokes && lod < 2 ? w * 0.3 : w * 0.5 + r * 0.17)], [0, 0, sg], [1, 0, 0], r * (st.spokes ? 0.24 : 0.54), r * (st.spokes ? 0.24 : 0.54), r * 0.14, () => st.hub, lod === 0 ? 3 : 1, [12, 8, 7][lod]!);
    if (lod === 0 && !st.spokes) for (const sg of faces) for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2; blob(b, [x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, z + sg * (w * 0.5 + r * 0.3)], [r * 0.09, r * 0.09, r * 0.07], () => mulc(st.hub, 0.65), { rows: 2, cols: 5 }); }
  });
}
/** A mudguard arching over a wheel. */
export function arch(b: Builder, x: number, y: number, z: number, r: number, width: number, c: RGB, lod: number): void {
  const n = [9, 6, 4][lod]!;
  sweep(b, Array.from({ length: n + 1 }, (_, i): V => [x - Math.cos(0.2 + (i / n) * (Math.PI - 0.4)) * r, y + Math.sin(0.2 + (i / n) * (Math.PI - 0.4)) * r, z]), roundRect(width, r * 0.2, r * 0.09, lod === 0 ? 2 : 0), () => c, { up: [0, 0, 1], round: 0.4 });
}
/** A propeller of `blades` blades at (x, y, z) that turns while the vehicle is out: about the forward axis, or the upright one (`up`). */
export function rotor(b: Builder, x: number, y: number, z: number, r: number, c: RGB, lod: number, o: { up?: boolean; blades?: number } = {}): void {
  const prev = b.rig, at = b.xf([x, y, z]);
  // (the mesh is turned to face +z after building: its side axis is -z of the builder, its forward axis x)
  b.rig = () => (o.up ? [RIG.PROP, at[0], 1, -at[2]] : [RIG.PROP, -at[2], 0, at[1]]);
  const n = o.blades ?? 3;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r;
    const end: V = o.up ? [x + u, y, z + v] : [x, y + u, z + v];
    sweep(b, [[x, y, z], [(x + end[0]) / 2, (y + end[1]) / 2, (z + end[2]) / 2], end], roundRect(r * 0.34, r * 0.1, r * 0.04, lod === 0 ? 2 : 0), () => c, { up: o.up ? [0, 1, 0] : [1, 0, 0], round: 0.6, scale: (t) => 0.55 + Math.sin(Math.PI * (0.15 + 0.75 * t)) * 0.6 });
  }
  b.rig = prev;
  pod(b, [x, y, z], [r * 0.2, r * 0.2, r * 0.2], mulc(c, 0.75), Math.max(1, lod), { rows: 2, cols: 6 });
}

/** The look of a person from far off: clothes, skin and what is on the head. */
export interface Folk { coat: RGB; skin?: RGB; hat?: RGB; hair?: RGB; /** A round helmet in place of a hat. */ helmet?: RGB }
export interface Aboard { x: number; y: number; z?: number; yaw?: number; s?: number; seed: number; sit?: 'sit' | 'astride' | 'stride' | false; /** Gone while the vehicle is parked (they walk off). */ leaves?: boolean; /** A passenger among several: the far figure up close too. */ light?: boolean }
/**
 * Somebody of the world's own people aboard: the figure builder near and mid (one level lighter than the vehicle), and from far off a small rounded stand-in in the same colours.
 * At y the seat (sit, astride) or the floor the person stands on.
 */
export function aboard(b: Builder, figure: FigureBuilder, at: Aboard, look: Folk, lod: number): void {
  const from = b.vertices, z = at.z ?? 0, s = at.s ?? 0.7, sit = at.sit ?? 'sit';
  if (lod < 2) placeFigure(figure, b, { x: at.x, y: at.y, z, yaw: at.yaw ?? Math.PI / 2, s, seed: at.seed, coat: look.coat, lod: at.light ? 2 : lod + 1, ...(sit ? { sit } : {}) });
  else {
    const stands = !sit || sit === 'stride', y = at.y + (stands ? 0.1 * s : 0), skin = look.skin ?? col(0xd8a888);
    if (stands) for (const sg of [-1, 1]) sweep(b, [[at.x + (sit ? sg * 0.022 * s : 0), at.y + 0.012 * s, z + sg * 0.028 * s], [at.x, at.y + 0.13 * s, z + sg * 0.024 * s]], circleSec(0.024 * s, 4), () => mulc(look.coat, 0.6), { up: [1, 0, 0], round: 0.4 });
    blob(b, [at.x, y + 0.075 * s, z], [0.05 * s, 0.085 * s, 0.062 * s], () => look.coat, { rows: 3, cols: 6 });
    blob(b, [at.x + 0.006, y + 0.2 * s, z], [0.062 * s, 0.062 * s, 0.062 * s], () => (look.helmet ?? skin), { rows: 3, cols: 6 });
    if (look.helmet) blob(b, [at.x + 0.04 * s, y + 0.2 * s, z], [0.03 * s, 0.038 * s, 0.046 * s], () => col(0x35506a), { rows: 2, cols: 5 });
    else blob(b, [at.x - 0.004, y + 0.245 * s, z], [(look.hat ? 0.085 : 0.064) * s, 0.032 * s, (look.hat ? 0.085 : 0.064) * s], () => look.hat ?? look.hair ?? col(0x4a3222), { rows: 2, cols: 6 });
  }
  if (at.leaves !== false) b.retag(from, [RIG.RIDER, 0, 0, 0]);
}
