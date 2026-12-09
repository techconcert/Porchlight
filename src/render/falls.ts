import { FALL_BAND, WATERFALL_DROP, WATER_Y } from '../config';
import { edgeQuads, LAND, type Grid } from '../grid/grid';
import { EMPTY, RIVER, type Occupancy } from '../grid/occupancy';
import { groundField, smooth } from '../grid/terrain';
import { SLOT, STONE_SLOTS, type Template } from '../modules/kit';

/**
 * Waterfalls (v4 heights spec 4, #57). A river edge whose two ends differ by `WATERFALL_DROP` levels or more is a fall: the water (and the bank beside it) leaves the gentle slope of the
 * ground field and drops inside a narrow band round the edge midpoint (`FALL_BAND` of the edge), as a smoothstep, so the lip and the pool at the foot are rounded. Smaller drops are rapids: water at
 * ground minus 0.14 on the ground field itself, nothing to do here.
 *
 * Outside the band the water holds its end's level, so a bank that stays on the gentle slope would sink below the water upstream. The bank therefore rises with the water there (a grassy levee
 * that fades into the land over half a cell) and stays on the slope downstream (a tall stone cheek between the low water and the high bank). Both are a lift added to the ground field.
 */

/**
 * Fall code of the river edge u-w: 0 none (rapids, still water, or not eligible), 1 the water runs from u to w, 2 from w to u. Eligible: both ends plain river (no bridge, no road), a drop of at least
 * WATERFALL_DROP levels, and every corner of the (one or two) quads that hold the edge is land with nothing built (a road, a house, a pier or the sea beside it would meet the changed ground).
 * Every quad that holds the edge reads the same answer, so the water agrees along the edge.
 */
export function fallCode(grid: Grid, occ: Occupancy, u: number, w: number): number {
  if (!occ.relief || !occ.hasRiver(u) || !occ.hasRiver(w)) return 0;
  const d = occ.level(u) - occ.level(w);
  if (Math.abs(d) < WATERFALL_DROP) return 0;
  for (const q of edgeQuads(grid, u, w)) for (let k = 0; k < 4; k++) {
    const v = grid.quads[q * 4 + k]!;
    if (grid.terrain[v] !== LAND) return 0;
    const s = occ.ground(v);
    if (s !== EMPTY && s !== RIVER) return 0;
  }
  return d > 0 ? 1 : 2;
}

