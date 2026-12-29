import { BufferAttribute, BufferGeometry, CircleGeometry, Color, Float32BufferAttribute, Mesh, type MeshLambertMaterial, type Scene } from 'three';
import type { Grid } from '../grid/grid';
import { theme } from '../theme';
import { createSea } from './sea';
import { createCloudSea } from './cloudsea';
import { createSeaFloor } from './seafloor';
import { meadowColor } from './meadow';
import { withPools } from './pools';
import { withWet } from './wet';
import { withSeason } from './season';
import { withSurface } from './surface';
import { withSkyOcc } from './skyocc';

/** The surface treatment of the open ground: the plinth's material (render/scene.ts) and a plain's, so the land runs into the plain with no border. */
export function patchGround<M extends MeshLambertMaterial>(m: M): M {
  return withSkyOcc(withSeason(withWet(withPools(withSurface(m, theme().surfaces.ground))), 'ground'), false, true);
}

/** What the scene and the world call on the land's surround (R9-TS-04): the sea (render/sea.ts) or a flat plain. A kind without water makes every water call a no-op. */
export interface Surround {
  /** The ground plane taps land on (the meadow, beach and edge of the land). */
  shore: Mesh;
  /** Its material: the scene sets `color` to the night tint. */
  shoreMaterial: MeshLambertMaterial;
  setGrid(g: Grid): void;
  setRiverQuad(q: number, on: boolean): void;
  setMouth(q: number, mask: number, edges: [number, number][]): void;
  riverAt(x: number, z: number): boolean;
  setPosts(points: { x: number; z: number }[]): void;
  standIns?(): Mesh[];
  setFoam(lines: { x: number; z: number; ox: number; oz: number }[][]): void;
  update(water: Color, seconds: number, cloud?: Color, river?: Color): void;
  /** Frozen shallows (a theme with `surround.ice`): how frozen (0..1), and whether the ice-fishing huts show. */
  setIce(k: number): void;
  setHuts(on: boolean): void;
  dispose(): void;
}

// ---- dunes (Palm Oasis): a polar mesh round the island, its height a ridged value noise that fades in beyond a flat band round the land.
const hash2 = (x: number, y: number): number => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const vnoise = (x: number, y: number): number => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  return (hash2(ix, iy) * (1 - ux) + hash2(ix + 1, iy) * ux) * (1 - uy) + (hash2(ix, iy + 1) * (1 - ux) + hash2(ix + 1, iy + 1) * ux) * uy;
};
const sst = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Deterministic craters (R12): positions beyond the flat band round the land, radii of a few cells to a few islands. */
function craterList(count: number, ext: number, RA: number): { x: number; z: number; r: number; fresh: boolean }[] {
  return Array.from({ length: count }, (_, i) => {
    const a = hash2(i, 3.1) * Math.PI * 2, d = ext * (1.6 + 7 * Math.pow(hash2(i, 9.7), 1.3)), r = ext * (0.5 + 1.6 * hash2(i, 5.3) * hash2(i, 1.9));
    return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: Math.min(r, RA * 0.9), fresh: hash2(i, 7.7) > 0.7 };
  });
}

