// The camp fire every world's story props share: a ring of stones, crossed logs with charred ends and glowing embers, and four tongues of flame that move on their own. A prop calls `fireBase` in `build`,
// spreads `fireParts` into `moving`, calls `fireLife` in `idle` and names the spot as `fire` (the renderer's warm light). `s` scales the whole fire (1: about a third of a unit across).
import { blob, circleSec, col, mixc, mulc, smooth, sweep, type Builder, type V } from './geo';
import type { Stage } from './stories';

const STONE = col(0xaaa398), ASH = col(0x4a403a), BARK = col(0x6a4a30), CHAR = col(0x241a16), EMBER = col(0xff6a14), RING = col(0x9a7048);
const RED = col(0xd82a04), ORANGE = col(0xff6600), GOLD = col(0xffb000), HEART = col(0xffe060);
/** Tongues: offset from the middle, height, width, lean. */
const TONGUES = [[0, 0, 0.27, 0.062, 0.012], [0.055, 0.025, 0.18, 0.042, 0.04], [-0.052, 0.03, 0.165, 0.04, -0.038], [0.008, 0.056, 0.12, 0.044, 0.008]] as const;

export function fireBase(b: Builder, [x, y, z]: V, s: number, lod: number): void {
  const n = lod === 0 ? 10 : 7;
  if (lod < 2) for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, r = 0.17 * s;
    blob(b, [x + Math.cos(a) * r, y + 0.024 * s, z + Math.sin(a) * r], [0.048 * s, (0.032 + 0.008 * (i % 3)) * s, 0.04 * s], () => mulc(STONE, 0.82 + 0.1 * ((i * 2) % 3)), { rows: lod ? 3 : 6, cols: lod ? 6 : 10, rot: -a + Math.PI / 2 });
  }
  blob(b, [x, y + 0.004, z], [0.14 * s, 0.012 * s, 0.14 * s], () => ASH, { rows: 3, cols: 14 });
  // logs leaning in to the middle: bark outside, charred and cracked with fire at the inner end, pale rings at the outer one
  for (let i = 0; i < (lod === 2 ? 3 : 5); i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4, ca = Math.cos(a), sa = Math.sin(a);
    const out: V = [x + ca * 0.15 * s, y + 0.024 * s, z + sa * 0.15 * s], tip: V = [x - ca * 0.012 * s, y + (0.07 + 0.008 * i) * s, z - sa * 0.012 * s];
    sweep(b, [out, [(out[0] + tip[0]) / 2, (out[1] + tip[1]) / 2, (out[2] + tip[2]) / 2], tip], circleSec(0.024 * s, lod ? 6 : 10), (t, m) => mixc(mulc(BARK, m % 3 ? 1 : 0.75), CHAR, smooth(0.4, 0.75, t)), { up: [0, 1, 0], round: 0.5 });
    if (lod < 2) blob(b, [out[0] + ca * 0.012 * s, out[1], out[2] + sa * 0.012 * s], [0.008 * s, 0.019 * s, 0.019 * s], () => RING, { rows: 3, cols: 8, rot: a });
  }
  b.glow = 0.75;
  for (let i = 0; i < (lod === 0 ? 14 : lod === 1 ? 7 : 3); i++) {
    const a = i * 2.4, r = (0.02 + 0.08 * ((i * 0.37) % 1)) * s;
    blob(b, [x + Math.cos(a) * r, y + 0.016 * s, z + Math.sin(a) * r], [0.017 * s, 0.01 * s, 0.015 * s], () => mulc(EMBER, i % 3 ? 1 : 0.6), { rows: 2, cols: 5, rot: a });
  }
  b.glow = 0;
}

export function fireParts(at: V, s: number): Record<string, (b: Builder, o: { lod: 0 | 1 }) => void> {
  const [x, y, z] = at;
  return Object.fromEntries(TONGUES.map(([dx, dz, h, w, lean], k) => [`flame${k}`, (b: Builder, { lod }: { lod: 0 | 1 }) => {
    const N = lod ? 5 : 9;
    // a teardrop that bends as it rises: full low down, drawn out to a fine tip
    const path = Array.from({ length: N }, (_, i): V => { const t = i / (N - 1); return [x + (dx + lean * t * t + 0.018 * Math.sin(t * 5 + k * 2) * t) * s, y + (0.03 + h * t) * s, z + (dz + 0.014 * Math.sin(t * 4 + k) * t) * s]; });
    const width = (t: number) => Math.max(0.04, (t < 0.25 ? 0.6 + 1.6 * t : 1 - ((t - 0.25) / 0.75) ** 1.3));
    b.glow = k === 3 ? 0.65 : 0.42;
    sweep(b, path, circleSec(w * s, lod ? 7 : 12), (t) => (k === 3 ? mixc(HEART, GOLD, t) : t < 0.4 ? mixc(GOLD, ORANGE, t / 0.4) : mixc(ORANGE, RED, smooth(0.4, 1, t))), { up: [1, 0, 0], round: 0.8, scale: width });
    b.glow = 0;
  }]));
}

/** The fire's own life, resting or in a scene: each tongue flickers at its own pace, smoke drifts up and fades, sparks fly now and then. */
export function fireLife(st: Stage, [x, y, z]: V, s: number, t: number): void {
  TONGUES.forEach((_, k) => {
    const a = t * (7 + k * 1.9) + k * 2.1, b = t * (4.3 + k * 0.8) + k;
    st.part(`flame${k}`).scale(0, 0, 1 + 0.16 * Math.sin(a) * Math.sin(b) + 0.06 * Math.sin(a * 2.3)).turn(0, 0, 0.09 * Math.sin(b * 1.3), 0, 0.12 * Math.sin(a * 0.7));
  });
  for (let k = Math.floor(t / 0.7), i = 0; i < 3 && k >= 0; i++, k--) st.puff(x + 0.02 * Math.sin(k * 2.7), y + 0.3 * s, z, k * 0.7, 'smoke');
  const q = Math.floor(t / 1.3);
  if (q >= 0) st.puff(x, y + 0.2 * s, z, q * 1.3 + 0.2, 'spark');
}
