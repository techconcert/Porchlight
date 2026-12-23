// A desert shrub for the story props (R15 #227): many thin crooked stems fanning from one foot, set with small pale leaves.
import { circleSec, col, mulc, sweep, type Builder, type V } from '../geo';

const STEM = col(0x8a6a44), LEAF = [col(0x6f8a3c), col(0x8aa24a), col(0xaabc62)];

export function shrub(b: Builder, x: number, z: number, s: number, seed: number, lod: number): void {
  const N = [11, 7, 4][lod]!;
  for (let k = 0; k < N; k++) {
    const a = k * 2.39996 + seed, r = (0.09 + 0.09 * ((k * 0.618) % 1)) * s, h = (0.13 + 0.15 * ((k * 0.383 + seed * 0.1) % 1)) * s, c = Math.cos(a), sn = Math.sin(a);
    const P: V[] = [[x, -0.01, z], [x + c * r * 0.35 - sn * 0.02 * s, h * 0.55, z + sn * r * 0.35 + c * 0.02 * s], [x + c * r * 0.75 + sn * 0.012 * s, h * 0.8, z + sn * r * 0.75 - c * 0.012 * s], [x + c * r * 1.15, h, z + sn * r * 1.15]];
    sweep(b, P, circleSec(0.011 * s, lod ? 3 : 5), () => mulc(STEM, 0.9 + 0.1 * (k % 3)), { up: [0, 0, 1], scale: (t) => 1 - 0.7 * t });
    // pointed leaves in pairs along the upper stem and at its tip
    b.leaf = 1;
    const n = [8, 4, 2][lod]!, L = (lod === 2 ? 0.085 : lod ? 0.065 : 0.052) * s;
    for (let i = 0; i < n; i++) {
      const t = 3 - (i * 1.9) / n, j = Math.min(2, Math.floor(t)), u = t - j, p = P[j]!, q = P[j + 1]!, side = i % 2 ? 1 : -1;
      const at: V = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u];
      const dx = c * 0.5 - sn * side * 0.85, dz = sn * 0.5 + c * side * 0.85, tip: V = [at[0] + dx * L, at[1] + L * 0.35, at[2] + dz * L], w = L * 0.36;
      const m: V = [(at[0] + tip[0]) / 2, (at[1] + tip[1]) / 2 + 0.008 * s, (at[2] + tip[2]) / 2];
      b.add([[at, at], [[m[0] - dz * w, m[1], m[2] + dx * w], [m[0] + dz * w, m[1], m[2] - dx * w]], [tip, tip]], () => LEAF[(k + i) % 3]!, { out: [0, 1, 0] });
    }
    b.leaf = 0;
  }
}
