import { BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Mesh, MeshLambertMaterial, Object3D, type Scene, type Vector3 } from 'three';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { makeGroundAt } from '../grid/terrain';
import { Builder } from '../theme/geo';
import { theme } from '../theme';
import { withPools } from './pools';
import { createSmoke } from './smoke';
import type { Season } from '../town/season';
import { withSkyOcc } from './skyocc';

/** Waterwheels: at most MILLS per island, MILL_GAP apart (world units); detail within WHEEL_RING, nothing beyond. Cobble patches show within COBBLE_RING of the camera. */
const MILLS = 3, MILL_GAP = 9, WHEEL_RING = [14, 50] as const, COBBLE_RING = 26, WHEEL_TURN = 0.55;

export interface MillSite { /** Grid position of the axle, yaw so that local +z points into the river (grid x, y -> world x, -y), ground height. */ x: number; y: number; z: number; yaw: number }

/** Mill sites: a one-storey house with a river cell beside it (not a bridge), picked by hash, spaced out. Pure function of the town and the seed. */
export function millSites(grid: Grid, occ: Occupancy, nbrs: number[][], seed: number): MillSite[] {
  const P = grid.positions, cands: { h: number; r: number; straight: number }[] = [];
  for (let h = 0; h < grid.vertexCount; h++) {
    if (occ.floors(h) !== 1 || grid.terrain[h] !== 0) continue;
    const r = nbrs[h]!.find((u) => occ.hasRiver(u) && !occ.hasRoad(u) && occ.floors(u) === 0 && grid.terrain[u] === 0);
    if (r === undefined) continue;
    // a straight wall faces the river when the house continues along it: the corner beside h in each of the two quads on the edge h-r is a house too
    let straight = 0;
    for (const q of grid.vertexQuads[h]!) {
      const k = [0, 1, 2, 3].findIndex((i) => grid.quads[q * 4 + i] === h);
      const a = grid.quads[q * 4 + (k + 1) % 4]!, b = grid.quads[q * 4 + (k + 3) % 4]!;
      if (a === r && occ.floors(b) > 0) straight++;
      else if (b === r && occ.floors(a) > 0) straight++;
    }
    cands.push({ h, r, straight });
  }
  cands.sort((a, b) => b.straight - a.straight || hash(a.h, seed + 151) - hash(b.h, seed + 151));
  const out: MillSite[] = [];
  for (const { h, r } of cands) {
    if (out.length >= MILLS) break;
    const mx = (P[h * 2]! + P[r * 2]!) / 2, my = (P[h * 2 + 1]! + P[r * 2 + 1]!) / 2;
    if (out.some((m) => Math.hypot(m.x - mx, m.y - my) < MILL_GAP)) continue;
    // The wall facing the river runs through the two quad centres either side of the edge h-r and crosses the edge at its midpoint: the wheel sits at that midpoint, wall tangent from the centres, normal pointing at the river.
    const qs = grid.vertexQuads[h]!.filter((q) => [0, 1, 2, 3].some((i) => grid.quads[q * 4 + i] === r));
    let nx = P[r * 2]! - P[h * 2]!, ny = P[r * 2 + 1]! - P[h * 2 + 1]!;
    if (qs.length === 2) {
      const cen = qs.map((q) => { let cx = 0, cy = 0; for (let i = 0; i < 4; i++) { cx += P[grid.quads[q * 4 + i]! * 2]! / 4; cy += P[grid.quads[q * 4 + i]! * 2 + 1]! / 4; } return [cx, cy] as const; });
      const tx = cen[1]![0] - cen[0]![0], ty = cen[1]![1] - cen[0]![1];
      if (Math.hypot(tx, ty) > 1e-6) { nx = -ty; ny = tx; if (nx * (P[r * 2]! - P[h * 2]!) + ny * (P[r * 2 + 1]! - P[h * 2 + 1]!) < 0) { nx = -nx; ny = -ny; } }
    }
    const l = Math.hypot(nx, ny) || 1;
    // grid (x, y) -> world (x, -y): the local +z (into the river) is the grid normal (nx, ny), so yaw = atan2(nx, -ny)
    out.push({ x: mx, y: my, z: occ.groundY(r), yaw: Math.atan2(nx / l, -ny / l) });
  }
  return out;
}

