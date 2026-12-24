import { BufferGeometry, DoubleSide, Float32BufferAttribute, Line, LineBasicMaterial, LineSegments, Mesh, MeshDepthMaterial, MeshLambertMaterial, Points, PointsMaterial, type Scene } from 'three';
import { BAY_L, BAY_W, SIDEWALK_M } from '../config';
import { theme } from '../theme';
import { Builder } from '../theme/geo';
import type { TownData } from '../town/data';
import { INTERSECTION, DEAD_END } from '../town/roads';
import type { Graph } from '../town/graph';
import type { Pedestrians, Walker } from '../town/walkers';
import type { Car, Traffic } from '../town/traffic';
import { withSkyOcc } from './skyocc';
import { standIn } from './standins';

const LINE_W = 0.03, BAY_Y = 0.03;
/** Surface height of a graph at a grid point (0 on a flat town). */
const hAt = (g: Graph, x: number, y: number) => g.h ? g.h(x, y) : 0;

/** Painted curbside parking bays: an inner line along the lane and two end ticks, one small mesh. */
export function createBays(scene: Scene) {
  const mat = withSkyOcc(new MeshLambertMaterial({ color: theme().palette.bay, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  let mesh: Mesh | null = null;
  const hitch = theme().build.lane && theme().props.hitch;
  const hmat = hitch ? withSkyOcc(new MeshLambertMaterial({ vertexColors: true })) : null;
  const hdepth = hmat ? new MeshDepthMaterial() : undefined; // (its own, so its depth shader is built by the stand-in, see standins.ts)
  const draw = (data: TownData) => {
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; }
    if (hitch && hmat) {
      // An unpaved lane (Hearthmoor): a bay is a hitching rail and a trough on the verge side of the lane, built by the theme in a local frame (x along the bay, z towards the road, y up).
      const b = new Builder(), xf0 = b.xf;
      for (const s of data.roads.spots) {
        if (s.garage) continue;
        const m = s.dx * s.ny - s.nx * s.dy < 0 ? -1 : 1; // (never a mirrored frame: it would turn every part inside out)
        b.xf = (p) => { const gx = s.x + s.dx * m * p[0] - s.nx * p[2], gy = s.y + s.dy * m * p[0] - s.ny * p[2]; return xf0([gx, p[1] + hAt(data.roads, s.x, s.y), -gy]); };
        hitch(b, (s.x * 7 + s.y * 13) | 0);
      }
      if (b.triangles) { mesh = new Mesh(b.geometry(), hmat); mesh.castShadow = true; mesh.receiveShadow = true; mesh.customDepthMaterial = hdepth; scene.add(mesh); }
      return;
    }
    const pos: number[] = [];
    // Grid (x, y) -> world (x, BAY_Y, -y); every rectangle faces up.
    const rect = (cx: number, cy: number, ax: number, ay: number, bx: number, by: number) => {
      const p = [[cx - ax - bx, cy - ay - by], [cx + ax - bx, cy + ay - by], [cx + ax + bx, cy + ay + by], [cx - ax + bx, cy - ay + by]] as const;
      for (const i of [0, 2, 1, 0, 3, 2]) pos.push(p[i]![0], BAY_Y + hAt(data.roads, p[i]![0], p[i]![1]), -p[i]![1]);
    };
    for (const s of data.roads.spots) {
      if (s.garage) continue;
      const hl = BAY_L / 2, hd = BAY_W / 2, t = LINE_W / 2;
      const px = s.x - s.nx * (hd - t), py = s.y - s.ny * (hd - t); // road-side line
      rect(px, py, s.dx * hl, s.dy * hl, s.nx * t, s.ny * t);
      for (const e of [-1, 1]) rect(s.x + s.dx * (hl - t) * e, s.y + s.dy * (hl - t) * e, s.dx * t, s.dy * t, s.nx * hd, s.ny * hd);
    }
    if (!pos.length) return;
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    mesh = new Mesh(geo, mat);
    mesh.receiveShadow = true;
    scene.add(mesh);
  };
  return Object.assign(draw, { standIns: () => [hmat ? Object.assign(standIn(hmat, { position: 3, normal: 3, color: 3 }, true, true), { customDepthMaterial: hdepth }) : standIn(mat, { position: 3, normal: 3 }, false, true)] });
}

/** Zebra crossings: cream stripes along the road, laid across it, on every walk-graph edge that crosses a street. One small mesh. */
export function createCrossings(scene: Scene) {
  const mat = withSkyOcc(new MeshLambertMaterial({ color: theme().palette.trim, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  let mesh: Mesh | null = null;
  if (theme().build.lane) return Object.assign((_: TownData) => undefined, { standIns: () => [] }); // unpaved lanes have no painted crossings
  const draw = (data: TownData) => {
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; }
    const { walks: g } = data, pos: number[] = [], laid: [number, number, number][] = [], Y = 0.026, HALF_W = 0.04, HALF_L = 0.17, STEP = 0.16, EDGE = SIDEWALK_M / 2 + 0.03;
    let zebra = 0;
    g.adj.forEach((es, a) => es.forEach((e) => {
      if (!e.cross || !e.axis || e.to < a) return;
      // Stripes lie exactly along the road (not across the walking line, which is skew on the relaxed grid, so they fanned out at corners).
      const dx = g.x[e.to]! - g.x[a]!, dy = g.y[e.to]! - g.y[a]!, [rx, ry] = e.axis, side = dx * -ry + dy * rx < 0 ? -1 : 1, px = -ry * side, py = rx * side, len = dx * px + dy * py;
      const n = Math.floor((len - 2 * EDGE) / STEP);
      for (let i = 0; i <= n; i++) {
        const t = (len - n * STEP) / 2 + i * STEP, cx = g.x[a]! + (dx * t) / len, cy = g.y[a]! + (dy * t) / len;
        // (two crossings of a sharp junction would lay their stripes over each other and fan into a chevron: the first one keeps the spot)
        if (laid.some(([x, y, z]) => z !== zebra && Math.hypot(x - cx, y - cy) < 2 * HALF_L)) continue;
        laid.push([cx, cy, zebra]);
        const at = (w: number, l: number) => [cx + px * w + rx * l, cy + py * w + ry * l] as const;
        const p = [at(-HALF_W, -HALF_L), at(-HALF_W, HALF_L), at(HALF_W, HALF_L), at(HALF_W, -HALF_L)];
        for (const k of [0, 1, 2, 0, 2, 3]) pos.push(p[k]![0], Y + hAt(g, p[k]![0], p[k]![1]), -p[k]![1]);
      }
      zebra++;
    }));
    if (!pos.length) return;
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    mesh = new Mesh(geo, mat);
    mesh.receiveShadow = true;
    scene.add(mesh);
  };
  return Object.assign(draw, { standIns: () => [standIn(mat, { position: 3, normal: 3 }, false, true)] });
}

/** Debug overlay (key G): both graphs, parking spots, and a counts panel. */
export function createDebug(scene: Scene, parent: HTMLElement) {
  const panel = document.createElement('div');
  panel.id = 'debug';
  parent.appendChild(panel);
  const mat = (color: number) => new LineBasicMaterial({ color, depthTest: true, transparent: true });
  const roadLines = new LineSegments(new BufferGeometry(), mat(theme().palette.debugRoad));
  const walkLines = new LineSegments(new BufferGeometry(), mat(theme().palette.debugWalk));
  const spotLines = new LineSegments(new BufferGeometry(), mat(theme().palette.debugPark));
  const nodes = new Points(new BufferGeometry(), new PointsMaterial({ size: 4, sizeAttenuation: false, vertexColors: true, depthTest: true }));
  const pathLine = new Line(new BufferGeometry(), mat(theme().palette.hover));
  const carLine = new Line(new BufferGeometry(), mat(theme().palette.tail));
  const junctions = new Points(new BufferGeometry(), new PointsMaterial({ size: 12, sizeAttenuation: false, vertexColors: true, depthTest: false }));
  const all = [roadLines, walkLines, spotLines, nodes, pathLine, carLine, junctions];
  for (const o of all) { o.renderOrder = 20; o.frustumCulled = false; o.visible = false; scene.add(o); }
  let on = false, base = '', followed: Walker | null = null, shown: unknown = null, data0: TownData | null = null, car: Car | null = null, carShown: unknown = null;
  const Y = 0.1;
  const set = (o: { geometry: BufferGeometry }, pos: number[], col?: number[]) => {
    o.geometry.dispose();
    o.geometry = new BufferGeometry();
    o.geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
    if (col) o.geometry.setAttribute('color', new Float32BufferAttribute(col, 3));
  };
  const edges = (g: Graph, y: number) => {
    const out: number[] = [];
    g.adj.forEach((es, a) => es.forEach((e) => { if (e.to > a || !g.adj[e.to]!.some((r) => r.to === a)) out.push(g.x[a]!, y + hAt(g, g.x[a]!, g.y[a]!), -g.y[a]!, g.x[e.to]!, y + hAt(g, g.x[e.to]!, g.y[e.to]!), -g.y[e.to]!); }));
    return out;
  };

  function update(data: TownData) {
    if (!on) return;
    data0 = data;
    const { roads, walks } = data;
    // Lanes show direction: each lane is drawn with a short arrow head at its end.
    const lanes: number[] = [];
    for (const l of roads.lanes) {
      const [ax, ay, bx, by] = l.pts as [number, number, number, number];
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, h = 0.1;
      const za = Y + hAt(roads, ax, ay), zb = Y + hAt(roads, bx, by);
      lanes.push(ax, za, -ay, bx, zb, -by);
      for (const s of [-1, 1]) lanes.push(bx, zb, -by, bx - ux * h + -uy * h * 0.6 * s, zb, -(by - uy * h + ux * h * 0.6 * s));
    }
    set(roadLines, lanes);
    set(walkLines, edges(walks, Y - 0.02));
    const sp: number[] = [];
    for (const s of roads.spots) { const y = Y + hAt(roads, s.x, s.y); sp.push(s.x - s.dx * 0.2, y, -(s.y - s.dy * 0.2), s.x + s.dx * 0.2, y, -(s.y + s.dy * 0.2), s.x - s.nx * 0.1, y, -(s.y - s.ny * 0.1), s.x + s.nx * 0.1, y, -(s.y + s.ny * 0.1)); }
    set(spotLines, sp);
    const np: number[] = [], nc: number[] = [];
    const color = (hex: number) => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
    roads.kind.forEach((k, i) => { np.push(roads.x[i]!, Y + 0.02 + hAt(roads, roads.x[i]!, roads.y[i]!), -roads.y[i]!); nc.push(...color(k === INTERSECTION ? theme().palette.hover : k === DEAD_END ? theme().palette.chimney : theme().palette.roofs[1]!)); });
    walks.x.forEach((x, i) => { np.push(x, Y + hAt(walks, x, walks.y[i]!), -walks.y[i]!); nc.push(...color(theme().palette.debugWalk)); });
    set(nodes, np, nc);
    const s = data.stats();
    base = `homes ${s.homes}  workplaces ${s.workplaces}\nresidents ${s.residents}  jobs ${s.jobs}\nhome-work routes ${s.pairs}\nroad nodes ${s.roadNodes} (${s.intersections} junctions, ${s.deadEnds} dead ends)\nparking bays ${s.spots}  sidewalk nodes ${s.walkNodes}`;
    panel.textContent = base;
  }

  /** Per frame while on: pedestrian and car counts, junction queues, the route of one walker and one car (kept until they arrive, then another at random). */
  function frame(peds: Pedestrians, traffic: Traffic) {
    if (!on || !data0) return;
    const c = peds.counts(), t = traffic.counts();
    // Junction markers: green free, amber a car in the box, red cars waiting at the lines.
    const jp: number[] = [], jc: number[] = [], lines: string[] = [];
    const color = (hex: number) => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
    const node = new Map(data0.roads.vertex.map((v, i) => [v, i]));
    for (const [v, b] of traffic.boxes) {
      const n = node.get(v);
      if (n === undefined) continue;
      jp.push(data0.roads.x[n]!, Y + 0.15 + hAt(data0.roads, data0.roads.x[n]!, data0.roads.y[n]!), -data0.roads.y[n]!);
      jc.push(...color(b.queue.length ? theme().palette.debugRoad : b.occ ? theme().palette.hover : theme().palette.debugWalk));
      if (b.occ || b.queue.length) lines.push(`junction ${v}: ${b.occ ? `car ${b.occ.id} in box` : 'clear'}, queue [${b.queue.map((q) => q.id).join(' ')}]`);
    }
    set(junctions, jp, jc);
    panel.textContent = `${base}\nwalking ${c.walking}  driving ${c.driving}  at work ${c.atWork}  at home ${c.atHome}\ncars driving ${t.driving}  parked ${t.parked}\n${lines.slice(0, 6).join('\n')}`;
    if (!followed || followed.state !== 'walk' || peds.walkers.get(followed.key) !== followed) {
      const walking = [...peds.walkers.values()].filter((w) => w.state === 'walk');
      followed = walking.length ? walking[Math.floor(Math.random() * walking.length)]! : null;
    }
    const route = followed?.route ?? null;
    if (route !== shown) {
      shown = route;
      const pos: number[] = [];
      if (route) for (let i = 0; i < route.pts.length; i += 2) pos.push(route.pts[i]!, Y + 0.03 + (route.hs?.[i / 2] ?? 0), -route.pts[i + 1]!);
      set(pathLine, pos);
    }
    if (!car || car.state !== 'drive' || traffic.cars.get(car.id) !== car) {
      const driving = [...traffic.cars.values()].filter((x) => x.state === 'drive');
      car = driving.length ? driving[Math.floor(Math.random() * driving.length)]! : null;
    }
    const cr = car?.route ?? null;
    if (cr !== carShown) {
      carShown = cr;
      const pos: number[] = [];
      if (cr) for (let i = 0; i < cr.pts.length; i += 2) pos.push(cr.pts[i]!, Y + 0.05 + (cr.hs?.[i / 2] ?? 0), -cr.pts[i + 1]!);
      set(carLine, pos);
    }
  }

  return {
    update,
    frame,
    toggle(data: TownData) {
      on = !on;
      for (const o of all) o.visible = on;
      panel.style.display = on ? 'block' : 'none';
      update(data);
    },
    get on() { return on; },
  };
}
