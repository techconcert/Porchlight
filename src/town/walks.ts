import type { Grid } from '../grid/grid';
import { edgeQuads } from '../grid/grid';
import type { Occupancy } from '../grid/occupancy';
import { FLOOR_HEIGHT, QUAD, SIDEWALK_W } from '../config';
import { bridgeShape, BRIDGE_W } from './bridges';
import { addNode, link, type Graph } from './graph';
import type { Building } from './buildings';
import { makeHeightAt } from './heights';

/** The walking line: the middle of the sidewalk strip, as a fraction of a full quad edge from the road vertex. */
const SC = 0.5 - SIDEWALK_W / 2;

export interface WalkGraph extends Graph {
  /** Door node per building id; absent when the door does not open onto a road. */
  doors: Map<number, number>;
  /** Nodes below this index are sidewalk and pier nodes; the rest are doors. */
  sidewalk: number;
  /** Cost of one level change in `astar` (lifts and ramps); set only when the town has tubes. */
  levelCost?: number;
}

/** What a level change costs a walker, in sidewalk length units (R13). */
export const LEVEL_COST = 0.4;

/**
 * Pedestrians. The renderer lays a sidewalk strip along every "arm" from a quad centre to the
 * midpoint of an edge between a road vertex and a non-road vertex, so those centres and
 * midpoints are the nodes and the arms are the edges: walking along both sides of a road, around
 * corners and dead ends. At every intersection (road degree >= 3) each leg gets one crossing between
 * the two quad centres beside it (so at most one zebra per junction approach; legs through all-road quads get none). A building has a door only where a wall faces a sidewalk; it links to the nearest sidewalk node.
 */
