// Red Dust habitats (R14 #213): every block is one clean metal shell (render/shells.ts). Walls in large ordered panels on a graphite foot, a bright rolled rim, a livery stripe, framed round ports and arched airlocks; on top a
// vaulted roof of rings and gores, a glazed greenhouse, an equipment deck or a control tower, with masts, dishes, solar wings, tanks, vents and lamps.
import { BoxGeometry, Color, CylinderGeometry, Matrix4, Quaternion, SphereGeometry, Vector3, type BufferGeometry } from 'three';
import { FLOOR_HEIGHT } from '../../config';
import { SMAT, type ShellCtx, type ShellKit, type SV, type Surf, type Tint } from '../../render/shells';
import { archOutline, band, deck, hash, moulding, onWall, pane, ringOf, roundOutline, skin, vaultOf, wallFrame, type Ring, type Row } from '../../render/shellparts';

const ALU = 0xc4cdd6, BRIGHT = 0xe9eef2, GRAPHITE = 0x4b5157, DARK = 0x2c3036, ORANGE = 0xe0702c, WHITE = 0xf1efe9, PANEL = 0x24386a, GLASSBLUE = 0x2d5c7e, LAMP = 0xffc27a, RED = 0xff5a3a, SOIL = 0x6a4838, LEAF = [0x4f9a58, 0x6fb25c, 0x2f7a58, 0x9ac060];

const UP = new Vector3(0, 1, 0), q = new Quaternion(), v1 = new Vector3(), v2 = new Vector3(), v3 = new Vector3();
const at = (x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, ry = 0) => new Matrix4().compose(v1.set(x, y, z), q.setFromAxisAngle(UP, ry), v2.set(sx, sy, sz));
/** Unit shapes by level of detail (a cylinder of radius and height one, a ball of radius one, a box of side one). */
const SEG = [16, 9, 6];
const cyls = new Map<string, BufferGeometry>();
const cylGeo = (top: number, seg: number, open: boolean) => { const k = `${top}|${seg}|${open}`; let g = cyls.get(k); if (!g) cyls.set(k, (g = new CylinderGeometry(top, 1, 1, seg, 1, open))); return g; };
const balls = [new SphereGeometry(1, 12, 8), new SphereGeometry(1, 8, 5), new SphereGeometry(1, 5, 3)];
const caps = [new SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), new SphereGeometry(1, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), new SphereGeometry(1, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2)];
const BOX = new BoxGeometry(1, 1, 1);

interface Parts {
  /** A column from y up, radius r0 at the foot and r1 at the head. */
  cyl: (x: number, y: number, z: number, r0: number, r1: number, h: number, col: Tint, o?: Surf, open?: boolean) => void;
  ball: (x: number, y: number, z: number, rx: number, ry: number, rz: number, col: Tint, o?: Surf) => void;
  /** A small leaf clump: a coarse ball. */
  tuft: (x: number, y: number, z: number, r: number, h: number, col: Tint) => void;
  cap: (x: number, y: number, z: number, r: number, h: number, col: Tint, o?: Surf) => void;
  box: (x: number, y: number, z: number, sx: number, sy: number, sz: number, ry: number, col: Tint, o?: Surf) => void;
  rod: (a: [number, number, number], b: [number, number, number], r: number, col: Tint) => void;
}
function parts(c: ShellCtx): Parts {
  const S = c.sink, lod = c.lod;
  const cyl: Parts['cyl'] = (x, y, z, r0, r1, h, col, o, open = false) => S.shape(cylGeo(+(r1 / r0).toFixed(3), r0 > 0.1 ? SEG[lod]! : lod ? 5 : 8, open), at(x, y + h / 2, z, r0, h, r0), col, o);
  return {
    cyl,
    ball: (x, y, z, rx, ry, rz, col, o) => S.shape(balls[lod]!, at(x, y, z, rx, ry, rz), col, o),
    tuft: (x, y, z, r, h, col) => S.shape(balls[lod === 0 ? 1 : 2]!, at(x, y, z, r, h, r), col),
    cap: (x, y, z, r, h, col, o) => S.shape(caps[lod]!, at(x, y, z, r, h, r), col, o),
    box: (x, y, z, sx, sy, sz, ry, col, o) => S.shape(BOX, at(x, y, z, sx, sy, sz, ry), col, o),
    rod: (a, b, r, col) => {
      v3.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const l = v3.length() || 1e-6;
      S.shape(cylGeo(1, lod ? 3 : 6, true), new Matrix4().compose(v1.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q.setFromUnitVectors(UP, v3.divideScalar(l)), v2.set(r, l, r)), col);
    },
  };
}

