import type { Grid } from '../grid/grid';

/**
 * Continuous outlines across cells (issue #28). The bilinear warp keeps the two lines through a cell's centre straight, but where two cells meet the street (a wall, a kerb, a bank) turns
 * by the angle between their lines: a kink at every cell edge. Each cell therefore bends its two centre lines sideways so they leave the edge midpoint along the bisector of the two
 * cells' directions, which the neighbour does too (the ends stay where they are, so the cells still meet exactly). `tg` is tan of the turn at each canonical edge; the cell's point
 * (X, Y) is moved by `bend`. Returns null when nothing bends (no neighbour, straight).
 */
export function bendField(grid: Grid, q: number, vid: number[], gx: number[], gy: number[]): ((X: number, Y: number, out: number[]) => void) | null {
  const gp = grid.positions;
  const cen = (c: number) => { let x = 0, y = 0; for (let k = 0; k < 4; k++) { x += gp[grid.quads[c * 4 + k]! * 2]! / 4; y += gp[grid.quads[c * 4 + k]! * 2 + 1]! / 4; } return [x, y] as const; };
  const [cx, cy] = cen(q), tg = [0, 0, 0, 0];
  for (let e = 0; e < 4; e++) {
    const u = vid[e]!, w = vid[(e + 1) % 4]!, n = grid.vertexQuads[u]!.find((c) => c !== q && [0, 1, 2, 3].some((k) => grid.quads[c * 4 + k] === w));
    if (n === undefined) continue;
    const mx = (gp[u * 2]! + gp[w * 2]!) / 2, my = (gp[u * 2 + 1]! + gp[w * 2 + 1]!) / 2, [nx, ny] = cen(n);
    const l1 = Math.hypot(mx - cx, my - cy), l2 = Math.hypot(mx - nx, my - ny);
    const ax = (mx - cx) / l1, ay = (my - cy) / l1, bx = (nx - mx) / l2, by = (ny - my) / l2; // direction of the street through this cell at the edge midpoint, and through the neighbour
    const tx = ax + bx, ty = ay + by; // bisector (outward from this cell)
    tg[e] = Math.max(-0.2, Math.min(0.2, (ax * ty - ay * tx) / (ax * tx + ay * ty || 1e-9)));
  }
  if (tg.every((t) => Math.abs(t) < 1e-4)) return null;
  const mid = (i: number, j: number): [number, number] => [(gx[i]! + gx[j]!) / 2, (gy[i]! + gy[j]!) / 2];
  const m0 = mid(0, 1), m1 = mid(1, 2), m2 = mid(2, 3), m3 = mid(3, 0);
  const la = Math.hypot(m1[0] - m3[0], m1[1] - m3[1]), lb = Math.hypot(m2[0] - m0[0], m2[1] - m0[1]);
  const nax = -(m1[1] - m3[1]) / la, nay = (m1[0] - m3[0]) / la, nbx = -(m2[1] - m0[1]) / lb, nby = (m2[0] - m0[0]) / lb;
  const bump = (d: number) => { const t = Math.min(1, Math.max(0, (0.5 - d) / 0.2)); return t * t * (3 - 2 * t); }; // 1 within 0.3 of the line (cell units), 0 at the cell's own edges
  return (X, Y, out) => {
    const da = la * (tg[3]! * X * (1 - X) ** 2 + tg[1]! * X * X * (X - 1)) * bump(Math.abs(Y - 0.5));
    const db = lb * (tg[0]! * Y * (1 - Y) ** 2 + tg[2]! * Y * Y * (Y - 1)) * bump(Math.abs(X - 0.5));
    out[0] = da * nax + db * nbx; out[1] = da * nay + db * nby;
  };
}