export function buildWalkGraph(grid: Grid, occ: Occupancy, nbrs: number[][], buildings: Building[]): WalkGraph {
  const g: WalkGraph = { x: [], y: [], adj: [], doors: new Map(), sidewalk: 0, level: [], h: makeHeightAt(grid, occ) };
  const P = grid.positions, key = new Map<string, number>(), seen = new Set<string>();
  g.room = [];
  /** Node `k` at (x, y); `edge` is the grid edge length it sits on, which sets the width of the sidewalk strip there (a fraction of the quad edge). */
  const get = (k: string, x: number, y: number, edge = Infinity) => {
    let id = key.get(k);
    if (id === undefined) { id = addNode(g, x, y); key.set(k, id); g.room![id] = SIDEWALK_W / 2 * edge; }
    return id;
  };
  // Bilinear point of quad q, measured from corner k: u along k -> k+1, v along k -> k+3 (quad edge = 1).
  const at = (q: number, k: number, u: number, v: number) => {
    const c = [0, 1, 2, 3].map((i) => grid.quads[q * 4 + (k + i) % 4]!);
    const f = (d: number) => (1 - u) * (1 - v) * P[c[0]! * 2 + d]! + u * (1 - v) * P[c[1]! * 2 + d]! + u * v * P[c[2]! * 2 + d]! + (1 - u) * v * P[c[3]! * 2 + d]!;
    return [f(0), f(1)] as const;
  };
  // Nodes sit on the middle of the sidewalk strip: edge nodes at SC along the edge from the road vertex; quad nodes where the strips of that quad meet.
  const centre = (q: number) => {
    const road = [0, 1, 2, 3].map((k) => occ.hasRoad(grid.quads[q * 4 + k]!)), n = road.filter(Boolean).length;
    let p: readonly [number, number];
    if (n === 1) p = at(q, road.indexOf(true), SC * Math.SQRT1_2, SC * Math.SQRT1_2); // on the rounded curb's walking line (quarter circle of radius SC)
    else if (n === 2 && road.some((r, k) => r && road[(k + 1) % 4])) p = at(q, road.findIndex((r, k) => r && road[(k + 1) % 4]), 0.5, SC);
    else if (n === 3) p = at(q, (road.indexOf(false) + 2) % 4, SC, SC);
    else p = at(q, 0, 0.5, 0.5);
    return get(`c${q}`, p[0], p[1], Math.min(...[0, 1, 2, 3].map((k) => { const a = grid.quads[q * 4 + k]!, b = grid.quads[q * 4 + (k + 1) % 4]!; return Math.hypot(P[a * 2]! - P[b * 2]!, P[a * 2 + 1]! - P[b * 2 + 1]!); })));
  };
  const mid = (a: number, b: number) => {
    const r = occ.hasRoad(a) ? a : b, n = r === a ? b : a;
    return get(`m${Math.min(a, b)},${Math.max(a, b)}`, P[r * 2]! + (P[n * 2]! - P[r * 2]!) * SC, P[r * 2 + 1]! + (P[n * 2 + 1]! - P[r * 2 + 1]!) * SC, Math.hypot(P[n * 2]! - P[r * 2]!, P[n * 2 + 1]! - P[r * 2 + 1]!));
  };
  const both = (a: number, b: number, cross = false) => {
    const k = a < b ? `${a},${b}` : `${b},${a}`;
    if (seen.has(k)) return;
    seen.add(k);
    link(g, a, b, undefined, cross);
    link(g, b, a, undefined, cross);
  };

  for (let q = 0; q < grid.quadCount; q++) {
    for (let k = 0; k < 4; k++) {
      const v = grid.quads[q * 4 + k]!;
      if (!occ.hasRoad(v)) continue;
      for (const n of [grid.quads[q * 4 + (k + 1) % 4]!, grid.quads[q * 4 + (k + 3) % 4]!]) if (!occ.hasRoad(n)) both(centre(q), mid(v, n));
    }
  }
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!occ.hasRoad(v) || nbrs[v]!.filter((n) => occ.hasRoad(n)).length < 3) continue;
    for (const w of nbrs[v]!) {
      if (!occ.hasRoad(w) || occ.isBridge(v) || occ.isBridge(w) || occ.isCauseway(v) || occ.isCauseway(w)) continue; // no zebra on a deck or its ramp leg, nor on a causeway
      const [q1, q2] = edgeQuads(grid, v, w);
      if (q2 !== undefined && key.has(`c${q1}`) && key.has(`c${q2}`)) {
        const a = centre(q1!), b = centre(q2), l = Math.hypot(P[w * 2]! - P[v * 2]!, P[w * 2 + 1]! - P[v * 2 + 1]!) || 1, axis: [number, number] = [(P[w * 2]! - P[v * 2]!) / l, (P[w * 2 + 1]! - P[v * 2 + 1]!) / l];
        both(a, b, true);
        for (const [from, to] of [[a, b], [b, a]] as const) { const e = g.adj[from]!.find((x) => x.to === to); if (e) e.axis ??= axis; }
      }
    }
  }
  // Piers (v3 #36): one node per pier vertex, an edge per pier-to-pier grid edge, and a link to the sidewalk node of the edge toward every land road beside a pier (the shore joint, deck flush with the sidewalk).
  // Pedestrians only: the road graph never sees a pier.
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!occ.hasPier(v)) continue;
    const p = get(`p${v}`, P[v * 2]!, P[v * 2 + 1]!);
    for (const n of nbrs[v]!) {
      if (occ.hasPier(n)) { if (n > v && occ.deckEdge(v, n)) both(p, get(`p${n}`, P[n * 2]!, P[n * 2 + 1]!)); }
      else if (occ.isLandRoad(n)) both(p, mid(n, v));
    }
  }
  const sidewalkNodes = g.sidewalk = g.x.length;
  for (const b of buildings) {
    if (!b.door) continue;
    let best = -1, bd = Infinity;
    for (let i = 0; i < sidewalkNodes; i++) {
      const d = Math.hypot(g.x[i]! - b.door.x, g.y[i]! - b.door.y);
      if (d < bd) { bd = d; best = i; }
    }
    if (best < 0) continue;
    const d = addNode(g, b.door.x, b.door.y);
    both(d, best);
    g.doors.set(b.id, d);
  }
  if (occ.hasTubes) addTubes(g, grid, occ, nbrs, buildings);
  if (occ.bridges.length) addBridges(g, grid, occ);
  return g;
}

