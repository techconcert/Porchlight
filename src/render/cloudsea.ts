// The cloud-sea surround (Cloudrest, R12 #164): the island floats. There is no water, beach or seabed: where the land's shore field reaches the waterline the ground ends in a rocky cliff that
// falls into a sea of clouds; hanging rock spurs and roots grow from the cliff, a few small floating islets with their own rocky undersides hang beyond, and a distant airship drifts by.
// One polar rock mesh (a heightfield of the shore field, vertex colours, rock fading into mist below the cloud top), one cloud layer (a fog-aware noise shader, tinted by the sky key's `water` colour),
// instanced puffs rising from it, and one merged mesh of spurs, roots and islets: five draw calls, no per-frame geometry work.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, ShaderMaterial, ShapeUtils, UniformsLib, UniformsUtils, Vector2, Vector3, type Scene } from 'three';
import { locateQuad, locateVertex, type Grid } from '../grid/grid';
import { meadowColor } from './meadow';
import { withSurface } from './surface';
import { withPools } from './pools';
import { withSeason } from './season';
import { withWet } from './wet';
import { WATERLINE } from '../grid/seabed';
import { mouthChannel } from './mouth';
import { theme } from '../theme';
import { Builder, blob, inFrame } from '../theme/geo';
import type { Surround } from './surround';

const hash2 = (x: number, y: number): number => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const vnoise = (x: number, y: number): number => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  return (hash2(ix, iy) * (1 - ux) + hash2(ix + 1, iy) * ux) * (1 - uy) + (hash2(ix, iy + 1) * (1 - ux) + hash2(ix + 1, iy + 1) * ux) * uy;
};
const sst = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerpC = (a: number[], b: number[], t: number): number[] => [a[0]! + (b[0]! - a[0]!) * t, a[1]! + (b[1]! - a[1]!) * t, a[2]! + (b[2]! - a[2]!) * t];
const rgb = (hex: number): number[] => { const c = new Color(hex); return [c.r, c.g, c.b]; };

/** Height of the cloud tops under the islands (world units; the usual ground is 0). */
export const CLOUD_Y = -10;
const ROCK = [rgb(0xa08c7a), rgb(0xbfa688), rgb(0x8d7b70), rgb(0xcdb394)], ROCK_DARK = rgb(0x55474a), MOSS = rgb(0x6e8b4e), MOSS_D = rgb(0x587640), CREAM = new Color(0xf3eee8), MOON = new Color(0x55679c), ROOT = rgb(0x6a4a30), GRASS = rgb(0x7da35a);

/** One closed outline of an island (or of a hole in it): points on the cloud line in world (x, z), outward normals, the height the island stands at (`y` on average, `ys` under each point: two islands of different heights may share one outline), and how far inward the rock may step there. */
export interface Outline { pts: [number, number][]; nrm: [number, number][]; y: number; ys: number[]; room: number[]; area: number }