/** Cobbled lane squares at junctions of three or more arms, and the turning waterwheels of the mills (Hearthmoor; `Theme.village`). */
export function createVillageView(scene: Scene) {
  const kit = theme().village;
  const o = new Object3D();
  const mat = withSkyOcc(withPools(new MeshLambertMaterial({ vertexColors: true })));
  const mkInst = (fn: (b: Builder, lod: number) => void, lod: number) => {
    const b = new Builder(); fn(b, lod);
    const m = new InstancedMesh(b.geometry(), mat, MILLS); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m); return m;
  };
  const wheels = kit ? [mkInst(kit.wheel, 0), mkInst(kit.wheel, 1)] : [], frames = kit ? [mkInst(kit.frame, 0), mkInst(kit.frame, 1)] : [];
  const smoke = kit?.smoke ? createSmoke(scene, kit.smoke.color, kit.smoke.base) : null;
  let sites: MillSite[] = [], patches: { mesh: Mesh; x: number; y: number }[] = [], gridNow: Grid | null = null, occNow: Occupancy | null = null;
  const pose = (m: InstancedMesh, i: number, s: MillSite, spin: number) => { o.position.set(s.x, s.z + kit!.axleY, -s.y); o.rotation.set(0, s.yaw, 0); o.rotateZ(spin); o.updateMatrix(); m.setMatrixAt(i, o.matrix); };

  /** Junction cobbles: irregular six-sided stones (a fan of six triangles, lighter in the middle) in a jittered hex lattice, thinning out towards the rim, on a dark bed. */
  function cobbles(grid: Grid, occ: Occupancy, nbrs: number[][]): void {
    for (const p of patches) { scene.remove(p.mesh); p.mesh.geometry.dispose(); }
    patches = [];
    if (!kit) return;
    const P = grid.positions, G = makeGroundAt(grid, occ), road = new Color(theme().palette.road), tones = kit.cobble.map((c) => new Color(c[0], c[1], c[2]));
    for (let v = 0; v < grid.vertexCount; v++) {
      if (grid.terrain[v] !== 0 || grid.boundary[v] || !occ.hasRoad(v) || occ.hasRiver(v) || occ.isBridge(v) || nbrs[v]!.filter((u) => occ.isLandRoad(u) && grid.terrain[u] === 0).length < 3) continue;
      const cx = P[v * 2]!, cy = P[v * 2 + 1]!, Rr = kit.cobbleRadius, pos: number[] = [], col: number[] = [], rnd = (a: number, b: number) => (hash(a * 131 + b, v + 7) % 10000) / 10000;
      const step = 0.17;
      let k = 0;
      for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
        const px = cx + (i + (j & 1) * 0.5) * step + (rnd(i, j) - 0.5) * 0.04, py = cy + j * step * 0.87 + (rnd(j, i + 50) - 0.5) * 0.04, d = Math.hypot(px - cx, py - cy);
        if (d > Rr * (0.9 + 0.2 * rnd(i + 20, j))) continue;
        if (d > Rr * 0.7 && rnd(i, j + 99) < (d / Rr - 0.75) * 2) continue; // the rim frays
        const y = G(px, py) + 0.026, sr = 0.088 + 0.014 * rnd(i, j + 7), t = tones[Math.floor(rnd(j + 3, i) * tones.length)]!.clone().lerp(road, Math.min(1, 0.25 + 0.75 * (d / Rr) ** 2)), tone = 0.88 + 0.22 * rnd(i + 9, j + 9);
        for (let a = 0; a < 6; a++) {
          const a0 = (a / 6) * Math.PI * 2 + rnd(i, j) * 6, a1 = ((a + 1) / 6) * Math.PI * 2 + rnd(i, j) * 6, r0 = sr * (0.85 + 0.3 * rnd(a, i + j)), r1 = sr * (0.85 + 0.3 * rnd(a + 1, i + j));
          pos.push(px, y + 0.014, -py, px + Math.cos(a0) * r0, y, -(py + Math.sin(a0) * r0), px + Math.cos(a1) * r1, y, -(py + Math.sin(a1) * r1));
          col.push(t.r * tone * 1.12, t.g * tone * 1.12, t.b * tone * 1.12, t.r * tone * 0.74, t.g * tone * 0.74, t.b * tone * 0.74, t.r * tone * 0.74, t.g * tone * 0.74, t.b * tone * 0.74);
        }
        k++;
      }
      // the bed: the lane's own earth under the stones, so the patch fades into the lane (a dark disc read as a hole)
      const by = G(cx, cy) + 0.02, bed = road.clone().multiplyScalar(0.97), segs = 18;
      for (let a = 0; a < segs; a++) {
        const a0 = (a / segs) * Math.PI * 2, a1 = ((a + 1) / segs) * Math.PI * 2;
        pos.push(cx, by, -cy, cx + Math.cos(a0) * Rr * 0.6, by, -(cy + Math.sin(a0) * Rr * 0.6), cx + Math.cos(a1) * Rr * 0.6, by, -(cy + Math.sin(a1) * Rr * 0.6));
        for (let q = 0; q < 3; q++) col.push(bed.r, bed.g, bed.b);
      }
      if (!k) continue;
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      const nrm = g.getAttribute('normal'); for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0); // (flat patches: always lit from above)
      const mesh = new Mesh(g, mat); mesh.receiveShadow = true; mesh.visible = false; scene.add(mesh);
      patches.push({ mesh, x: cx, y: cy });
    }
  }

  function set(grid: Grid, occ: Occupancy, nbrs: number[][], seed: number): void {
    if (!kit) return;
    gridNow = grid; occNow = occ;
    sites = millSites(grid, occ, nbrs, seed);
    cobbles(grid, occ, nbrs);
  }

  /** Turn the wheels (a slow turn, `seconds` of wall time) and show what is near the camera. */
  function update(cam: Vector3, seconds: number, life?: { town: { chimneyMap: ReadonlyMap<number, number>; slotCount: number; roofPlan: { roof(v: number): { rise: number } } }; hour: number; season: Season }): void {
    if (!kit) return;
    if (smoke && life && gridNow && occNow) smoke.update(gridNow, occNow, life.town.chimneyMap, life.town.slotCount, (v) => life.town.roofPlan.roof(v).rise, seconds, life.hour, life.season, cam);
    const n = [0, 0];
    sites.forEach((s) => {
      const d = Math.hypot(cam.x - s.x, cam.y - s.z, cam.z + s.y), lod = d < WHEEL_RING[0] ? 0 : d < WHEEL_RING[1] ? 1 : 2;
      if (lod > 1) return;
      const i = n[lod]!++;
      pose(wheels[lod]!, i, s, -seconds * WHEEL_TURN); pose(frames[lod]!, i, s, 0);
    });
    [0, 1].forEach((l) => { for (const m of [wheels[l]!, frames[l]!]) { m.count = n[l]!; m.visible = n[l]! > 0; m.instanceMatrix.needsUpdate = true; } });
    for (const p of patches) p.mesh.visible = Math.hypot(cam.x - p.x, cam.z + p.y) < COBBLE_RING + 14;
  }
  return { set, update, get sites() { return sites; }, get patches() { return patches.length; }, get vents() { return smoke?.count ?? 0; }, ventList: () => Array.from(smoke?.list ?? []), ventIds: () => smoke?.ids ?? [], patchList: () => patches.map((p) => ({ x: p.x, y: p.y })) };
}
export type VillageView = ReturnType<typeof createVillageView>;
