/**
 * Vertex data packed into a small typed array: each value times `scale`, clamped to [lo, hi] first, rounded.
 * A plain loop: `TypedArray.from(array, fn)` walks an iterator and took seconds on a packed town (#252).
 */
export function quantise<T extends Int8Array | Uint8Array | Int16Array | Uint16Array>(into: new (n: number) => T, from: ArrayLike<number>, scale: number, lo = -Infinity, hi = Infinity): T {
  const n = from.length, out = new into(n);
  for (let i = 0; i < n; i++) { const x = from[i]!; out[i] = Math.round((x < lo ? lo : x > hi ? hi : x) * scale); }
  return out;
}
