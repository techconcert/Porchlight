/** A navigation graph: nodes with positions (grid space) and weighted directed edges. Used for both roads and sidewalks. */
export interface Edge {
  to: number; cost: number; lane?: number; cross?: boolean;
  /** A crossing: the unit direction of the road it crosses. */
  axis?: [number, number];
  /** Level of the edge's start node (R9-TS-14); an edge whose end is on another level is a change of level (a lift, a ramp). Always 0 today. */
  level?: number;
}
/** `h` gives the road surface height (ground, bridge ramps and decks) at a grid point; absent means flat. */
export interface Graph {
  x: number[]; y: number[]; adj: Edge[][]; h?: (x: number, y: number) => number;
  /** Half the width of the walkable strip at a node (absent: wide enough); walkers keep their sideways shift within it. */
  room?: number[];
  /** Level of each node (R9-TS-14): 0 is the ground; absent means every node is on level 0. Nodes on other levels are for worlds with stacked networks (tubes, bridges); nothing builds them yet. */
  level?: number[];
  /** Height of each node above the ground surface (R13 tubes: storeys up); absent: every node on the surface. */
  lift?: number[];
  /** Absolute height of the nodes that do not stand on the ground (sky bridges, #203); sparse. */
  abs?: (number | undefined)[];
}

export function addNode(g: Graph, x: number, y: number, level = 0): number {
  g.level?.push(level);
  g.lift?.push(0);
  g.x.push(x);
  g.y.push(y);
  g.adj.push([]);
  return g.x.length - 1;
}

/** Walking across a street costs this many times its length, so people cross only when they must. */
export const CROSS_COST = 8;

/** Edge length; 3D where the graph has heights (a level step adds under 2 percent). */
const dist = (g: Graph, a: number, b: number) => {
  const dx = g.x[a]! - g.x[b]!, dy = g.y[a]! - g.y[b]!;
  return g.h ? Math.hypot(dx, dy, g.h(g.x[a]!, g.y[a]!) - g.h(g.x[b]!, g.y[b]!)) : Math.hypot(dx, dy);
};

/** Directed edge with Euclidean cost. */
export function link(g: Graph, a: number, b: number, lane?: number, cross?: boolean): void {
  g.adj[a]!.push({ to: b, cost: dist(g, a, b) * (cross ? CROSS_COST : 1), lane, cross, level: g.level?.[a] ?? 0 });
}

/** Connected-component id per node (follows edges both ways; both graphs are built symmetric or nearly). */
export function components(g: Graph): Int32Array {
  const n = g.x.length, id = new Int32Array(n).fill(-1);
  const rev: number[][] = Array.from({ length: n }, () => []);
  g.adj.forEach((es, a) => es.forEach((e) => rev[e.to]!.push(a)));
  let c = 0;
  for (let s = 0; s < n; s++) {
    if (id[s]! >= 0) continue;
    id[s] = c;
    const stack = [s];
    while (stack.length) {
      const a = stack.pop()!;
      for (const b of [...g.adj[a]!.map((e) => e.to), ...rev[a]!]) if (id[b]! < 0) { id[b] = c; stack.push(b); }
    }
    c++;
  }
  return id;
}

/** Level of node n (0 when the graph has no levels). */
export const levelOf = (g: Graph, n: number): number => g.level?.[n] ?? 0;

/** Options of `astar` (R9-TS-14). */
export interface AstarOpts {
  /** Cost added for every level an edge climbs or drops (default 0: levels are free to change). */
  levelCost?: number;
  /** Search only nodes on these levels (default: all). `from` and `to` must be on one of them. */
  levels?: readonly number[];
}

/** A* with a binary min-heap and a Euclidean heuristic. Returns the node path from..to inclusive, or null. */
export function astar(g: Graph, from: number, to: number, opts: AstarOpts = {}): number[] | null {
  const { levelCost = 0, levels } = opts;
  if (levels && !(levels.includes(levelOf(g, from)) && levels.includes(levelOf(g, to)))) return null;
  const n = g.x.length;
  const gScore = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), closed = new Uint8Array(n);
  const heap: [number, number][] = []; // [f, node]
  const push = (f: number, v: number) => {
    let i = heap.push([f, v]) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p]![0] <= heap[i]![0]) break;
      [heap[p], heap[i]] = [heap[i]!, heap[p]!];
      i = p;
    }
  };
  const pop = (): number => {
    const top = heap[0]![1], last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ; ) {
        let m = i;
        for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c]![0] < heap[m]![0]) m = c;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i]!, heap[m]!];
        i = m;
      }
    }
    return top;
  };
  gScore[from] = 0;
  push(dist(g, from, to), from);
  while (heap.length) {
    const a = pop();
    if (a === to) {
      const path = [a];
      while (prev[path[0]!]! >= 0) path.unshift(prev[path[0]!]!);
      return path;
    }
    if (closed[a]) continue;
    closed[a] = 1;
    for (const e of g.adj[a]!) {
      if (levels && !levels.includes(levelOf(g, e.to))) continue;
      const t = gScore[a]! + e.cost + (levelCost ? levelCost * Math.abs(levelOf(g, e.to) - levelOf(g, a)) : 0);
      if (t < gScore[e.to]!) {
        gScore[e.to] = t;
        prev[e.to] = a;
        push(t + dist(g, e.to, to), e.to);
      }
    }
  }
  return null;
}