// ---- roof gear ----
/** A tall antenna mast with cross arms and a red lamp. */
function mast(P: Parts, x: number, y: number, z: number, h: number, lod: number): void {
  P.cyl(x, y - 0.03, z, 0.05, 0.035, 0.07, GRAPHITE);
  P.cyl(x, y, z, 0.022, 0.012, h, BRIGHT);
  if (lod < 2) for (const [f, w] of [[0.55, 0.1], [0.72, 0.075], [0.88, 0.05]] as const) P.rod([x - w, y + h * f, z], [x + w, y + h * f, z], 0.008, ALU);
  P.ball(x, y + h + 0.025, z, 0.035, 0.035, 0.035, RED, { glow: 1.6 });
}
/** A big dish on a yoke, tipped towards the sky. */
function dish(P: Parts, c: ShellCtx, x: number, y: number, z: number, r: number, a: number): void {
  P.cyl(x, y - 0.03, z, r * 0.3, r * 0.18, 0.08, GRAPHITE);
  P.cyl(x, y, z, 0.022, 0.018, r * 0.85, ALU);
  const tilt = new Matrix4().makeRotationY(a).multiply(new Matrix4().makeRotationZ(-0.75));
  const m = new Matrix4().makeTranslation(x, y + r * 0.95, z).multiply(tilt);
  const S = c.sink, seg = SEG[c.lod]!, rim = (t: number, rr: number, h: number, col: number) => { const p = new Vector3(Math.cos(t) * rr, h, Math.sin(t) * rr).applyMatrix4(m), n = new Vector3(-Math.cos(t) * 0.8, 1, -Math.sin(t) * 0.8).transformDirection(m); return S.v(p.x, p.y, p.z, n.x, n.y, n.z, col); };
  const inner = Array.from({ length: seg }, (_, i) => rim((i / seg) * Math.PI * 2, r * 0.55, r * 0.1, WHITE)), outer = Array.from({ length: seg }, (_, i) => rim((i / seg) * Math.PI * 2, r, r * 0.34, BRIGHT)), tip = rim(0, 0, 0, ALU);
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; S.tri(tip, inner[i]!, inner[j]!); S.quad(inner[i]!, outer[i]!, outer[j]!, inner[j]!); }
  const lip = Array.from({ length: seg }, (_, i) => rim((i / seg) * Math.PI * 2, r * 1.05, r * 0.3, ORANGE));
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; S.quad(outer[i]!, lip[i]!, lip[j]!, outer[j]!); }
  if (c.lod < 2) { const f = new Vector3(0, r * 0.75, 0).applyMatrix4(m); P.rod([x, y + r * 0.95, z], [f.x, f.y, f.z], 0.008, ALU); P.ball(f.x, f.y, f.z, 0.025, 0.025, 0.025, ORANGE); }
}
/** Two solar panels on a cross boom, tilted to the sun, along direction `a`. */
function wings(P: Parts, c: ShellCtx, x: number, y: number, z: number, a: number, w: number): void {
  const S = c.sink, ux = Math.cos(a), uz = Math.sin(a), vx = -uz, vz = ux, d = w * 0.52;
  P.cyl(x, y - 0.03, z, 0.02, 0.016, 0.17, ALU);
  P.rod([x - ux * (w + 0.06), y + 0.13, z - uz * (w + 0.06)], [x + ux * (w + 0.06), y + 0.13, z + uz * (w + 0.06)], 0.012, BRIGHT);
  for (const s of [-1, 1]) {
    const cx = x + ux * s * (w * 0.5 + 0.045), cz = z + uz * s * (w * 0.5 + 0.045);
    const pt = (i: number, j: number, lift: number, col: number, mat: number) => S.v(cx + ux * i * w * 0.5 + vx * j * d * 0.5, y + 0.14 + lift + j * d * 0.2, cz + uz * i * w * 0.5 + vz * j * d * 0.5, -vx * 0.37, 0.93, -vz * 0.37, col, { mat, gores: mat ? 3 : 0, phase: (i + 1) / 2, q: (j + 1) * 1.5 });
    S.quad(pt(-1, -1, 0, BRIGHT, 0), pt(1, -1, 0, BRIGHT, 0), pt(1, 1, 0, BRIGHT, 0), pt(-1, 1, 0, BRIGHT, 0));
    const k = 0.9;
    S.quad(pt(-k, -k, 0.008, PANEL, SMAT.solar), pt(k, -k, 0.008, PANEL, SMAT.solar), pt(k, k, 0.008, PANEL, SMAT.solar), pt(-k, k, 0.008, PANEL, SMAT.solar));
  }
}
/** A lying pressure tank on two saddles. */
function tank(P: Parts, x: number, y: number, z: number, a: number, len: number, r: number, col: number, lod: number): void {
  const ux = Math.cos(a), uz = Math.sin(a), h = y + r + 0.025;
  P.rod([x - ux * len, h, z - uz * len], [x + ux * len, h, z + uz * len], r, col);
  for (const s of [-1, 1]) { P.ball(x + ux * s * len, h, z + uz * s * len, r, r, r, col); P.box(x + ux * s * len * 0.6, y + 0.03, z + uz * s * len * 0.6, 0.05, 0.08, r * 1.8, -a, GRAPHITE); }
  if (lod < 2) P.rod([x, h - r * 0.2, z], [x, h + r * 1.05, z], 0.018, ORANGE);
}
/** A vent stack with a rain cap. */
function vent(P: Parts, x: number, y: number, z: number, h: number): void {
  P.cyl(x, y - 0.02, z, 0.045, 0.04, h, ALU);
  P.cyl(x, y + h - 0.02, z, 0.062, 0.062, 0.018, GRAPHITE);
  P.cap(x, y + h - 0.002, z, 0.062, 0.028, BRIGHT);
}

