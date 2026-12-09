import { Mesh, MeshLambertMaterial, type BufferGeometry } from 'three';
import { Builder, col, mulc, roundRect, sweep, rnd } from '../theme/geo';
import { SEA_Y } from '../config';
import type { Grid } from '../grid/grid';

/**
 * Ice-fishing huts (Frostfjord #161): a handful of small tarred-plank huts with snow on the roof and a stove pipe, dotted over the frozen shallows. Placed from the seabed (depth 0.25 to 0.6 so they stand on
 * ice that is there whenever the shallows are frozen), spaced apart, deterministic from the grid; one merged mesh, hidden unless the ice is thick.
 */
export function iceHutGeometry(grid: Grid, max = 7): BufferGeometry | null {
  const b = grid.seabed.bounds, spots: { x: number; z: number }[] = [];
  for (let i = 0; i < 900 && spots.length < max; i++) {
    const x = b.x0 + (b.x1 - b.x0) * rnd(i, 1), y = b.y0 + (b.y1 - b.y0) * rnd(i, 2), d = SEA_Y - grid.seabed.height(x, y), sd = grid.seabed.dist(x, y);
    if (d < 0.3 || d > 0.6 || sd < 0.6) continue; // (on the ice, clear of the foam line)
    if (spots.some((s) => Math.hypot(s.x - x, s.z + y) < 9)) continue;
    spots.push({ x, z: -y });
  }
  if (!spots.length) return null;
  const bd = new Builder(), tar = col(0x3b2e24), plank = col(0x6a5846), snow = col(0xf2f7ff), iron = col(0x34333a);
  spots.forEach((s, k) => {
    const x = s.x, z = s.z, y0 = SEA_Y, w = 0.15 + 0.03 * rnd(k, 5);
    bd.xf = ((x0, z0) => (p: [number, number, number]): [number, number, number] => [x0 + p[0], p[1], z0 + p[2]])(x, z);
    sweep(bd, [[-w, y0 + 0.01, 0], [w, y0 + 0.01, 0]], roundRect(w * 0.9, 0.11, 0.025, 1), (_t, m) => mulc(m % 4 === 3 ? tar : plank, 0.9 + 0.2 * rnd(k, 8)), { up: [0, 1, 0], round: 0.4 });
    sweep(bd, [[-w - 0.02, y0 + 0.25, 0], [w + 0.02, y0 + 0.25, 0]], roundRect(w * 0.95, 0.03, 0.02, 1), (_t, m) => (m % 4 === 1 ? snow : mulc(snow, 0.9)), { up: [0, 1, 0], round: 0.6 });
    sweep(bd, [[w * 0.5, y0 + 0.26, w * 0.3], [w * 0.5, y0 + 0.4, w * 0.3]], roundRect(0.014, 0.014, 0.005, 1), () => iron, { up: [1, 0, 0], round: 0.3 });
    sweep(bd, [[-w * 0.3, y0 + 0.01, w * 0.9], [-w * 0.3, y0 + 0.17, w * 0.9]], roundRect(0.04, 0.012, 0.004, 1), () => mulc(tar, 0.5), { up: [1, 0, 0], round: 0.2 });
  });
  return bd.geometry();
}

export const iceHutMaterial = () => new MeshLambertMaterial({ vertexColors: true });
export type IceHutMesh = Mesh;