function duneGeometry(discRadius: number, grid: Grid, look: NonNullable<ReturnType<typeof theme>['surround']['dunes']>): BufferGeometry {
  const ext = discRadius / 40, bnd = grid.seabed.bounds, RA = 3.6 * ext, NL = 26, NG = 22, NS = 120;
  /** Distance from the land (world units): the seabed's field inside its bounds, plus the distance to the bounds outside them. */
  const landDist = (x: number, y: number): number => {
    const cx = Math.min(bnd.x1, Math.max(bnd.x0, x)), cy = Math.min(bnd.y1, Math.max(bnd.y0, y));
    return grid.seabed.dist(cx, cy) + Math.hypot(x - cx, y - cy);
  };
  const radii: number[] = [];
  for (let i = 0; i <= NL; i++) radii.push((RA * i) / NL);
  for (let i = 1; i <= NG; i++) radii.push(RA * Math.pow(discRadius / RA, i / NG));
  const rings = radii.length, pos = new Float32Array(rings * NS * 3), colr = new Float32Array(rings * NS * 3), idx: number[] = [];
  const crest = new Color(look.crest), trough = new Color(look.trough), haze = new Color(look.haze), tmp = new Color(), dune = new Color();
  const ring = (RA / NL) * 1.2, wl = ext * 0.6, flat = 0.5, rise = ext * 0.2, craters = look.craters ? craterList(look.craters.count, ext, RA) : null;
  for (let i = 0; i < rings; i++) for (let j = 0; j < NS; j++) {
    const a = (j / NS) * Math.PI * 2, r = radii[i]!, x = Math.cos(a) * r, z = Math.sin(a) * r, d = landDist(x, -z);
    // wind from one side: dunes are long ridges across it; a warp bends the crest lines
    const wr = wl * (1 + r / (2.5 * ext)), u = x * 0.866 + z * 0.5, v = -x * 0.5 + z * 0.866, wx = vnoise(u / (wr * 2.2) + 7, v / (wr * 2.2)) * 1.6; // (the dunes widen with distance: the far rings are coarse)
    const n = vnoise(u / wr + wx, v / (wr * 2.4)) * 0.75 + vnoise(u / (wr * 0.45) + 3, v / (wr * 0.9)) * 0.25;
    const k = sst(flat, flat + ext * 0.3, d) * (0.35 + 0.65 * sst(flat, ext * 1.6, d)); // flat near the land, full dunes beyond
    let ridge = 1 - Math.pow(Math.abs(1 - 2 * n), 1.7); // rounded crests
    let h = k * (ridge - 0.4) * rise * (1 + 0.6 * sst(ext, ext * 5, r)) * (1 - 0.7 * sst(ext * 5, ext * 12, r)) - 0.02;
    if (craters) { // regolith: gentle swells (no ridges), craters with a raised rim and a bowl, no ridges
      ridge = n;
      h = k * (n - 0.45) * rise * 0.7;
      for (const c of craters) {
        const q = Math.hypot(x - c.x, z - c.z) / c.r;
        if (q < 1.45) h += k * c.r * 0.22 * (q < 1 ? -(1 - q * q) * 0.9 + 0.12 * q ** 3 : 0.12 * Math.exp(-((q - 1) ** 2) * 14)) * (c.fresh ? 1.4 : 1);
        if (q < 1) ridge = Math.min(ridge, 0.25 + 0.4 * q);
      }
      h -= 0.02;
    }
    pos.set([x, h, z], (i * NS + j) * 3);
    // colour: the land's own ground up to well past the rim (more than a ring of this mesh, so no triangle that reaches the plinth is tinted), then softly into the dunes (crest lighter than trough), haze with distance
    dune.copy(trough).lerp(crest, Math.min(1, Math.max(0, ridge)));
    meadowColor(x, z, tmp).lerp(dune, sst(ring, ring + ext * 0.6, d));
    tmp.lerp(haze, sst(ext * 1.6, ext * 6, r) * 0.85);
    colr.set([tmp.r, tmp.g, tmp.b], (i * NS + j) * 3);
  }
  for (let i = 0; i + 1 < rings; i++) for (let j = 0; j < NS; j++) {
    const a = i * NS + j, b = i * NS + ((j + 1) % NS), c = (i + 1) * NS + j, d = (i + 1) * NS + ((j + 1) % NS);
    idx.push(a, b, c, b, d, c); // (counter-clockwise seen from above: normals up)
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  geo.setAttribute('color', new BufferAttribute(colr, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/**
 * A flat plain (regolith, dunes): one disc of one colour just under ground level. No water, surf, seabed or river mouths, so those calls do nothing; the land stands on it as it would on the shore plane.
 * (Ground colour is in vertex colours so the scene's night tint on `shoreMaterial.color` multiplies it, as on the meadow.)
 */
function createPlain(scene: Scene, discRadius: number, bedMat: MeshLambertMaterial, grid: Grid): Surround {
  const mat = patchGround(bedMat.clone()); // (bedMat is not patched yet: scene.ts does it after this call, and a clone does not carry a patch)
  mat.vertexColors = true;
  mat.polygonOffset = true; mat.polygonOffsetFactor = 0; mat.polygonOffsetUnits = 4;
  const dunes = theme().surround.dunes;
  const geo = dunes ? duneGeometry(discRadius, grid, dunes) : new CircleGeometry(discRadius, 64);
  if (!dunes) { geo.rotateX(-Math.PI / 2); geo.translate(0, -0.02, 0); }
  const c = new Color(theme().surround.plain ?? theme().palette.ground.grass), n = geo.getAttribute('position')!.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  if (!dunes) geo.setAttribute('color', new Float32BufferAttribute(col, 3));
  const shore = new Mesh(geo, mat);
  shore.receiveShadow = true;
  scene.add(shore);
  return {
    shore, shoreMaterial: mat,
    setGrid() {}, setRiverQuad() {}, setMouth() {}, riverAt: () => false, setPosts() {}, setFoam() {}, update() {}, setIce() {}, setHuts() {},
    dispose() { scene.remove(shore); geo.dispose(); mat.dispose(); },
  };
}

/** Build the theme's surround. `sea`, `plain` and `cloudSea` exist; `seaFloor` (render/seafloor.ts) too (see SurroundKit). */
export function createSurround(scene: Scene, grid: Grid, discRadius: number, bedMat: MeshLambertMaterial): Surround {
  const kind = theme().surround.kind;
  if (kind === 'sea') return createSea(scene, grid, discRadius, bedMat);
  if (kind === 'plain') return createPlain(scene, discRadius, bedMat, grid);
  if (kind === 'cloudSea') return createCloudSea(scene, grid, discRadius, bedMat);
  if (kind === 'seaFloor') return createSeaFloor(scene, grid, discRadius, bedMat);
  throw new Error(`surround kind '${kind}' is not built yet (R9-TS-04: stubs)`);
}
