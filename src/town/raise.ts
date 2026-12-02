import type { World } from '../world';

/**
 * Raise (`up`) or Lower the terrain at v by one level through `town.edit`, so the quads and data graphs rebuild; a house vertex lifts its whole connected block.
 * Returns the quads whose ground changed (for `view.setTerrain`), or null when the edit is refused.
 */
export function liftTerrain({ grid, occ, town }: Pick<World, 'grid' | 'occ' | 'town'>, nbrs: readonly (readonly number[])[], v: number, up: boolean, now: number): number[] | null {
  const block = [v];
  if (occ.floors(v) > 0) for (let i = 0; i < block.length; i++) for (const n of nbrs[block[i]!]!) if (occ.floors(n) > 0 && !block.includes(n)) block.push(n);
  if (!town.edit(v, 'add', () => (up ? occ.raise(v) : occ.lower(v)), now)) return null;
  if (block.length > 1) town.touch(block);
  const qs = new Set<number>();
  for (const b of block) for (const q of grid.vertexQuads[b]!) qs.add(q);
  return [...qs];
}
