// Kelp Hollow's vents (the River tool): upright clusters of small rock chimneys with glowing mouths along the vent path, at uneven spacing. The soft dark seam in the sand between them, the bubbles
// and the warm glow are drawn by render/vents.ts.
import { Builder, V, col, mulc, mixc, rnd, blob } from '../geo';
import type { VentKit } from '../types';
import type { Grid } from '../../grid/grid';
import type { Occupancy } from '../../grid/occupancy';
import type { PlacedSeam, PlacedVent } from '../../town/props';

// (dark grey-brown basalt, warmer and paler at the crusted lip)
const foot = col(0x8a8176), rock = col(0x6c5e54), crust = col(0xa8866a), throat = col(0x3c2c24), ember = col(0xe8661e), core = col(0xffc064);

/** Chimneys of the two cluster shapes: [x, z, height, base radius]. Heights are 0.3 to 0.9 storey. */
const SHAPES: readonly (readonly (readonly [number, number, number, number])[])[] = [
  [[-0.05, -0.04, 0.55, 0.16], [0.2, 0.04, 0.35, 0.125], [-0.01, 0.21, 0.22, 0.11]],
  [[-0.08, 0.02, 0.45, 0.155], [0.15, -0.07, 0.26, 0.12]],
];
/** The rings of a chimney, foot to the bottom of its crater: [height (of h), radius (of r)]. A flared foot, a knobby tapering stack, a rounded lip and a mouth that dips inward. */
const PROFILE: readonly (readonly [number, number])[] = [[-0.04, 1.4], [0.09, 1.04], [0.24, 0.9], [0.4, 0.74], [0.56, 0.75], [0.72, 0.56], [0.88, 0.5], [0.99, 0.55], [1.03, 0.45], [0.97, 0.3], [0.86, 0.06]];
const FAR = [0, 2, 4, 6, 8, 10];

function cluster(b: Builder, g: Builder, variant: number, lod: number): V[] {
  return SHAPES[variant % SHAPES.length]!.map(([x, z, h, r], i) => {
    const lean = i * 2.4 + variant, lx = Math.cos(lean) * 0.05, lz = Math.sin(lean) * 0.05, cols = lod ? 7 : 12;
    const rows = (lod ? FAR : PROFILE.map((_, k) => k)).map((k) => PROFILE[k]!);
    b.add(rows.map(([t, w], k) => Array.from({ length: cols }, (_, j): V => {
      // lumps of rock: ridges down the whole chimney and a knob or hollow of its own at every ring, the lip uneven
      const a = (j / cols) * Math.PI * 2, lump = 1 + 0.16 * Math.sin(a * 3 + i * 2 + variant) + 0.26 * (rnd(j, k, i + variant * 7) - 0.5);
      const y = h * t + (t > 0.8 ? 0.035 * Math.sin(a * 2 + i) * t : 0.03 * (rnd(k, j, i + 5) - 0.5));
      return [x + lx * t * t + Math.cos(a) * r * w * lump, y, z + lz * t * t + Math.sin(a) * r * w * lump];
    })), (k, j) => {
      const [t] = rows[k]!, inner = k >= rows.length - (lod ? 1 : 2);
      return inner ? throat : mulc(mixc(mixc(foot, rock, Math.min(1, t * 2.5)), crust, Math.max(0, t - 0.7) * 3), 0.88 + 0.24 * rnd(k, j, i));
    }, { wrapJ: true, inside: [x, h * 0.45, z] });
    const tip: V = [x + lx, h * 0.93, z + lz];
    blob(g, [tip[0], tip[1], tip[2]], [r * 0.24, 0.012, r * 0.24], (j) => mixc(core, ember, j), { rows: 2, cols: lod ? 6 : 9 });
    if (!lod && i === 0) for (let k = 0; k < 3; k++) { const a = k * 2.2 + 0.7; blob(b, [x + Math.cos(a) * r * 1.45, 0.012, z + Math.sin(a) * r * 1.45], [0.055, 0.04, 0.048], () => mulc(foot, 0.85 + 0.12 * k), { rows: 2, cols: 7, rot: a }); }
    return tip;
  });
}

/** Clusters on the vent's vertices (all of its ends, junctions and lone cells, most of the rest) and some between two, never where a lane, tube or dock crosses. */
function layout(grid: Grid, occ: Occupancy, nbrs: number[][]): { clusters: PlacedVent[]; seams: PlacedSeam[] } {
  const P = grid.positions, clusters: PlacedVent[] = [], seams: PlacedSeam[] = [];
  const clear = (v: number) => !occ.hasRoad(v) && !occ.hasPier(v) && !occ.tubeMask(v) && occ.floors(v) === 0 && !grid.boundary[v];
  const put = (x: number, y: number, a: number, b: number) => clusters.push({ x, y, yaw: rnd(a, b, 61) * 6.28, s: 0.9 + 0.2 * rnd(a, b, 62), variant: rnd(a, b, 63) < 0.55 ? 0 : 1 });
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
