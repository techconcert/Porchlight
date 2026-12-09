import { BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Mesh, MeshLambertMaterial, Object3D, type Scene, type Vector3 } from 'three';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { hash } from '../grid/rng';
import { makeGroundAt } from '../grid/terrain';
import { Builder } from '../theme/geo';
import { theme } from '../theme';
import { withPools } from './pools';

/** Waterwheels: at most MILLS per island, MILL_GAP apart (world units); detail within WHEEL_RING, nothing beyond. Cobble patches show within COBBLE_RING of the camera. */
const MILLS = 3, MILL_GAP = 9, WHEEL_RING = [14, 50] as const, COBBLE_RING = 26, WHEEL_TURN = 0.55, WHEEL_SCALE = 1.45;

export interface MillSite { /** Grid position of the axle, yaw so that local +z points into the river (grid x, y -> world x, -y), ground height. */ x: number; y: number; z: number; yaw: number }

/** Mill sites: a one-storey house with a river cell beside it (not a bridge), picked by hash, spaced out. Pure function of the town and the seed. */
export function millSites(grid: Grid, occ: Occupancy, nbrs: number[][], seed: number): MillSite[] {
  const P = grid.positions, cands: { h: number; r: number }[] = [];
  for (let h = 0; h < grid.vertexCount; h++) {
    if (occ.floors(h) !== 1 || grid.terrain[h] !== 0) continue;
    const r = nbrs[h]!.find((u) => occ.hasRiver(u) && !occ.hasRoad(u) && occ.floors(u) === 0 && grid.terrain[u] === 0);
    if (r !== undefined) cands.push({ h, r });
  }
  cands.sort((a, b) => hash(a.h, seed + 151) - hash(b.h, seed + 151));
  const out: MillSite[] = [];
  for (const { h, r } of cands) {
    if (out.length >= MILLS) break;
    const mx = (P[h * 2]! + P[r * 2]!) / 2, my = (P[h * 2 + 1]! + P[r * 2 + 1]!) / 2, dx = P[r * 2]! - P[h * 2]!, dy = P[r * 2 + 1]! - P[h * 2 + 1]!, l = Math.hypot(dx, dy) || 1;
    if (out.some((m) => Math.hypot(m.x - mx, m.y - my) < MILL_GAP)) continue;
    // the wheel hangs over the river side of the wall; the axle is parallel to the wall (+z into the river: world (dx, -dy))
    const x = mx + (dx / l) * 0.4, y = my + (dy / l) * 0.4;
    out.push({ x, y, z: occ.groundY(r), yaw: Math.atan2(dx / l, dy / l) });
  }
  return out;
}