/** The fall codes of the four edges of quad q (corner k to k + 1, quad corner order; see `fallCode`), or null when none is a fall. */
export function fallEdges(grid: Grid, occ: Occupancy, q: number): number[] | null {
  if (!occ.relief) return null;
  const e = [0, 1, 2, 3].map((k) => fallCode(grid, occ, grid.quads[q * 4 + k]!, grid.quads[q * 4 + (k + 1) % 4]!));
  return e.some((c) => c > 0) ? e : null;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** The easing of a fall edge: 0 before the band, 1 after, smooth inside. */
export const fallEase = (x: number) => smooth(clamp01((x - 0.5) / FALL_BAND + 0.5));
/** 1 up to the bank line (half the cell from the river edge), fading to 0 by 0.85 (smoothstep): the reach of the change into the land. */
const reach = (d: number) => 1 - smooth(clamp01((d - 0.5) / 0.35));

/**
 * The lift of a fall quad over the ground field (corner heights `h` in the quad's frame, `e` the fall codes of its edges, quad coordinates x, y): out[0] for water-class points (the water sheet, the foot of a bank
 * wall), out[1] for bank-class points (meadow, wall tops, ledges): the water's lift where it raises the ground, none where the ground stays above the water.
 * The field is `groundField` with the easing of a fall edge replaced by `fallEase`, weighted by the distance from that edge, so the edge itself follows the fall exactly, the two quads that share it agree,
 * and the other three edges are the plain field (the neighbouring quads meet it with no step).
 */
export function fallLift(h: readonly number[], e: readonly number[], x: number, y: number, out: number[]): void {
  const wx = Math.max(e[0] ? reach(y) : 0, e[2] ? reach(1 - y) : 0), wy = Math.max(e[1] ? reach(1 - x) : 0, e[3] ? reach(x) : 0);
  const sx = smooth(x), sy = smooth(y), ex = sx + wx * (fallEase(x) - sx), ey = sy + wy * (fallEase(y) - sy);
  const F = (h[0]! * (1 - ex) + h[1]! * ex) * (1 - ey) + (h[3]! * (1 - ex) + h[2]! * ex) * ey, d = F - groundField(h[0]!, h[1]!, h[2]!, h[3]!, x, y);
  out[0] = d; out[1] = bankLift(d);
}

const STONE_LIKE: ReadonlySet<number> = new Set([...STONE_SLOTS, SLOT.MORTAR]);
/** Foot and top of a river bank wall in a ground template (theme/bay/kit/ground.ts): its vertices lie between, and take the lift in proportion. */
const WALL_FOOT = WATER_Y - 0.03, WALL_TOP = -0.04;
/** Width of the easing that takes the bank-class lift from 0 to the water-class lift, and the most it can sit under it (a cubic Hermite: 0 and flat at d = 0, d and slope 1 at d = BANK_EASE; no kink where the ground meets the fall field). */
export const BANK_EASE = 0.1, BANK_SLACK = 0.15 * BANK_EASE;
const bankLift = (d: number): number => d <= 0 ? 0 : d >= BANK_EASE ? d : d * d * (2 / BANK_EASE - d / (BANK_EASE * BANK_EASE));
/**
 * How much of `fallLift`'s bank-class lift a vertex of a ground template takes (the rest is the water-class lift): 0 for the water sheet, 1 for the meadow, along a stone bank wall 0 at its foot and 1 from the
 * ledge up (so the wall is stretched between the water and the bank, and its stones stay stacked in rows); -1 for every other slot (nothing in a river cell lifts).
 */
export function liftWeight(slot: number, z: number): number {
  return slot === SLOT.WATER ? 0 : slot === SLOT.MEADOW ? 1 : STONE_LIKE.has(slot) ? Math.min(1, Math.max(0, (z - WALL_FOOT) / (WALL_TOP - WALL_FOOT))) : -1;
}

/** Split every triangle of the given slots into 4 (midpoints), `passes` times, carrying slot, shade, smooth normals and fades: the meadow of a fall quad must be fine enough to follow the lift. */
export function subdivide(t: Template, slots: ReadonlySet<number>, passes: number): Template {
  const pos: number[] = [], slot: number[] = [], shade: number[] = [], nrm: number[] = [], fade: number[] = [];
  const rec = (i: number, j: number): number[] => {
    const v = i * 3 + j;
    return [t.pos[v * 3]!, t.pos[v * 3 + 1]!, t.pos[v * 3 + 2]!, t.shade[v]!, t.nrm?.[v * 3] ?? 0, t.nrm?.[v * 3 + 1] ?? 0, t.nrm?.[v * 3 + 2] ?? 0, t.fade?.[v * 4] ?? 0, t.fade?.[v * 4 + 1] ?? 0, t.fade?.[v * 4 + 2] ?? 0, t.fade?.[v * 4 + 3] ?? 0];
  };
  const mid = (a: number[], b: number[]) => a.map((x, k) => (x + b[k]!) / 2);
  const emit = (s: number, a: number[], b: number[], c: number[], depth: number) => {
    if (depth > 0) {
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      emit(s, a, ab, ca, depth - 1); emit(s, ab, b, bc, depth - 1); emit(s, ca, bc, c, depth - 1); emit(s, ab, bc, ca, depth - 1);
      return;
    }
    for (const v of [a, b, c]) { pos.push(v[0]!, v[1]!, v[2]!); shade.push(v[3]!); nrm.push(v[4]!, v[5]!, v[6]!); fade.push(v[7]!, v[8]!, v[9]!, v[10]!); }
    slot.push(s);
  };
  for (let i = 0; i < t.slot.length; i++) emit(t.slot[i]!, rec(i, 0), rec(i, 1), rec(i, 2), slots.has(t.slot[i]!) ? passes : 0);
  return { ...t, pos: Float32Array.from(pos), slot: Uint8Array.from(slot), shade: Float32Array.from(shade), nrm: t.nrm ? Float32Array.from(nrm) : undefined, fade: t.fade ? Float32Array.from(fade) : undefined };
}
