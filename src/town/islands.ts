// The player's island tools (#203): raise a patch of new land out of the cloud sea (it joins whatever island it touches), or break a patch away (an island cut in two keeps floating as two).
// Both edit the grid in place (land, seabed, heights); the caller then rebuilds the world's occupancy over it and prunes what may no longer stand. Pure data.
import { growLand, setLand, type Grid } from '../grid/grid';
import { makeSeabed } from '../grid/seabed';
import { LEVEL_H } from '../config';
import { hash } from '../grid/rng';
import { islandsOf } from './bridges';

/** The land mask and height step of every vertex, read back from the grid. */
export function landOf(grid: Grid): { land: Uint8Array; step: Int8Array } {
  return { land: Uint8Array.from(grid.terrain, (t) => +(t === 0)), step: Int8Array.from(grid.lift!, (h) => Math.round(h / LEVEL_H)) };
}

/** Give every open-sea vertex the height of the nearest land (so a bridge, a dock or a stilt house at an edge stands at its island's height). */
function spread(grid: Grid, land: Uint8Array, step: Int8Array): void {
  const queue: number[] = [], seen = land.slice();
  for (let v = 0; v < grid.vertexCount; v++) if (land[v]) queue.push(v);
  for (let i = 0; i < queue.length; i++) {
    const v = queue[i]!;
    for (const q of grid.vertexQuads[v]!) for (let k = 0; k < 4; k++) { const u = grid.quads[q * 4 + k]!; if (!seen[u]) { seen[u] = 1; step[u] = step[v]!; queue.push(u); } }
  }
}

const around = (grid: Grid, v: number): number[] => [...new Set(grid.vertexQuads[v]!.flatMap((q) => [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]!)))];
const beside = (grid: Grid, v: number): number[] => [...new Set(grid.vertexQuads[v]!.flatMap((q) => { const k = [0, 1, 2, 3].find((i) => grid.quads[q * 4 + i] === v)!; return [grid.quads[q * 4 + (k + 1) % 4]!, grid.quads[q * 4 + (k + 3) % 4]!]; }))];
const inside = (grid: Grid, v: number) => !grid.boundary[v];

/** Set the land and the land's heights; the open sea takes the height of the nearest land. */
export function setLandKeeping(grid: Grid, land: Uint8Array, step: Int8Array): void {
  spread(grid, land, step);
  setLand(grid, land, step);
}

/** Raise land at v: v and every vertex sharing a quad with it. False when there is nothing to raise. */
export function raiseIsland(grid: Grid, v: number): boolean {
  const { land, step } = landOf(grid), add = around(grid, v).filter((u) => inside(grid, u) && !land[u]);
  if (!add.length) return false;
  const old = land.slice(), isle = islandsOf(grid);
  for (const u of add) land[u] = 1;
  // one height for the island it is now part of: that of its biggest old piece, else a new one picked by the place
  const touching = new Map<number, number>();
  for (const u of add) for (const n of around(grid, u)) if (old[n]) touching.set(isle[n]!, 0);
  for (let u = 0; u < grid.vertexCount; u++) if (old[u] && touching.has(isle[u]!)) touching.set(isle[u]!, touching.get(isle[u]!)! + 1);
  let h: number;
  if (touching.size) {
    const big = [...touching].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]![0], u = isle.indexOf(big);
    h = step[u]!;
    for (let w = 0; w < grid.vertexCount; w++) if (old[w] && touching.has(isle[w]!)) step[w] = h;
  } else h = (hash(v, 77) % 7) - 3;
  for (const u of add) step[u] = h;
  grid.seabed = makeSeabed(grid, land);
  growLand(grid, land);
  for (let u = 0; u < grid.vertexCount; u++) if (land[u] && !old[u]) step[u] = h;
  setLandKeeping(grid, land, step);
  return true;
}

/** Break land away at v: v and its four neighbours fall into the cloud. False when there is no land there. */
export function breakIsland(grid: Grid, v: number): boolean {
  const { land, step } = landOf(grid), drop = [v, ...beside(grid, v)].filter((u) => land[u]);
  if (!drop.length) return false;
  for (const u of drop) land[u] = 0;
  setLandKeeping(grid, land, step);
  return true;
}
