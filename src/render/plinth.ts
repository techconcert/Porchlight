import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import { LAND, type Grid } from '../grid/grid';
import { groundField, makeSampler, smooth } from '../grid/terrain';
import { TERRAIN_SEG } from '../config';
import { meadowColor } from './meadow';

const ekey = (a: number, b: number) => (a < b ? a * 0x100000 + b : b * 0x100000 + a);

/** Vertices of one quad's slot in the plinth (TERRAIN_SEG^2 cells of two triangles) and of one grid edge's slot in the grid lines (TERRAIN_SEG segments). */
export const PLINTH_SLOT = 6 * TERRAIN_SEG * TERRAIN_SEG, EDGE_SLOT = 2 * TERRAIN_SEG;

/**
 * The land (v4 heights spec 7): a subdivided plinth over every quad, vertex y on the ground field of the quad's four corner heights, smooth normals from the field's gradient
 * (C1 across quad edges, so no creases), and the grid lines on the same ground (+ 1 cm). Every quad and edge owns a fixed slot, so a cut-out (a water cell draws its own ground)
 * collapses its slot to a point and an edit rewrites only the slots it touches. Pure geometry: no renderer needed.
 */
export class Plinth {
  readonly plinth = new BufferGeometry();
  readonly lines = new BufferGeometry();
  readonly holes: Uint8Array;
  private readonly pBase: Float32Array;
  private readonly lBase: Float32Array;
  private readonly segHoles: Uint8Array;
  private readonly segOf = new Map<number, number>();
  private readonly ends: number[] = [];

