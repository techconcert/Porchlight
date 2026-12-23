// Thinning of story props (R15 #222, #225): the same shapes with fewer rings and columns, by their size in the world.
import type { Builder, V } from './geo';
import type { StoryProp } from './stories';

/** Per detail level: the longest step between rings or columns (world units), the fewest steps kept, and the size under which a patch is left out. */
const LEVEL = [{ step: 0.09, min: 5, skip: 0 }, { step: 0.11, min: 4, skip: 0.02 }, { step: 0.3, min: 3, skip: 0.1 }] as const;

const size = (P: V[][]): number => {
  let max = 0;
  for (let k = 0; k < 3; k++) { let lo = Infinity, hi = -Infinity; for (const r of P) for (const p of r) { lo = Math.min(lo, p[k]!); hi = Math.max(hi, p[k]!); } max = Math.max(max, hi - lo); }
  return max;
};
/** The indices to keep of n points along lines `length` long. A short hand-written profile (up to `whole` points) is left as it is. */
function keep(n: number, length: number, step: number, min: number, whole: number): number[] {
  const all = Math.max(1, n - 1), want = n <= whole ? all : Math.min(all, Math.max(min, Math.ceil(length / step)));
  return Array.from({ length: want + 1 }, (_, i) => Math.round((i * (n - 1)) / want));
}
const run = (line: V[]): number => line.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - line[i - 1]![0], p[1] - line[i - 1]![1], p[2] - line[i - 1]![2]) : 0), 0);

/** Build with every patch thinned for this level. */
export function thin(b: Builder, lod: 0 | 1 | 2, build: () => void): void {
  const add = b.add, { step, min, skip } = LEVEL[lod], whole = lod === 2 ? 3 : 8;
  b.add = (P, colorAt, opts) => {
    if (size(P) < skip) return;
    const rows = keep(P.length, Math.max(...[0, P[0]!.length >> 2, P[0]!.length >> 1].map((j) => run(P.map((r) => r[j]!)))), step, lod === 2 ? 2 : min, whole);
    const cols = keep(P[0]!.length, Math.max(...P.map(run)), step, min, whole);
    add.call(b, rows.map((i) => cols.map((j) => P[i]![j]!)), (i, j, p) => colorAt(rows[i]!, cols[j]!, p), opts);
  };
  try { build(); } finally { b.add = add; }
}
/** A story prop, standing and moving parts, thinned at every level. */
export function thinned<T extends StoryProp>(prop: T): T {
  const moving = prop.moving && Object.fromEntries(Object.entries(prop.moving).map(([k, f]) => [k, (b: Builder, o: { lod: 0 | 1 }) => thin(b, o.lod, () => f(b, o))]));
  return { ...prop, ...(moving && { moving }), build: (b, o) => thin(b, o.lod, () => prop.build(b, o)) };
}
