import { BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Mesh, MeshLambertMaterial, Object3D, type Scene, type Vector3 } from 'three';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { pavePlaza } from '../town/plaza';
import { theme } from '../theme';
import { Builder } from '../theme/geo';
import type { TownEvents } from '../town/events';
import { BOX_STAGES } from '../town/boxes';

/** Stall detail ring: full within the first, simple to the second, nothing beyond (world units). */
const STALL_RING = [14, 60] as const, STALL_CAP = 16;
/** Window boxes: detail rings as for street decor, nothing beyond. */
const BOX_RING = [9, 20] as const, BOX_CAP = 200;
/** Height of the paving over the grass, and the joint left round each flag (a share of the way to its middle). */
const PAVE_Y = 0.012, JOINT = 0.05;

/** The standing things of the town's occasions, instanced; a mesh with no instance is hidden (no draw call). Grid (x, y) -> world (x, z, -y). */
export function createEventsView(scene: Scene) {
  const mat = new MeshLambertMaterial({ vertexColors: true }), o = new Object3D();
  const mk = (b: Builder, cap: number, cast: boolean) => {
    const m = new InstancedMesh(b.geometry(), mat, cap);
    m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m);
    return m;
  };
  const kit = theme().events;
  const stalls = Array.from({ length: kit.stalls }, (_, v) => [0, 1].map((lod) => { const b = new Builder(); kit.stall(b, v, lod); return mk(b, STALL_CAP, true); }));
  const boxes = Array.from({ length: BOX_STAGES }, (_, s) => Array.from({ length: kit.boxes }, (_, v) => [0, 1].map((lod) => { const b = new Builder(); kit.windowBox(b, s, v, lod); return mk(b, BOX_CAP, false); })));
  const show = (m: InstancedMesh, n: number) => { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; };
  // Squares: warm sand-stone flags on a darker bed, one mesh for all of them.
  const paving = new Mesh(new BufferGeometry(), new MeshLambertMaterial({ vertexColors: true }));
  paving.receiveShadow = true; paving.visible = false; scene.add(paving);
  function pave(grid: Grid, occ: Occupancy, plazas: number[][]): void {
    const pos: number[] = [], nor: number[] = [], col: number[] = [], stone = new Color(theme().palette.sidewalk);
    const tri = (pts: number[], y: number, tone: number) => {
      for (let i = 4; i < pts.length; i += 2) for (const [a, b] of [[0, 1], [i - 2, i - 1], [i, i + 1]] as const) { pos.push(pts[a]!, y, -pts[b]!); nor.push(0, 1, 0); col.push(stone.r * tone, stone.g * tone, stone.b * tone); }
    };
    for (const region of plazas) {
      const y = occ.groundY(region[0]!) + PAVE_Y;
      for (const f of pavePlaza(grid, region)) {
        const flag = f.pts.length === 8, cx = flag ? (f.pts[0]! + f.pts[2]! + f.pts[4]! + f.pts[6]!) / 4 : 0, cy = flag ? (f.pts[1]! + f.pts[3]! + f.pts[5]! + f.pts[7]!) / 4 : 0;
        tri(f.pts, y - 0.003, 0.8); // the bed shows in the joints
        tri(flag ? f.pts.map((p, i) => p + ((i % 2 ? cy : cx) - p) * JOINT * 2) : f.pts, y, 0.9 + (f.h % 100) / 800);
      }
    }
    paving.geometry.dispose();
    paving.geometry = new BufferGeometry();
    paving.geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
    paving.geometry.setAttribute('normal', new Float32BufferAttribute(nor, 3));
    paving.geometry.setAttribute('color', new Float32BufferAttribute(col, 3));
    paving.visible = pos.length > 0;
  }
  let version = -1;
  const cam: [number, number, number] = [1e9, 0, 0];

  function update(ev: TownEvents, c: Vector3): void {
    if (ev.version === version && Math.hypot(c.x - cam[0], c.y - cam[1], c.z - cam[2]) < 0.3) return;
    version = ev.version; cam[0] = c.x; cam[1] = c.y; cam[2] = c.z;
    const n = stalls.map(() => [0, 0]);
    for (const s of ev.stalls) {
      const d = Math.hypot(c.x - s.x, c.y - (s.z ?? 0), c.z + s.y), lod = d < STALL_RING[0] ? 0 : d < STALL_RING[1] ? 1 : 2;
      if (lod > 1 || n[s.variant]![lod]! >= STALL_CAP) continue;
      o.position.set(s.x, s.z ?? 0, -s.y); o.rotation.set(0, Math.atan2(s.dx, -s.dy), 0); o.updateMatrix();
      stalls[s.variant]![lod]!.setMatrixAt(n[s.variant]![lod]!++, o.matrix);
    }
    stalls.forEach((ls, v) => ls.forEach((m, l) => show(m, n[v]![l]!)));
    const bn = boxes.map((vs) => vs.map(() => [0, 0]));
    for (const p of ev.boxes) {
      const d = Math.hypot(c.x - p.x, c.y - (p.z ?? 0), c.z + p.y), lod = d < BOX_RING[0] ? 0 : d < BOX_RING[1] ? 1 : 2;
      if (lod > 1 || bn[p.stage]![p.variant]![lod]! >= BOX_CAP) continue;
      o.position.set(p.x, p.z ?? 0, -p.y); o.rotation.set(0, Math.atan2(p.nx, -p.ny), 0); o.updateMatrix();
      boxes[p.stage]![p.variant]![lod]!.setMatrixAt(bn[p.stage]![p.variant]![lod]!++, o.matrix);
    }
    boxes.forEach((vs, s) => vs.forEach((ls, v) => ls.forEach((m, l) => show(m, bn[s]![v]![l]!))));
  }
  return { update, pave };
}
