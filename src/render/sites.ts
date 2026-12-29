import { BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Mesh, MeshLambertMaterial, Object3D, type Scene, type Vector3 } from 'three';
import { rowPose } from '../town/sites';
import { SEA_Y } from '../config';
import { Builder } from '../theme/geo';
import { theme } from '../theme';
import { patchesOf, type GroundPatch } from '../theme/sites';
import { withSeason } from './season';
import { withPools } from './pools';
import type { Site } from '../town/sites';
import type { Season } from '../town/season';
import { withSkyOcc } from './skyocc';

/** Distance rings (world units) of the three levels of detail; beyond FAR a site is not drawn (a flat patch has no use in the far view). Instances per mesh. */
const RINGS = [14, 40] as const, FAR = 120, CAP = 12;
const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];

/**
 * Work sites (R9-TS-18): one instanced mesh per (kind, level of detail, variant), the geometry per season built once on demand and swapped when the season turns; plus one merged see-through mesh of the trodden paths and worn patches (fading under snow).
 * Per frame: a distance per site and, only when a site changes level of detail or the season turns, a rewrite of a handful of matrices.
 */
export function createSitesView(scene: Scene) {
  const kit = theme().sites, o = new Object3D(), mat = withSkyOcc(withSeason(withPools(new MeshLambertMaterial({ vertexColors: true })), 'snow'));
  const wearMat = withSkyOcc(withSeason(withPools(new MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })), 'prop'));
  type Slot = { mesh: InstancedMesh; kind: number; lod: number; variant: number; geo: Map<Season, BufferGeometry>; n: number };
  const slots: Slot[] = [];
  const geoOf = (s: Slot, season: Season): BufferGeometry => {
    let g = s.geo.get(season);
    if (!g) { const b = new Builder(); kit!.kinds[s.kind]!.build(b, { lod: s.lod as 0 | 1 | 2, season, variant: s.variant }); g = b.geometry(); s.geo.set(season, g); }
    return g;
  };
  kit?.kinds.forEach((k, ki) => {
    for (let variant = 0; variant < (k.variants ?? 1); variant++) for (let lod = 0; lod < 3; lod++) {
      const m = new InstancedMesh(new BufferGeometry(), mat, CAP);
      m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = lod < 1; m.receiveShadow = true; scene.add(m);
      slots.push({ mesh: m, kind: ki, lod, variant, geo: new Map(), n: 0 });
    }
  });
  // The rowing boats (kinds with `row`): one instanced mesh per (kind, lod), matrices written each frame for the few boats afloat.
  const boats: { mesh: InstancedMesh; kind: number; lod: number }[] = [];
  kit?.kinds.forEach((k, ki) => { if (k.row) for (let lod = 0; lod < 3; lod++) {
    const b = new Builder(); k.row.build(b, { lod: lod as 0 | 1 | 2 });
    const m = new InstancedMesh(b.geometry(), mat, 4); m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = lod < 1; scene.add(m); boats.push({ mesh: m, kind: ki, lod });
  } });
  let sites: readonly Site[] = [], lods: number[] = [], season: Season = 'summer', pathMesh: Mesh | null = null, dirty = true, ground: (x: number, y: number) => number = () => 0;
  const patchCache = new Map<string, readonly GroundPatch[]>();
  const patchList = (s: Site): readonly GroundPatch[] => {
    const id = `${s.kind}|${s.variant}|${season}`;
    let l = patchCache.get(id);
    if (!l) { const b = new Builder(); kit!.kinds[s.kind]!.build(b, { lod: 0, season, variant: s.variant }); patchCache.set(id, l = patchesOf(b)); }
    return l;
  };
  const lodOf = (cam: Vector3, s: Site) => { const d = Math.hypot(cam.x - s.x, cam.y - s.z, cam.z + s.y); return d < RINGS[0] ? 0 : d < RINGS[1] ? 1 : d < FAR ? 2 : -1; };

  /** Worn ground: a soft ribbon of bare earth from the sidewalk to each site and the patches under it, a little above the ground, all with rims that fade into it. */
  function wear(): void {
    if (pathMesh) { scene.remove(pathMesh); pathMesh.geometry.dispose(); pathMesh = null; }
    if (!kit || !sites.length) return;
    const pos: number[] = [], col: number[] = [], c = new Color(kit.path), W = 0.15;
    type P = [number, number, number, number]; // (x, y, z, how solid)
    const tri = (pts: readonly P[], k: { r: number; g: number; b: number }) => { for (const [x, y, z, a] of pts) { pos.push(x, y, z); col.push(k.r, k.g, k.b, a); } };
    for (const s of sites) {
      if (kit.kinds[s.kind]?.rule.near === 'pier') continue; // (the deck is the path)
      const tx = s.x - s.ax, ty = s.y - s.ay, l = Math.hypot(tx, ty) || 1, nx = -ty / l * W, ny = tx / l * W, N = Math.max(2, Math.ceil(l / 0.3));
      for (let i = 0; i < N; i++) {
        const p = (j: number, sg: number): P => { const t = j / N, w = Math.sin(Math.PI * Math.min(1, t * 2.2 + 0.15)) * 0.4 + 0.65, x = s.ax + tx * t + sg * nx * w, y = s.ay + ty * t + sg * ny * w; return [x, ground(x, y) + 0.028, -y, sg ? 0 : 0.95]; };
        const k = 0.9 + 0.2 * ((i * 7 + s.id) % 5) / 5, kc = { r: c.r * k, g: c.g * k, b: c.b * k };
        for (const sg of [-1, 1]) { const q = sg < 0 ? [p(i, -1), p(i, 0), p(i + 1, 0), p(i + 1, -1)] : [p(i, 0), p(i, 1), p(i + 1, 1), p(i + 1, 0)]; tri([q[0]!, q[2]!, q[1]!], kc); tri([q[0]!, q[3]!, q[2]!], kc); }
      }
      // the patches: a solid heart, a ragged rim that fades out
      const ca = Math.cos(s.a), sa = Math.sin(s.a), N2 = 24;
      for (const { rx, rz, c: pc } of patchList(s)) {
        const at = (j: number, f: number, a: number): P => {
          const t = ((j % N2) / N2) * Math.PI * 2, rag = 1 + f * (0.09 * Math.sin(t * 3 + s.id) + 0.07 * Math.sin(t * 7 + s.id * 2.1));
          const lx = Math.cos(t) * rx * f * rag, lz = Math.sin(t) * rz * f * rag;
          return [s.x + lx * ca + lz * sa, s.z + 0.026, -s.y - lx * sa + lz * ca, a];
        };
        const mid: P = [s.x, s.z + 0.026, -s.y, 0.9], kc = { r: pc[0], g: pc[1], b: pc[2] };
        for (let j = 0; j < N2; j++) {
          tri([mid, at(j + 1, 0.65, 0.9), at(j, 0.65, 0.9)], kc);
          tri([at(j, 0.65, 0.9), at(j + 1, 1.18, 0), at(j, 1.18, 0)], kc);
          tri([at(j, 0.65, 0.9), at(j + 1, 0.65, 0.9), at(j + 1, 1.18, 0)], kc);
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 4));
    g.setAttribute('normal', new Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    pathMesh = new Mesh(g, wearMat); pathMesh.receiveShadow = true; pathMesh.frustumCulled = false; pathMesh.raycast = () => {}; scene.add(pathMesh);
  }

  function set(list: readonly Site[], groundAt: (x: number, y: number) => number): void {
    sites = list; lods = list.map(() => -2); dirty = true; ground = groundAt;
    wear();
  }

  function rowBoats(cam: Vector3, hour: number): void {
    for (const bt of boats) bt.mesh.count = 0;
    for (const s of sites) {
      const row = kit!.kinds[s.kind]!.row, p = row && rowPose(s, row, hour);
      if (!row || !p) continue;
      const d = Math.hypot(cam.x - p.x, cam.y - SEA_Y, cam.z + p.y), lod = d < RINGS[0] ? 0 : d < RINGS[1] ? 1 : d < FAR ? 2 : -1;
      const bt = boats.find((x) => x.kind === s.kind && x.lod === lod);
      if (!bt || bt.mesh.count >= 4) continue;
      const t = hour * 60 + s.id;
      o.position.set(p.x, SEA_Y + 0.02 + Math.sin(t * 1.3) * 0.012, -p.y); o.rotation.set(Math.sin(t * 0.9) * 0.03, Math.atan2(p.hy, p.hx), Math.sin(t * 1.1) * 0.02); o.scale.setScalar(1); o.updateMatrix();
      bt.mesh.setMatrixAt(bt.mesh.count++, o.matrix);
    }
    for (const bt of boats) { bt.mesh.visible = bt.mesh.count > 0; bt.mesh.instanceMatrix.needsUpdate = true; }
  }

  /** Pick the level of detail of each site by the camera and (re)write the instance matrices when anything changed. */
  function update(cam: Vector3, now: Season, hour = 12, snow = 0): void {
    if (!kit) return;
    if (boats.length) rowBoats(cam, hour);
    wearMat.opacity = 1 - 0.92 * snow; // (under snow the ground is just snow)
    if (now !== season) { season = now; dirty = true; wear(); }
    for (let i = 0; i < sites.length; i++) { const l = lodOf(cam, sites[i]!); if (l !== lods[i]) { lods[i] = l; dirty = true; } }
    if (!dirty) return;
    dirty = false;
    for (const s of slots) s.n = 0;
    sites.forEach((s, i) => {
      const lod = lods[i]!;
      if (lod < 0) return;
      const slot = slots.find((x) => x.kind === s.kind && x.lod === lod && x.variant === s.variant)!;
      if (slot.n >= CAP) return;
      o.position.set(s.x, s.z, -s.y); o.rotation.set(0, s.a, 0); o.scale.setScalar(1); o.updateMatrix();
      slot.mesh.setMatrixAt(slot.n++, o.matrix);
    });
    for (const s of slots) {
      s.mesh.count = s.n; s.mesh.visible = s.n > 0; s.mesh.instanceMatrix.needsUpdate = true;
      if (s.n > 0) s.mesh.geometry = geoOf(s, season);
    }
  }
  return { set, update, get count() { return sites.length; }, get sites() { return sites; }, get paths() { return !!pathMesh; }, seasons: SEASONS };
}
