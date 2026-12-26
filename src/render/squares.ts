// Which squares of the plan (render/chunks.ts) a region reaches, and for each a hash of what its geometry comes from, so that a square an edit did not reach is not built again (#255).
import { mix, squareKey, SQ } from './chunks';
import type { Grid } from '../grid/grid';
import { SP, type Loop, type Plan, type Region } from './region';

export function* squaresOf(grid: Grid, reg: Region, plan: Plan, loops: Loop[], cell: (v: number) => number = () => 0, size = SQ): Generator<void, Map<string, number>> {
  const out = new Map<string, number>(), P = grid.positions;
  const add = (x: number, z: number, v: number) => { const k = squareKey(x, z, size); out.set(k, mix(out.get(k) ?? 2166136261, v)); };
  // every square a part of the plan's lattice starts in (the coarsest step is 0.42, and it reaches past the outline by less than that)
  const { W, Hh, i0, j0, nodeSd, nodeU } = plan;
  for (let j = 0; j < Hh; j++) {
    for (let i = 0; i < W; i++) {
      const k = j * W + i, d = nodeSd[k]!;
      if (d <= -0.29) continue;
      const x = (i0 + i) * SP, z = (j0 + j) * SP, v = Math.round(nodeU[k]! * 500) * 1009 + Math.round(d * 500);
      add(x, z, v);
      if (x - Math.floor(x / size) * size < 0.45) add(x - 0.45, z, v);
      if (z - Math.floor(z / size) * size < 0.45) add(x, z - 0.45, v);
    }
    if (W > 200 && j % 32 === 31) yield;
  }
  // the outline: its points, and the length of the loop (things along it are spaced by it)
  loops.forEach((L, li) => {
    const len = Math.round(L.len * 200);
    for (let s = 0; s < L.len; s += 0.25) { const p = L.at(s); add(p.x, p.z, mix(mix(mix(li, Math.round(p.x * 500)), Math.round(p.z * 500)), len)); }
  });
  // the cells in and round each square, and the taller walls
  for (const v of reg.cells) {
    const x = P[v * 2]!, z = -P[v * 2 + 1]!, c = mix(v, cell(v)), seen = new Set<string>();
    for (const dx of [-1.5, 0, 1.5]) for (const dz of [-1.5, 0, 1.5]) {
      const k = squareKey(x + dx, z + dz, size);
      if (!seen.has(k) && out.has(k)) { seen.add(k); out.set(k, mix(out.get(k)!, c)); }
    }
    add(x, z, c);
  }
  for (const v of reg.tall) { const k = squareKey(P[v * 2]!, -P[v * 2 + 1]!, size); if (out.has(k)) out.set(k, mix(out.get(k)!, v)); }
  for (const [k, h] of out) out.set(k, mix(h, reg.cells[0]!));
  return out;
}
