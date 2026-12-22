// The cloud-sea surround (Cloudrest, R12 #164): the island floats. There is no water, beach or seabed: where the land's shore field reaches the waterline the ground ends in a rocky cliff that
// falls into a sea of clouds; hanging rock spurs and roots grow from the cliff, a few small floating islets with their own rocky undersides hang beyond, and a distant airship drifts by.
// One polar rock mesh (a heightfield of the shore field, vertex colours, rock fading into mist below the cloud top), one cloud layer (a fog-aware noise shader, tinted by the sky key's `water` colour),
// instanced puffs rising from it, and one merged mesh of spurs, roots and islets: five draw calls, no per-frame geometry work.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, ShaderMaterial, ShapeUtils, UniformsLib, UniformsUtils, Vector2, Vector3, type Scene } from 'three';
import { locateQuad, locateVertex, type Grid } from '../grid/grid';
import { meadowColor } from './meadow';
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
const ROCK = [rgb(0xa08c7a), rgb(0xbfa688), rgb(0x8d7b70), rgb(0xcdb394)], ROCK_DARK = rgb(0x55474a), MOSS = rgb(0x6e8b4e), MOSS_D = rgb(0x587640), MIST = rgb(0xdde2ea), CREAM = new Color(0xf3eee8), MOON = new Color(0x55679c), ROOT = rgb(0x6a4a30), GRASS = rgb(0x7da35a);

/** One closed outline of an island (or of a hole in it): points on the cloud line in world (x, z), outward normals, the height the island stands at, and how far inward the rock may step there. */
export interface Outline { pts: [number, number][]; nrm: [number, number][]; y: number; room: number[]; area: number }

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
    let area = 0, ys = 0;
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
      ys += liftAt(p[0] - nx * 0.8, p[1] - ny * 0.8);
      void a;
    });
    const smoothRoom = room.map((_, i) => { let m = 0; for (let k = -4; k <= 4; k++) m += room[(i + k + room.length) % room.length]!; return Math.min(room[i]! + 0.3, m / 9); });
    out.push({ pts: q.map((p) => [p[0], -p[1]] as [number, number]), nrm, y: ys / q.length, room: smoothRoom, area });
  }
  return out.sort((a, b) => b.area - a.area);
}

/** The cliff profile: [depth as a share of the island's depth, step inward as a share of the room there, outward bulge]. A grass lip, then ledges of rock stepping in, down to a rough root. */
const PROFILE: [number, number, number][] = [
  [0, 0, 0], [0.012, 0, 0.14], [0.05, 0.02, 0.16], [0.085, 0.07, 0],
  [0.17, 0.05, 0.2], [0.24, 0.2, -0.04], [0.33, 0.17, 0.24], [0.4, 0.38, -0.02],
  [0.48, 0.34, 0.2], [0.56, 0.56, -0.02], [0.66, 0.55, 0.16], [0.74, 0.74, 0], [0.84, 0.76, 0.1], [0.93, 0.9, 0], [1, 0.97, 0],
];
/** The profile with a row between every pair, so the noise has points to shape round boulders with. */
const ROWS = PROFILE.flatMap((r, i) => (i < 3 || i + 1 === PROFILE.length ? [r] : [r, r.map((v, k) => (v + PROFILE[i + 1]![k]!) / 2) as [number, number, number]]));

/**
 * The rock under every island: the outline lofted down through the profile and lumped into round boulders, a mossy fringe dripping over the lip; closed with a rough tip. (The strata lines are drawn by the
 * rock material.) Fades into mist near the clouds.
 */
