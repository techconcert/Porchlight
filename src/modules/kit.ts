import { FLOOR_HEIGHT, QUAD } from '../config';
import { hash } from '../grid/rng';

export type V3 = [number, number, number];
/** A normal that may carry border fade data f = [fs, ft, esx, esy] (see roofparts.fieldNormal); the renderer applies it with the real warp. */
export type NV = V3 & { f?: [number, number, number, number] };

export interface Template {
  /** 3 vertices per triangle, xyz each (cell units: X, Y in quads, Z in floors). */
  pos: Float32Array;
  /** One slot per triangle. */
  slot: Uint8Array;
  /** Baked shade per vertex: below 1 is ambient occlusion (warm darkening), above 1 a lighter tone. */
  shade: Float32Array;
  /**
   * Smooth normals, 3 per vertex, in the cell's metric frame (x, y metres along the canonical quad axes, z metres up); a zero vector means
   * "flat: use the triangle's face normal". The renderer maps them onto the real quad with the inverse transpose of the warp.
   */
  nrm?: Float32Array;
  /** 4 per vertex, parallel to `nrm`: border fade (fs, ft) and the unit s axis (esx, esy) of the roof corner; zeros = none. */
  fade?: Float32Array;
  /** Footprints of dormers and chimneys on the roofs of a building cell (metres, cell frame), for the overlap tests. */
  /** Posts of a stilt cell: centre (cell units, after the corner rounding) and base height (floors above the cell's floor line). */
  posts?: { x: number; y: number; z: number; top?: number }[];
  /** The TRIM of this template lines its openings (the alpine window reveals and frames): a twisted quad must not drop it (render/town/place.ts). */
  keepTrim?: boolean;
  /** Foam ribbons along the waterline of a causeway's embankment: per wall a polyline of stations, each with its inner (x, y) and outer (ox, oy) point (cell units); the sea draws a soft band between them. */
  foam?: { x: number; y: number; ox: number; oy: number }[][];
  marks?: { dormers: { x: number; y: number; r: number }[]; chimneys: { x: number; y: number; r: number }[] };
}

/** Triangle soup in cell units with a slot per triangle and a baked shade per vertex. */
export class Tris {
  pos: number[] = [];
  slot: number[] = [];
  shade: number[] = [];
  nrm: number[] = [];
  fad: number[] = [];
  hasN = false;

  /** Quad (any vertex order, planar) wound so its normal faces `dir`. */
  face(pts: V3[], slot: number, dir: V3, shades?: number[], nrms?: V3[], fades?: number[][]): void {
    const [a, b, c] = pts as [V3, V3, V3, V3];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    const flip = n[0]! * dir[0] + n[1]! * dir[1] + n[2]! * dir[2] < 0;
    const order = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
    for (const i of order) {
      const p = pts[i]!;
      this.pos.push(p[0], p[1], p[2]);
      this.shade.push(shades?.[i] ?? 1);
      const nv = nrms?.[i], fv = fades?.[i];
      if (nv) { this.nrm.push(nv[0], nv[1], nv[2]); this.fad.push(fv?.[0] ?? 0, fv?.[1] ?? 0, fv?.[2] ?? 0, fv?.[3] ?? 0); this.hasN = true; } else { this.nrm.push(0, 0, 0); this.fad.push(0, 0, 0, 0); }
    }
    this.slot.push(slot, slot);
  }

  tri(a: V3, b: V3, c: V3, slot: number, dir: V3, shades?: number[], nrms?: V3[]): void {
    this.face([a, b, c, c], slot, dir, shades && [...shades, shades[2]!], nrms && [...nrms, nrms[2]!]);
    this.pos.length -= 9; // drop the degenerate second triangle
    this.shade.length -= 3;
    this.nrm.length -= 9;
    this.fad.length -= 12;
    this.slot.length -= 1;
  }

