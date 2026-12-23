// Kit v2 shell helpers (M0): one triangulated surface mesh from an outline and a height field, and the closed slab under it.
import { Mesh } from './mesh';
import { earClip, type V2 } from './poly';

/**
 * Height-field surface over a simple outline: the outline is ear-clipped, then every triangle is split in four (shared edge midpoints, so no T-junction) until no edge is longer than `maxEdge`.
 * Vertices are (x, h(x, z), z); triangles face up. The boundary of the mesh is exactly the outline polyline. Holes (courtyards) and snapping to ridge lines are M1.
 */
export function surfaceMesh(outline: readonly V2[], h: (x: number, z: number) => number, maxEdge = 0.18): Mesh {
  let pts: V2[] = outline.map((p) => [p[0], p[1]]), tris = earClip(pts);
  let longest = 0; for (const t of tris) for (let k = 0; k < 3; k++) { const a = pts[t[k]!]!, b = pts[t[(k + 1) % 3]!]!; longest = Math.max(longest, Math.hypot(a[0] - b[0], a[1] - b[1])); }
  const levels = Math.min(7, Math.max(0, Math.ceil(Math.log2(longest / maxEdge))));
  for (let l = 0; l < levels; l++) {
    const midOf = new Map<number, number>(), np = pts.slice(), nt: [number, number, number][] = [], N = pts.length;
    const mid = (a: number, b: number) => { const k = Math.min(a, b) * N + Math.max(a, b); let i = midOf.get(k); if (i === undefined) { i = np.push([(pts[a]![0] + pts[b]![0]) / 2, (pts[a]![1] + pts[b]![1]) / 2]) - 1; midOf.set(k, i); } return i; };
    for (const [a, b, c] of tris) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); nt.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]); }
    pts = np; tris = nt;
  }
  const m = new Mesh(); for (const p of pts) m.vertex(p[0], h(p[0], p[1]), p[1]);
  // earClip returns counter-clockwise in (x, z); with y up that faces down, so reverse once
  for (const [a, b, c] of tris) m.tri(a, c, b);
  return m;
}

/** Close a surface mesh into a solid slab `drop` thick: the surface on top, a copy `drop` lower underneath, and a wall along the open boundary (shared vertices at the rim, so no seam). */
export function slabUnder(top: Mesh, drop: number): Mesh {
  const m = new Mesh(), N = top.vertexCount;
  for (let i = 0; i < N; i++) m.vertex(top.pos[i * 3]!, top.pos[i * 3 + 1]!, top.pos[i * 3 + 2]!);
  for (let i = 0; i < N; i++) m.vertex(top.pos[i * 3]!, top.pos[i * 3 + 1]! - drop, top.pos[i * 3 + 2]!);
  for (let i = 0; i < top.idx.length; i += 3) { m.tri(top.idx[i]!, top.idx[i + 1]!, top.idx[i + 2]!); m.tri(top.idx[i]! + N, top.idx[i + 2]! + N, top.idx[i + 1]! + N); }
  // the boundary edges of the top run a to b; the wall quad faces away from the surface interior
  for (const [a, b] of top.edgeReport().open) m.quad(a, a + N, b + N, b);
  if (m.volume() < 0) m.flip();
  return m;
}