  /** `groundY(v)`: ground height of a vertex (flat 0 by default); rebind it, then call `setTerrain`, after the levels changed. */
  constructor(private readonly grid: Grid, public groundY: (v: number) => number = () => 0) {
    const Q = grid.quadCount, N = TERRAIN_SEG, S = N + 1, col = new Float32Array(Q * PLINTH_SLOT * 3), c3 = new Color(), sc = new Float32Array(S * S * 3);
    // Colours: the meadow colour at every sample (the function the town's meadow tops use too), so they never depend on the terrain.
    for (let q = 0; q < Q; q++) {
      const pt = this.quadPts(q);
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const x = i / N, y = j / N, w = [(1 - x) * (1 - y), x * (1 - y), x * y, (1 - x) * y];
        meadowColor(w[0]! * pt[0]![0] + w[1]! * pt[1]![0] + w[2]! * pt[2]![0] + w[3]! * pt[3]![0], w[0]! * pt[0]![1] + w[1]! * pt[1]![1] + w[2]! * pt[2]![1] + w[3]! * pt[3]![1], c3).toArray(sc, (j * S + i) * 3);
      }
      let n = 0;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = j * S + i, d = a + S;
        for (const id of [a, a + 1, d + 1, a, d + 1, d]) { col.set(sc.subarray(id * 3, id * 3 + 3), (q * PLINTH_SLOT + n) * 3); n++; }
      }
    }
    this.holes = new Uint8Array(Q);
    this.pBase = new Float32Array(Q * PLINTH_SLOT * 3);
    this.plinth.setAttribute('position', new Float32BufferAttribute(new Float32Array(Q * PLINTH_SLOT * 3), 3));
    this.plinth.setAttribute('normal', new Float32BufferAttribute(new Float32Array(Q * PLINTH_SLOT * 3), 3));
    this.plinth.setAttribute('color', new Float32BufferAttribute(col, 3));
    for (let q = 0; q < Q; q++) {
      for (let e = 0; e < 4; e++) {
        const n = grid.neighbors[q * 4 + e]!;
        if (n !== -1 && n < q) continue; // shared edges once
        const a = grid.quads[q * 4 + e]!, b = grid.quads[q * 4 + (e + 1) % 4]!;
        this.segOf.set(ekey(a, b), this.ends.length / 2);
        this.ends.push(a, b);
      }
    }
    const E = this.ends.length / 2;
    this.lBase = new Float32Array(E * EDGE_SLOT * 3);
    this.segHoles = new Uint8Array(E);
    this.lines.setAttribute('position', new Float32BufferAttribute(new Float32Array(E * EDGE_SLOT * 3), 3));
    this.setTerrain();
    // Quads with any water vertex: the terrain mesh (render/sea.ts, same material) is the meadow there, with the smooth shore as its edge. Cut the plinth out under them from the start.
    for (let q = 0; q < Q; q++) if ([0, 1, 2, 3].some((k) => grid.terrain[grid.quads[q * 4 + k]!] !== LAND)) this.setHole(q, true);
  }

  /** Corner points (grid x, world z) of quad q. */
  private quadPts(q: number): [number, number][] {
    return [0, 1, 2, 3].map((k) => { const v = this.grid.quads[q * 4 + k]!; return [this.grid.positions[v * 2]!, -this.grid.positions[v * 2 + 1]!] as [number, number]; });
  }

  /** Rewrite the plinth and grid lines of `quads` (default: all). Cut-outs stay as they are. */
  setTerrain(quads?: Iterable<number>): void {
    const edges = new Set<number>(), { grid } = this;
    for (const q of quads ?? Array.from({ length: grid.quadCount }, (_, i) => i)) {
      this.fillPlinth(q);
      for (let e = 0; e < 4; e++) edges.add(this.segOf.get(ekey(grid.quads[q * 4 + e]!, grid.quads[q * 4 + (e + 1) % 4]!))!);
    }
    for (const e of edges) this.fillEdge(e);
  }

  /** Cut the plinth and grid lines out under quad q, or put them back. Returns false if nothing changed. */
  setHole(q: number, on: boolean): boolean {
    if (this.holes[q] === +on) return false;
    this.holes[q] = +on;
    const { grid } = this;
    this.commit('plinth', this.pBase, q * PLINTH_SLOT, PLINTH_SLOT, on);
    for (let e = 0; e < 4; e++) {
      const seg = this.segOf.get(ekey(grid.quads[q * 4 + e]!, grid.quads[q * 4 + (e + 1) % 4]!))!;
      this.segHoles[seg] = Math.max(0, this.segHoles[seg]! + (on ? 1 : -1));
      this.commit('lines', this.lBase, seg * EDGE_SLOT, EDGE_SLOT, this.segHoles[seg]! > 0);
    }
    return true;
  }

  /** Copy a slot of the base positions into the geometry, or collapse it to its first point. */
  private commit(which: 'plinth' | 'lines', base: Float32Array, i: number, n: number, hide: boolean): void {
    const attr = this[which].getAttribute('position') as Float32BufferAttribute;
    for (let j = 0; j < n; j++) for (let c = 0; c < 3; c++) attr.array[(i + j) * 3 + c] = hide ? base[i * 3 + c]! : base[(i + j) * 3 + c]!;
    attr.needsUpdate = true;
  }

  private fillPlinth(q: number): void {
    const { grid } = this, pt = this.quadPts(q), h = [0, 1, 2, 3].map((k) => this.groundY(grid.quads[q * 4 + k]!)) as [number, number, number, number];
    const flat = h[0] === h[1] && h[1] === h[2] && h[2] === h[3], at = makeSampler(grid, this.groundY), EPS = 0.02;
    const flip = (pt[1]![1] - pt[0]![1]) * (pt[3]![0] - pt[0]![0]) - (pt[1]![0] - pt[0]![0]) * (pt[3]![1] - pt[0]![1]) >= 0; // wind every triangle so it faces up
    const N = TERRAIN_SEG, S = N + 1, pos = new Float32Array(S * S * 3), nor = new Float32Array(S * S * 3), nrm = this.plinth.getAttribute('normal') as Float32BufferAttribute;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const x = i / N, y = j / N, w = [(1 - x) * (1 - y), x * (1 - y), x * y, (1 - x) * y], k = (j * S + i) * 3;
      pos[k] = w[0]! * pt[0]![0] + w[1]! * pt[1]![0] + w[2]! * pt[2]![0] + w[3]! * pt[3]![0];
      pos[k + 2] = w[0]! * pt[0]![1] + w[1]! * pt[1]![1] + w[2]! * pt[2]![1] + w[3]! * pt[3]![1];
      pos[k + 1] = groundField(h[0], h[1], h[2], h[3], x, y);
      // Normal from the world-space slope of the field (central differences over the neighbouring quads too), so the two quads that share an edge point agree exactly: no shading seams.
      let nx = 0, ny = 1, nz = 0;
      if (!flat) {
        const gx = (at(pos[k]! + EPS, -pos[k + 2]!) - at(pos[k]! - EPS, -pos[k + 2]!)) / (2 * EPS), gz = (at(pos[k]!, -pos[k + 2]! - EPS) - at(pos[k]!, -pos[k + 2]! + EPS)) / (2 * EPS);
        nx = -gx; nz = -gz;
      }
      const l = Math.hypot(nx, ny, nz);
      nor[k] = nx / l; nor[k + 1] = ny / l; nor[k + 2] = nz / l;
    }
    const o = q * PLINTH_SLOT;
    let n = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * S + i, b = a + 1, d = a + S, c = d + 1;
      for (const id of flip ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) {
        for (let m = 0; m < 3; m++) { this.pBase[(o + n) * 3 + m] = pos[id * 3 + m]!; nrm.array[(o + n) * 3 + m] = nor[id * 3 + m]!; }
        n++;
      }
    }
    nrm.needsUpdate = true;
    this.commit('plinth', this.pBase, o, PLINTH_SLOT, this.holes[q] === 1);
  }

  /** The grid line slot of edge e (a to b): TERRAIN_SEG segments on the edge's own ground (smoothstep between its two corners) plus 1 cm. */
  private fillEdge(e: number): void {
    const a = this.ends[e * 2]!, b = this.ends[e * 2 + 1]!, ha = this.groundY(a), hb = this.groundY(b), P = this.grid.positions, o = e * EDGE_SLOT;
    const at = (t: number, out: number) => {
      const k = (o + out) * 3;
      this.lBase[k] = P[a * 2]! + (P[b * 2]! - P[a * 2]!) * t; this.lBase[k + 1] = ha + (hb - ha) * smooth(t) + 0.01; this.lBase[k + 2] = -(P[a * 2 + 1]! + (P[b * 2 + 1]! - P[a * 2 + 1]!) * t);
    };
    for (let i = 0; i < TERRAIN_SEG; i++) { at(i / TERRAIN_SEG, i * 2); at((i + 1) / TERRAIN_SEG, i * 2 + 1); }
    this.commit('lines', this.lBase, o, EDGE_SLOT, this.segHoles[e]! > 0);
  }
}
