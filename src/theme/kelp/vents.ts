// Kelp Hollow's vents (the River tool): upright clusters of small rock chimneys with glowing mouths along the vent path, at uneven spacing. The soft dark seam in the sand between them, the bubbles
// and the warm glow are drawn by render/vents.ts.
import { Builder, V, col, mulc, mixc, rnd, circleSec, sweep, blob } from '../geo';
import type { VentKit } from '../types';
import type { Grid } from '../../grid/grid';
import type { Occupancy } from '../../grid/occupancy';
import type { PlacedSeam, PlacedVent } from '../../town/props';

const rock = col(0x444e5a), rockWarm = col(0x8a5642), foot = col(0x646a70), ember = col(0xff7a28), core = col(0xffd27a);

/** Chimneys of the two cluster shapes: [x, z, height, base radius]. Heights are 0.3 to 0.9 storey. */
const SHAPES: readonly (readonly (readonly [number, number, number, number])[])[] = [
  [[-0.04, -0.03, 0.55, 0.125], [0.17, 0.04, 0.36, 0.1], [-0.01, 0.18, 0.23, 0.085]],
  [[-0.07, 0.02, 0.45, 0.12], [0.13, -0.06, 0.27, 0.092]],
];

function cluster(b: Builder, g: Builder, variant: number, lod: number): V[] {
  return SHAPES[variant % SHAPES.length]!.map(([x, z, h, r], i) => {
    const lean = i * 2.4 + variant, lx = Math.cos(lean) * 0.035, lz = Math.sin(lean) * 0.035, at = (t: number): V => [x + lx * t * t, -0.02 + (h + 0.02) * t, z + lz * t * t];
    const steps = lod ? [0, 0.3, 0.85, 0.93, 1] : [0, 0.12, 0.3, 0.5, 0.7, 0.86, 0.94, 1];
    // a smooth tapered stack: a flared foot, two soft swellings and a rolled lip
    const radius = (t: number) => r * (1 - 0.3 * t + 0.9 * Math.max(0, 0.25 - t) + (lod ? 0 : 0.07 * Math.sin(t * 11 + i)) + (t > 0.9 ? 0.13 : 0));
    sweep(b, steps.map(at), circleSec(r, lod ? 6 : 11), (t) => mixc(mixc(foot, rock, Math.min(1, t * 3)), rockWarm, Math.max(0, t - 0.55) * 2.1), { up: [1, 0, 0], round: 0.1, scale: (t) => radius(t) / r });
    const tip = at(1), m = radius(1);
    blob(g, [tip[0], tip[1] + 0.008, tip[2]], [m * 0.95, 0.022, m * 0.95], (j) => mixc(core, ember, j * 0.6), { rows: 2, cols: lod ? 6 : 10 });
    if (!lod && i === 0) for (let k = 0; k < 3; k++) { const a = k * 2.2 + 0.7; blob(b, [x + Math.cos(a) * r * 1.3, 0.012, z + Math.sin(a) * r * 1.3], [0.05, 0.035, 0.045], () => mulc(foot, 0.85 + 0.12 * k), { rows: 2, cols: 7 }); }
    return tip;
  });
}

/** Clusters on the vent's vertices (all of its ends, junctions and lone cells, most of the rest) and some between two, never where a lane, tube or dock crosses. */
function layout(grid: Grid, occ: Occupancy, nbrs: number[][]): { clusters: PlacedVent[]; seams: PlacedSeam[] } {
  const P = grid.positions, clusters: PlacedVent[] = [], seams: PlacedSeam[] = [];
  const clear = (v: number) => !occ.hasRoad(v) && !occ.hasPier(v) && !occ.tubeMask(v) && occ.floors(v) === 0 && !grid.boundary[v];
  const put = (x: number, y: number, a: number, b: number) => clusters.push({ x, y, yaw: rnd(a, b, 61) * 6.28, s: 0.82 + 0.34 * rnd(a, b, 62), variant: rnd(a, b, 63) < 0.55 ? 0 : 1 });
  for (let v = 0; v < grid.vertexCount; v++) {
    if (!occ.hasRiver(v)) continue;
    const x = P[v * 2]!, y = P[v * 2 + 1]!, arms = nbrs[v]!.filter((n) => occ.hasRiver(n));
    if (clear(v) && (arms.length !== 2 || rnd(v, 64) < 0.72)) {
      // nudged a little along one of its arms, so the spacing is uneven
      const n = arms[Math.floor(rnd(v, 65) * arms.length)], k = 0.24 * rnd(v, 66);
      put(x + (n === undefined ? 0 : (P[n * 2]! - x) * k), y + (n === undefined ? 0 : (P[n * 2 + 1]! - y) * k), v, 0);
    }
    for (const n of arms) {
      const nx = P[n * 2]!, ny = P[n * 2 + 1]!;
      seams.push({ x, y, bx: (x + nx) / 2, by: (y + ny) / 2 });
      if (n > v && clear(v) && clear(n) && rnd(v, n, 67) < 0.3) { const t = 0.4 + 0.2 * rnd(v, n, 68); put(x + (nx - x) * t, y + (ny - y) * t, v, n); }
    }
  }
  return { clusters, seams };
}

export const vents: VentKit = { layout, cluster };