// ---- walls ----
/** A framed round port: a thick ring standing out of the wall, a domed pane that glows at night. */
function port(c: ShellCtx, p: Ring, y: number, frame: number): void {
  // (the wall between foot and rim swells out by up to 0.016, except at the far level)
  const f = wallFrame(p, y, c.lod === 2 ? 0.006 : 0.022), n = c.lod ? (c.lod === 2 ? 5 : 8) : 18, path = roundOutline(0.095, 0.078, 3, n);
  moulding(c, f, path, c.lod === 2 ? [[0.036, 0], [0, 0.028]] : c.lod ? [[0.038, 0], [0.026, 0.03], [0, 0.02]] : [[0.042, -0.004], [0.036, 0.026], [0.016, 0.036], [0.002, 0.028], [0, 0.01]], frame);
  const pale = new Color(0x8fd0e0), deep = new Color(GLASSBLUE), tmp = new Color();
  pane(c, f, path, c.lod === 2 ? 0.026 : 0.014, (yy) => tmp.copy(deep).lerp(pale, Math.max(0, yy / 0.078) * 0.6), 1.3, 0.012);
  if (c.lod === 0) for (const s of [-1, 1]) { const e = new Vector3(s * 0.118, 0, 0.022).applyMatrix4(f); parts(c).ball(e.x, e.y, e.z, 0.011, 0.011, 0.011, ALU); }
}
/** An arched airlock: a deep orange collar, a graphite door with a lit window, a step and two lamps. */
function airlock(c: ShellCtx, p: Ring, garage: boolean): void {
  const P = parts(c), f = wallFrame(p, c.ground), w = garage ? 0.165 : 0.105, spring = garage ? 0.16 : 0.24, n = c.lod ? (c.lod === 2 ? 3 : 6) : 12, path = archOutline(w, spring, n);
  moulding(c, f, path, c.lod === 2 ? [[0.07, 0], [0.05, 0.1], [0, 0.07]] : [[0.075, -0.01], [0.072, 0.085], [0.056, 0.112], [0.014, 0.112], [0, 0.095], [-0.004, 0.04]], ORANGE, false);
  if (c.lod < 2) moulding(c, f, path, [[0.098, -0.01], [0.092, 0.032], [0.072, 0.03]], BRIGHT, false);
  pane(c, f, path, 0.045, garage ? ALU : GRAPHITE);
  const port = roundOutline(garage ? w * 0.7 : 0.045, garage ? 0.03 : 0.045, garage ? 4 : 2, c.lod ? 8 : 14).map((e) => ({ ...e, y: e.y + spring + (garage ? 0.03 : 0.005) }));
  pane(c, f, port, 0.052, 0x9fd8e8, 1.5);
  if (c.lod < 2) {
    moulding(c, f, port, [[0.018, 0.045], [0.012, 0.062], [0, 0.058]], BRIGHT);
    if (garage) for (const y of [0.06, 0.12]) { const e = new Vector3(0, y, 0.05).applyMatrix4(f); P.box(e.x, e.y, e.z, w * 1.8, 0.014, 0.012, Math.atan2(p.nx, p.nz), GRAPHITE); }
    for (const s of [-1, 1]) { const e = new Vector3(s * (w + 0.13), spring + 0.02, 0.03).applyMatrix4(f); P.ball(e.x, e.y, e.z, 0.022, 0.028, 0.022, LAMP, { glow: 2 }); }
  }
  const s = new Vector3(0, 0.012, 0.09).applyMatrix4(f);
  P.box(s.x, s.y, s.z, w * 2.3, 0.028, 0.17, Math.atan2(p.nx, p.nz), GRAPHITE);
}

