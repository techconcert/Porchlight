import { BufferGeometry, Float32BufferAttribute, Line, LineBasicMaterial, LineSegments, Mesh, MeshLambertMaterial, Points, PointsMaterial, type Scene } from 'three';
import { PALETTE } from '../config';
import { BAY_DEPTH } from '../town/roads';
import type { TownData } from '../town/data';
import { INTERSECTION, DEAD_END } from '../town/roads';
import type { Graph } from '../town/graph';
import type { Pedestrians, Walker } from '../town/walkers';

const BAY_LEN = 0.5, LINE_W = 0.02, BAY_Y = 0.03;

/** Painted curbside parking bays: an inner line along the lane and two end ticks, one small mesh. */
export function createBays(scene: Scene) {
  const mat = new MeshLambertMaterial({ color: PALETTE.bay, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  let mesh: Mesh | null = null;
  return (data: TownData) => {
    if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh = null; }
    const pos: number[] = [];
    // Grid (x, y) -> world (x, BAY_Y, -y); every rectangle faces up.
    const rect = (cx: number, cy: number, ax: number, ay: number, bx: number, by: number) => {
      const p = [[cx - ax - bx, cy - ay - by], [cx + ax - bx, cy + ay - by], [cx + ax + bx, cy + ay + by], [cx - ax + bx, cy - ay + by]] as const;
      for (const i of [0, 2, 1, 0, 3, 2]) pos.push(p[i]![0], BAY_Y, -p[i]![1]);
    };
    for (const s of data.roads.spots) {
      const hl = BAY_LEN / 2, hd = BAY_DEPTH / 2, t = LINE_W / 2;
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
}

/** Debug overlay (key G): both graphs, parking spots, and a counts panel. */
export function createDebug(scene: Scene, parent: HTMLElement) {
  const panel = document.createElement('div');
  panel.id = 'debug';
  parent.appendChild(panel);
  const mat = (color: number) => new LineBasicMaterial({ color, depthTest: true, transparent: true });
  const roadLines = new LineSegments(new BufferGeometry(), mat(PALETTE.debugRoad));
  const walkLines = new LineSegments(new BufferGeometry(), mat(PALETTE.debugWalk));
  const spotLines = new LineSegments(new BufferGeometry(), mat(PALETTE.debugPark));
  const nodes = new Points(new BufferGeometry(), new PointsMaterial({ size: 4, sizeAttenuation: false, vertexColors: true, depthTest: true }));
  const pathLine = new Line(new BufferGeometry(), mat(PALETTE.hover));
  const all = [roadLines, walkLines, spotLines, nodes, pathLine];
  for (const o of all) { o.renderOrder = 20; o.frustumCulled = false; o.visible = false; scene.add(o); }
  let on = false, base = '', followed: Walker | null = null, shown: unknown = null;
  const Y = 0.1;
  const set = (o: { geometry: BufferGeometry }, pos: number[], col?: number[]) => {
    o.geometry.dispose();
    o.geometry = new BufferGeometry();
    o.geometry.setAttribute('position', new Float32BufferAttribute(pos, 3));
    if (col) o.geometry.setAttribute('color', new Float32BufferAttribute(col, 3));
  };
  const edges = (g: Graph, y: number) => {
    const out: number[] = [];
    g.adj.forEach((es, a) => es.forEach((e) => { if (e.to > a || !g.adj[e.to]!.some((r) => r.to === a)) out.push(g.x[a]!, y, -g.y[a]!, g.x[e.to]!, y, -g.y[e.to]!); }));
    return out;
  };

  function update(data: TownData) {
    if (!on) return;
    const { roads, walks } = data;
    // Lanes show direction: each lane is drawn with a short arrow head at its end.
    const lanes: number[] = [];
    for (const l of roads.lanes) {
      const [ax, ay, bx, by] = l.pts as [number, number, number, number];
      const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, h = 0.1;
      lanes.push(ax, Y, -ay, bx, Y, -by);
      for (const s of [-1, 1]) lanes.push(bx, Y, -by, bx - ux * h + -uy * h * 0.6 * s, Y, -(by - uy * h + ux * h * 0.6 * s));
    }
    set(roadLines, lanes);
    set(walkLines, edges(walks, Y - 0.02));
    const sp: number[] = [];
    for (const s of roads.spots) sp.push(s.x - s.dx * 0.2, Y, -(s.y - s.dy * 0.2), s.x + s.dx * 0.2, Y, -(s.y + s.dy * 0.2), s.x - s.nx * 0.1, Y, -(s.y - s.ny * 0.1), s.x + s.nx * 0.1, Y, -(s.y + s.ny * 0.1));
    set(spotLines, sp);
    const np: number[] = [], nc: number[] = [];
    const color = (hex: number) => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
    roads.kind.forEach((k, i) => { np.push(roads.x[i]!, Y + 0.02, -roads.y[i]!); nc.push(...color(k === INTERSECTION ? PALETTE.hover : k === DEAD_END ? PALETTE.chimney : PALETTE.roofs[1]!)); });
    walks.x.forEach((x, i) => { np.push(x, Y, -walks.y[i]!); nc.push(...color(PALETTE.debugWalk)); });
    set(nodes, np, nc);
    const s = data.stats();
    base = `homes ${s.homes}  workplaces ${s.workplaces}\nresidents ${s.residents}  jobs ${s.jobs}\nhome-work routes ${s.pairs}\nroad nodes ${s.roadNodes} (${s.intersections} junctions, ${s.deadEnds} dead ends)\nparking bays ${s.spots}  sidewalk nodes ${s.walkNodes}`;
    panel.textContent = base;
  }

  /** Per frame while on: pedestrian counts, and the route of one walker (kept until it arrives, then another at random). */
  function frame(peds: Pedestrians) {
    if (!on) return;
    const c = peds.counts();
    panel.textContent = `${base}\nwalking ${c.walking}  at work ${c.atWork}  at home ${c.atHome}`;
    if (!followed || followed.state !== 'walk' || peds.walkers.get(followed.key) !== followed) {
      const walking = [...peds.walkers.values()].filter((w) => w.state === 'walk');
      followed = walking.length ? walking[Math.floor(Math.random() * walking.length)]! : null;
    }
    const route = followed?.route ?? null;
    if (route === shown) return;
    shown = route;
    const pos: number[] = [];
    if (route) for (let i = 0; i < route.pts.length; i += 2) pos.push(route.pts[i]!, Y + 0.03, -route.pts[i + 1]!);
    set(pathLine, pos);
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
