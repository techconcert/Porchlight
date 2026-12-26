/**
 * The shape of a glass vault (R14): a membrane over a footprint, -lap(u) = 1 inside and u = 0 on the outline, raised to a height of about sqrt(2u). A disc of radius a gives an ellipsoidal dome, a strip of half width w an
 * elliptical barrel of rise w, and any outline one smooth surface with no creases on its middle line, vertical at the rim.
 */

/** `sd`: signed distance samples (positive inside) on a W by H lattice of spacing `h`. Returns u; samples just outside carry negative values so that bilinear reads cross zero on the outline. */
export function solveVault(sd: Float32Array, W: number, H: number, h: number): Float32Array {
  const g = vaultSteps(sd, W, H, h);
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}
/** `solveVault` in slices: it pauses between sweeps, so a large town can be solved over several frames. */
export function* vaultSteps(sd: Float32Array, W: number, H: number, h: number): Generator<void, Float32Array> {
  const level = function* (step: number, coarse: { u: Float32Array; W: number; step: number } | null) {
    const w = Math.floor((W - 1) / step) + 1, ht = Math.floor((H - 1) / step) + 1, u = new Float32Array(w * ht), idx: number[] = [], diag: number[] = [];
    const at = (i: number, j: number) => sd[j * step * W + i * step]!;
    for (let j = 1; j < ht - 1; j++) for (let i = 1; i < w - 1; i++) {
      const d = at(i, j);
      if (d <= 0) continue;
      let k = 4;
      for (const n of [at(i - 1, j), at(i + 1, j), at(i, j - 1), at(i, j + 1)]) if (n <= 0) { const t = Math.max(0.15, d / (d - n)); k += (1 - t) / t; } // (the outline lies a fraction t of the way to that neighbour)
      idx.push(j * w + i); diag.push(k);
      if (coarse) {
        const f = step / coarse.step, x = i * f, z = j * f, a = Math.floor(x), b = Math.floor(z), tx = x - a, tz = z - b;
        const c = (p: number, q: number) => coarse.u[Math.min(q * coarse.W + p, coarse.u.length - 1)]!;
        u[j * w + i] = Math.max(0, (c(a, b) * (1 - tx) + c(a + 1, b) * tx) * (1 - tz) + (c(a, b + 1) * (1 - tx) + c(a + 1, b + 1) * tx) * tz);
      }
    }
    const h2 = (h * step) ** 2, iters = coarse ? 40 : 120, om = 1.82;
    for (let it = 0; it < iters; it++) {
      for (let n = 0; n < idx.length; n++) {
        const k = idx[n]!, v = (u[k - 1]! + u[k + 1]! + u[k - w]! + u[k + w]! + h2) / diag[n]!;
        u[k] = u[k]! + om * (v - u[k]!);
      }
      if (idx.length > 2000) yield;
    }
    return { u, W: w, step };
  };
  const u = (yield* level(1, yield* level(2, yield* level(4, null)))).u;
  const out = u.slice();
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, d = sd[k]!;
    if (d > 0) continue;
    let sum = 0, n = 0;
    for (const m of [i > 0 ? k - 1 : k, i < W - 1 ? k + 1 : k, j > 0 ? k - W : k, j < H - 1 ? k + W : k]) if (sd[m]! > 0) { sum += u[m]! * d / Math.max(sd[m]!, h * 0.15); n++; }
    out[k] = n ? sum / n : -1e-3;
  }
  return out;
}

/** The crown is c times sqrt(2u) up to a cap; a footprint that would rise higher is compressed (not clipped), so the top stays curved. Returns height and its derivative in z = sqrt(2u). */
export function vaultHeight(z: number, zMax: number, c = 1.45, cap = 1.35): [number, number] {
  if (c * zMax <= cap) return [c * z, c];
  const g = Math.max(0.7, cap / (c * zMax)), t = Math.max(1e-4, z / zMax);
  return [z <= 0 ? 0 : cap * Math.pow(t, g), (cap * g * Math.pow(t, g - 1)) / zMax];
}
