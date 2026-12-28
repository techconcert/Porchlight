// Palm Oasis ksar houses (R14 #212): every block is one mudbrick shell (render/shells.ts). Softly tapered walls with a rounded parapet, stepped corner points, a limewashed carved band and palm beam ends, lime-framed
// arched windows, loggias and painted doors; on the flat roof a lived-in deck: shade cloths, rugs and cushions, jars, drying dates, stair huts, low domes and roof turrets.
import { BoxGeometry, Color, CylinderGeometry, Matrix4, Quaternion, SphereGeometry, Vector3 } from 'three';
import { FLOOR_HEIGHT } from '../../config';
import { SMAT, type ShellCtx, type ShellKit, type SV, type Surf, type Tint } from '../../render/shells';
import { archOutline, band, deck, hash, moulding, onWall, pane, ringOf, wallFrame, type Ring, type Row } from '../../render/shellparts';

const LIME = 0xefe6d2, WOOD = 0x6a4a30, WOOD_L = 0x9a7650, DARK = 0x3a2a20, INDIGO = 0x2f4a78, TURQ = 0x2f7a7c, STRAW = 0xd2ae68, DATE = 0x9a4a24, LAMP = 0xffb04a;
const DOORS = [INDIGO, TURQ, 0x6a4a30, TURQ], CLOTHS = [0xb7573a, 0x2f4a78, 0xd59a3a, 0x3f7a70, 0x9a4a5a], RUGS = [0xa8432e, 0x2f4a6a, 0xc8883a, 0x6a3a4a], POTS = [0xc0714a, 0x9a553a, 0xd6a548, 0x4a7a8a];

const UP = new Vector3(0, 1, 0), q = new Quaternion(), v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3();
const at = (x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, ry = 0) => new Matrix4().compose(v1.set(x, y, z), q.setFromAxisAngle(UP, ry), v2.set(sx, sy, sz));
const BOX = new BoxGeometry(1, 1, 1);
const balls = [new SphereGeometry(1, 9, 6), new SphereGeometry(1, 6, 4), new SphereGeometry(1, 5, 3)];
const cyls = [7, 5, 4].map((n) => new CylinderGeometry(1, 1, 1, n, 1, false));

function parts(c: ShellCtx) {
  const S = c.sink, lod = c.lod;
  return {
    box: (x: number, y: number, z: number, sx: number, sy: number, sz: number, ry: number, col: Tint, o?: Surf) => S.shape(BOX, at(x, y, z, sx, sy, sz, ry), col, o),
    ball: (x: number, y: number, z: number, rx: number, ry: number, rz: number, col: Tint, o?: Surf) => S.shape(balls[lod]!, at(x, y, z, rx, ry, rz), col, o),
    cyl: (x: number, y: number, z: number, r: number, h: number, col: Tint, o?: Surf) => S.shape(cyls[lod]!, at(x, y + h / 2, z, r, h, r), col, o),
    rod: (a: [number, number, number], b: [number, number, number], r: number, col: Tint) => {
      v3.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const l = v3.length() || 1e-6;
      S.shape(cyls[2]!, new Matrix4().compose(v1.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q.setFromUnitVectors(UP, v3.divideScalar(l)), v2.set(r, l, r)), col);
    },
  };
}
type Parts = ReturnType<typeof parts>;