  /** Axis-aligned box; skips the bottom (if on the floor) and the face looking along `skip`. */
  box(lo: V3, hi: V3, slot: number, skip?: V3): void {
    const [x0, y0, z0] = lo, [x1, y1, z1] = hi;
    const f = (pts: V3[], dir: V3) => {
      if (skip && dir[0] === skip[0] && dir[1] === skip[1] && dir[2] === skip[2]) return;
      this.face(pts, slot, dir);
    };
    f([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1]);
    if (z0 > 0) f([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1]);
    f([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0]);
    f([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0]);
    f([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0]);
    f([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0]);
  }

  done(): Template {
    return { pos: new Float32Array(this.pos), slot: new Uint8Array(this.slot), shade: new Float32Array(this.shade), nrm: this.hasN ? new Float32Array(this.nrm) : undefined, fade: this.hasN ? new Float32Array(this.fad) : undefined };
  }
}

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
/** Deterministic float in [0, 1) from two integers. */
export const rnd = (a: number, b: number) => hash(a, b) / 4294967296;

/**
 * Metric front end to `Tris`: parts are authored in metres (x, y across the cell, z up) so a stone or a
 * shingle has the same real size whatever the quad; positions are converted to cell units on emit.
 * Orientation is decided in metres, so winding stays right under the anisotropic cell scale.
 */
export class Kit {
  /** Tier 1 (mid distance): the same parts with fewer segments and flat tiles (see docs/engine-notes.md). */
  mid = false;
  /** Tier 2 (the far copy): prisms are square. */
  far = false;
  constructor(readonly T: Tris) {}

  private push(p: V3, shade: number, n?: NV): void {
    this.T.pos.push(p[0] / QUAD, p[1] / QUAD, p[2] / FLOOR_HEIGHT);
    this.T.shade.push(shade);
    if (n) { const f = n.f; this.T.nrm.push(n[0], n[1], n[2]); if (f) this.T.fad.push(f[0]!, f[1]!, f[2]!, f[3]!); else this.T.fad.push(0, 0, 0, 0); this.T.hasN = true; } else { this.T.nrm.push(0, 0, 0); this.T.fad.push(0, 0, 0, 0); }
  }

