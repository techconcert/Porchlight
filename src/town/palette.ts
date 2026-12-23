import { theme, themed } from '../theme';
import { hash } from '../grid/rng';

/**
 * Colour per building (spec 5.2 and 5.3), a pure function of the building's anchor (lowest vertex id), its district and a few facts
 * about its shape, so it is deterministic and never flickers. Walls carry the variety and cluster by district (a dominant family and a
 * second family per district); roofs are one of seven families (slate, terracotta, brick, moss, teal, brown, grey) with a dominant family per district; about a quarter of the buildings are
 * pale civic (towers always); 17 percent of multi-floor buildings change wall family above the first floor. Adjacent buildings never
 * share the same roof and wall: each building tries picks in hash order until it differs from every lower-anchored neighbour.
 */
export interface BuildingInfo { anchor: number; district: number; tower: boolean; floors: number }
/** Indices into the theme palette's `wallFamilies` and `roofColours`; `upper` is the wall family from the second floor up (-1: same as `wall`). */
export interface Colours { wall: number; upper: number; roof: number }

const pal = () => theme().palette;
const unit = (a: number, b: number) => (hash(a, b) % 100000) / 100000;
/** Weights and pale picks of the theme's families. */
const tables = themed(({ palette: p }) => ({
  wallW: p.wallFamilies.map((f) => f.weight * (f.cool ? 0.6 : 1)),
  roofW: p.roofColours.map((r) => r.weight),
  pale: p.wallFamilies.map((f, i) => (f.pale ? i : -1)).filter((i) => i >= 0),
  banned: new Set(p.colourExclusions.map(([r, w]) => `${r}|${w}`)),
}));

function weighted(w: readonly number[], u: number): number {
  let r = u * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) { if (r < w[i]!) return i; r -= w[i]!; }
  return w.findIndex((x) => x > 0);
}

/** Is the building pale civic? Independent of the repair attempt so a repair never flips it. */
export const isPale = (b: BuildingInfo): boolean => unit(b.anchor, 74) < (b.tower ? pal().paleChance.tower : b.floors >= 3 ? pal().paleChance.tall : pal().paleChance.other);

export const districtWall = (d: number) => weighted(tables().wallW, unit(d, 71));
export const districtRoof = (d: number) => weighted(tables().roofW, unit(d, 81));

/** The k-th candidate colours of a building (k = 0 is the first choice; higher k only on a clash with a neighbour). */
export function pickColours(b: BuildingInfo, k = 0): Colours {
  const { anchor: a, district: d } = b, t = k * 13;
  const roof = unit(a, 91 + t) < pal().districtRoofShare ? districtRoof(d) : weighted(tables().roofW, unit(a, 92 + t));
  let wall: number;
  if (isPale(b)) wall = tables().pale[hash(a, 76 + t) % tables().pale.length]!;
  else {
    const u = unit(a, 73 + t);
    wall = u < pal().districtWallShare[0] ? districtWall(d) : u < pal().districtWallShare[0] + pal().districtWallShare[1] ? weighted(tables().wallW, unit(d, 72)) : weighted(tables().wallW, unit(a, 77 + t));
  }
  let upper = -1;
  if (b.floors >= 2 && unit(a, 75) < pal().twoToneChance) {
    upper = weighted(tables().wallW, unit(a, 78 + t));
    if (upper === wall) upper = (upper + 1) % pal().wallFamilies.length;
    if (tables().wallW[upper] === 0) upper = weighted(tables().wallW, unit(a, 79 + t));
    if (upper === wall) upper = -1;
  }
  return { wall, upper, roof };
}

const luma = (h: number) => (0.299 * (h >> 16 & 255) + 0.587 * (h >> 8 & 255) + 0.114 * (h & 255)) / 255;
/** A roof and a wall family that clash in hue (the banned list) or are too close in value. */
export const excluded = (c: Colours): boolean => [c.wall, c.upper].some((w) => w >= 0 && (tables().banned.has(`${pal().roofColours[c.roof]!.name}|${pal().wallFamilies[w]!.name}`) || luma(pal().wallFamilies[w]!.tones[1]) - luma(pal().roofColours[c.roof]!.rgb) < pal().roofWallLuma));
const same = (x: Colours, y: Colours) => x.roof === y.roof && x.wall === y.wall;

/**
 * Colours of all buildings, assigned in ascending anchor order: a building takes its first pick that is allowed and differs (roof and wall
 * both equal counts as a clash) from the already assigned neighbours. `neighbours(anchor)` lists nearby buildings by anchor.
 */
export function assignColours(infos: readonly BuildingInfo[], neighbours: (anchor: number) => readonly number[]): Map<number, Colours> {
  const out = new Map<number, Colours>();
  for (const b of [...infos].sort((x, y) => x.anchor - y.anchor)) {
    const near = neighbours(b.anchor).map((n) => out.get(n)).filter((c): c is Colours => !!c);
    let pick = pickColours(b, 0);
    for (let k = 0; k < 16; k++) {
      const c = pickColours(b, k);
      pick = c;
      if (!excluded(c) && !near.some((n) => same(n, c))) break;
      if (k === 15) { // give up on a clean pick: keep the roof and step the wall to the next free family
        const free = pal().wallFamilies.map((_, i) => i).filter((i) => tables().wallW[i]! > 0 && !tables().pale.includes(i) === !isPale(b) || (isPale(b) && tables().pale.includes(i)));
        pick = { ...c, wall: free.find((i) => !excluded({ ...c, wall: i }) && !near.some((n) => same(n, { ...c, wall: i }))) ?? c.wall };
      }
    }
    out.set(b.anchor, pick);
  }
  return out;
}

/** Side of a parcel (world units): the houses a large merged block reads as. */
const PARCEL = 3.6;
/** The parcel of a grid point: the nearest of one jittered seed per square, so it is a pure function of the place and no edit moves it. */
export function parcelAt(x: number, y: number): number {
  let best = 0, bd = Infinity;
  for (let i = Math.floor(x / PARCEL) - 1; i <= Math.floor(x / PARCEL) + 1; i++) for (let j = Math.floor(y / PARCEL) - 1; j <= Math.floor(y / PARCEL) + 1; j++) {
    const id = hash(i + 4096, j + 4096), d = Math.hypot(x - (i + 0.2 + 0.6 * unit(id, 401)) * PARCEL, y - (j + 0.2 + 0.6 * unit(id, 402)) * PARCEL);
    if (d < bd) { bd = d; best = id; }
  }
  return best;
}

/** Colours at a point of a block whose anchor stands at (ax, ay): the anchor's parcel keeps the block's colours, every other parcel takes its own allowed roof and wall. */
export function parcelColours(c: Colours, x: number, y: number, ax: number, ay: number): Colours {
  const p = parcelAt(x, y);
  if (p === parcelAt(ax, ay)) return c;
  for (let k = 0; k < 8; k++) {
    const own: Colours = { roof: weighted(tables().roofW, unit(p, 403 + k * 5)), wall: weighted(tables().wallW, unit(p, 404 + k * 5)), upper: -1 };
    if (!excluded(own)) return own;
  }
  return c;
}
