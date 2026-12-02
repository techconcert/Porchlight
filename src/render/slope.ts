import { SLOT, type Template } from '../modules/kit';
import { TERRAIN_SEG } from '../config';
import { groundField } from '../grid/terrain';

/** Quad corner k in the quad's own frame (the plinth's x, y). */
const C: readonly (readonly [number, number])[] = [[0, 0], [1, 0], [1, 1], [0, 1]];

/** Affine map from a template's canonical cell coordinates (X, Y) to the quad's own plinth frame (x, y): x = x0 + ax X + ay Y, y = y0 + bx X + by Y. */
export interface Frame { x0: number; ax: number; ay: number; y0: number; bx: number; by: number }

/** The frame of a placement: canonical corner k sits on quad corner perm[k] (render/town.ts place). */
export function frameOf(perm: readonly number[]): Frame {
  const a = C[perm[0]!]!, b = C[perm[1]!]!, d = C[perm[3]!]!;
  return { x0: a[0], ax: b[0] - a[0], ay: d[0] - a[0], y0: a[1], bx: b[1] - a[1], by: d[1] - a[1] };
}

/**
 * The lines along which the plinth surface can crease: the lattice lines x = i/N, y = j/N and the cell diagonals x - y = k/N, as [a, b, c] with a x + b y = c. A line is cut only where
 * the surface really bends across it (`creaseMask`); the mask has one bit per line, in this order.
 */
const LINES: [number, number, number][] = (() => {
  const N = TERRAIN_SEG, out: [number, number, number][] = [];
  for (let i = 1; i < N; i++) out.push([1, 0, i / N]);
  for (let j = 1; j < N; j++) out.push([0, 1, j / N]);
  for (let k = 1 - N; k < N; k++) out.push([1, -1, k / N]);
  return out;
})();

/**
 * Which lines the plinth surface of a quad with corner heights `h` (quad corner order) creases along: bit i of the result is set when the two plinth triangles on either side of LINES[i]
 * are not coplanar somewhere along it. Zero means the whole quad is one plane. A road piece that stays in one plane of the plinth is exactly parallel to it; one that crosses a crease is not,
 * so the template is cut along the creases (and only those: a plain ramp creases across its slope only, a saddle along every line).
 */
export function creaseMask(h: readonly number[]): number {
  const N = TERRAIN_SEG, S = N + 1, z = new Float64Array(S * S);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) z[j * S + i] = groundField(h[0]!, h[1]!, h[2]!, h[3]!, i / N, j / N);
  // Gradient of the two triangles of cell (i, j): lower (x >= y side: a, b, c) and upper (a, c, d).
  const lo = (i: number, j: number) => [z[j * S + i + 1]! - z[j * S + i]!, z[(j + 1) * S + i + 1]! - z[j * S + i + 1]!] as const;
  const up = (i: number, j: number) => [z[(j + 1) * S + i + 1]! - z[(j + 1) * S + i]!, z[(j + 1) * S + i]! - z[j * S + i]!] as const;
  const differ = (a: readonly number[], b: readonly number[]) => Math.abs(a[0]! - b[0]!) + Math.abs(a[1]! - b[1]!) > 5e-4; // (height difference per lattice step; a piece across the crease then deviates by at most a quarter of a millimetre)
  let mask = 0, bit = 0;
  for (let i = 1; i < N; i++, bit++) for (let j = 0; j < N; j++) if (differ(lo(i - 1, j), up(i, j))) mask |= 1 << bit;
  for (let j = 1; j < N; j++, bit++) for (let i = 0; i < N; i++) if (differ(up(i, j - 1), lo(i, j))) mask |= 1 << bit;
  for (let k = 1 - N; k < N; k++, bit++) for (let i = 0; i < N; i++) { const j = i - k; if (j >= 0 && j < N && differ(lo(i, j), up(i, j))) mask |= 1 << bit; }
  return mask;
}

/** The mask that cuts along every line (the mechanics test; real placements use `creaseMask`). */
export const ALL_LINES = (1 << LINES.length) - 1;

