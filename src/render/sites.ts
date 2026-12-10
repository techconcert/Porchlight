import { BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Mesh, MeshLambertMaterial, Object3D, type Scene, type Vector3 } from 'three';
import { Builder } from '../theme/geo';
import { theme } from '../theme';
import { withPools } from './pools';
import type { Site } from '../town/sites';
import type { Season } from '../town/season';

/** Distance rings (world units) of the three levels of detail; beyond FAR a site is not drawn (a flat patch has no use in the far view). Instances per mesh. */
const RINGS = [14, 40] as const, FAR = 120, CAP = 12;
const SEASONS: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];

/**
 * Work sites (R9-TS-18): one instanced mesh per (kind, level of detail, variant), the geometry per season built once on demand and swapped when the season turns; plus one merged mesh of the trodden paths.
 * Per frame: a distance per site and, only when a site changes level of detail or the season turns, a rewrite of a handful of matrices.
 */
export function createSitesView(scene: Scene) {
  const kit = theme().sites, o = new Object3D(), mat = withPools(new MeshLambertMaterial({ vertexColors: true }));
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
      m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = lod < 2; m.receiveShadow = true; scene.add(m);
      slots.push({ mesh: m, kind: ki, lod, variant, geo: new Map(), n: 0 });
    }
  });
  let sites: readonly Site[] = [], lods: number[] = [], season: Season = 'summer', pathMesh: Mesh | null = null, dirty = true;
  const lodOf = (cam: Vector3, s: Site) => { const d = Math.hypot(cam.x - s.x, cam.y - s.z, cam.z + s.y); return d < RINGS[0] ? 0 : d < RINGS[1] ? 1 : d < FAR ? 2 : -1; };

  /** The trodden path: a soft ribbon of bare earth from the sidewalk to the spot, a little above the ground. */
  function paths(list: readonly Site[], groundAt: (x: number, y: number) => number): void {
    if (pathMesh) { scene.remove(pathMesh); pathMesh.geometry.dispose(); pathMesh = null; }
    if (!kit || !list.length) return;
    const pos: number[] = [], col: number[] = [], c = new Color(kit.path), W = 0.11;
    for (const s of list) {
      if (kit.kinds[s.kind]?.rule.near === 'pier') continue; // (the deck is the path)
      const tx = s.x - s.ax, ty = s.y - s.ay, l = Math.hypot(tx, ty) || 1, nx = -ty / l * W, ny = tx / l * W, N = Math.max(2, Math.ceil(l / 0.3));
      for (let i = 0; i < N; i++) {
        const a = i / N, b = (i + 1) / N, w0 = Math.sin(Math.PI * Math.min(1, a * 2.2 + 0.15)) * 0.4 + 0.65, w1 = Math.sin(Math.PI * Math.min(1, b * 2.2 + 0.15)) * 0.4 + 0.65;
        const p = (t: number, w: number, sg: number) => { const x = s.ax + tx * t + sg * nx * w, y = s.ay + ty * t + sg * ny * w; return [x, groundAt(x, y) + 0.028, -y]; };
        const q = [p(a, w0, -1), p(a, w0, 1), p(b, w1, 1), p(b, w1, -1)], k = 0.9 + 0.2 * ((i * 7 + s.id) % 5) / 5;
        for (const t of [[0, 1, 2], [0, 2, 3]]) for (const j of t) { pos.push(...q[j]!); col.push(c.r * k, c.g * k, c.b * k); }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('color', new Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const nrm = g.getAttribute('normal'); for (let i = 0; i < nrm.count; i++) nrm.setXYZ(i, 0, 1, 0);
    pathMesh = new Mesh(g, mat); pathMesh.receiveShadow = true; pathMesh.frustumCulled = false; scene.add(pathMesh);
  }

  function set(list: readonly Site[], groundAt: (x: number, y: number) => number): void {
    sites = list; lods = list.map(() => -2); dirty = true;
    paths(list, groundAt);
  }

  /** Pick the level of detail of each site by the camera and (re)write the instance matrices when anything changed. */
  function update(cam: Vector3, now: Season): void {
    if (!kit) return;
    if (now !== season) { season = now; dirty = true; }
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
export type SitesView = ReturnType<typeof createSitesView>;