function rockGeometry(outlines: Outline[]): BufferGeometry {
  const pos: number[] = [], colr: number[] = [], idx: number[] = [];
  const grass = rgb(theme().palette.ground.grass);
  const vert = (x: number, y: number, z: number, c: number[]) => { const m = lerpC(c, MIST, sst(CLOUD_Y + 4, CLOUD_Y - 0.5, y)); pos.push(x, y, z); colr.push(m[0]!, m[1]!, m[2]!); };
  outlines.forEach((o, li) => {
    const n = o.pts.length, hole = o.area < 0, D = depthOf(o), base = pos.length / 3, size = Math.sqrt(Math.abs(o.area));
    ROWS.forEach(([u, inset, bulge], m) => {
      for (let i = 0; i < n; i++) {
        const [x, z] = o.pts[i]!, [nx, nz] = o.nrm[i]!, big = vnoise(x * 0.3 + li, z * 0.3);
        let y = o.y - 0.02 - D * u * (0.78 + 0.5 * big);
        const free = sst(0.07, 0.2, u), lump = (vnoise(x * 0.8 + y * 0.45, z * 0.8 - y * 0.6) - 0.45) * 1.25 + (vnoise(x * 2.1 - y * 1.2, z * 2.1 + y * 1.5) - 0.5) * 0.35;
        const step = o.room[i]! * Math.min(0.97, inset * (0.75 + 0.55 * big)), out = bulge * (0.6 + 1.3 * vnoise(x * 1.3, z * 1.3 + m * 0.4)) + free * lump * Math.min(1, size / 5) - step;
        y += free * (vnoise(x * 1.1, z * 1.1 + u * 9) - 0.5) * 0.4;
        let c: number[];
        if (u < 0.02) c = lerpC(grass, GRASS, 0.25);
        else if (u < 0.07) c = lerpC(GRASS, MOSS_D, 0.55);
        else {
          c = lerpC(ROCK[Math.floor(vnoise(x * 0.5 + y * 1.4, z * 0.5) * 3.99)]!, ROCK_DARK, 0.45 * sst(0.45, 1, u) + 0.35 * sst(0.1, -0.35, lump) + 0.3 * sst(0.16, 0.08, u));
          c = lerpC(c, MOSS, 0.8 * sst(0.52, 0.7, vnoise(x * 0.55 + 7, z * 0.55 + y * 0.8)) * (1 - sst(0.3, 0.6, u)));
        }
        vert(x + nx * out, y, z + nz * out, c);
      }
    });
    for (let m = 0; m + 1 < ROWS.length; m++) for (let i = 0; i < n; i++) {
      const a = base + m * n + i, b = base + m * n + ((i + 1) % n), c = a + n, d = b + n;
      idx.push(a, b, c, b, d, c);
    }
    // the moss that drips over the lip: a ragged skirt, longer here and there
    const skirt = pos.length / 3;
    for (let i = 0; i < n * 2; i++) {
      const k = i >> 1, [x0, z0] = o.pts[k]!, [x1, z1] = o.pts[(k + (i & 1)) % n]!, [nx, nz] = o.nrm[k]!, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
      const len = 0.08 + (i & 1 ? 0.1 : 0.85 * sst(0.3, 0.8, vnoise(x * 1.7, z * 1.7)) + 0.12);
      vert(x + nx * 0.2, o.y - 0.09, z + nz * 0.2, lerpC(MOSS, GRASS, 0.35));
      vert(x + nx * 0.24, o.y - 0.12 - len, z + nz * 0.24, MOSS_D);
    }
    for (let i = 0; i < n * 2; i++) { const a = skirt + i * 2, b = skirt + ((i + 1) % (n * 2)) * 2; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    if (!hole) { // the root
      const [cx, cz] = middle(o), last = base + (ROWS.length - 1) * n;
      const ring = Array.from({ length: n }, (_, i) => new Vector2(pos[(last + i) * 3]!, pos[(last + i) * 3 + 2]!));
      // a fan to a point under the middle where the whole rim can see it; else (a bent or joined island) the fan would hang outside the island, so the rim itself is closed
      if (ring.every((p, i) => { const q = ring[(i + 1) % n]!; return (p.x - cx) * (q.y - cz) - (p.y - cz) * (q.x - cx) > -0.05; }) || ring.every((p, i) => { const q = ring[(i + 1) % n]!; return (p.x - cx) * (q.y - cz) - (p.y - cz) * (q.x - cx) < 0.05; })) {
        const tip = pos.length / 3;
        vert(cx, Math.max(CLOUD_Y - 1, o.y - D * 1.45), cz, ROCK_DARK);
        for (let i = 0; i < n; i++) idx.push(last + i, last + ((i + 1) % n), tip);
      } else for (const [a, b, c] of ShapeUtils.triangulateShape(ring, [])) idx.push(last + a!, last + b!, last + c!);
    }
  });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colr, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

const depthOf = (o: Outline): number => (o.area < 0 ? 2.4 : Math.min(8.2, 2.2 + 0.36 * Math.sqrt(o.area)));
const middle = (o: Outline): [number, number] => o.pts.reduce((m, p) => [m[0] + p[0] / o.pts.length, m[1] + p[1] / o.pts.length] as [number, number], [0, 0] as [number, number]);

/** What hangs under an island: roots from the lip and from the ledges, and a few stone teeth under the belly. */
function hangings(b: Builder, o: Outline, li: number): void {
  if (o.area < 0) return;
  const n = o.pts.length, D = depthOf(o);
  for (let i = 0; i < n; i += 3) {
    const k = hash2(li * 31 + i, 5), [x, z] = o.pts[i]!, [nx, nz] = o.nrm[i]!;
    if (k < 0.45) root(b, x + nx * 0.14, o.y - 0.15, z + nz * 0.14, 0.6 + 3.2 * hash2(i, li) * k, i + li * 7, [nx * 0.5, nz * 0.5]);
    else if (k > 0.82) { const s = o.room[i]! * 0.3; root(b, x - nx * s, o.y - D * 0.4, z - nz * s, 1 + 2.4 * hash2(li, i), i * 3 + li, [nx, nz]); }
  }
  // (set in from the rim by its own room, so a tooth never hangs in open air under a bay or a neck)
  for (let t = 0; t < Math.min(9, 3 + Math.sqrt(o.area) / 3); t++) {
    const i = Math.floor(hash2(li, t * 3 + 1) * n), [x, z] = o.pts[i]!, [nx, nz] = o.nrm[i]!, f = 0.25 + 0.4 * hash2(t, li + 2), inward = o.room[i]! * (0.6 + 0.4 * f), r = Math.min(0.4 + 0.08 * D * (0.5 + hash2(li + t, 9)), 0.3 + o.room[i]! * 0.3);
    spur(b, x - nx * inward, o.y - D * (0.4 + 0.2 * f), z - nz * inward, r, D * (0.5 + 0.5 * hash2(t, li)), li * 17 + t, [0, 0]);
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
    const a = hash2(seed, k) * 6.283, d = r * 0.65 * Math.sqrt(hash2(k, seed)), h = 0.9 + 0.8 * hash2(k, seed + 3);
    spur(b, x + Math.cos(a) * d, y, z + Math.sin(a) * d, 0.3 * h, -h, seed + k, [0, 0], MOSS_D);
  }
  return { pts, nrm, y, room: pts.map(() => r * 0.85), area: Math.PI * r * r };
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

/** An inverted rock cone (stalactite) at (x, y, z): its top at y, tip at y - len, noisy sides. Added to a Builder as a closed lathe of 7 rings by 9 sides. */
function spur(b: Builder, x: number, y: number, z: number, r: number, len: number, seed: number, lean: [number, number], paint?: number[]): void {
  const N = 9, M = 7, P: [number, number, number][][] = [];
  for (let m = 0; m <= M; m++) {
    const t = m / M, rad = r * Math.pow(1 - t, 0.85) * (0.82 + 0.3 * hash2(seed, m)), ring: [number, number, number][] = [];
    for (let k = 0; k <= N; k++) {
      const a = (k % N) / N * Math.PI * 2, w = 0.8 + 0.4 * hash2(seed * 3 + k, m * 1.7);
      ring.push([x + lean[0] * t * t * len + Math.cos(a) * rad * w, y - len * t, z + lean[1] * t * t * len + Math.sin(a) * rad * w]);
    }
    P.push(ring);
  }
  b.add(P, (i, _j, p) => { if (paint) return lerpC(paint, MOSS, hash2(seed, i)) as [number, number, number]; const k = hash2(seed, Math.round(p[0] * 7)); const c = lerpC(ROCK[Math.floor(k * 3.99)]!, ROCK_DARK, 0.15 + 0.5 * (i / M)); return lerpC(c, MIST, sst(CLOUD_Y + 3, CLOUD_Y - 8, p[1])) as [number, number, number]; }, { inside: [x, y - len * 0.4, z], wrapJ: false });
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
// Billows (round tops, creased between); octaves fade out as their wavelength nears a pixel (fW: the pixel footprint in noise units), so the far cloud sea does not alias into radial streaks (R13 #196)
float fW;
float billows(vec2 p) { float a = 0.55, s = 0.0, f = 1.0, t = 0.0; for (int i = 0; i < 4; i++) { float k = 1.0 - smoothstep(0.15, 0.5, fW * f); s += a * k * abs(vn(p) * 2.0 - 1.0) + a * (1.0 - k) * 0.4; t += a; p = p * 2.1 + vec2(17.0, 9.0); f *= 2.1; a *= 0.45; } return s / t; }
void main() {
  vec2 p = vXZ * 0.07 + vec2(uTime * 0.012, uTime * 0.006);
  fW = length(fwidth(p));
  p += vec2(vn(p * 0.7), vn(p * 0.7 + 31.0)) * 0.9;
  float n = billows(p), big = vn(p * 0.31 + 5.0);
  float lit = clamp(0.25 + n * 1.1 + (n - billows(p + vec2(0.09, 0.06))) * 1.6 + (big - 0.5) * 0.6, 0.0, 1.0);
  vec3 col = mix(uTint * vec3(0.66, 0.73, 0.88), uTint * vec3(1.0, 0.99, 0.97), lit);
  gl_FragColor = vec4(col, mix(1.0, 0.8, smoothstep(0.0, 1.0, uHole)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Strata on the rock: warm and cool bands of uneven height with a dark seam under each, and a fine grain. Grass and moss (greener than red) are left alone. */
function withStrata(m: MeshLambertMaterial): MeshLambertMaterial {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vRock;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRock = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vRock;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {
    float y = vRock.y * 1.5 + 0.35 * sin(vRock.x * 0.8 + vRock.z * 0.5) + 0.18 * sin(vRock.x * 2.3 - vRock.z * 1.9);
    float band = fract(sin(floor(y) * 91.7) * 4375.85), w = fwidth(y), keep = 1.0 - smoothstep(0.25, 0.6, w);
    float rock = step(diffuseColor.g, diffuseColor.r * 1.04);
    float clear = smoothstep(${(CLOUD_Y + 1).toFixed(1)}, ${(CLOUD_Y + 4).toFixed(1)}, vRock.y); // (no bands in the mist: on the near-level rock down there they read as marbled slabs)
    rock *= clear;
    vec3 tone = mix(vec3(0.74, 0.7, 0.72), vec3(1.22, 1.12, 0.96), band);
    tone *= 1.0 - 0.34 * keep * (1.0 - smoothstep(0.08, 0.08 + max(w, 0.08), fract(y)));
    tone *= 0.93 + 0.14 * fract(sin(dot(floor(vRock * 11.0), vec3(12.9, 78.2, 37.7))) * 437.5) * keep + 0.07 * (1.0 - keep);
    diffuseColor.rgb *= mix(vec3(1.0), tone, rock);
  }`);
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
  const cliffMat = withStrata(new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  const extraMat = bedMat.clone();
  extraMat.vertexColors = true;
  const cliffs = new Mesh(new BufferGeometry(), cliffMat), marks = new Mesh(new BufferGeometry(), extraMat);
  marks.castShadow = true;
  group.add(cliffs, marks);
  let outlines: Outline[] = [];

  /** The islands of the grid as it is now: ground rim, cliffs, and the landmarks on the biggest one. */
  const buildIslands = () => {
    const top: number[] = [];
    outlines = survey(grid, top);
    shore.geometry.dispose(); cliffs.geometry.dispose(); marks.geometry.dispose();
    shore.geometry = topGeometry(top);
    cliffs.geometry = rockGeometry(outlines);
    const b = new Builder(), lm = theme().surround.landmarks, main = outlines[0];
    outlines.forEach((o, li) => hangings(b, o, li));
    if (lm && main && main.pts.length > 20) {
      const rim = (f: number) => { const i = Math.floor(f * (main.pts.length - 1)); return { x: main.pts[i]![0], z: main.pts[i]![1], nx: main.nrm[i]![0], nz: main.nrm[i]![1] }; };
      [[0.12, lm.mast], [0.58, lm.mill]].forEach(([f, fn], n) => {
        const e = rim(f as number), ex = e.x + e.nx * 0.9, ez = e.z + e.nz * 0.9;
        spur(b, ex, main.y - 0.1, ez, 0.75, 7, 500 + n, [e.nx * 0.05, e.nz * 0.05]);
        inFrame([b], [ex, main.y - 0.04, ez], Math.atan2(e.nx, e.nz) + (n ? 0 : Math.PI / 2), () => (fn as (b: Builder, l: number) => void)(b, 0));
      });
      if (lm.net) for (const f of [0.22, 0.31, 0.43, 0.7, 0.85]) { // fog nets on the rim ridges, facing the weather
        const e = rim(f), v = locateVertex(grid, e.x - e.nx * 1.1, -(e.z - e.nz * 1.1));
        if (v >= 0 && grid.terrain[v] === 0) inFrame([b], [e.x - e.nx * 1.1, (grid.lift?.[v] ?? 0) + 0.02, e.z - e.nz * 1.1], Math.atan2(e.nx, e.nz), () => lm.net!(b, 0));
      }
    }
    marks.geometry = b.geometry();
  };
  let grid = first;
  buildIslands();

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
    .forEach(([x, y, z, r]) => blob(cumulus, [x, y, z], [r, r * 0.8, r], (_i, _j, p) => lerpC([0.72, 0.8, 0.94], [1, 1, 1], sst(-0.1, 0.75, p[1])) as [number, number, number], { rows: 6, cols: 10 }));
  const PUFFS = 130, NEAR = 100, puffs = new InstancedMesh(cumulus.geometry(), puffMat, PUFFS), m4 = new Matrix4(), v3 = new Vector3();
  for (let i = 0; i < PUFFS; i++) {
    const low = i < NEAR, a = low ? i * 2.4 : hash2(i, 11) * 6.2832, d = rl * (low ? 2.1 * Math.sqrt((i + 0.5) / NEAR) : 2 + 4 * hash2(i, 12)), s = (low ? 2.2 + 3 * hash2(i, 13) : 4 + 6 * hash2(i, 13));
    m4.makeRotationY(hash2(i, 15) * 6.2832).scale(v3.set(s, s * (low ? 0.55 : 0.6), s)).setPosition(v3.set(Math.cos(a) * d, CLOUD_Y + (low ? -1.3 + 0.8 * hash2(i, 14) : 1.5 + 4 * hash2(i, 14)), Math.sin(a) * d));
    puffs.setMatrixAt(i, m4);
  }
  puffs.frustumCulled = false; puffs.raycast = () => {};
  group.add(puffs);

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
      cloudMat.uniforms.uTime!.value = seconds;
      fallMat.uniforms.uTint!.value.copy(water); fallMat.uniforms.uMist!.value.copy(c); fallMat.uniforms.uTime!.value = seconds;
      puffMat.emissive.copy(cloudMat.uniforms.uTint!.value).multiplyScalar(0.72); puffMat.color.copy(cloudMat.uniforms.uTint!.value).multiplyScalar(0.2); // (mostly their own glow, so a heap is the same white as the sea it rises from)
      extras.position.y = Math.sin(seconds * 0.15) * 0.05;
      if (ship) { const a = seconds * 0.012 + 1.2, d = rl * 2.1; ship.position.set(Math.cos(a) * d, 5 + Math.sin(seconds * 0.1) * 0.6, Math.sin(a) * d); ship.rotation.y = -a - Math.PI / 2; }
    },
    dispose() { scene.remove(group); for (const o of [shore.geometry, cliffs.geometry, marks.geometry, extraGeo, farGeo, disc]) o.dispose(); for (const m of [mat, cliffMat, extraMat, cloudMat, puffMat, fallMat]) m.dispose(); fallMesh?.geometry.dispose(); puffs.dispose(); },
  };
}
