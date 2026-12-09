import { CircleGeometry, Color, Float32BufferAttribute, Mesh, type MeshLambertMaterial, type Scene } from 'three';
import type { Grid } from '../grid/grid';
import { theme } from '../theme';
import { createSea } from './sea';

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
  setFoam(lines: { x: number; z: number; ox: number; oz: number }[][]): void;
  update(water: Color, seconds: number): void;
  /** Frozen shallows (a theme with `surround.ice`): how frozen (0..1), and whether the ice-fishing huts show. */
  setIce(k: number): void;
  setHuts(on: boolean): void;
  dispose(): void;
}

/**
 * A flat plain (regolith, dunes): one disc of one colour just under ground level. No water, surf, seabed or river mouths, so those calls do nothing; the land stands on it as it would on the shore plane.
 * (Ground colour is in vertex colours so the scene's night tint on `shoreMaterial.color` multiplies it, as on the meadow.)
 */
function createPlain(scene: Scene, discRadius: number, bedMat: MeshLambertMaterial): Surround {
  const mat = bedMat.clone();
  mat.vertexColors = true;
  mat.polygonOffset = true; mat.polygonOffsetFactor = 0; mat.polygonOffsetUnits = 4;
  const geo = new CircleGeometry(discRadius, 64);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -0.02, 0);
  const c = new Color(theme().surround.plain ?? theme().palette.ground.grass), n = geo.getAttribute('position')!.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new Float32BufferAttribute(col, 3));
  const shore = new Mesh(geo, mat);
  shore.receiveShadow = true;
  scene.add(shore);
  return {
    shore, shoreMaterial: mat,
    setGrid() {}, setRiverQuad() {}, setMouth() {}, riverAt: () => false, setPosts() {}, setFoam() {}, update() {}, setIce() {}, setHuts() {},
    dispose() { scene.remove(shore); geo.dispose(); mat.dispose(); },
  };
}

/** Build the theme's surround. `sea` and `plain` exist; `cloudSea` and `seaFloor` are typed stubs (see SurroundKit). */
export function createSurround(scene: Scene, grid: Grid, discRadius: number, bedMat: MeshLambertMaterial): Surround {
  const kind = theme().surround.kind;
  if (kind === 'sea') return createSea(scene, grid, discRadius, bedMat);
  if (kind === 'plain') return createPlain(scene, discRadius, bedMat);
  throw new Error(`surround kind '${kind}' is not built yet (R9-TS-04: stubs)`);
}
