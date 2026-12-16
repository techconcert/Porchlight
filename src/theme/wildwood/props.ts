// Wildwood props (R13 #169 #173 first pass): nothing human. The forest floor takes the place of gardens: ferns, mossy logs, stumps and rocks; a trodden earth patch for the paths; a rock pool for the pond and fountain;
// fireflies (a night glow shell over every tree) instead of lamps. The engine places no lamps, wall decor, strings, stalls or boxes (`wild`). Trees are the Bay's oak, birch and spruce.
import { Builder, V, col, mulc, rnd, circleSec, sweep, blob } from '../geo';
import type { PropKit, TreeKind } from '../types';
import { bayTheme } from '../bay';
import { coatsRGB } from './palette';

const bayProps = bayTheme.props;
const fernA = col(0x4e7a3c), fernB = col(0x5f8f46), bark = col(0x5c4632), moss = col(0x6f8f4e), rock = col(0x9a9488), earth = col(0x7a5c3c), firefly = col(0xe8f27a), fireflyC = col(0xfaffc0), cap = col(0xc8a070), spot = col(0xe8e0d0);

/** A fern: arching fronds from one root, each a row of leaf blobs. */
function fern(b: Builder, x: number, z: number, s: number, seed: number, lod: number): void {
  const n = lod >= 2 ? 2 : lod ? 3 : 5 + (seed % 2);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rnd(seed, k) * 0.6, len = (0.1 + 0.05 * rnd(seed, k, 1)) * s, pts: V[] = [];
    for (let i = 0; i <= 3; i++) { const t = i / 3; pts.push([x + Math.cos(a) * len * t, 0.01 + Math.sin(Math.PI * Math.min(1, t * 0.9)) * len * 0.45 * (1 - 0.25 * t), z + Math.sin(a) * len * t]); }
    sweep(b, pts, circleSec(0.012 * s, lod ? 4 : 5), (t) => mulc(k % 2 ? fernA : fernB, 0.85 + 0.25 * t), { up: [0, 1, 0], round: 0.7, scale: (t) => 1.6 - 1.3 * t });
    if (lod < 2) for (let i = lod ? 3 : 1; i <= 3; i++) blob(b, pts[i]!, [0.02 * s, 0.006 * s, 0.02 * s], () => mulc(k % 2 ? fernB : fernA, 0.9 + 0.2 * rnd(seed, k, i)), { rows: 2, cols: 5 });
  }
}
/** A mossy log lying along x. */
function log(b: Builder, x: number, z: number, len: number, lod: number): void {
  sweep(b, [[x - len / 2, 0.03, z], [x, 0.034, z], [x + len / 2, 0.03, z]], circleSec(0.032, lod ? 6 : 8), (t, m) => mulc(m % 3 === 0 ? moss : bark, 0.9 + 0.2 * Math.sin(t * 9)), { up: [0, 1, 0], round: 0.6, full: true });
  if (lod < 2) blob(b, [x + len * 0.12, 0.06, z], [len * 0.2, 0.012, 0.024], () => moss, { rows: 2, cols: 6 });
}
/** A stump with a mossy top. */
function stump(b: Builder, x: number, z: number, lod: number): void {
  sweep(b, [[x, 0, z], [x, 0.045, z], [x, 0.075, z]], circleSec(0.04, lod ? 6 : 8), (t) => mulc(bark, 0.85 + 0.2 * t), { up: [1, 0, 0], round: 0.5, full: true, scale: (t) => 1.15 - 0.2 * t });
  blob(b, [x, 0.078, z], [0.034, 0.008, 0.034], () => moss, { rows: 2, cols: 7 });
}
const boulder = (b: Builder, x: number, z: number, r: number, lod: number): void => { blob(b, [x, r * 0.5, z], [r * 1.2, r * 0.8, r], (i) => mulc(rock, 0.8 + 0.25 * (1 - i / 3)), { rows: lod ? 2 : 3, cols: lod ? 6 : 8 }); blob(b, [x - r * 0.3, r * 1.05, z], [r * 0.7, r * 0.18, r * 0.6], () => moss, { rows: 2, cols: 6 }); };
function mushrooms(b: Builder, x: number, z: number, n: number, seed: number): void {
  for (let k = 0; k < n; k++) { const px = x + (rnd(seed, k) - 0.5) * 0.3, pz = z + (rnd(seed, k, 1) - 0.5) * 0.3, r = 0.014 + 0.012 * rnd(seed, k, 2); blob(b, [px, r * 0.7, pz], [r * 0.35, r * 0.7, r * 0.35], () => spot, { rows: 2, cols: 5 }); blob(b, [px, r * 1.5, pz], [r, r * 0.6, r], () => cap, { rows: 2, cols: 6 }); }
}