// ---- roof dressing ----
/** A shade cloth on four palm poles, sagging in the middle, striped. */
function shade(c: ShellCtx, P: Parts, x: number, y: number, z: number, a: number, w: number, d: number, col: number): void {
  const S = c.sink, ux = Math.cos(a), uz = -Math.sin(a), vx = -uz, vz = ux, H = 0.3, n = c.lod ? 2 : 4;
  const at2 = (s: number, t: number): [number, number, number] => [x + ux * s * w / 2 + vx * t * d / 2, y + H + 0.035 * s - 0.07 * (1 - s * s) * (1 - t * t) - 0.02 * (1 - s * s), z + uz * s * w / 2 + vz * t * d / 2];
  const vs: SV[][] = [];
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * 2 - 1, row: SV[] = [];
    for (let j = 0; j <= n; j++) { const t = (j / n) * 2 - 1, p = at2(s, t); row.push(S.v(p[0], p[1], p[2], 0, 1, 0, col, { mat: SMAT.cloth, q: s * 2 })); }
    vs.push(row);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S.quad(vs[i]![j]!, vs[i + 1]![j]!, vs[i + 1]![j + 1]!, vs[i]![j + 1]!);
  for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const p = at2(s, t); P.rod([p[0], y - 0.02, p[2]], [p[0], p[1] + 0.025, p[2]], 0.014, WOOD); }
}
/** A rug with a border, and two or three cushions on it. */
function rug(c: ShellCtx, P: Parts, x: number, y: number, z: number, a: number, k: number): void {
  const col = RUGS[Math.floor(hash(k, 1) * RUGS.length)]!;
  P.box(x, y + 0.006, z, 0.36, 0.008, 0.25, a, col);
  P.box(x, y + 0.011, z, 0.27, 0.006, 0.17, a, STRAW);
  P.box(x, y + 0.014, z, 0.2, 0.006, 0.1, a, col);
  const ux = Math.cos(a), uz = -Math.sin(a);
  for (let i = 0; i < (c.lod === 2 ? 1 : 3); i++) {
    const s = -0.11 + i * 0.11;
    P.ball(x + ux * s - uz * 0.085, y + 0.042, z + uz * s + ux * 0.085, 0.058, 0.036, 0.045, CLOTHS[Math.floor(hash(k, 2 + i) * CLOTHS.length)]!);
  }
}
/** Big-bellied jars. */
function jars(c: ShellCtx, P: Parts, x: number, y: number, z: number, k: number): void {
  const n = c.lod === 2 ? 2 : 3;
  for (let i = 0; i < n; i++) {
    const a = i * 2.2 + k, r = 0.05 + 0.022 * hash(k, i), px = x + Math.cos(a) * 0.065 * Math.min(1, i), pz = z + Math.sin(a) * 0.065 * Math.min(1, i), col = POTS[Math.floor(hash(k, 9 + i) * POTS.length)]!;
    P.ball(px, y + r, pz, r, r * 1.1, r, col);
    P.cyl(px, y + r * 1.9, pz, r * 0.45, r * 0.5, col);
  }
}
/** Dates drying on a woven mat. */
function dates(c: ShellCtx, P: Parts, x: number, y: number, z: number, a: number, k: number): void {
  P.box(x, y + 0.008, z, 0.3, 0.012, 0.22, a, STRAW);
  const ux = Math.cos(a), uz = -Math.sin(a);
  if (c.lod === 2) { for (const s of [-1, 1]) P.box(x + ux * s * 0.065, y + 0.02, z + uz * s * 0.065, 0.1, 0.02, 0.16, a, DATE); return; }
  for (let i = 0; i < (c.lod ? 6 : 16); i++) {
    const s = (hash(k, i) - 0.5) * 0.25, t = (hash(k, i + 40) - 0.5) * 0.17, r = c.lod ? 0.026 : 0.018;
    P.ball(x + ux * s - uz * t, y + 0.022, z + uz * s + ux * t, r, r * 0.7, r, i % 3 ? DATE : 0xc87a2a);
  }
}
/** The roof stair's hut: a little rounded mud box with a dark doorway and a sloped lime cap. */
function hut(P: Parts, x: number, y: number, z: number, a: number, col: Tint): void {
  P.box(x, y + 0.1, z, 0.2, 0.22, 0.2, a, col, { mat: SMAT.mud });
  P.box(x, y + 0.215, z, 0.23, 0.035, 0.23, a, LIME, { mat: SMAT.mud });
  P.box(x + Math.sin(a) * 0.101, y + 0.085, z + Math.cos(a) * 0.101, 0.08, 0.15, 0.008, a, DARK);
}
/** A roof turret over the air shaft (Saharan, not a Persian wind catcher): a low square mud shaft with small vent holes, a lime collar and four corner points. */
function turret(c: ShellCtx, P: Parts, x: number, y: number, z: number, a: number, col: Tint, h: number): void {
  P.box(x, y + h / 2 - 0.02, z, 0.18, h, 0.18, a, col, { mat: SMAT.mud });
  P.box(x, y + h, z, 0.21, 0.04, 0.21, a, LIME, { mat: SMAT.mud });
  for (let f = 0; f < 4; f++) {
    const t = a + (f * Math.PI) / 2;
    for (const s of c.lod < 2 ? [-0.035, 0.035] : [0]) P.box(x + Math.sin(t) * 0.087 + Math.cos(t) * s, y + h - 0.08, z + Math.cos(t) * 0.087 - Math.sin(t) * s, 0.034, 0.05, 0.006, t, DARK);
    const u = t + Math.PI / 4;
    point(c, x + Math.sin(u) * 0.12, y + h + 0.015, z + Math.cos(u) * 0.12, 0.028, 0.085, LIME, a);
  }
}
/** A roof room (the summer chamber): a small mud box with its own lime cap, a shaded doorway, a window and corner points. */
function chamber(c: ShellCtx, P: Parts, x: number, y: number, z: number, a: number, col: Tint, w: number): void {
  const d = w * 0.8, h = 0.3, m = { mat: SMAT.mud }, fx = Math.sin(a), fz = Math.cos(a), ux = Math.cos(a), uz = -Math.sin(a);
  P.box(x, y + h / 2 - 0.01, z, w, h, d, a, col, m);
  P.box(x, y + h, z, w + 0.05, 0.045, d + 0.05, a, LIME, m);
  P.box(x + fx * d / 2 - ux * w * 0.18, y + 0.1, z + fz * d / 2 - uz * w * 0.18, 0.1, 0.19, 0.012, a, INDIGO);
  P.box(x + fx * d / 2 + ux * w * 0.22, y + 0.16, z + fz * d / 2 + uz * w * 0.22, 0.08, 0.09, 0.012, a, DARK, { glow: 0.8 });
  for (const s of [-1, 1]) for (const t of [-1, 1]) point(c, x + ux * s * w / 2 + fx * t * d / 2, y + h, z + uz * s * w / 2 + fz * t * d / 2, 0.035, 0.11, col, a);
}
/** A low whitewashed or earthen dome on a short drum. */
function dome(c: ShellCtx, P: Parts, x: number, y: number, z: number, r: number, col: Tint): void {
  P.cyl(x, y - 0.02, z, r * 1.08, 0.08, col, { mat: SMAT.mud });
  P.ball(x, y + 0.055, z, r, r * 0.8, r, col, { mat: SMAT.mud });
  if (c.lod < 2) P.ball(x, y + 0.055 + r * 0.83, z, 0.022, 0.035, 0.022, WOOD);
}
/** A stepped pointed pinnacle: two blocks and a tip. */
function point(c: ShellCtx, x: number, y: number, z: number, w: number, h: number, col: Tint, ry: number): void {
  const S = c.sink, m = { mat: SMAT.mud };
  if (!c.lod) S.shape(BOX, at(x, y + h * 0.2, z, w * 2, h * 0.4, w * 2, ry), col, m);
  S.shape(BOX, at(x, y + (c.lod ? h * 0.3 : h * 0.5), z, w * 1.35, h * (c.lod ? 0.66 : 0.25), w * 1.35, ry), col, m);
  const tip = S.v(x, y + h, z, 0, 1, 0, LIME, m), corner = (i: number) => { const a = ry + Math.PI / 4 + (i * Math.PI) / 2; return S.v(x + Math.sin(a) * w * 0.9, y + h * 0.62, z + Math.cos(a) * w * 0.9, Math.sin(a), 0.5, Math.cos(a), LIME, m); };
  for (let i = 0; i < 4; i++) S.tri(tip, corner(i), corner(i + 1));
}

