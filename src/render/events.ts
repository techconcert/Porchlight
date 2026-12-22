import { AdditiveBlending, BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, Points, PointsMaterial, type Scene, type Vector3 } from 'three';
import type { V } from '../theme/geo';
import { POLE_H } from '../town/festival';
import type { Grid } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { pavePlaza } from '../town/plaza';
import { theme } from '../theme';
import { withPools } from './pools';
import { withSeason } from './season';
import { Builder } from '../theme/geo';
import type { TownEvents } from '../town/events';
import { BOX_STAGES } from '../town/boxes';
import { withSkyOcc } from './skyocc';

/** Stall detail ring: full within the first, simple to the second, nothing beyond (world units). */
const STALL_RING = [14, 60] as const, STALL_CAP = 16;
/** Window boxes: detail rings as for street decor, nothing beyond. */
const BOX_RING = [9, 20] as const, BOX_CAP = 200;
/** Festival things: caps (they exist only during a festival). */
const LANTERN_CAP = 40, STRING_CAP = 40, POLE_CAP = 12;
/** Height of the paving over the grass, and the joint left round each flag (a share of the way to its middle). */
const PAVE_Y = 0.012, JOINT = 0.05;

/** The standing things of the town's occasions, instanced; a mesh with no instance is hidden (no draw call). Grid (x, y) -> world (x, z, -y). */
export function createEventsView(scene: Scene) {
  const mat = withSkyOcc(withSeason(withPools(new MeshLambertMaterial({ vertexColors: true })), 'snow')), o = new Object3D(); // (lamp light falls on these at night, #92; snow lies on them in winter, #84)
  const boxMat = withSkyOcc(withSeason(withPools(new MeshLambertMaterial({ vertexColors: true })), 'prop')); // (the leaves in the window boxes follow the season)
  const glowMat = new MeshBasicMaterial({ vertexColors: true });
  const mk = (b: Builder, cap: number, cast: boolean, material: MeshLambertMaterial | MeshBasicMaterial = mat) => {
    const m = new InstancedMesh(b.geometry(), material, cap);
    m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; m.count = 0; m.visible = false; scene.add(m);
    return m;
  };
  const kit = theme().events;
  const stalls = Array.from({ length: kit.stalls }, (_, v) => [0, 1].map((lod) => { const b = new Builder(); kit.stall(b, v, lod); return mk(b, STALL_CAP, true); }));
  const boxes = Array.from({ length: BOX_STAGES }, (_, s) => Array.from({ length: kit.boxes }, (_, v) => [0, 1].map((lod) => { const b = new Builder(); kit.windowBox(b, s, v, lod); return mk(b, BOX_CAP, false, boxMat); })));
  const show = (m: InstancedMesh, n: number) => { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; };
  // Squares: warm sand-stone flags on a darker bed, one mesh for all of them.
  const paving = new Mesh(new BufferGeometry(), mat);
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
  // Festivals (#86): floating lanterns (they bob), poles, bunting and light strings (the street decor's), and soft halos.
  const dk = theme().props.decor;
  const lanterns = Array.from({ length: kit.lanterns }, (_, v) => { const b = new Builder(), g = new Builder(); kit.floatLantern(b, g, v); return [mk(b, LANTERN_CAP, false), mk(g, LANTERN_CAP, false, glowMat)] as const; });
  const poleB = new Builder(); kit.pole(poleB, POLE_H);
  const poles = mk(poleB, POLE_CAP, true);
  const bunting = Array.from({ length: 3 }, (_, v) => { const b = new Builder(); dk.bunting(b, v, 0); return mk(b, STRING_CAP, false); });
  const cordB = new Builder(), bulbB = new Builder(), bulbs: V[] = dk.lights(cordB, bulbB, 0);
  const cords = mk(cordB, STRING_CAP, false), lit = mk(bulbB, STRING_CAP, false, glowMat);
  const dot = document.createElement('canvas'); dot.width = dot.height = 64;
  const c2 = dot.getContext('2d')!, grad = c2.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)'); grad.addColorStop(0.3, 'rgba(255,255,255,0.35)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  c2.fillStyle = grad; c2.fillRect(0, 0, 64, 64);
  const map = new CanvasTexture(dot);
  const halos = (size: number) => { const p = new Points(new BufferGeometry(), new PointsMaterial({ map, color: theme().palette.lamp, size, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, fog: false })); p.frustumCulled = false; p.visible = false; scene.add(p); return p; };
  const lanternHalo = halos(0.75), stringHalo = halos(0.24);
  const points = (p: Points, xyz: number[]) => { p.geometry.dispose(); p.geometry = new BufferGeometry(); p.geometry.setAttribute('position', new Float32BufferAttribute(xyz, 3)); p.visible = xyz.length > 0; };
  let festival: TownEvents['festival'] = null;

  /** Strings, poles and halos of the festival under way (placed once). */
  function dress(f: TownEvents['festival']): void {
    festival = f;
    const bn = [0, 0, 0], hp: number[] = [];
    let nl = 0;
    for (const s of f?.strings.slice(0, STRING_CAP) ?? []) {
      const mx = (s.ax + s.bx) / 2, my = (s.ay + s.by) / 2, L = Math.hypot(s.bx - s.ax, s.by - s.ay), yaw = Math.atan2(s.by - s.ay, s.bx - s.ax), y = (s.z ?? 0) + POLE_H;
      o.position.set(mx, y, -my); o.rotation.set(0, yaw, 0); o.scale.set(L / dk.stringSpan, 1, 1); o.updateMatrix();
      if (s.kind === 'bunting') bunting[s.variant]!.setMatrixAt(bn[s.variant]!++, o.matrix);
      else {
        cords.setMatrixAt(nl, o.matrix); lit.setMatrixAt(nl++, o.matrix);
        for (const b of bulbs) { const k = b[0] * L / dk.stringSpan; hp.push(mx + Math.cos(yaw) * k, y + b[1], -(my + Math.sin(yaw) * k)); }
      }
    }
    o.scale.set(1, 1, 1);
    bunting.forEach((m, v) => show(m, bn[v]!));
    show(cords, nl); show(lit, nl);
    const ps = f?.poles.slice(0, POLE_CAP) ?? [];
    ps.forEach((p, i) => { o.position.set(p.x, p.z, -p.y); o.rotation.set(0, 0, 0); o.updateMatrix(); poles.setMatrixAt(i, o.matrix); });
    show(poles, ps.length);
    points(stringHalo, hp);
    points(lanternHalo, (f?.floats ?? []).flatMap((l) => [l.x, l.z + 0.09, -l.y]));
  }

  /** Per frame: the lanterns drift and bob, and the halos follow the night level. */
  function animate(seconds: number, night: number): void {
    (lanternHalo.material as PointsMaterial).opacity = 0.15 + 0.75 * night;
    (stringHalo.material as PointsMaterial).opacity = 0.8 * night;
    glowMat.color.setScalar(0.7 + 0.3 * night);
    const n = lanterns.map(() => 0);
    for (const l of festival?.floats ?? []) {
      o.position.set(l.x + Math.sin(seconds * 0.23 + l.phase) * 0.08, l.z + Math.sin(seconds * 1.4 + l.phase) * 0.006, -l.y + Math.cos(seconds * 0.19 + l.phase) * 0.08);
      o.rotation.set(0, l.phase, Math.sin(seconds * 1.1 + l.phase) * 0.05); o.updateMatrix();
      const i = n[l.variant]!++;
      lanterns[l.variant]![0].setMatrixAt(i, o.matrix); lanterns[l.variant]![1].setMatrixAt(i, o.matrix);
    }
    o.rotation.set(0, 0, 0);
    lanterns.forEach((pair, v) => pair.forEach((m) => show(m, n[v]!)));
  }
  let version = -1;
  const cam: [number, number, number] = [1e9, 0, 0];

  function update(ev: TownEvents, c: Vector3, seconds = 0, night = 0): void {
    if (ev.festival !== festival) dress(ev.festival);
    animate(seconds, night);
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