const ferns = (b: Builder, x: number, z: number, n: number, seed: number, spread = 0.35, far = false): void => { for (let k = 0; k < Math.max(1, Math.ceil(n / 3)); k++) fern(b, x + (rnd(seed, k, 3) - 0.5) * spread * 2, z + (rnd(seed, k, 4) - 0.5) * spread * 2, 1, seed + k, far ? 2 : 0); };
const forestFloor = (b: Builder, x: number, z: number, w: number, d: number, lod = 0): void => { fern(b, x - w * 0.25, z, 1.2, 3, lod); fern(b, x + w * 0.25, z + d * 0.2, 1, 5, lod); if (!lod) mushrooms(b, x, z - d * 0.2, 3, 7); };
function tree(b: Builder, kind: TreeKind, x: number, z: number, s: number, lod: number, seed = 1): void { bayProps.tree(b, kind === 'blossom' ? 'round' : kind, x, z, s, lod, seed); }
/** Fireflies: a few soft glowing dots drifting round the crown (an additive shell the engine fades in at night). */
function treeGlow(b: Builder, kind: TreeKind, lod: number): boolean {
  if (lod === 2) return false;
  const n = kind === 'conifer' ? 8 : 12, R = kind === 'conifer' ? 0.32 : 0.46;
  for (let k = 0; k < n; k++) { const a = rnd(k, 1) * 6.28, r = R * (0.5 + 0.6 * rnd(k, 2)); blob(b, [Math.cos(a) * r, 0.12 + 0.35 * rnd(k, 3), Math.sin(a) * r], [0.03, 0.03, 0.03], () => (k % 2 ? firefly : fireflyC), { rows: 2, cols: 5 }); }
  return true;
}
const none = (): void => {};
const rockPool = (b: Builder, w: Builder): void => { blob(b, [0, 0.012, 0], [0.34, 0.02, 0.3], () => rock, { rows: 2, cols: 12 }); blob(w, [0, 0.026, 0], [0.26, 0.004, 0.22], () => col(0x6a9a90), { rows: 2, cols: 12 }); boulder(b, 0.3, 0.1, 0.07, 0); boulder(b, -0.26, -0.16, 0.06, 0); };
const pathStrip = (b: Builder): void => { sweep(b, [[-0.5, 0.004, 0], [0.5, 0.004, 0]], [[-0.07, 0], [-0.05, 0.01], [0.05, 0.01], [0.07, 0]], (t) => mulc(earth, 0.9 + 0.12 * Math.sin(t * 31)), { up: [0, 1, 0], round: 0.2 }); };
const pathRound = (b: Builder): void => { blob(b, [0, 0.003, 0], [0.22, 0.01, 0.22], (i) => mulc(earth, 0.9 + 0.1 * (i % 2)), { rows: 2, cols: 10 }); };

export const props: PropKit = {
  ...bayProps,
  wild: true,
  coats: coatsRGB,
  tree, treeGlow, lamp: (_b, _g, x, z) => [x, 0, z], fence: none, barrel: (b, x, z, lod = 0) => stump(b, x, z, lod), crate: (b, x, _y, z, s) => boulder(b, x, z, s * 0.4, 0), vegBed: forestFloor, flowers: ferns,
  bench: (b, x, z, lod = 0) => log(b, x, z, 0.4, lod), pathStrip, pathRound, pond: rockPool, fountain: rockPool, hitch: none,
};