  /** Triangle facing `dir`. Returns false for degenerate input. */
  tri(a: V3, b: V3, c: V3, slot: number, dir: V3, sa = 1, sb = sa, sc = sa, nn?: readonly [NV, NV, NV]): boolean {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-12) return false;
    let na = nn?.[0], nb = nn?.[1], nc = nn?.[2];
    if (nx * dir[0] + ny * dir[1] + nz * dir[2] < 0) { [b, c] = [c, b]; [sb, sc] = [sc, sb]; [nb, nc] = [nc, nb]; }
    this.push(a, sa, na); this.push(b, sb, nb); this.push(c, sc, nc);
    this.T.slot.push(slot);
    return true;
  }

  quad(a: V3, b: V3, c: V3, d: V3, slot: number, dir: V3, sh: [number, number, number, number] = [1, 1, 1, 1], nn?: readonly [NV, NV, NV, NV]): void {
    this.tri(a, b, c, slot, dir, sh[0], sh[1], sh[2], nn && [nn[0], nn[1], nn[2]]);
    this.tri(a, c, d, slot, dir, sh[0], sh[2], sh[3], nn && [nn[0], nn[2], nn[3]]);
  }

  /** Triangle fan from `apex` over the closed ring (a pillow: a flat outline with a raised or lowered centre). */
  fan(ring: V3[], apex: V3, slot: number, dir: V3, shades: number[], apexShade: number): void {
    const n = ring.length;
    for (let i = 0; i < n; i++) this.tri(ring[i]!, ring[(i + 1) % n]!, apex, slot, dir, shades[i]!, shades[(i + 1) % n]!, apexShade);
  }

  /**
   * Bevelled beam from A to B lying on a surface whose outward normal is `out`: a front face plus two chamfered
   * sides (ends are left open: they butt into posts or sit inside other beams). `w` is the width across, `depth` the
   * protrusion. Soft edges: the front is narrower than the base by `cham` on each side; base vertices carry occlusion.
   */
  beam(A: V3, B: V3, out: V3, w: number, depth: number, slot: number, shade = 1, cham = 0.01): void {
    const d = norm(sub(B, A)), sd = norm(cross(d, out)), hw = w / 2, hf = Math.max(hw - cham, 0.002);
    const base = (p: V3, k: number): V3 => add(add(p, mul(sd, k * hw)), mul(out, -0.004)); // (sunk 4 mm: on a curved or warped surface the chord of the beam never lifts its side off the surface, so no light hairline shows along it)
    const front = (p: V3, k: number): V3 => add(add(p, mul(sd, k * hf)), mul(out, depth));
    const ao = shade * 0.7;
    this.quad(front(A, -1), front(A, 1), front(B, 1), front(B, -1), slot, out, [shade, shade, shade, shade]);
    this.quad(base(A, -1), front(A, -1), front(B, -1), base(B, -1), slot, add(mul(sd, -1), mul(out, 0.5)), [ao, shade * 0.9, shade * 0.9, ao]);
    this.quad(base(A, 1), front(A, 1), front(B, 1), base(B, 1), slot, add(sd, mul(out, 0.5)), [ao, shade * 0.9, shade * 0.9, ao]);
  }

  /** Upright octagonal prism (chamfered corners) standing from z0 to z1 at (cx, cy): corner posts and corner stones. */
  prism(cx: number, cy: number, hw: number, z0: number, z1: number, slot: number, cham: number, shade = 1): void {
    if (this.far) {
      const r: [number, number][] = [[hw, -hw * 0.7], [hw * 0.7, hw], [-hw, hw * 0.7], [-hw * 0.7, -hw]];
      for (let i = 0; i < 4; i++) { const [x0, y0] = r[i]!, [x1, y1] = r[(i + 1) % 4]!; this.quad([cx + x0, cy + y0, z0], [cx + x1, cy + y1, z0], [cx + x1, cy + y1, z1], [cx + x0, cy + y0, z1], slot, [x0 + x1, y0 + y1, 0], [shade * 0.7, shade * 0.7, shade, shade]); }
      const [a, b, d, e] = r.map(([x, y]): V3 => [cx + x, cy + y, z1]) as [V3, V3, V3, V3];
      this.quad(a, b, d, e, slot, [0, 0, 1], [shade, shade, shade, shade]);
      return;
    }
    const h = hw, c = hw - cham;
    const ring: [number, number][] = [[c, -h], [h, -c], [h, c], [c, h], [-c, h], [-h, c], [-h, -c], [-c, -h]];
    for (let i = 0; i < 8; i++) {
      const [x0, y0] = ring[i]!, [x1, y1] = ring[(i + 1) % 8]!;
      this.quad([cx + x0, cy + y0, z0], [cx + x1, cy + y1, z0], [cx + x1, cy + y1, z1], [cx + x0, cy + y0, z1], slot, [x0 + x1, y0 + y1, 0], [shade * 0.7, shade * 0.7, shade, shade]);
    }
    this.fan(ring.map(([x, y]): V3 => [cx + x, cy + y, z1]), [cx, cy, z1 + 0.004], slot, [0, 0, 1], new Array(8).fill(shade * 0.95), shade * 1.05);
  }

  /** Axis-aligned box in a local frame (origin, unit axes e, c; z up), faces outward; `skip` names faces to leave out: 'b' bottom, 't' top, 'f' front (-e), 'k' back (+e). */
  box(f: Frame, lo: V3, hi: V3, slot: number, shade = 1, skip = '', bottomShade = shade * 0.7): void {
    const [e0, c0, z0] = lo, [e1, c1, z1] = hi;
    const p = (e: number, c: number, z: number) => f.at(e, c, z);
    const d = (e: number, c: number, z: number) => f.dir(e, c, z);
    const s = (z: number) => (z === z0 ? bottomShade : shade);
    const q = (pts: V3[], dir: V3, zs: number[]) => this.quad(pts[0]!, pts[1]!, pts[2]!, pts[3]!, slot, dir, [s(zs[0]!), s(zs[1]!), s(zs[2]!), s(zs[3]!)]);
    if (!skip.includes('t')) q([p(e0, c0, z1), p(e1, c0, z1), p(e1, c1, z1), p(e0, c1, z1)], d(0, 0, 1), [z1, z1, z1, z1]);
    if (!skip.includes('b')) q([p(e0, c0, z0), p(e1, c0, z0), p(e1, c1, z0), p(e0, c1, z0)], d(0, 0, -1), [z0, z0, z0, z0]);
    if (!skip.includes('f')) q([p(e0, c0, z0), p(e0, c1, z0), p(e0, c1, z1), p(e0, c0, z1)], d(-1, 0, 0), [z0, z0, z1, z1]);
    if (!skip.includes('k')) q([p(e1, c0, z0), p(e1, c1, z0), p(e1, c1, z1), p(e1, c0, z1)], d(1, 0, 0), [z0, z0, z1, z1]);
    q([p(e0, c0, z0), p(e1, c0, z0), p(e1, c0, z1), p(e0, c0, z1)], d(0, -1, 0), [z0, z0, z1, z1]);
    q([p(e0, c1, z0), p(e1, c1, z0), p(e1, c1, z1), p(e0, c1, z1)], d(0, 1, 0), [z0, z0, z1, z1]);
  }
}