/** The wall of one outline: foot, panelled wall, livery stripe, deck rings, rim; ports and airlocks. */
function walls(c: ShellCtx, ring: Ring[], li: number, body: Color, stripe: number, frame: number): void {
  const L = c.loops[li]!, G = c.ground, T = c.deck, under = c.stilts ? 0.03 : 0.3, lod = c.lod, gores = Math.max(4, Math.round(L.len / 0.36));
  const panel = (p: Ring, y: number): Surf => ({ mat: SMAT.metal, gores, phase: p.s / L.len, q: (y - G - 0.09) / 0.23 + 0.001 });
  const sweep = (rows: Row[], col: Tint, metal = false) => band(c, ring, rows, col, metal ? (p, k) => panel(p, rows[k]![1]) : undefined);
  sweep(lod === 2 ? [[0.08, G - under], [0.06, G + 0.05], [0, G + 0.09]] : [[0.08, G - under], [0.076, G + 0.03], [0.052, G + 0.07], [0.006, G + 0.09]], GRAPHITE);
  sweep(lod === 2 ? [[0, G + 0.09], [0, T - 0.06]] : [[0, G + 0.09], [0.014, G + 0.16], [0.016, (G + T) / 2], [0.014, T - 0.16], [0, T - 0.07]], body, true);
  const sy = T - 0.19;
  sweep(lod === 2 ? [[0.03, sy + 0.006], [0.03, sy + 0.082]] : [[0.008, sy], [0.032, sy + 0.012], [0.032, sy + 0.076], [0.008, sy + 0.088]], stripe);
  for (let f = 1; f < c.reg.f; f++) { const y = G + f * FLOOR_HEIGHT; sweep(lod === 2 ? [[0.035, y - 0.025], [0.035, y + 0.025]] : [[0.008, y - 0.035], [0.04, y - 0.015], [0.04, y + 0.015], [0.008, y + 0.035]], BRIGHT); }
  sweep(lod === 2 ? [[0, T - 0.06], [0.05, T], [-0.03, T + 0.045]] : [[0, T - 0.07], [0.036, T - 0.052], [0.054, T - 0.014], [0.048, T + 0.024], [0.024, T + 0.048], [-0.03, T + 0.04]], BRIGHT);
  if (lod === 0) sweep([[0.07, G - 0.0], [0.084, G + 0.012], [0.07, G + 0.026]], ORANGE);
  // ports at even spacing, airlocks where the doors are
  const doors = c.doors.filter((d) => d.loop === li);
  for (const d of doors) airlock(c, onWall(ring, L, d.s, d.garage ? 0.27 : 0.21), d.garage);
  const cnt = Math.floor(L.len / 0.52), gap = L.len / Math.max(1, cnt);
  for (let k = 0; k < cnt; k++) {
    const s = (k + 0.5) * gap, p = L.at(s), a = L.at(s - 0.12), b = L.at(s + 0.12);
    if (a.nx * b.nx + a.nz * b.nz < 0.6) continue;
    for (let f = 0; f < c.reg.f; f++) {
      const y = G + f * FLOOR_HEIGHT + 0.3;
      if (f === 0 && doors.some((d) => { const e = Math.abs(d.s - s); return Math.min(e, L.len - e) < (d.garage ? 0.34 : 0.27); })) continue;
      if (c.open(p.x + p.nx * 0.3, p.z + p.nz * 0.3, y)) port(c, onWall(ring, L, s, 0.14), y, frame);
    }
    // a service box or a pipe riser between two ports, low on the wall
    const m = onWall(ring, L, k * gap, 0.07), h = hash(c.id * 31 + k, 11 + li);
    if (lod < 2 && h < 0.3 && !doors.some((d) => Math.abs(d.s - k * gap) < 0.28) && c.open(m.x + m.nx * 0.3, m.z + m.nz * 0.3, G + 0.2)) {
      const P = parts(c), ry = Math.atan2(m.nx, m.nz), x = m.x + m.nx * 0.035, z = m.z + m.nz * 0.035;
      if (h < 0.14) { P.box(x, G + 0.2, z, 0.13, 0.15, 0.06, ry, ALU); if (!lod) for (let i = 0; i < 3; i++) P.box(x + m.nx * 0.032, G + 0.16 + i * 0.035, z + m.nz * 0.032, 0.1, 0.012, 0.008, ry, DARK); }
      else { P.rod([x, G, z], [x, T - 0.05, z], 0.022, h < 0.22 ? ORANGE : BRIGHT); if (!lod) for (const y of [G + 0.18, T - 0.22]) P.ball(x, y, z, 0.03, 0.018, 0.03, GRAPHITE); }
    }
  }
}

