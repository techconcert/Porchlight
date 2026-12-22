// The player's island tools (#203): raise a patch of new land out of the cloud sea (it joins whatever island it touches), or break a patch away (an island cut in two keeps floating as two).
// Both edit the grid in place (land, seabed, heights); the caller then rebuilds the world's occupancy over it and prunes what may no longer stand. Pure data.
import { growLand, setLand, type Grid } from '../grid/grid';
import { ARCH_PAD, makeSeabed, type Seabed } from '../grid/seabed';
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
const inside = (grid: Grid, v: number) => !grid.boundary[v];

/** One height for every island: land that shares a quad is one ground (two can meet where the smooth shore fills a narrow gap), at the height most of it stood at. */
function level(grid: Grid, land: Uint8Array, step: Int8Array): void {
  const seen = new Uint8Array(grid.vertexCount);
  for (let s = 0; s < grid.vertexCount; s++) {
    if (seen[s] || !land[s]) continue;
    const isle = [s], tally = new Map<number, number>();
    seen[s] = 1;
    for (let i = 0; i < isle.length; i++) {
      const v = isle[i]!;
      tally.set(step[v]!, (tally.get(step[v]!) ?? 0) + 1);
      for (const u of around(grid, v)) if (land[u] && !seen[u]) { seen[u] = 1; isle.push(u); }
    }
    if (tally.size > 1) { const h = [...tally].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]![0]; for (const v of isle) step[v] = h; }
  }
}

/** Set the land and the land's heights; the open sea takes the height of the nearest land. */
export function setLandKeeping(grid: Grid, land: Uint8Array, step: Int8Array, seabed?: Seabed): void {
  level(grid, land, step);
  spread(grid, land, step);
  setLand(grid, land, step, seabed);
}

/** The player's last edits of each grid with the land as it was before, so the opposite tool on the same spot undoes one exactly (smoothing may have filled more than the patch). Not saved. */
const history = new WeakMap<Grid, { v: number; up: boolean; land: Uint8Array; step: Int8Array }[]>();
function undo(grid: Grid, v: number, up: boolean): boolean {
  const list = history.get(grid), top = list?.[list.length - 1];
  if (!top || top.v !== v || top.up === up || top.land[v] !== +up) return false; // (only when it still does what the tool says at v)
  list!.pop();
  setLandKeeping(grid, top.land, top.step);
  return true;
}
function remember(grid: Grid, v: number, up: boolean, was: { land: Uint8Array; step: Int8Array }): void {
  const list = history.get(grid) ?? [];
  history.set(grid, [...list.slice(-15), { v, up, ...was }]);
}

/** Raise land at v: v and every vertex sharing a quad with it. False when there is nothing to raise. */
export function raiseIsland(grid: Grid, v: number): boolean {
  if (undo(grid, v, true)) return true;
  const was = landOf(grid);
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
  grid.seabed = makeSeabed(grid, land, ARCH_PAD);
  growLand(grid, land);
  for (let u = 0; u < grid.vertexCount; u++) if (land[u] && !old[u]) step[u] = h;
  setLandKeeping(grid, land, step, grid.seabed);
  remember(grid, v, true, was);
  return true;
}

/** Break land away at v: the same patch `raiseIsland` raises there (so one undoes the other) falls into the cloud. False when there is no land there. */
export function breakIsland(grid: Grid, v: number): boolean {
  if (undo(grid, v, false)) return true;
  const was = landOf(grid);
  const { land, step } = landOf(grid), drop = around(grid, v).filter((u) => land[u]);
  if (!drop.length) return false;
  for (const u of drop) land[u] = 0;
  setLandKeeping(grid, land, step);
  remember(grid, v, false, was);
  return true;
}