/** Sky bridges (#203): a chain of nodes along each bridge at its own heights (`abs`), tied to the sidewalk nodes round both landings. */
function addBridges(g: WalkGraph, grid: Grid, occ: Occupancy): void {
  g.abs = [];
  const n0 = g.sidewalk;
  for (const br of occ.bridges) {
    const shape = bridgeShape(grid, occ, br.a, br.b), ids = shape.pts.map((p) => { const id = addNode(g, p.x, p.y); g.abs![id] = p.h; g.room![id] = BRIDGE_W / 2; return id; });
    for (let i = 0; i + 1 < ids.length; i++) both(g, ids[i]!, ids[i + 1]!);
    for (const [end, v] of [[ids[0]!, br.a], [ids[ids.length - 1]!, br.b]] as const) {
      const near: [number, number][] = [];
      for (let i = 0; i < n0; i++) { const d = Math.hypot(g.x[i]! - grid.positions[v * 2]!, g.y[i]! - grid.positions[v * 2 + 1]!); if (d < QUAD * 1.3) near.push([d, i]); }
      near.sort((a, b) => a[0] - b[0]);
      for (const [, i] of near.slice(0, 4)) both(g, end, i);
    }
  }
}

/**
 * Tubes (R13, docs/specs/themes.md "Tubes and levels"): a node per (tube vertex, storey) at level = storey, an edge per grid edge with a tube at the same storey at both ends. A building that a tube touches
 * (a solid cell at the tube vertex and storey) gets a lift shaft: a lobby node on level 0 beside its door (made, with a door, when the building has none on a sidewalk), a landing node per touched storey and a lift edge between each pair of
 * neighbouring levels. The tube node links to the landing of that storey. Level changes cost `LEVEL_COST` each in A*. Deterministic: vertices, storeys and buildings are visited in index order.
 */
function addTubes(g: WalkGraph, grid: Grid, occ: Occupancy, nbrs: number[][], buildings: Building[]): void {
  const P = grid.positions, V = grid.vertexCount, list = occ.tubeList();
  g.lift = g.x.map(() => 0);
  g.levelCost = LEVEL_COST;
  const node = new Map<number, number>(), owner = new Map<number, Building>();
  for (const b of buildings) for (const c of b.cellIds ?? []) owner.set(c, b);
  const tube = (v: number, s: number) => {
    const k = s * V + v;
    let id = node.get(k);
    if (id === undefined) { id = addNode(g, P[v * 2]!, P[v * 2 + 1]!, s); g.lift![id] = s * FLOOR_HEIGHT; node.set(k, id); }
    return id;
  };
  const shaft = new Map<number, { x: number; y: number; at: Map<number, number> }>();
  const landing = (b: Building, v: number, s: number) => {
    let sh = shaft.get(b.id);
    if (!sh) {
      sh = { x: P[v * 2]!, y: P[v * 2 + 1]!, at: new Map() };
      shaft.set(b.id, sh);
      const lobby = addNode(g, sh.x, sh.y, 0);
      g.lift![lobby] = 0;
      sh.at.set(0, lobby);
      const door = g.doors.get(b.id);
      if (door !== undefined) both(g, lobby, door); else g.doors.set(b.id, lobby);
    }
    let n = sh.at.get(s);
    if (n === undefined) {
      n = addNode(g, sh.x, sh.y, s);
      g.lift![n] = s * FLOOR_HEIGHT;
      sh.at.set(s, n);
      const below = [...sh.at.keys()].filter((l) => l < s).sort((a, c) => c - a)[0]!; // (chain lifts level to level: the lobby is always there)
      both(g, n, sh.at.get(below)!);
    }
    return n;
  };
  for (const [v, mask] of list) for (let s = 0; mask >> s; s++) {
    if (!((mask >> s) & 1)) continue;
    const t = tube(v, s);
    for (const w of nbrs[v]!) if (w > v && occ.hasTube(w, s)) both(g, t, tube(w, s));
    for (let u = s + 1; mask >> u; u++) if ((mask >> u) & 1) { both(g, t, tube(v, u)); break; } // a lift shaft joins stacked tubes at one vertex (drawn in render/tubes.ts)
  }
  // Link in a second pass so a landing's lift chain is built from the lowest storey up whatever the visiting order.
  const touches: [number, number, Building][] = [];
  for (const [v, mask] of list) for (let s = 0; mask >> s; s++) if (((mask >> s) & 1) && occ.solid(v, s)) { const b = owner.get(s * V + v); if (b) touches.push([v, s, b]); }
  touches.sort((a, c) => a[1] - c[1] || a[0] - c[0]);
  for (const [v, s, b] of touches) both(g, tube(v, s), landing(b, v, s));
}

function both(g: Graph, a: number, b: number): void {
  link(g, a, b);
  link(g, b, a);
}