/** Per-vertex record while cutting: X, Y, Z, shade, nrm (3), fade (4), then the frame coordinates x, y (all of it interpolates linearly). */
const W = 4 + 3 + 4 + 2, EPS = 1e-9;

/**
 * Cut every triangle of a ground template along the creases `mask` of the plinth surface (in frame `f`), so that each piece lies inside one plane of the plinth. Vertices placed on the terrain surface
 * (`latticeField`) then make every piece exactly parallel to the plinth under it: road, kerb and lane line follow the same land, with no chord error between them. Triangles of the
 * `skip` slots are copied unchanged. Winding, slots, shade, smooth normals and fades carry over (interpolated at the cuts).
 */
export function refineTemplate(t: Template, f: Frame, mask: number, skip: ReadonlySet<number> = new Set()): Template {
  const n = t.slot.length, pos: number[] = [], slot: number[] = [], shade: number[] = [], nrm: number[] = [], fade: number[] = [];
  const rec = (i: number, j: number): number[] => {
    const v = i * 3 + j, X = t.pos[v * 3]!, Y = t.pos[v * 3 + 1]!;
    return [X, Y, t.pos[v * 3 + 2]!, t.shade[v]!, t.nrm?.[v * 3] ?? 0, t.nrm?.[v * 3 + 1] ?? 0, t.nrm?.[v * 3 + 2] ?? 0, t.fade?.[v * 4] ?? 0, t.fade?.[v * 4 + 1] ?? 0, t.fade?.[v * 4 + 2] ?? 0, t.fade?.[v * 4 + 3] ?? 0, f.x0 + f.ax * X + f.ay * Y, f.y0 + f.bx * X + f.by * Y];
  };
  const emit = (s: number, a: number[], b: number[], c: number[]) => {
    for (const v of [a, b, c]) { pos.push(v[0]!, v[1]!, v[2]!); shade.push(v[3]!); nrm.push(v[4]!, v[5]!, v[6]!); fade.push(v[7]!, v[8]!, v[9]!, v[10]!); }
    slot.push(s);
  };
  for (let i = 0; i < n; i++) {
    const s = t.slot[i]!;
    let polys: number[][][] = [[rec(i, 0), rec(i, 1), rec(i, 2)]];
    if (!skip.has(s)) {
      for (let li = 0; li < LINES.length; li++) {
        if (!((mask >> li) & 1)) continue;
        const [la, lb, lc] = LINES[li]!;
        const next: number[][][] = [];
        for (const poly of polys) {
          const g = poly.map((v) => la * v[W - 2]! + lb * v[W - 1]! - lc);
          if (g.every((x) => x >= -EPS) || g.every((x) => x <= EPS)) { next.push(poly); continue; }
          const hi: number[][] = [], lo: number[][] = [];
          for (let k = 0; k < poly.length; k++) {
            const a = poly[k]!, b = poly[(k + 1) % poly.length]!, ga = g[k]!, gb = g[(k + 1) % poly.length]!;
            if (ga >= -EPS) hi.push(a);
            if (ga <= EPS) lo.push(a);
            if ((ga > EPS && gb < -EPS) || (ga < -EPS && gb > EPS)) {
              const u = ga / (ga - gb), m = a.map((x, q) => x + (b[q]! - x) * u);
              hi.push(m); lo.push(m);
            }
          }
          if (hi.length >= 3) next.push(hi);
          if (lo.length >= 3) next.push(lo);
        }
        polys = next;
      }
    }
    for (const poly of polys) for (let k = 1; k + 1 < poly.length; k++) emit(s, poly[0]!, poly[k]!, poly[k + 1]!);
  }
  return { ...t, pos: Float32Array.from(pos), slot: Uint8Array.from(slot), shade: Float32Array.from(shade), nrm: t.nrm ? Float32Array.from(nrm) : undefined, fade: t.fade ? Float32Array.from(fade) : undefined };
}

/** Slots that stay as authored when a ground template is cut (the water sheet is already fine-grained and its height is the river's own, v4 #57). */
export const KEEP_WHOLE: ReadonlySet<number> = new Set([SLOT.WATER]);
