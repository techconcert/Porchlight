import type { Grid } from './grid';

/** Test helper: the vertex nearest the island's centre (always buildable land, far from the coast). */
export function centreVertex(g: Grid): number {
  let best = 0, bd = Infinity;
  for (let v = 0; v < g.vertexCount; v++) { const d = Math.hypot(g.positions[v * 2]!, g.positions[v * 2 + 1]!); if (d < bd) { bd = d; best = v; } }
  return best;
}