/** Cobbled lane squares at junctions of three or more arms, and the turning waterwheels of the mills (Hearthmoor; `Theme.village`). */
export function createVillageView(scene: Scene) {
  const kit = theme().village;
  const o = new Object3D();
  const mat = withPools(new MeshLambertMaterial({ vertexColors: true }));
  const mkInst = (fn: (b: Builder, lod: number) => void, lod: number) => {
    const b = new Builder(); fn(b, lod);
    const m = new InstancedMesh(b.geometry(), mat, MILLS); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m); return m;
  };
  const wheels = kit ? [mkInst(kit.wheel, 0), mkInst(kit.wheel, 1)] : [], frames = kit ? [mkInst(kit.frame, 0), mkInst(kit.frame, 1)] : [];
  let sites: MillSite[] = [], patches: { mesh: Mesh; x: number; y: number }[] = [];
  const pose = (m: InstancedMesh, i: number, s: MillSite, spin: number) => { o.position.set(s.x, s.z + kit!.axleY, -s.y); o.rotation.set(0, s.yaw, 0); o.rotateX(spin); o.scale.setScalar(WHEEL_SCALE); o.updateMatrix(); m.setMatrixAt(i, o.matrix); };

  /** Junction cobbles: irregular six-sided stones (a fan of six triangles, lighter in the middle) in a jittered hex lattice, thinning out towards the rim, on a dark bed. */
  function cobbles(grid: Grid, occ: Occupancy, nbrs: number[][]): void {
    for (const p of patches) { scene.remove(p.mesh); p.mesh.geometry.dispose(); }
    patches = [];
    if (!kit) return;
    const P = grid.positions, G = makeGroundAt(grid, occ), tones = kit.cobble.map((c) => new Color(c[0], c[1], c[2]));
    for (let v = 0; v < grid.vertexCount; v++) {
      if (grid.terrain[v] !== 0 || grid.boundary[v] || !occ.hasRoad(v) || occ.hasRiver(v) || occ.isBridge(v) || nbrs[v]!.filter((u) => occ.isLandRoad(u) && grid.terrain[u] === 0).length < 3) continue;
      const cx = P[v * 2]!, cy = P[v * 2 + 1]!, Rr = kit.cobbleRadius, pos: number[] = [], col: number[] = [], rnd = (a: number, b: number) => (hash(a * 131 + b, v + 7) % 10000) / 10000;
      const step = 0.17;
      let k = 0;
      for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) {
        const px = cx + (i + (j & 1) * 0.5) * step + (rnd(i, j) - 0.5) * 0.04, py = cy + j * step * 0.87 + (rnd(j, i + 50) - 0.5) * 0.04, d = Math.hypot(px - cx, py - cy);
        if (d > Rr * (0.9 + 0.2 * rnd(i + 20, j))) continue;
        if (d > Rr * 0.7 && rnd(i, j + 99) < (d / Rr - 0.75) * 2) continue; // the rim frays
        const y = G(px, py) + 0.026, sr = 0.088 + 0.014 * rnd(i, j + 7), t = tones[Math.floor(rnd(j + 3, i) * tones.length)]!, tone = 0.88 + 0.22 * rnd(i + 9, j + 9);
        for (let a = 0; a < 6; a++) {
          const a0 = (a / 6) * Math.PI * 2 + rnd(i, j) * 6, a1 = ((a + 1) / 6) * Math.PI * 2 + rnd(i, j) * 6, r0 = sr * (0.85 + 0.3 * rnd(a, i + j)), r1 = sr * (0.85 + 0.3 * rnd(a + 1, i + j));
          pos.push(px, y + 0.014, -py, px + Math.cos(a0) * r0, y, -(py + Math.sin(a0) * r0), px + Math.cos(a1) * r1, y, -(py + Math.sin(a1) * r1));
          col.push(t.r * tone * 1.12, t.g * tone * 1.12, t.b * tone * 1.12, t.r * tone * 0.74, t.g * tone * 0.74, t.b * tone * 0.74, t.r * tone * 0.74, t.g * tone * 0.74, t.b * tone * 0.74);
        }
        k++;
      }
      // the bed: a dark soft disc under the stones
      const by = G(cx, cy) + 0.02, bed = new Color(0x4d4033), segs = 18;
      for (let a = 0; a < segs; a++) {
        const a0 = (a / segs) * Math.PI * 2, a1 = ((a + 1) / segs) * Math.PI * 2;
        pos.push(cx, by, -cy, cx + Math.cos(a0) * Rr * 0.95, by, -(cy + Math.sin(a0) * Rr * 0.95), cx + Math.cos(a1) * Rr * 0.95, by, -(cy + Math.sin(a1) * Rr * 0.95));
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
    sites = millSites(grid, occ, nbrs, seed);
    cobbles(grid, occ, nbrs);
  }

  /** Turn the wheels (a slow turn, `seconds` of wall time) and show what is near the camera. */
  function update(cam: Vector3, seconds: number): void {
    if (!kit) return;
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
  return { set, update, get sites() { return sites; }, get patches() { return patches.length; }, patchList: () => patches.map((p) => ({ x: p.x, y: p.y })) };
}
export type VillageView = ReturnType<typeof createVillageView>;