/** Local frame in metres: origin, axis e (unit, in the xy plane) and c (perpendicular), z up. */
export class Frame {
  constructor(readonly o: V3, readonly ex: number, readonly ey: number) {}
  at(e: number, c: number, z: number): V3 { return [this.o[0] + e * this.ex - c * this.ey, this.o[1] + e * this.ey + c * this.ex, this.o[2] + z]; }
  dir(e: number, c: number, z: number): V3 { return [e * this.ex - c * this.ey, e * this.ey + c * this.ex, z]; }
}

/**
 * Colour slots (one per triangle). WALL and ROOF take the owning vertex's colour (+ canonical corner 0..3);
 * the rest are fixed palette entries.
 */
export const SLOT = {
  WALL: 0, // + canonical corner (0..3): wall colour of that corner's vertex
  ROOF: 4, // + canonical corner (0..3)
  TRIM: 8, GLASS: 9, DOOR: 10, SHUTTER: 11, CHIMNEY: 12, ROAD: 13, SIDEWALK: 14, CURB: 15,
  /** Ground shade beside walls: vertex Z encodes occlusion (0.02 = none, 0.03 = full). */
  SKIRT: 16, LINE: 17,
  /** Window glass of a workplace (lights up and closes on its own schedule) and shop awning. */
  SHOPGLASS: 18, AWNING: 19,
  /** Garage door panel. */
  GARAGE: 20,
  /** Raised cream ribs on a garage door (kept when twisted quads drop other trim). */
  RIB: 21,
  /** Orange-tan timber (frames, beams, fascia, posts) and blue-grey stone (plinth, chimney). */
  TIMBER: 22, STONE: 23,
  /** Black iron: door straps, handles. */
  IRON: 24,
  /** Stone door step (dropped on strongly twisted quads, like the timber). */
  STEP: 25,
  /** River water (tinted and animated in the shader) and meadow top (colour from the ground field) inside cells that hold water. */
  WATER: 26, MEADOW: 27,
  /** Foliage (potted bushes on terraces). */
  LEAF: 28,
  /** Terrace rail (iron colour; kept on twisted quads, unlike the wall-mounted IRON details). */
  RAIL: 29,
  /** Flower blooms (flower boxes). */
  BLOOM: 30,
  /** Lantern glass (warm, glows after dusk like the windows). */
  LAMP: 31,
  /** Dark timber frame under a raised floor (stilts). */
  DARK: 32,
  /** Light weathered deck planks of a pier and the steps down to it. */
  PLANK: 33,
  /** Dry beach sand (the rim of a river mouth where its banks round into the beach). */
  SAND: 34,
  /** Stone palette tones 1 to 5 (tone 0 is SLOT.STONE): see STONE_SLOTS. */
  STONE1: 35, STONE2: 36, STONE3: 37, STONE4: 38, STONE5: 39,
  /** Dark mortar between wall stones (a real dark colour: baked shade can only darken a surface by a quarter, which is no joint). */
  MORTAR: 40,
  /** Building stone: + owner corner (41..44), the colour is the stone family of that corner's building (render/town.ts `stoneRgb`), so one building has one family. */
  STONEB: 41,
  /** River bank easing into the beach (#60): stone-to-sand mix of the dry bank (BANKMIX) and of its wet foot (BANKWET). The mix is carried in the vertex shade as 1 + f (f 0 stone, 1 sand), see `sandMix`; the same goes for MEADOW (green to sand). */
  BANKMIX: 45, BANKWET: 46,
  /** Shop awning stripes: + owner corner (47..50), the colour is the trade of the shop on that corner (render/town.ts `awningRgb`, R6 #70). */
  AWNINGB: 47,
  /** Snow cap on a roof (R10): drawn white in the snow colour by the season shader, hidden when no snow lies. */
  SNOWCAP: 51,
  /** Wildwood: stone or mud easing into moss; the mix is carried in the vertex shade as 1 + f (as MEADOW), a shade below 1 darkens as usual. */
  MOSSMIX: 52,
  /** Cloudrest: signal red canvas (the stripes of the dock balloons, tassels). */
  SIGNAL: 53,
} as const;
/** The sand mix f (0..1) a vertex of a MEADOW, BANKMIX or BANKWET triangle carries in its baked shade, and the shade that carries it. Linear, so subdividing and refining a template keep it right. */
export const sandMix = (shade: number): number => Math.min(1, Math.max(0, shade - 1));

