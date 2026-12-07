import { C as CELL_C, mid, P as CELL_P, SLOT, type Template } from '../modules/kit';
import { QUAD, TERRAIN_SEG, WINDOW_SILL } from '../config';
import { groundField, latticeField } from '../grid/terrain';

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

/** Hillside buildings (v4 #56). Foundation depth comes in rows of this many metres; the cut-off sinks this far into the ground; an opening keeps this clear of the ground. */
export const FOUND_ROW = 0.12, FOUND_SINK = 0.02, FOUND_SLACK = 0.025, CLEAR = 0.02; // (slack: the lowest stone of the lowest course sits up to 1.4 cm above the template's bottom line)
/** Height of the sidewalk top over the ground (the road template's SIDEWALK_Z): a window facing a road must clear it too. */
const WALK_Z = 0.07;
/** Stations along an arm from the cell centre (metres) that an opening, its frame, shutters and stoop cover: window (up to 0.38 wide plus shutters), door (0.33 plus stoop), garage (0.55). */
/** Offsets along a wall (metres from its middle) sampled for the lowest ground under it. */
const ALONG = [-QUAD / 2, -QUAD / 4, 0, 0.06, QUAD / 4, QUAD / 2] as const;
const WIN_A = [0.2, 0.3, QUAD / 4, 0.65, 0.75] as const, DOOR_A = [0.29, 0.38, QUAD / 4, 0.57, 0.66] as const, GARAGE_A = [0.19, 0.3, QUAD / 4, 0.65, 0.76] as const;

export interface Footing {
  /** Foundation depth under the floor line (metres, a multiple of FOUND_ROW), 0 when no wall base stands above the ground. */
  found: number;
  /** Per arm: the lowest height above the floor line an opening may start at (metres); 0 keeps the usual sill or threshold. */
  lifts: number[];
}

/**
 * What a ground-floor cell on a slope needs (the cell stands flat at `baseY`, the ground under it is the plinth surface of the quad corner heights `hq`, in the quad's frame `f`):
 * the foundation depth under its walls, and for each wall the height above the floor line at which its window, door or garage may start so that the ground never buries it.
 * `st`: canonical corner states (2 = house); `road(k)`: canonical corner k is a road vertex (its sidewalk stands 7 cm over the ground); door and garage arms start at the ground (door
 * and garage are chosen only where the rise is small, see town/buildings.ts), windows rise from the sill with CLEAR to spare; `none`: arms without an opening.
 */
export function footing(hq: readonly number[], f: Frame, baseY: number, st: readonly number[], road: (k: number) => boolean, door: number, garage: number, none: number, doors = 0): Footing {
  const lifts = [0, 0, 0, 0];
  let low = baseY;
  for (let i = 0; i < 4; i++) {
    const a = st[i]!, b = st[(i + 1) % 4]!;
    if (!((a === 2 && b < 2) || (b === 2 && a < 2))) continue;
    const owner = a === 2 ? i : (i + 1) % 4, other = a === 2 ? (i + 1) % 4 : i;
    const M = mid(i), ux = (M[0] - CELL_C[0]) / 0.5, uy = (M[1] - CELL_C[1]) / 0.5;
    const qc = (k: number) => [(CELL_P[k]![0] + CELL_C[0]) / 2, (CELL_P[k]![1] + CELL_C[1]) / 2] as const;
    let nx = qc(other)[0] - qc(owner)[0], ny = qc(other)[1] - qc(owner)[1];
    const nl = Math.hypot(nx, ny);
    nx /= nl; ny /= nl;
    const at = (s: number, o: number) => {
      const X = CELL_C[0] + (ux * s + nx * o) / QUAD, Y = CELL_C[1] + (uy * s + ny * o) / QUAD;
      return latticeField(hq[0]!, hq[1]!, hq[2]!, hq[3]!, f.x0 + f.ax * X + f.ay * Y, f.y0 + f.bx * X + f.by * Y);
    };
    // (the stones stand 4 cm out from the wall plane, on a slope that is lower; and the wall runs the whole side of the cell, where a ground that falls along the wall is lowest at its ends, not at the middle)
    for (const x of [0, ...WIN_A, QUAD / 2]) for (const o of ALONG) low = Math.min(low, at(x, o));
    if ((none >> i) & 1) continue;
    let hi = -Infinity;
    for (const s of i === door || (doors >> i) & 1 ? DOOR_A : i === garage ? GARAGE_A : WIN_A) for (const o of [0, 0.09]) hi = Math.max(hi, at(s, o));
    const rise = hi - baseY;
    if (i === door || (doors >> i) & 1 || i === garage) lifts[i] = rise > 0.004 ? Math.ceil(rise / 0.01) * 0.01 : 0;
    else { const need = rise + CLEAR + (road(other) ? WALK_Z : 0); lifts[i] = need > WINDOW_SILL ? Math.ceil(need / 0.02) * 0.02 : 0; }
  }
  // On any slope the stone starts at least one row under the floor line (cut at the ground in `place`): the lowest stone of a course sits a few millimetres above its course, which on a slope
  // would show the dark mortar as a hairline between the wall and the ground.
  const flat = hq.every((h) => h === baseY);
  return { found: flat ? 0 : Math.max(1, Math.ceil((baseY - low + FOUND_SINK + FOUND_SLACK) / FOUND_ROW)) * FOUND_ROW, lifts };
}