/** Spots on a lattice (spacing `sp`, turned by `a`) over the roof, at least `clear` inside the outline: fills any plan evenly. */
function lattice(c: ShellCtx, sp: number, clear: number, a: number, at: (x: number, z: number, i: number) => void): void {
  const { mx, mz, sdB } = c.plan, ux = Math.cos(a), uz = Math.sin(a), n = Math.ceil((0.75 * Math.sqrt(c.reg.cells.length) + 0.6) / sp);
  let k = 0;
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x = mx + ux * i * sp - uz * j * sp, z = mz + uz * i * sp + ux * j * sp;
    if (sdB(x, z) >= clear) at(x, z, k++);
  }
}

type Kind = 'dome' | 'glass' | 'deck' | 'tower';
function kindOf(c: ShellCtx): Kind {
  const n = c.reg.cells.length, h = hash(c.id, 3);
  if (c.reg.f >= 2 && n <= 4 && h < 0.42) return 'tower';
  if (n >= 2 && h < 0.26) return 'glass';
  if (n >= 2 && h < 0.46) return 'deck';
  return n === 1 && h > 0.93 ? 'tower' : 'dome';
}

function paint(c: ShellCtx): void {
  const P = parts(c), S = c.sink, lod = c.lod, T = c.deck, { sdB, mx, mz } = c.plan, id = c.id;
  const body = new Color(...c.colour).lerp(new Color(0xffffff), 0.06), shell = body.clone().lerp(new Color(WHITE), 0.2);
  const livery = hash(id, 4), white = body.r + body.g + body.b > 1.5;
  const stripe = white || livery < 0.5 ? ORANGE : WHITE, frame = hash(id, 5) < 0.35 ? ORANGE : BRIGHT;
  const rings = c.loops.map((L) => ringOf(L, lod));
  rings.forEach((r, i) => walls(c, r, i, body, stripe, frame));
  const kind = kindOf(c), base = T + 0.03, room = sdB(mx, mz);
  // where things may stand on the roof: a spot clear of the rim and of each other
  const spots: [number, number, number][] = [];
  const spot = (r: number, salt: number, centre = false): [number, number] | null => {
    for (let t = 0; t < 24; t++) {
      const v = c.reg.cells[Math.floor(hash(id + t, salt) * c.reg.cells.length)]!, a = hash(id + t * 7, salt + 1) * 6.283, d = centre && t === 0 ? 0 : hash(id + t * 13, salt + 2) * 0.3;
      const x = centre && t === 0 ? mx : c.grid.positions[v * 2]! + Math.cos(a) * d, z = centre && t === 0 ? mz : -c.grid.positions[v * 2 + 1]! + Math.sin(a) * d;
      if (sdB(x, z) < r || spots.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < r + pr)) continue;
      spots.push([x, z, r]);
      return [x, z];
    }
    return null;
  };
  /** The vaulted roof: rings by the distance in from the rim, gores by the point of the outline each spot looks to. */
  const roof = (k: number, col: Color) => {
    const vault = vaultOf(c, k), gores = c.reg.cells.length > 2 ? 12 : 8;
    const orange = hash(id, 8) < 0.3, stripeC = new Color(orange ? ORANGE : col).lerp(col, orange ? 0 : 1);
    skin<SV>(c, 0, (p) => {
      const rim = p.d <= 1e-6, y = base + (rim ? 0 : vault.at(p.x, p.z)), n = vault.normal(p.x, p.z, rim);
      return S.v(p.x, y, p.z, n[0], n[1], n[2], col, { mat: SMAT.dome, gores, phase: Math.atan2(p.z - mz, p.x - mx) / (Math.PI * 2), q: 0.5 + 2.2 * vault.inward(p.x, p.z) });
    }, (a, b, d) => S.tri(a, b, d));
    // a livery ring round the crown plate
    if (orange && lod < 2 && room > 0.3) {
      const crown = Array.from({ length: SEG[lod]! }, (_, i): [number, number, number] => { const a = (i / SEG[lod]!) * 6.283, x = mx + Math.cos(a) * 0.17, z = mz + Math.sin(a) * 0.17; return [x, base + vault.at(x, z) + 0.008, z]; });
      crown.forEach((p, i) => P.rod(p, crown[(i + 1) % crown.length]!, 0.016, stripeC));
    }
    return vault;
  };
  if (kind === 'dome') {
    const vault = roof(c.reg.cells.length === 1 ? 0.55 + 0.2 * hash(id, 16) : 0.55, shell), h = hash(id, 6), y = base + vault.at(mx, mz);
    if (room > 0.16) {
      if (h < 0.3) { P.cyl(mx, y - 0.04, mz, 0.13, 0.12, 0.07, ALU); P.cap(mx, y + 0.028, mz, 0.11, 0.06, frame === ORANGE ? ORANGE : BRIGHT); }
      else if (h < 0.48) dish(P, c, mx, y - 0.02, mz, Math.min(0.26, room * 0.8), hash(id, 9) * 6.28);
      else if (h < 0.62) mast(P, mx, y - 0.01, mz, 0.6 + 0.3 * hash(id, 9), lod);
      else if (h < 0.76) { P.cyl(mx, y - 0.05, mz, 0.15, 0.13, 0.085, GRAPHITE); P.cap(mx, y + 0.03, mz, 0.12, 0.075, 0xa8e0ec, { glow: 0.8 }); }
      else if (h < 0.9) for (let i = 0; i < 3; i++) { const x = mx + (i - 1) * 0.11, z = mz + (i % 2) * 0.05; if (sdB(x, z) > 0.07) vent(P, x, base + vault.at(x, z), z, 0.1 + 0.05 * (i % 2)); }
      else wings(P, c, mx, y - 0.01, mz, hash(id, 9) * 6.28, 0.3);
    }
    // a second fitting down the flank of a long roof
    if (c.reg.cells.length >= 3 && lod < 2) { spots.push([mx, mz, 0.2]); const s = spot(0.14, 90); if (s) vent(P, s[0], base + vault.at(s[0], s[1]) - 0.01, s[1], 0.12); }
  } else if (kind === 'glass') {
    const y = base + 0.015;
    deck(c, y, 0x55604c);
    // a garden under glass, filled wall to wall: raised beds in rows, small trees, grow lamps on stalks
    const turn = hash(id, 30) * 3.14;
    lattice(c, lod === 2 ? 0.4 : lod ? 0.27 : 0.23, 0.11, turn, (x, z, i) => {
      const h = hash(id + i, 31), leaf = LEAF[i % 4]!;
      if (h < 0.62) {
        P.box(x, y + 0.025, z, 0.2, 0.05, 0.12, -turn, BRIGHT); P.box(x, y + 0.052, z, 0.18, 0.016, 0.1, -turn, SOIL);
        for (const s of lod === 2 ? [0] : [-0.055, 0.005, 0.062]) { const r = lod === 2 ? 0.085 : 0.044 + 0.012 * (i % 2); P.tuft(x + Math.cos(turn) * s, y + 0.085, z + Math.sin(turn) * s, r, r * 0.9, leaf); }
        if (lod === 0 && h < 0.2) for (const s of [-0.04, 0.05]) P.tuft(x + Math.cos(turn) * s, y + 0.125, z + Math.sin(turn) * s, 0.018, 0.018, ORANGE);
      } else if (h < 0.84) {
        P.cyl(x, y, z, 0.05, 0.062, 0.06, ORANGE); P.cyl(x, y + 0.04, z, 0.014, 0.01, 0.16, 0x8a6a4a);
        P.tuft(x, y + 0.24, z, 0.11, 0.1, leaf); P.tuft(x + 0.05, y + 0.18, z + 0.03, 0.07, 0.065, LEAF[(i + 1) % 4]!);
      } else {
        P.cyl(x, y, z, 0.012, 0.012, 0.22, GRAPHITE);
        P.box(x, y + 0.23, z, 0.18, 0.022, 0.05, -turn, 0xff9ae0, { glow: 1.6 });
      }
    });
    // the clear vault with its frame
    const vault = vaultOf(c, 0.66), ids: number[] = [], pos: number[] = [], nrm: number[] = [], rib: number[] = [];
    skin<number>(c, 0, (p) => { const rim = p.d <= 1e-6; pos.push(p.x, base + 0.012 + (rim ? 0 : vault.at(p.x, p.z)), p.z); nrm.push(...vault.normal(p.x, p.z, rim)); rib.push(1); return rib.length - 1; }, (a, b, d) => ids.push(a, b, d));
    c.glass(pos, nrm, rib, ids);
    if (room > 0.2) { const top = base + vault.at(mx, mz); P.cyl(mx, top - 0.01, mz, 0.09, 0.08, 0.04, BRIGHT); P.cap(mx, top + 0.028, mz, 0.075, 0.035, ORANGE); }
  } else if (kind === 'deck') {
    const y = base + 0.012;
    deck(c, y, 0xa4abb2);
    for (const r of rings) {
      band(c, r, [[-0.03, base], [-0.028, base + 0.05], [-0.05, base + 0.065], [-0.072, base + 0.045], [-0.075, base]], frame === ORANGE ? ORANGE : ALU);
      // a hand rail on posts round the deck
      if (lod < 2) band(c, r, [[-0.035, base + 0.15], [-0.047, base + 0.168], [-0.06, base + 0.15]], frame === ORANGE ? ORANGE : BRIGHT);
    }
    if (lod < 2) for (const L of c.loops) for (let s = 0; s < L.len - 0.1; s += 0.26) { const p = L.at(s); P.rod([p.x - p.nx * 0.047, base, p.z - p.nz * 0.047], [p.x - p.nx * 0.047, base + 0.16, p.z - p.nz * 0.047], 0.009, BRIGHT); }
    // the plant: two or three large things with clear deck between (a roof full of small fittings read as speckle from the play view)
    const h = hash(id, 23), a = spot(0.24, 60, true) ?? [mx, mz];
    if (hash(id, 21) < 0.5) dish(P, c, a[0], y, a[1], 0.26, hash(id, 22) * 6.28);
    else wings(P, c, a[0], y, a[1], hash(id, 24) < 0.5 ? 0 : 1.57, 0.32);
    const b = spot(0.2, 61);
    if (b) { if (h < 0.55) wings(P, c, b[0], y, b[1], hash(id, 24) < 0.5 ? 0 : 1.57, 0.28); else tank(P, b[0], y, b[1], hash(id, 22) * 3.14, 0.16, 0.1, h < 0.75 ? ORANGE : WHITE, lod); }
    const e = c.reg.cells.length > 2 ? spot(0.18, 62) : null;
    if (e) { if (h < 0.5) tank(P, e[0], y, e[1], hash(id, 25) * 3.14, 0.14, 0.09, WHITE, lod); else mast(P, e[0], y, e[1], 0.6, lod); }
  } else {
    // a low crown and a control tower standing on it
    const vault = roof(0.2, shell), R = Math.max(0.17, Math.min(0.26, room + 0.02)), y = base + vault.at(mx, mz) - 0.06, H = 0.34 + 0.34 * hash(id, 7);
    const seg = lod === 2 ? 8 : lod ? 12 : 20, circle: Ring[] = Array.from({ length: seg }, (_, i) => { const a = (i / seg) * 6.283; return { x: mx, z: mz, nx: Math.cos(a), nz: Math.sin(a), s: i / seg }; });
    const spin = (rows: Row[], col: Tint, o: Surf = {}, metal = false) => band(c, circle, rows, col, (p, k) => (metal ? { mat: SMAT.metal, gores: 8, phase: p.s, q: (rows[k]![1] - y) / 0.2 } : o));
    spin([[R * 0.72, y], [R * 0.6, y + 0.1], [R * 0.58, y + H - 0.06], [R * 0.66, y + H]], body, {}, true);
    spin([[R * 0.62, y + 0.14], [R * 0.66, y + 0.155], [R * 0.66, y + 0.2], [R * 0.62, y + 0.215]], stripe);
    spin([[R * 0.66, y + H], [R * 1.06, y + H + 0.05], [R * 1.1, y + H + 0.08]], BRIGHT);
    spin([[R * 1.04, y + H + 0.08], [R * 1.14, y + H + 0.24]], 0x6fc0dc, { glow: 1.5 });
    spin([[R * 1.14, y + H + 0.24], [R * 1.24, y + H + 0.255], [R * 1.22, y + H + 0.29], [R * 0.9, y + H + 0.34], [0, y + H + 0.37]], BRIGHT);
    if (lod < 2) for (let i = 0; i < 8; i++) { const p = circle[Math.round((i * seg) / 8) % seg]!; P.rod([mx + p.nx * R * 1.05, y + H + 0.08, mz + p.nz * R * 1.05], [mx + p.nx * R * 1.15, y + H + 0.24, mz + p.nz * R * 1.15], 0.012, BRIGHT); }
    P.cap(mx, y + H + 0.355, mz, R * 0.55, 0.075, hash(id, 12) < 0.5 ? ORANGE : ALU);
    const h = hash(id, 13);
    if (h < 0.55) mast(P, mx, y + H + 0.42, mz, 0.32 + 0.3 * hash(id, 14), lod);
    else if (h < 0.8) dish(P, c, mx, y + H + 0.4, mz, 0.17, hash(id, 14) * 6.28);
    else wings(P, c, mx, y + H + 0.41, mz, hash(id, 14) * 6.28, 0.3);
    spots.push([mx, mz, R]);
    for (let i = 0; i < 3 && lod < 2; i++) { const s = spot(0.12, 50 + i); if (s) vent(P, s[0], base + vault.at(s[0], s[1]) - 0.01, s[1], 0.1); }
  }
}

export const shells: ShellKit = { inset: 0.075, blur: 20, paint, specular: 0x8a939c, shininess: 55, roof: (c) => ({ dome: 0.05, glass: 0, deck: 0, tower: 0 })[kindOf(c)], bareCells: true, glass: { glass: 0xbfe6ea, steel: 0xeef2f4 } };