const CELL = 0.45;
/** Marching squares over the shore field: the outlines of every island, and (into `top`) the ground triangles of the band just inside them. */
function survey(grid: Grid, top?: number[]): Outline[] {
  const bnd = grid.seabed.bounds, x0 = bnd.x0 - 2, y0 = bnd.y0 - 2, W = Math.ceil((bnd.x1 - x0 + 2) / CELL) + 1, H = Math.ceil((bnd.y1 - y0 + 2) / CELL) + 1;
  const dist = (x: number, y: number) => grid.seabed.dist(Math.min(bnd.x1, Math.max(bnd.x0, x)), Math.min(bnd.y1, Math.max(bnd.y0, y))) - WATERLINE;
  const F = new Float32Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) F[j * W + i] = i === 0 || j === 0 || i === W - 1 || j === H - 1 ? 1 : dist(x0 + i * CELL, y0 + j * CELL) || 1e-5;
  // the height of the island a point belongs to: that of the nearest land corner of its quad (an open-sea vertex between two islands carries only one of their heights)
  const liftAt = (x: number, y: number) => {
    const q = locateQuad(grid, x, y), P = grid.positions;
    let v = -1, bd = Infinity;
    if (q >= 0) for (let k = 0; k < 4; k++) { const u = grid.quads[q * 4 + k]!, d = Math.hypot(P[u * 2]! - x, P[u * 2 + 1]! - y); if (grid.terrain[u] === 0 && d < bd) { bd = d; v = u; } }
    if (v < 0) v = locateVertex(grid, x, y);
    return v < 0 ? 0 : grid.lift?.[v] ?? 0;
  };
  const coastal = (x: number, y: number) => { const q = locateQuad(grid, x, y); return q < 0 || [0, 1, 2, 3].some((k) => grid.terrain[grid.quads[q * 4 + k]!] !== 0); };
  const pts = new Map<number, [number, number]>(), next = new Map<number, number>();
  // a crossing on a lattice edge, keyed by the edge (even: the edge to the right of (i, j), odd: the edge above it)
  const cross = (i: number, j: number, up: number): number => {
    const k = (j * W + i) * 2 + up;
    if (!pts.has(k)) { const a = F[j * W + i]!, b = F[up ? (j + 1) * W + i : j * W + i + 1]!, t = a / (a - b); pts.set(k, [x0 + (i + (up ? 0 : t)) * CELL, y0 + (j + (up ? t : 0)) * CELL]); }
    return k;
  };
  for (let j = 0; j + 1 < H; j++) for (let i = 0; i + 1 < W; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]] as const, f = c.map(([u, v]) => F[v * W + u]!);
    if (f.every((v) => v > 0)) continue;
    const edge = [() => cross(i, j, 0), () => cross(i + 1, j, 1), () => cross(i, j + 1, 0), () => cross(i, j, 1)];
    // walk the cell's rim: inside corners and crossings, in order (counter-clockwise in grid space)
    const poly: [number, number][] = [], enter: number[] = [], leave: number[] = [];
    for (let k = 0; k < 4; k++) {
      const inA = f[k]! <= 0, inB = f[(k + 1) % 4]! <= 0;
      if (inA) poly.push([x0 + c[k]![0] * CELL, y0 + c[k]![1] * CELL]);
      if (inA !== inB) { const key = edge[k]!(); poly.push(pts.get(key)!); (inA ? leave : enter).push(key); }
    }
    for (let n = 0; n < leave.length; n++) {
      // the outline runs from where the rim leaves the land to where it comes back (land on its left)
      const from = leave[n]!, to = enter.length === 1 ? enter[0]! : enter[(f[0]! <= 0 ? n : (n + 1)) % enter.length]!;
      next.set(from, to);
    }
    // (only where the plinth is cut out, round the edges: under an all-land quad this ground would cover a stream)
    if (top && poly.length > 2 && c.some(([u, v]) => coastal(x0 + u * CELL, y0 + v * CELL))) {
      const y = liftAt(x0 + (i + 0.5) * CELL, y0 + (j + 0.5) * CELL);
      for (let k = 1; k + 1 < poly.length; k++) for (const p of [poly[0]!, poly[k]!, poly[k + 1]!]) top.push(p[0], y - 0.02, -p[1]);
    }
  }
  const out: Outline[] = [], seen = new Set<number>();
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const loop: [number, number][] = [];
    for (let k: number | undefined = start; k !== undefined && !seen.has(k); k = next.get(k)) { seen.add(k); loop.push(pts.get(k)!); }
    if (loop.length < 8) continue;
    // even spacing and a light smoothing, then world space
    let q = loop.map((p, i) => { const a = loop[(i + loop.length - 1) % loop.length]!, b = loop[(i + 1) % loop.length]!; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4] as [number, number]; });
    const res: [number, number][] = [];
    for (let i = 0; i < q.length; i++) { const p = q[i]!; if (!res.length || Math.hypot(p[0] - res[res.length - 1]![0], p[1] - res[res.length - 1]![1]) > 0.36) res.push(p); }
    q = res;
    let area = 0;
    const at: number[] = [];
    const nrm: [number, number][] = [], room: number[] = [];
    q.forEach((p, i) => {
      const a = q[(i + q.length - 1) % q.length]!, b = q[(i + 1) % q.length]!;
      area += (p[0] * b[1] - b[0] * p[1]) / 2;
      const gx = dist(p[0] + 0.4, p[1]) - dist(p[0] - 0.4, p[1]), gy = dist(p[0], p[1] + 0.4) - dist(p[0], p[1] - 0.4), l = Math.hypot(gx, gy) || 1;
      const nx = gx / l, ny = gy / l;
      let r = 0.2, deep = 0;
      for (; r < 14; r += 0.3) { const d = dist(p[0] - nx * r, p[1] - ny * r); if (d > deep - 0.05) break; deep = d; }
      room.push(r);
      nrm.push([nx, -ny]);
      at.push(liftAt(p[0] - nx * 0.8, p[1] - ny * 0.8));
      void a;
    });
    const smoothRoom = room.map((_, i) => { let m = 0; for (let k = -4; k <= 4; k++) m += room[(i + k + room.length) % room.length]!; return Math.min(room[i]! + 0.3, m / 9); });
    const ys = at.map((_, i) => { let m = 0; for (let k = -2; k <= 2; k++) m += at[(i + k + at.length) % at.length]!; return m / 5; }); // (eased where one height meets another)
    out.push({ pts: q.map((p) => [p[0], -p[1]] as [number, number]), nrm, y: at.reduce((a, b) => a + b, 0) / q.length, ys, room: smoothRoom, area });
  }
  return out.sort((a, b) => b.area - a.area);
}

/** The bowl under an island: [depth as a share of the island's depth, step inward as a share of the room there]. Smooth and convex; the rock lobes hung on it give the relief. */
const PROFILE: [number, number][] = [[0, 0], [0.04, 0.01], [0.09, 0.05], [0.16, 0.09], [0.25, 0.14], [0.36, 0.23], [0.48, 0.36], [0.6, 0.52], [0.72, 0.68], [0.84, 0.82], [0.93, 0.91], [1, 0.97]];
/** A rounded rock mass hanging from (x, y, z): full at the shoulders, narrowing to a blunt point `len` below. */
export interface Lobe { x: number; y: number; z: number; r: number; len: number }

/** Where the lobes of an island hang: a ring under the rim, a few lower and deeper in, and one big one under its widest part. Each stays inside the outline by its own radius. */
function lobesOf(o: Outline, li: number): Lobe[] {
  if (o.area < 0) return [];
  const n = o.pts.length, D = depthOf(o), out: Lobe[] = [];
  const hang = (i: number, inward: number, u: number, r: number, len: number) => {
    const [x, z] = o.pts[i]!, [nx, nz] = o.nrm[i]!, rr = Math.min(r, o.room[i]! * 0.55), d = Math.min(o.room[i]!, Math.max(inward, rr * 1.05));
    if (rr > 0.25) out.push({ x: x - nx * d, y: o.ys[i]! - D * u, z: z - nz * d, r: rr, len });
  };
  let widest = 0;
  o.room.forEach((r, i) => { if (r > o.room[widest]!) widest = i; });
  for (let i = 0, k = 0; i < n; k++) {
    const h = hash2(li * 13 + k, 3), r = Math.min(2.4, 0.55 + 0.17 * D) * (0.7 + 0.6 * h);
    hang(i, r * 1.1, 0.1 + 0.08 * hash2(k, li), r, D * (0.35 + 0.4 * hash2(li, k)));
    if (k % 2 === 0) hang(Math.floor(i + n / 17) % n, o.room[i]! * 0.55, 0.38 + 0.12 * h, r * 1.1, D * (0.45 + 0.35 * h));
    i += Math.max(3, Math.round((r * 1.5) / 0.4));
  }
  hang(widest, o.room[widest]!, 0.4, Math.min(3.6, o.room[widest]! * 0.55), D * 1.1);
  return out;
}