// ---- walls ----
/** A lime-framed arched window: dark reveal, a warm glow by night, a turquoise or indigo lattice. `w` half width, `spring` to the arch. */
function window_(c: ShellCtx, p: Ring, y: number, w: number, spring: number, wood: number): void {
  const f = wallFrame(p, y, 0.008), n = c.lod === 2 ? 2 : c.lod ? 3 : 6, path = archOutline(w, spring, n);
  moulding(c, f, path, c.lod ? [[0.038, 0], [0, 0.026]] : [[0.04, -0.01], [0.03, 0.03], [0, 0.014]], LIME, false, { mat: SMAT.mud });
  pane(c, f, path, c.lod === 2 ? 0.02 : 0.01, DARK, 0.8);
  if (!c.lod) {
    const e = (x: number, yy: number) => new Vector3(x, yy, 0.02).applyMatrix4(f).toArray() as [number, number, number], P = parts(c);
    P.rod(e(0, 0), e(0, spring + w), 0.007, wood); P.rod(e(-w, spring * 0.75), e(w, spring * 0.75), 0.007, wood);
    P.rod(e(-w - 0.035, -0.008), e(w + 0.035, -0.008), 0.016, LIME);
  }
}
/** A loggia: a broad arched opening with a warm shadowed inside, a lime surround and a rail. */
function loggia(c: ShellCtx, p: Ring, y: number): void {
  const f = wallFrame(p, y, 0.008), n = c.lod === 2 ? 3 : c.lod ? 4 : 8, w = 0.14, spring = 0.15, path = archOutline(w, spring, n);
  moulding(c, f, path, c.lod ? [[0.05, 0], [0, 0.034]] : [[0.055, -0.01], [0.04, 0.042], [0, 0.016]], LIME, false, { mat: SMAT.mud });
  pane(c, f, path, c.lod === 2 ? 0.022 : 0.01, (yy) => (yy > spring * 0.7 ? 0x2a1a14 : 0x5a3424), 0.9);
  if (c.lod < 2) {
    const e = (x: number, yy: number, z: number) => new Vector3(x, yy, z).applyMatrix4(f).toArray() as [number, number, number], P = parts(c);
    P.rod(e(-w, 0.1, 0.035), e(w, 0.1, 0.035), 0.012, WOOD_L);
    if (!c.lod) for (let i = -2; i <= 2; i++) P.rod(e(i * 0.055, 0, 0.032), e(i * 0.055, 0.1, 0.032), 0.007, WOOD_L);
  }
}
/** A painted plank door in a carved lime arch, with a step. */
function door(c: ShellCtx, p: Ring, k: number, garage: boolean): void {
  const P = parts(c), f = wallFrame(p, c.ground, 0.028), w = garage ? 0.165 : 0.1, spring = garage ? 0.2 : 0.24, n = c.lod === 2 ? 3 : c.lod ? 4 : 10, path = archOutline(w, spring, n);
  moulding(c, f, path, c.lod ? [[0.07, -0.02], [0.05, 0.05], [0, 0.03]] : [[0.082, -0.03], [0.076, 0.044], [0.05, 0.058], [0.04, 0.036], [0.018, 0.052], [0, 0.03]], LIME, false, { mat: SMAT.mud });
  const col = DOORS[Math.floor(hash(k, 3) * DOORS.length)]!;
  pane(c, f, path, 0.022, col);
  if (c.lod) return;
  const e = (x: number, y: number, z: number) => new Vector3(x, y, z).applyMatrix4(f).toArray() as [number, number, number], dark = new Color(col).multiplyScalar(0.55);
  for (const x of garage ? [-0.08, 0, 0.08] : [0]) P.rod(e(x, 0.01, 0.024), e(x, spring + Math.sqrt(Math.max(0, w * w - x * x)) - 0.01, 0.024), 0.005, dark);
  for (const y of [0.07, 0.19]) P.rod(e(-w, y, 0.028), e(w, y, 0.028), 0.008, dark);
  const h = e(w * 0.55, 0.14, 0.038); P.ball(h[0], h[1], h[2], 0.012, 0.012, 0.012, 0xd6a548);
  const s = e(0, 0.014, 0.075); P.box(s[0], s[1], s[2], w * 2.4, 0.03, 0.11, Math.atan2(p.nx, p.nz), 0xbda88a);
}