/** Stone palette (docs/visual-guide.md, "Stone"): the slots of the tones, cool first; colours in the theme palette `stones`. */
export const STONE_SLOTS: readonly number[] = [SLOT.STONE, SLOT.STONE1, SLOT.STONE2, SLOT.STONE3, SLOT.STONE4, SLOT.STONE5];
/** Cumulative weights of STONE_SLOTS: base slate 32%, pale grey 18%, deep slate 14%, lilac grey 10%, warm buff 13%, ochre 13%. */
const STONE_CUM = [0.32, 0.5, 0.64, 0.74, 0.87, 1];
/** Stone family (0..5, an index into STONE_SLOTS and the palette) of a building from a uniform random number: mostly cool greys, some buff and ochre (weights as STONE_CUM, a little more cool). */
export const stoneFamily = (r: number): number => Math.max(0, STONE_FAMILY_CUM.findIndex((c) => r < c));
const STONE_FAMILY_CUM = [0.3, 0.52, 0.7, 0.82, 0.92, 1];
/** Palette slot of a stone from a uniform random number in [0, 1). */
export const stoneSlot = (r: number): number => STONE_SLOTS[STONE_CUM.findIndex((c) => r < c)] ?? SLOT.STONE;

/** Canonical cell corners (counter-clockwise), cell centre, and edge midpoints. */
export const P: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
export const C: [number, number] = [0.5, 0.5];
export const mid = (i: number): [number, number] => [(P[i]![0] + P[(i + 1) % 4]![0]) / 2, (P[i]![1] + P[(i + 1) % 4]![1]) / 2];