/** Closed tube through `rows` rings of `cols` points, the last ring closed to a point, appended to the indexed rock mesh. */
function lathe(pos: number[], colr: number[], idx: number[], rows: number, cols: number, at: (m: number, k: number) => [number, number, number], tint: (m: number, k: number, y: number) => number[], flip = false): void {
  const base = pos.length / 3;
  for (let m = 0; m < rows; m++) for (let k = 0; k < cols; k++) { const p = at(m, k), c = tint(m, k, p[1]); pos.push(...p); colr.push(c[0]!, c[1]!, c[2]!); }
  for (let m = 0; m + 1 < rows; m++) for (let k = 0; k < cols; k++) { const a = base + m * cols + k, b = base + m * cols + ((k + 1) % cols), c = a + cols, d = b + cols; if (flip) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
}

/** One rock lobe: warm stone, sunlit above and darker underneath, a moss cap on the ones near the rim. */
function lobe(pos: number[], colr: number[], idx: number[], l: Lobe, seed: number, mossy: boolean): void {
  const rows = 9, cols = l.r > 1.2 ? 12 : 9, base = ROCK[seed % ROCK.length]!;
  lathe(pos, colr, idx, rows, cols, (m, k) => {
    const t = m / (rows - 1), a = (k / cols) * Math.PI * 2 + seed, lump = 0.84 + 0.34 * vnoise(Math.cos(a) * 1.7 + seed, Math.sin(a) * 1.7 + t * 3.3);
    const rad = m === 0 || m === rows - 1 ? 0.02 : l.r * Math.pow(1 - Math.pow(t, 1.7), 0.75) * Math.min(1, 0.72 + t * 1.6) * lump;
    return [l.x + Math.cos(a) * rad, l.y + (m === 0 ? l.r * 0.35 : -l.len * t), l.z + Math.sin(a) * rad];
  }, (m) => {
    const t = m / (rows - 1), c = lerpC(base, ROCK_DARK, 0.5 * sst(0.3, 1, t) + 0.14 * sst(0.15, 0, t));
    return mossy && t < 0.2 ? lerpC(c, MOSS, 0.75) : c;
  });
}

/**
 * The rock under every island: the outline lofted down into a smooth bowl and a blunt point, hung with rounded lobes, under a soft overhanging lip of turf.
 * (The strata lines are drawn by the rock material, which also fades everything into the cloud colour near the clouds.)
 */
function rockGeometry(outlines: Outline[], posts: Lobe[] = []): BufferGeometry {
  const pos: number[] = [], colr: number[] = [], idx: number[] = [];
  const grass = rgb(theme().palette.ground.grass);
  outlines.forEach((o, li) => {
    const n = o.pts.length, D = depthOf(o), base = pos.length / 3;
    // (an outline may run either way round: the faces must look out)
    const flip = o.pts.reduce((sum, [x, z], i) => { const [bx, bz] = o.pts[(i + 1) % n]!, [nx, nz] = o.nrm[i]!; return sum + nx * (bz - z) - nz * (bx - x); }, 0) < 0;
    lathe(pos, colr, idx, PROFILE.length, n, (m, i) => {
      const [u, inset] = PROFILE[m]!, [x, z] = o.pts[i]!, [nx, nz] = o.nrm[i]!, big = vnoise(x * 0.3 + li, z * 0.3);
      const step = o.room[i]! * Math.min(0.97, inset * (0.85 + 0.3 * big)) - sst(0.05, 0.2, u) * (vnoise(x * 0.6, z * 0.6 + u * 3) - 0.4) * 0.6 * (1 - u);
      return [x - nx * step, o.ys[i]! - 0.03 - D * u * (0.8 + 0.4 * big), z - nz * step];
    }, (m, i, y) => {
      const u = PROFILE[m]![0], [x, z] = o.pts[i]!;
      return lerpC(ROCK[Math.floor(vnoise(x * 0.3 + y * 0.7, z * 0.3) * 3.99)]!, ROCK_DARK, 0.35 * sst(0.4, 1, u) + 0.4 * sst(0.14, 0.03, u));
    }, flip);
    lobesOf(o, li).forEach((l, k) => lobe(pos, colr, idx, l, li * 7 + k, l.y > o.y - D * 0.2));
    // the turf lip: a soft roll that hangs a little over the rock, its under edge dipping here and there
    const LIP: [number, number, number][] = [[-0.12, -0.025, 0], [0.06, -0.02, 0], [0.18, -0.06, 0.15], [0.23, -0.14, 0.5], [0.2, -0.23, 1], [0.1, -0.28, 0.9], [-0.04, -0.27, 0.4]];
    lathe(pos, colr, idx, LIP.length, n, (m, i) => {
      const [out, dy, wave] = LIP[m]!, [x, z] = o.pts[i]!, [nx, nz] = o.nrm[i]!, dip = wave * 0.32 * sst(0.35, 0.8, vnoise(x * 1.1, z * 1.1));
      return [x + nx * out, o.ys[i]! + dy - dip, z + nz * out];
    }, (m) => (m < 3 ? lerpC(grass, GRASS, 0.3) : lerpC(GRASS, MOSS_D, Math.min(1, (m - 2) / 3))), flip);
    if (o.area < 0) return;
    // the root: a fan to a point under the middle where the whole rim can see it; else (a bent or joined island) the fan would hang outside, so the rim itself is closed
    const [cx, cz] = middle(o), last = base + (PROFILE.length - 1) * n;
    const ring = Array.from({ length: n }, (_, i) => new Vector2(pos[(last + i) * 3]!, pos[(last + i) * 3 + 2]!));
    const side = ring.map((p, i) => { const q = ring[(i + 1) % n]!; return (p.x - cx) * (q.y - cz) - (p.y - cz) * (q.x - cx); });
    if (side.every((v) => v > -0.05) || side.every((v) => v < 0.05)) {
      const tip = pos.length / 3;
      pos.push(cx, o.y - D * 1.4, cz); colr.push(...ROCK_DARK);
      for (let i = 0; i < n; i++) idx.push(last + i, last + ((i + 1) % n), tip);
      if (flip) for (let t = idx.length - n * 3; t < idx.length; t += 3) [idx[t], idx[t + 1]] = [idx[t + 1]!, idx[t]!];
    } else for (const [a, b, c] of ShapeUtils.triangulateShape(ring, [])) idx.push(last + a!, last + b!, last + c!);
  });
  posts.forEach((p, k) => lobe(pos, colr, idx, p, 300 + k, true));
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colr, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

const depthOf = (o: Outline): number => (o.area < 0 ? 2.4 : Math.min(8.2, 2.2 + 0.36 * Math.sqrt(o.area)));
const middle = (o: Outline): [number, number] => o.pts.reduce((m, p) => [m[0] + p[0] / o.pts.length, m[1] + p[1] / o.pts.length] as [number, number], [0, 0] as [number, number]);

/** Vines trailing from the turf lip, with a few leaves, and now and then a bare root under the rock. */
function hangings(b: Builder, o: Outline, li: number): void {
  if (o.area < 0) return;
  for (let i = 0; i < o.pts.length; i += 3) {
    const k = hash2(li * 31 + i, 5), [x, z] = o.pts[i]!, [nx, nz] = o.nrm[i]!;
    if (k < 0.3) vine(b, x + nx * 0.22, o.ys[i]! - 0.2, z + nz * 0.22, 0.45 + 1.1 * hash2(i, li), i + li * 7);
    else if (k > 0.93) root(b, x, o.ys[i]! - 0.5, z, 1 + 2 * hash2(li, i), i * 3 + li, [nx * 0.4, nz * 0.4]);
  }
}
function vine(b: Builder, x: number, y: number, z: number, len: number, seed: number): void {
  const M = 5, P: [number, number, number][][] = [], at = (t: number): [number, number, number] => [x + Math.sin(t * 4 + seed) * 0.09 * t, y - len * t, z + Math.cos(t * 3 + seed) * 0.09 * t];
  for (let m = 0; m <= M; m++) {
    const c = at(m / M), rad = 0.028 * (1 - 0.6 * (m / M));
    P.push([0, 1, 2, 3].map((k) => [c[0] + Math.cos((k / 3) * Math.PI * 2) * rad, c[1], c[2] + Math.sin((k / 3) * Math.PI * 2) * rad]));
  }
  b.add(P, () => MOSS_D as [number, number, number], { inside: [x, y - len * 0.5, z] });
  for (let j = 0; j < Math.ceil(len * 4); j++) {
    const c = at((j + 0.6) / Math.ceil(len * 4)), side = j % 2 ? 0.05 : -0.05;
    blob(b, [c[0] + side, c[1], c[2] + side * 0.6], [0.07, 0.045, 0.07], () => (j % 3 ? MOSS : GRASS) as [number, number, number], { rows: 2, cols: 5 });
  }
}

/** A small island far off: the same rock as the near ones under a round top, with a few pines on it. */
function islet(b: Builder, x: number, y: number, z: number, r: number, seed: number): Outline {
  const N = 40, pts: [number, number][] = [], nrm: [number, number][] = [];
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2, rr = r * (0.8 + 0.4 * vnoise(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6));
    pts.push([x + Math.cos(a) * rr, z + Math.sin(a) * rr]);
    nrm.push([Math.cos(a), Math.sin(a)]);
  }
  const grass = rgb(theme().palette.ground.grass) as [number, number, number];
  b.add([pts.map(() => [x, y + 0.2, z] as [number, number, number]), pts.map((p) => [p[0], y - 0.02, p[1]] as [number, number, number])], () => grass, { wrapJ: true, inside: [x, y - 3, z] });
  for (let k = 0; k < 2 + r; k++) {
    const a = hash2(seed, k) * 6.283, d = r * 0.65 * Math.sqrt(hash2(k, seed)), h = 0.35 + 0.4 * hash2(k, seed + 3);
    blob(b, [x + Math.cos(a) * d, y + h * 0.8, z + Math.sin(a) * d], [h * 0.8, h, h * 0.8], (_i, _j, p) => lerpC(MOSS_D, MOSS, sst(y + h * 0.5, y + h * 1.7, p[1])) as [number, number, number], { rows: 5, cols: 8 });
  }
  return { pts, nrm, y, ys: pts.map(() => y), room: pts.map(() => r * 0.85), area: Math.PI * r * r };
}

/** The ground just inside each outline (the plinth is cut out under the coast cells), in the meadow's own colours. */
function topGeometry(tris: number[]): BufferGeometry {
  const geo = new BufferGeometry(), col = new Float32Array(tris.length), nor = new Float32Array(tris.length), c = new Color();
  for (let i = 0; i < tris.length; i += 3) { meadowColor(tris[i]!, tris[i + 2]!, c).toArray(col, i); nor[i + 1] = 1; }
  // (every triangle faces up)
  for (let i = 0; i < tris.length; i += 9) {
    const ax = tris[i + 3]! - tris[i]!, az = tris[i + 5]! - tris[i + 2]!, bx = tris[i + 6]! - tris[i]!, bz = tris[i + 8]! - tris[i + 2]!;
    if (az * bx - ax * bz < 0) for (let k = 0; k < 3; k++) { const t = tris[i + 3 + k]!; tris[i + 3 + k] = tris[i + 6 + k]!; tris[i + 6 + k] = t; }
  }
  geo.setAttribute('position', new Float32BufferAttribute(tris, 3));
  geo.setAttribute('normal', new BufferAttribute(nor, 3));
  geo.setAttribute('color', new BufferAttribute(col, 3));
  return geo;
}

/** A hanging root: a thin tapering curve that droops from (x, y, z) and sways outward, 4-sided. */
function root(b: Builder, x: number, y: number, z: number, len: number, seed: number, outward: [number, number]): void {
  const M = 8, P: [number, number, number][][] = [];
  for (let m = 0; m <= M; m++) {
    const t = m / M, rad = 0.1 * (1 - 0.85 * t), cx = x + outward[0] * 0.5 * t + Math.sin(t * 5 + seed) * 0.3 * t, cy = y - len * t * (1 - 0.1 * Math.sin(t * 6 + seed)), cz = z + outward[1] * 0.5 * t + Math.cos(t * 4 + seed) * 0.3 * t;
    const ring: [number, number, number][] = [];
    for (let k = 0; k <= 4; k++) { const a = (k % 4) / 4 * Math.PI * 2; ring.push([cx + Math.cos(a) * rad, cy, cz + Math.sin(a) * rad]); }
    P.push(ring);
  }
  b.add(P, (i) => lerpC(ROOT, rgb(0x8a6a44), 0.2 + 0.5 * (i / M)) as [number, number, number], { inside: [x, y - len * 0.5, z] });
}
const CLOUD_VS = `
#include <common>
#include <fog_pars_vertex>
varying vec2 vXZ;
void main() {
  vXZ = (modelMatrix * vec4(position, 1.0)).xz;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const CLOUD_FS = `
#include <common>
#include <fog_pars_fragment>
uniform vec3 uTint; uniform float uTime, uHole;
varying vec2 vXZ;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
// Rounded heaps: the height of jittered domes in two sizes; a size fades to its mean as it nears a pixel (fW: the pixel footprint in noise units), so the far sea does not alias (R13 #196)
float fW;
float domes(vec2 p) { vec2 i = floor(p), f = fract(p); float h = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(float(x), float(y)); vec2 d = c + vec2(h2(i + c), h2(i + c + 41.0)) * 0.8 + 0.1 - f; float v = max(0.0, 1.0 - dot(d, d) * 1.1); h = max(h, v * (0.65 + 0.35 * h2(i + c + 7.0))); } return h; }
float banks(vec2 p) { float a = mix(domes(p), 0.45, smoothstep(0.2, 0.6, fW)), b = mix(domes(p * 2.7 + 13.0), 0.45, smoothstep(0.2, 0.6, fW * 2.7)); return a * 0.7 + b * 0.3; }
void main() {
  vec2 p = vXZ * 0.11 + vec2(uTime * 0.012, uTime * 0.006);
  fW = length(fwidth(p));
  p += (vec2(vn(p * 1.3), vn(p * 1.3 + 31.0)) - 0.5) * 0.45;
  float n = banks(p), big = vn(p * 0.3 + 5.0);
  float lit = clamp(0.3 + n * 0.75 + (n - banks(p + vec2(0.14, 0.09))) * 0.8 + (big - 0.5) * 0.35, 0.0, 1.0);
  vec3 col = mix(uTint * vec3(0.76, 0.82, 0.94), uTint * vec3(1.0, 0.99, 0.97), smoothstep(0.1, 0.95, lit));
  gl_FragColor = vec4(col, mix(1.0, 0.8, smoothstep(0.0, 1.0, uHole)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Strata on the rock: warm and cool bands of uneven height with a soft seam under each, and a fine grain (grass and moss, greener than red, are left alone); near the clouds everything takes their colour. */
function withStrata(m: MeshLambertMaterial, tint: { value: Color }): MeshLambertMaterial {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uCloud = tint;
    sh.vertexShader = 'varying vec3 vRock;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRock = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform vec3 uCloud;\nvarying vec3 vRock;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {
    float y = vRock.y * 1.25 + 0.35 * sin(vRock.x * 0.8 + vRock.z * 0.5) + 0.18 * sin(vRock.x * 2.3 - vRock.z * 1.9);
    float band = fract(sin(floor(y) * 91.7) * 4375.85), w = fwidth(y), keep = 1.0 - smoothstep(0.25, 0.6, w);
    float rock = step(diffuseColor.g, diffuseColor.r * 1.04);
    vec3 tone = mix(vec3(0.92, 0.9, 0.92), vec3(1.08, 1.05, 0.99), band);
    tone *= 1.0 - 0.13 * keep * (1.0 - smoothstep(0.1, 0.1 + max(w, 0.14), fract(y)));
    diffuseColor.rgb *= mix(vec3(1.0), tone, rock);
  }`).replace('#include <tonemapping_fragment>', `gl_FragColor.rgb = mix(gl_FragColor.rgb, uCloud * 0.93, 1.0 - smoothstep(${(CLOUD_Y + 0.3).toFixed(1)}, ${(CLOUD_Y + 4.5).toFixed(1)}, vRock.y));
#include <tonemapping_fragment>`);
  };
  m.customProgramCacheKey = () => 'cloud-strata';
  return m;
}


const FALL_VS = `
#include <common>
#include <fog_pars_vertex>
attribute vec2 aUV;
varying vec2 vUV;
void main() {
  vUV = aUV;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FALL_FS = `
#include <common>
#include <fog_pars_fragment>
uniform vec3 uTint, uMist; uniform float uTime;
varying vec2 vUV;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float streak = vn(vec2(vUV.x * 9.0, vUV.y * 0.9 + uTime * 2.6)) * 0.6 + vn(vec2(vUV.x * 23.0 + 4.0, vUV.y * 1.7 + uTime * 3.4)) * 0.4;
  float edge = 1.0 - smoothstep(0.55, 1.0, abs(vUV.x));
  float fade = 1.0 - smoothstep(0.35, 1.0, vUV.y); // vUV.y 0 at the lip .. 1 deep in the mist
  vec3 col = mix(uTint * 0.9, vec3(1.0), 0.25 + 0.55 * streak);
  col = mix(col, uMist, smoothstep(0.3, 1.0, vUV.y));
  float a = (0.5 + 0.4 * streak) * edge * fade * smoothstep(0.0, 0.03, vUV.y + 0.02);
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

export function createCloudSea(scene: Scene, first: Grid, discRadius: number, bedMat: MeshLambertMaterial): Surround {
  const group = new Group();
  const mat = bedMat.clone();
  mat.vertexColors = true;
  mat.polygonOffset = true; mat.polygonOffsetFactor = 0; mat.polygonOffsetUnits = 4;
  const shore = new Mesh(new BufferGeometry(), mat); // the ground at the edges: taps land on it
  shore.receiveShadow = true;
  group.add(shore);
  withSeason(withWet(withPools(withSurface(mat, theme().surfaces.ground))), 'ground'); // (the same meadow as inland: the plain copy left flat bare bands along every coast)
  const cloudTint = { value: new Color(0xffffff) };
  const cliffMat = withStrata(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }), cloudTint);
  const extraMat = bedMat.clone();
  extraMat.vertexColors = true;
  const cliffs = new Mesh(new BufferGeometry(), cliffMat), marks = new Mesh(new BufferGeometry(), extraMat);
  marks.castShadow = true;
  group.add(cliffs, marks);
  let outlines: Outline[] = [];

  /** The islands of the grid as it is now: ground rim, cliffs, and the landmarks on the biggest one. */
  const buildIslands = () => {
    const top: number[] = [], posts: Lobe[] = [];
    outlines = survey(grid, top);
    shore.geometry.dispose(); cliffs.geometry.dispose(); marks.geometry.dispose();
    shore.geometry = topGeometry(top);
    const b = new Builder(), lm = theme().surround.landmarks, main = outlines[0];
    outlines.forEach((o, li) => hangings(b, o, li));
    if (lm && main && main.pts.length > 20) {
      const rim = (f: number) => { const i = Math.floor(f * (main.pts.length - 1)); return { x: main.pts[i]![0], y: main.ys[i]!, z: main.pts[i]![1], nx: main.nrm[i]![0], nz: main.nrm[i]![1] }; };
      [[0.12, lm.mooring], [0.58, lm.mill]].forEach(([f, fn], n) => {
        const e = rim(f as number), ex = e.x + e.nx * 0.9, ez = e.z + e.nz * 0.9;
        posts.push({ x: ex, y: e.y - 0.3, z: ez, r: 0.85, len: 4.5 + n });
        inFrame([b], [ex, e.y - 0.04, ez], Math.atan2(e.nx, e.nz) + (n ? 0 : Math.PI / 2), () => (fn as (b: Builder, l: number) => void)(b, 0));
      });
      if (lm.net) for (const f of [0.22, 0.31, 0.43, 0.7, 0.85]) { // fog nets on the rim ridges, facing the weather
        const e = rim(f), v = locateVertex(grid, e.x - e.nx * 1.1, -(e.z - e.nz * 1.1));
        if (v >= 0 && grid.terrain[v] === 0) inFrame([b], [e.x - e.nx * 1.1, (grid.lift?.[v] ?? 0) + 0.02, e.z - e.nz * 1.1], Math.atan2(e.nx, e.nz), () => lm.net!(b, 0));
      }
    }
    marks.geometry = b.geometry();
    cliffs.geometry = rockGeometry(outlines, posts);
    bankPuffs();
  };
  let grid = first;

  // distant islets (one merged mesh of tops and pines, one of rock)
  const bnd = grid.seabed.bounds, rl = Math.hypot(bnd.x1 - bnd.x0, bnd.y1 - bnd.y0) / 2, b = new Builder();
  const ISLETS = 9, far: Outline[] = [];
  for (let i = 0; i < ISLETS; i++) {
    const a = (i / ISLETS) * Math.PI * 2 + hash2(i, 1) * 0.5, d = rl * (1.55 + 1.7 * hash2(i, 2)), r = 2 + 4 * hash2(i, 3);
    far.push(islet(b, Math.cos(a) * d, -1 + 7 * (hash2(i, 4) - 0.35), Math.sin(a) * d, r, i * 7 + 1));
  }
  const extraGeo = b.geometry(), farGeo = rockGeometry(far);
  const extras = new Group();
  extras.add(new Mesh(extraGeo, extraMat), new Mesh(farGeo, cliffMat));
  group.add(extras);

  // the cloud layer
  const cloudMat = new ShaderMaterial({
    vertexShader: CLOUD_VS, fragmentShader: CLOUD_FS, fog: true, transparent: true, depthWrite: false, side: DoubleSide, // (the disc's triangles face down: seen from above it was culled and the streaky rock showed through as the sea, R13 #196)
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uTint: { value: new Color(0xffffff) }, uTime: { value: 0 }, uHole: { value: 0 } }]),
  });
  const disc = new BufferGeometry();
  const SEG = 96, rr = [0, discRadius * 0.05, discRadius * 0.12, discRadius * 0.3, discRadius * 0.7, discRadius], dp: number[] = [], di: number[] = [];
  for (const r of rr) for (let k = 0; k < SEG; k++) dp.push(Math.cos((k / SEG) * 6.2832) * r, 0, Math.sin((k / SEG) * 6.2832) * r);
  for (let i = 0; i + 1 < rr.length; i++) for (let k = 0; k < SEG; k++) { const a = i * SEG + k, c = i * SEG + ((k + 1) % SEG), d = (i + 1) * SEG + k, e = (i + 1) * SEG + ((k + 1) % SEG); di.push(a, d, c, c, d, e); }
  disc.setAttribute('position', new Float32BufferAttribute(dp, 3)); disc.setIndex(di);
  const cloud = new Mesh(disc, cloudMat);
  cloud.position.y = CLOUD_Y;
  cloud.renderOrder = 2;
  cloud.frustumCulled = false;
  cloud.raycast = () => {};
  group.add(cloud);
  // cloud heaps: clusters of round lobes. Low ones crowd the cloud top round and under the islands (the sea has relief to fall into); a few ride higher, far off
  const puffMat = new MeshLambertMaterial({ vertexColors: true });
  const cumulus = new Builder();
  ([[0, 0, 0, 1], [0.85, -0.12, 0.2, 0.66], [-0.8, -0.14, -0.15, 0.7], [0.3, 0.3, -0.3, 0.66], [-0.35, 0.24, 0.3, 0.6], [1.4, -0.28, -0.1, 0.42], [-1.4, -0.28, 0.25, 0.45], [0.2, -0.2, 0.75, 0.55], [-0.2, -0.2, -0.8, 0.55]] as const)
    .forEach(([x, y, z, r]) => blob(cumulus, [x, y, z], [r, r * 0.8, r], (_i, _j, p) => lerpC([0.72, 0.8, 0.94], [1, 1, 1], sst(-0.1, 0.75, p[1])) as [number, number, number], { rows: 5, cols: 9 }));
  const PUFFS = 80, NEAR = 56, BANKS = 110, puffs = new InstancedMesh(cumulus.geometry(), puffMat, PUFFS + BANKS), m4 = new Matrix4(), v3 = new Vector3();
  for (let i = 0; i < PUFFS; i++) {
    const low = i < NEAR, a = low ? i * 2.4 : hash2(i, 11) * 6.2832, d = rl * (low ? 2.1 * Math.sqrt((i + 0.5) / NEAR) : 2 + 4 * hash2(i, 12)), s = (low ? 2.2 + 3 * hash2(i, 13) : 4 + 6 * hash2(i, 13));
    m4.makeRotationY(hash2(i, 15) * 6.2832).scale(v3.set(s, s * (low ? 0.55 : 0.6), s)).setPosition(v3.set(Math.cos(a) * d, CLOUD_Y + (low ? -1.3 + 0.8 * hash2(i, 14) : 1.5 + 4 * hash2(i, 14)), Math.sin(a) * d));
    puffs.setMatrixAt(i, m4);
  }
  puffs.frustumCulled = false; puffs.raycast = () => {};
  group.add(puffs);
  /** Soft banks round every island, low enough to wrap the points of its rock and leave the lip and the upper lobes clear. */
  const bankPuffs = () => {
    let used = PUFFS;
    const total = outlines.reduce((a, o) => a + (o.area < 0 ? 0 : o.pts.length), 0), step = Math.max(8, Math.ceil(total / (BANKS - outlines.length)));
    outlines.forEach((o, li) => {
      if (o.area < 0) return;
      const D = depthOf(o);
      for (let i = 0; i < o.pts.length && used < PUFFS + BANKS; i += step) {
        const [x, z] = o.pts[i]!, [nx, nz] = o.nrm[i]!, h = hash2(li * 7 + i, 21), k = hash2(i, li + 22), s = 1.1 + 1.5 * h;
        const y = Math.max(CLOUD_Y + 0.2, Math.min(o.y - D * (0.95 + 0.35 * k), o.y - 4));
        m4.makeRotationY(h * 6.2832).scale(v3.set(s, s * 0.6, s)).setPosition(v3.set(x + nx * (0.4 + 1.6 * k), y, z + nz * (0.4 + 1.6 * k)));
        puffs.setMatrixAt(used++, m4);
      }
    });
    puffs.count = used; puffs.instanceMatrix.needsUpdate = true;
  };
  buildIslands();

  // the distant airship
  let ship: Mesh | null = null;
  const skyShip = theme().surround.skyShip;
  if (skyShip) {
    const sb = new Builder(); skyShip(sb, 1);
    ship = new Mesh(sb.geometry(), extraMat.clone());
    (ship.material as MeshLambertMaterial).side = DoubleSide;
    ship.scale.setScalar(Math.max(8, rl * 0.45));
    ship.frustumCulled = false; ship.raycast = () => {};
    group.add(ship);
  }
  group.traverse((o) => { if (o !== shore) o.raycast = () => {}; });
  scene.add(group);

  // waterfalls: a stream that reaches the island edge pours over it, down the cliff and on into the mist under the clouds (rebuilt whenever a mouth changes)
  const fallMat = new ShaderMaterial({
    vertexShader: FALL_VS, fragmentShader: FALL_FS, fog: true, transparent: true, depthWrite: false, side: DoubleSide,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uTint: { value: new Color(0xcfe8f0) }, uMist: { value: new Color(0xffffff) }, uTime: { value: 0 } }]),
  });
  const mouths = new Map<number, [number, number][]>();
  let fallMesh: Mesh | null = null, stale = false;
  const rebuildFalls = () => {
    stale = false;
    if (fallMesh) { group.remove(fallMesh); fallMesh.geometry.dispose(); fallMesh = null; }
    const seen = new Set<string>(), pos: number[] = [], uv: number[] = [], idx: number[] = [], P = grid.positions, N = 18, bnd = grid.seabed.bounds;
    for (const es of mouths.values()) for (const [v, w] of es) {
      if (seen.has(v + ':' + w)) continue; seen.add(v + ':' + w);
      const vx = P[v * 2]!, vz = -P[v * 2 + 1]!, wx = P[w * 2]!, wz = -P[w * 2 + 1]!, l = Math.hypot(wx - vx, wz - vz), dx = (wx - vx) / l, dz = (wz - vz) / l;
      let t = 0;
      for (; t < l * 1.5; t += 0.05) if (grid.seabed.dist(Math.min(bnd.x1, Math.max(bnd.x0, vx + dx * t)), Math.min(bnd.y1, Math.max(bnd.y0, -(vz + dz * t)))) - WATERLINE > 0) break;
      const lx = vx + dx * t, lz = vz + dz * t, half = Math.min(0.42, Math.max(0.22, mouthChannel(grid, v, w).r0 * 0.9)), top = grid.lift?.[v] ?? 0;
      // a shallow channel over the grass shelf from the river's end to the lip, so the stream reaches the edge
      const cb = pos.length / 3, CN = Math.max(2, Math.ceil(t / 0.3)), cw = half * 0.8;
      for (let i = 0; i <= CN; i++) {
        const tt = (i / CN) * t, cx = vx + dx * tt, cz = vz + dz * tt;
        for (const sgn of [-1, 1]) { pos.push(cx - dz * cw * sgn, top + 0.012, cz + dx * cw * sgn); uv.push(sgn, 0); }
        if (i > 0) { const a = cb + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
      // over the lip and down, curving out a little and widening into the mist (the rock steps inward below, so the water hangs free)
      const base = pos.length / 3;
      for (let i = 0; i <= N; i++) {
        const k = i / N, depth = Math.pow(k, 1.7) * (top - CLOUD_Y + 1), y = top + 0.012 - depth, wd = half * (1 + 0.6 * k), out = 0.34 * Math.min(1, k * 6) + 0.7 * k;
        for (const sgn of [-1, 1]) { pos.push(lx + dx * out - dz * wd * sgn, y, lz + dz * out + dx * wd * sgn); uv.push(sgn, Math.min(1, depth / (top - CLOUD_Y))); }
        if (i > 0) { const a = base + (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      }
    }
    if (!pos.length) return;
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('aUV', new Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    fallMesh = new Mesh(g, fallMat); fallMesh.renderOrder = 4; fallMesh.frustumCulled = false; fallMesh.raycast = () => {};
    group.add(fallMesh);
  };

  return {
    shore, shoreMaterial: mat,
    setGrid(g) { grid = g; mouths.clear(); stale = true; buildIslands(); }, setRiverQuad() {},
    setMouth(q, _mask, edges) { if (edges.length) mouths.set(q, edges); else if (!mouths.delete(q)) return; stale = true; },
    riverAt: () => false, setPosts() {}, setFoam() {}, setIce() {}, setHuts() {},
    update(water, seconds, cloud) {
      if (stale) rebuildFalls(); // (once a frame, however many mouths changed)
      const c = cloud ?? water; // the sky key's `water` is the streams' colour; the cloud sea takes the horizon colour, warmed towards cloud white by day
      const day = Math.min(1, Math.max(0, (c.g - 0.05) * 1.6));
      cloudMat.uniforms.uTint!.value.copy(c).lerp(CREAM, 0.75 * day).lerp(MOON, 0.45 * (1 - day));
      cloudMat.uniforms.uTime!.value = seconds; cloudTint.value.copy(cloudMat.uniforms.uTint!.value);
      fallMat.uniforms.uTint!.value.copy(water); fallMat.uniforms.uMist!.value.copy(c); fallMat.uniforms.uTime!.value = seconds;
      puffMat.emissive.copy(cloudMat.uniforms.uTint!.value).multiplyScalar(0.72); puffMat.color.copy(cloudMat.uniforms.uTint!.value).multiplyScalar(0.2); // (mostly their own glow, so a heap is the same white as the sea it rises from)
      extras.position.y = Math.sin(seconds * 0.15) * 0.05;
      if (ship) { const a = seconds * 0.012 + 1.2, d = rl * 2.1; ship.position.set(Math.cos(a) * d, 5 + Math.sin(seconds * 0.1) * 0.6, Math.sin(a) * d); ship.rotation.y = -a - Math.PI / 2; }
    },
    dispose() { scene.remove(group); for (const o of [shore.geometry, cliffs.geometry, marks.geometry, extraGeo, farGeo, disc]) o.dispose(); for (const m of [mat, cliffMat, extraMat, cloudMat, puffMat, fallMat]) m.dispose(); fallMesh?.geometry.dispose(); puffs.dispose(); },
  };
}