/** The wall of one outline: earthen foot, tapered mud wall, limewashed carved band, beam ends, parapet and corner points, openings. */
function walls(c: ShellCtx, ring: Ring[], li: number, body: Color): void {
  const L = c.loops[li]!, G = c.ground, T = c.deck, under = c.stilts ? 0.03 : 0.3, lod = c.lod, id = c.id, P = parts(c), mud = (): Surf => ({ mat: SMAT.mud });
  const foot = body.clone().multiplyScalar(0.72), top = body.clone().lerp(new Color(LIME), 0.14);
  // the taper: out at the foot, in toward the head
  const out = (y: number) => 0.045 - 0.055 * Math.min(1, Math.max(0, (y - G) / (c.height + 0.1)));
  const sweep = (rows: Row[], col: Tint) => band(c, ring, rows, col, mud);
  sweep(lod ? [[0.085, G - under], [out(G + 0.12), G + 0.12]] : [[0.085, G - under], [0.08, G + 0.05], [0.066, G + 0.1], [out(G + 0.13), G + 0.13]], foot);
  const mid = (G + T) / 2;
  sweep(lod === 2 ? [[out(G + 0.12), G + 0.12], [out(T - 0.12), T - 0.12]] : [[out(G + 0.12), G + 0.12], [out(mid), mid], [out(T - 0.12), T - 0.12]], body);
  // the limewashed band under the roof, with its row of carved points
  const limed = hash(id, 5) < 0.75;
  sweep(lod ? [[out(T - 0.12) + 0.008, T - 0.12], [out(T) + 0.01, T]] : [[out(T - 0.12), T - 0.12], [out(T - 0.11) + 0.016, T - 0.108], [out(T - 0.02) + 0.016, T - 0.02], [out(T), T]], limed ? new Color(LIME).lerp(body, 0.12) : top);
  if (lod < 2) {
    const cnt = Math.floor(L.len / (lod ? 0.16 : 0.105)), gap = L.len / Math.max(1, cnt), dark = limed ? body.clone().multiplyScalar(0.8) : new Color(LIME);
    for (let k = 0; k < cnt; k++) {
      const p = L.at(k * gap), o = out(T - 0.07) + 0.02, tx = -p.nz, tz = p.nx, h = gap * 0.34;
      const v = (s: number, y: number) => c.sink.v(p.x + p.nx * o + tx * s, y, p.z + p.nz * o + tz * s, p.nx, 0, p.nz, dark);
      c.sink.tri(v(-h, T - 0.092), v(h, T - 0.092), v(0, T - 0.035));
    }
  }
  // parapet: a rounded top over the deck
  const O = out(T);
  sweep(lod ? [[O, T], [O - 0.01, T + 0.12], [O - 0.07, T + 0.125], [O - 0.08, T]] : [[O, T], [O - 0.002, T + 0.1], [O - 0.02, T + 0.132], [O - 0.056, T + 0.132], [O - 0.076, T + 0.1], [O - 0.078, T]], top);
  // palm beam ends
  const beams = hash(id, 6) < 0.7;
  if (beams && lod < 2) {
    const cnt = Math.floor(L.len / 0.2), gap = L.len / Math.max(1, cnt);
    for (let k = 0; k < cnt; k++) {
      const p = L.at((k + 0.5) * gap), y = T - 0.16, o = out(y);
      if (c.open(p.x + p.nx * 0.2, p.z + p.nz * 0.2, y)) P.rod([p.x + p.nx * (o - 0.03), y, p.z + p.nz * (o - 0.03)], [p.x + p.nx * (o + 0.075), y - 0.004, p.z + p.nz * (o + 0.075)], 0.022, WOOD);
    }
  }
  // stepped points where the outline turns, and along the straights of the grander houses
  const grand = hash(id, 7) < 0.4;
  let last = -9, first = -1;
  for (let s = 0; s < L.len; s += 0.08) {
    const a = L.at(s - 0.14), b = L.at(s + 0.14), corner = a.nx * b.nx + a.nz * b.nz < 0.72;
    if (s - last < (corner ? 0.42 : 0.75) || !(corner || grand) || (first >= 0 && L.len - s + first < 0.4)) continue;
    const p = L.at(s), o = O - 0.038;
    point(c, p.x + p.nx * o, T + 0.11, p.z + p.nz * o, corner ? 0.055 : 0.042, corner ? 0.18 : 0.13, top, Math.atan2(p.nx, p.nz));
    last = s;
    if (first < 0) first = s;
  }
  // doors, then windows at even spacing: small arches low down, a loggia here and there higher up
  const doors = c.doors.filter((d) => d.loop === li);
  for (const d of doors) door(c, onWall(ring, L, d.s, d.garage ? 0.25 : 0.19), id + Math.round(d.s * 10), d.garage);
  const cnt = Math.floor(L.len / 0.6), gap = L.len / Math.max(1, cnt), wood = hash(id, 8) < 0.5 ? TURQ : hash(id, 8) < 0.8 ? INDIGO : WOOD_L;
  for (let k = 0; k < cnt; k++) {
    const s = (k + 0.5) * gap, p = L.at(s), a = L.at(s - 0.13), b = L.at(s + 0.13);
    if (a.nx * b.nx + a.nz * b.nz < 0.7) continue;
    for (let f = 0; f < c.reg.f; f++) {
      const y = G + f * FLOOR_HEIGHT + 0.22, h = hash(id * 31 + k * 7 + li, f);
      if (f === 0 && doors.some((d) => { const e = Math.abs(d.s - s); return Math.min(e, L.len - e) < (d.garage ? 0.36 : 0.28); })) continue;
      if (!c.open(p.x + p.nx * 0.3, p.z + p.nz * 0.3, y)) continue;
      // (out as far as the tapered wall stands at the sill, on the wall as this level draws it)
      const o = out(y - 0.05), q = onWall(ring, L, s, 0.2), wall: Ring = { ...q, x: q.x + q.nx * o, z: q.z + q.nz * o };
      if (f === c.reg.f - 1 && c.reg.f > 1 && h < 0.34) loggia(c, wall, y - 0.04);
      else if (f === 0 ? h < 0.3 : h < 0.82) window_(c, wall, y, f === 0 ? 0.045 : 0.064, f === 0 ? 0.06 : 0.11, wood);
    }
  }
}

