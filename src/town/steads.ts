/** Farmsteads (BuildRules.steads, Frostfjord): a longhouse is a row of 2 to 4 cells along one direction beside a street, with a ring of free yard cells around it. */

/** The row for `head`: the straight line of street-side cells (each `ok`) the most cells long, up to `want` (ties: the first found). */
export function longhouseRow(P: ArrayLike<number>, nbrs: number[][], head: number, want: number, ok: (v: number) => boolean): number[] {
  let best = [head];
  for (const a of nbrs[head]!) {
    if (!ok(a)) continue;
    const row = [head, a];
    while (row.length < want) {
      const last = row[row.length - 1]!, prev = row[row.length - 2]!;
      const ux = P[last * 2]! - P[prev * 2]!, uy = P[last * 2 + 1]! - P[prev * 2 + 1]!, ul = Math.hypot(ux, uy) || 1;
      let next = -1, bc = 0.85;
      for (const m of nbrs[last]!) {
        if (row.includes(m) || !ok(m)) continue;
        const dx = P[m * 2]! - P[last * 2]!, dy = P[m * 2 + 1]! - P[last * 2 + 1]!, c = (dx * ux + dy * uy) / (Math.hypot(dx, dy) * ul || 1);
        if (c > bc) { bc = c; next = m; }
      }
      if (next < 0) break;
      row.push(next);
    }
    if (row.length > best.length) best = row;
  }
  return best;
}