function paint(c: ShellCtx): void {
  const P = parts(c), lod = c.lod, T = c.deck, { sdB, mx, mz } = c.plan, id = c.id;
  const body = new Color(...c.colour), rings = c.loops.map((L) => ringOf(L, lod));
  rings.forEach((r, i) => walls(c, r, i, body));
  // ---- the roof terrace
  const y = T + 0.02, floor = body.clone().lerp(new Color(0xc89c6c), 0.45), white = body.r + body.g + body.b > 1.9;
  deck(c, y, floor, 0, { mat: SMAT.mud });
  const spots: [number, number, number][] = [];
  const spot = (r: number, salt: number): [number, number] | null => {
    for (let t = 0; t < 40; t++) {
      const v = c.reg.cells[Math.floor(hash(id + t * 3, salt) * c.reg.cells.length)]!, a = hash(id + t * 7, salt + 1) * 6.283, d = hash(id + t * 13, salt + 2) * 0.3;
      const x = t === 0 && salt === 20 ? mx : c.grid.positions[v * 2]! + Math.cos(a) * d, z = t === 0 && salt === 20 ? mz : -c.grid.positions[v * 2 + 1]! + Math.sin(a) * d;
      if (sdB(x, z) < r + 0.07 || spots.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < r + pr)) continue;
      spots.push([x, z, r]);
      return [x, z];
    }
    return null;
  };
  // the roof's face: a house keeps to one way round
  const turn = Math.atan2(c.loops[0]!.at(0).nx, c.loops[0]!.at(0).nz);
  /** Draw one of the roof things `k` times its size about its spot (they must read from the play view). */
  const grown = (k: number, x: number, z: number, draw: () => void): void => {
    const p = c.sink.p, from = p.length;
    draw();
    for (let i = from; i < p.length; i += 3) { p[i] = x + (p[i]! - x) * k; p[i + 1] = y + (p[i + 1]! - y) * k; p[i + 2] = z + (p[i + 2]! - z) * k; }
  };
  // a wide roof was one bare floor: it is many households' roofs, so most cells get an upper room or a terrace a step up, each at its own height, before anything else takes the space
  const wall = body.clone().multiplyScalar(0.84), step = floor.clone().multiplyScalar(0.82), rim = white ? wall : new Color(LIME).lerp(body, 0.35), m = { mat: SMAT.mud };
  if (c.reg.cells.length >= 3) c.reg.cells.forEach((v, i) => {
    const x = c.grid.positions[v * 2]!, z = -c.grid.positions[v * 2 + 1]!, k = id + i * 29, h = hash(k, 50), a = turn + (hash(k, 51) < 0.5 ? 0 : Math.PI / 2);
    if (hash(k, 52) < 0.3 || sdB(x, z) < 0.55 || spots.some(([px, pz]) => Math.hypot(x - px, z - pz) < 0.85)) return;
    spots.push([x, z, 0.5]);
    if (h < 0.5) { // an upper room: a limewashed rim and a dark doorway
      const tall = 0.36 + 0.16 * hash(k, 53);
      P.box(x, y + tall / 2 - 0.01, z, 0.86, tall, 0.7, a, body, m); P.box(x, y + tall, z, 0.93, 0.06, 0.77, a, rim, m); P.box(x, y + tall + 0.032, z, 0.8, 0.01, 0.64, a, floor, m);
      P.box(x + Math.sin(a) * 0.352, y + 0.12, z + Math.cos(a) * 0.352, 0.16, 0.24, 0.008, a, DARK);
    } else { // a neighbour's terrace, a step up, with a parting wall along one side
      P.box(x, y + 0.065, z, 1.1, 0.14, 0.92, a, h < 0.8 ? step : body, m);
      P.box(x + Math.sin(a) * 0.43, y + 0.23, z + Math.cos(a) * 0.43, 1.1, 0.19, 0.09, a, wall, m); P.box(x + Math.sin(a) * 0.43, y + 0.335, z + Math.cos(a) * 0.43, 1.12, 0.025, 0.11, a, rim, m);
    }
  });
  // the big things first: one to each three cells of the block
  const bigs = Math.ceil(c.reg.cells.length / 3);
  for (let i = 0; i < bigs; i++) {
    const room = i ? 0.3 : sdB(mx, mz);
    if (room <= 0.2) continue;
    const s = spot(Math.min(0.24, room - 0.07), 20 + i * 5);
    if (!s) continue;
    const big = hash(id + i * 3, 20), [x, z] = s;
    if (big < 0.22) chamber(c, P, x, y, z, turn, body, Math.min(0.42, 0.22 + room * 0.6));
    else if (big < 0.45) shade(c, P, x, y, z, turn, Math.min(0.72, 0.42 + room), Math.min(0.56, 0.32 + room * 0.8), CLOTHS[Math.floor(hash(id + i, 21) * CLOTHS.length)]!);
    else if (big < 0.62) dome(c, P, x, y, z, Math.min(0.28, room - 0.04), white ? floor : new Color(LIME));
    else if (big < 0.76) grown(1.15, x, z, () => turret(c, P, x, y, z, turn, body, 0.3 + 0.1 * hash(id + i, 22)));
    else if (big < 0.86) grown(1.4, x, z, () => rug(c, P, x, y, z, turn, id + i));
    else grown(1.3, x, z, () => hut(P, x, y, z, turn, body));
  }
  const n = Math.min(34, 5 + c.reg.cells.length * 5);
  for (let i = 0; i < n; i++) {
    const h = hash(id + i * 17, 23), s = spot(h < 0.2 ? 0.22 : h < 0.66 ? 0.19 : 0.12, 30 + i * 4);
    if (!s) continue;
    const a = turn + (hash(id + i, 24) < 0.5 ? 0 : Math.PI / 2), [x, z] = s;
    if (h < 0.1) shade(c, P, x, y, z, a, 0.46, 0.38, CLOTHS[(id + i) % CLOTHS.length]!);
    else if (h < 0.2) turret(c, P, x, y, z, turn, body, 0.24);
    else if (h < 0.45) grown(1.45, x, z, () => dates(c, P, x, y, z, a, id + i));
    else if (h < 0.66) grown(1.45, x, z, () => rug(c, P, x, y, z, a, id + i));
    else if (h < 0.9) grown(1.65, x, z, () => jars(c, P, x, y, z, id + i));
    else dome(c, P, x, y, z, 0.12, new Color(LIME));
  }
  // the things above keep near the cell centres: towards the parapets and between the houses, parting walls, mats, shades and little domes (cheap shapes: the town is near its triangle budget)
  if (c.reg.cells.length >= 2) c.reg.cells.forEach((v, i) => {
    for (let q = 0, placed = 0; q < 4 && placed < 3; q++) {
      const out = turn + (q * Math.PI) / 2 + Math.PI / 4, x = c.grid.positions[v * 2]! + Math.cos(out) * 0.45, z = -c.grid.positions[v * 2 + 1]! + Math.sin(out) * 0.45;
      if (sdB(x, z) < 0.22 || spots.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < 0.1 + pr)) continue;
      spots.push([x, z, 0.18]);
      placed++;
      const k = id + i * 29 + q * 7, h = hash(k, 50), a = turn + (hash(k, 51) < 0.5 ? 0 : Math.PI / 2);
      if (h < 0.45) P.box(x, y + 0.075, z, 0.6, 0.17, 0.085, a, wall, m);
      else if (h < 0.75) { P.box(x, y + 0.008, z, 0.42, 0.012, 0.32, a, STRAW); P.box(x, y + 0.016, z, 0.3, 0.008, 0.2, a, RUGS[k % RUGS.length]!); }
      else if (h < 0.9 || lod === 2) shade(c, P, x, y, z, a, 0.46, 0.38, CLOTHS[k % CLOTHS.length]!);
      else dome(c, P, x, y, z, 0.16, white ? floor : new Color(LIME));
    }
  });
  // an oil lamp glows on some terraces
  if (hash(id, 40) < 0.4) { const s = spot(0.04, 41); if (s) { P.cyl(s[0], y, s[1], 0.012, 0.11, WOOD); P.ball(s[0], y + 0.13, s[1], 0.022, 0.028, 0.022, LAMP, { glow: 2 }); } }
}

export const shells: ShellKit = { inset: 0.06, blur: 7, paint, specular: 0x100c08, shininess: 8, roof: 0, bareCells: true };
