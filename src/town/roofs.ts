import { hash } from '../grid/rng';

/**
 * Roof plan per vertex (the "shape layer", spec 2.2): a pure function of the heights of the vertex and its ring of
 * neighbours (angular order) plus hashes of the vertex id, so editing elsewhere never rerolls a roof and nothing flickers.
 * `ring[v]` lists the neighbours of v in angular order; irregular vertices (degree other than 4) keep a plain hip.
 *
 * Kinds (priority order of the spec, by frequency in the study): row gables (a straight row of 3+ houses: each house its own
 * gable with the ridge across the row, valleys at the party walls, chimneys on every second party wall), tower cone (a lone
 * 2+ floor vertex, 1 in 7: steep flared roof with a finial), gable (lone house or row end; 1 in 3 with a shoulder, 3 in 4 facing a street: the end
 * wall steps above the roof edge and carries the chimney; 1 in 5 steep), ridge (interior of a straight run: the ridge follows
 * the run and so bends with the relaxed grid), hip (everything else).
 */
export type RoofKind = 'hip' | 'gable' | 'ridge' | 'row' | 'cone';

export interface VRoof {
  kind: RoofKind;
  /** Ring neighbours across which the roof ends in a gable wall (the rest end in eaves or hips). */
  ends: number[];
  /** Ring neighbours across which the roof meets the next house in a valley (row gables): an eave at height 0 on both sides. */
  valleys: number[];
  /** The gable ends have a shoulder: the wall steps up above the roof edge and carries the chimney. */
  shoulder: boolean;
  /** Roof rise multiplier of this vertex (1 = ROOF_RISE). */
  rise: number;
  /** Row gables: party-wall partners (higher in the run) across which this vertex owns a chimney. */
  party: number[];
}

/** Neighbours of every vertex in angular order. */
export function angularRing(pos: ArrayLike<number>, nbrs: number[][]): number[][] {
  return nbrs.map((ns, v) => [...ns].sort((a, b) => Math.atan2(pos[a * 2 + 1]! - pos[v * 2 + 1]!, pos[a * 2]! - pos[v * 2]!) - Math.atan2(pos[b * 2 + 1]! - pos[v * 2 + 1]!, pos[b * 2]! - pos[v * 2]!)));
}

export interface Roofs {
  /** Terrace (flat deck): decided per building by a deck plan, see `planDecks`. */
  terrace(v: number): boolean;
  roof(v: number): VRoof;
  /** Forget cached plans (call after any occupancy change). */
  reset(): void;
}

/** Terrace extent per building (seeded by its anchor): 0 strip against the taller wall (50%), 1 the whole lower wing (35%), 2 every lower section (15%). */
const unit = (v: number, tag: number) => hash(v, tag) / 4294967296;

/** Share of a building's roof area (vertices) that may be deck beyond the strip against the taller wall. */
export const DECK_CAP = 0.6;
const extentOf = (anchor: number) => { const h = unit(anchor, 41); return h < 0.5 ? 0 : h < 0.85 ? 1 : 2; };

const PLAIN = (rise = 1): VRoof => ({ kind: 'hip', ends: [], valleys: [], shoulder: false, rise, party: [] });

/** `isRoad(v)`: the vertex is a street (shoulders are likelier on gable ends that face one). */
export function makeRoofs(ring: number[][], floors: (v: number) => number, force?: 0 | 1 | 2, isRoad: (v: number) => boolean = () => false): Roofs {
  const taller = (v: number) => ring[v]!.some((n) => floors(n) > floors(v));
  const decks = new Map<number, boolean>();
  const roofs = new Map<number, VRoof>();

  /**
   * Deck plan of the building holding `start` (spec 2.3 and the user's rule: terraces vary but never read as deck > roof > deck):
   * 1. base decks by the building's extent (strip against the wall, whole lower wing, or every lower section; small annexes of
   *    at most 2 vertices are always fully deck);
   * 2. merge: a pitched section of 2 vertices or fewer touching two or more deck vertices, or any pitched section enclosed by 3+, becomes deck;
   * 3. no pit: a deck region with no open edge (an empty or lower neighbour: where the rail stands) swallows its pitched neighbours.
   */
  const plan = (start: number): void => {
    const comp = [start], seen = new Set(comp);
    for (let i = 0; i < comp.length && comp.length < 400; i++) for (const n of ring[comp[i]!]!) if (floors(n) > 0 && !seen.has(n)) { seen.add(n); comp.push(n); }
    const mx = Math.max(...comp.map(floors)), mode = force ?? extentOf(Math.min(...comp));
    const section = (v: number, inSet: (x: number) => boolean): number[] => {
      const sec = [v];
      for (let i = 0; i < sec.length; i++) for (const n of ring[sec[i]!]!) if (floors(n) === floors(v) && inSet(n) && !sec.includes(n)) sec.push(n);
      return sec;
    };
    const deck = new Set<number>();
    // Hard rule: a section with no taller vertex next to it (the highest level, a local peak) is never a deck.
    const lower = (P: number[]) => P.some(taller);
    for (const v of comp) {
      if (deck.has(v)) continue;
      const sec = section(v, () => true);
      if (!lower(sec)) continue;
      if (sec.length <= 2 || mode === 1 || (mode === 2 && floors(v) < mx)) sec.forEach((x) => deck.add(x));
      else sec.filter(taller).forEach((x) => deck.add(x));
    }
    for (let iter = 0; iter < 6; iter++) {
      let changed = false;
      const done = new Set<number>();
      for (const v of comp) {
        if (deck.has(v) || done.has(v)) continue;
        const P = section(v, (x) => !deck.has(x));
        P.forEach((x) => done.add(x));
        if (!lower(P)) continue;
        const around = new Set<number>();
        for (const x of P) for (const n of ring[x]!) if (deck.has(n)) around.add(n);
        if ((P.length <= 2 && around.size >= 2) || around.size >= 3) { P.forEach((x) => deck.add(x)); changed = true; }
      }
      const open = (x: number) => ring[x]!.some((n) => floors(n) < floors(x));
      const seenR = new Set<number>();
      for (const v of [...deck]) {
        if (seenR.has(v)) continue;
        const R = section(v, (x) => deck.has(x));
        R.forEach((x) => seenR.add(x));
        if (R.some(open)) continue;
        for (const x of R) for (const n of ring[x]!) if (floors(n) === floors(x) && !deck.has(n)) { const P = section(n, (y) => !deck.has(y)); if (lower(P)) { P.forEach((y) => deck.add(y)); changed = true; } }
      }
      if (!changed) break;
    }
    // Cap: decks cover at most DECK_CAP of the roof area. The vertices against a taller wall stay deck (a slope into the wall is the bug
    // the terrace fixes); the farthest extension vertices go back to pitched roofs, so the deck stays one clean shape near the wall.
    const strip = new Set(comp.filter((v) => deck.has(v) && taller(v)));
    const dist = new Map<number, number>([...strip].map((v) => [v, 0]));
    const queue = [...strip];
    for (let i = 0; i < queue.length; i++) for (const n of ring[queue[i]!]!) if (deck.has(n) && floors(n) === floors(queue[i]!) && !dist.has(n)) { dist.set(n, dist.get(queue[i]!)! + 1); queue.push(n); }
    for (const v of [...deck]) if (!dist.has(v)) deck.delete(v); // a deck with no path to the wall is a pit: pitched
    const far = [...deck].filter((v) => !strip.has(v) && section(v, () => true).length > 2).sort((a, b) => (dist.get(b) ?? 99) - (dist.get(a) ?? 99) || b - a);
    while (deck.size > DECK_CAP * comp.length && far.length) deck.delete(far.shift()!);
    for (const v of comp) decks.set(v, deck.has(v));
  };
  const terrace = (v: number): boolean => {
    if (floors(v) === 0) return false;
    if (!decks.has(v)) plan(v);
    return decks.get(v)!;
  };

  const roofRaw = (v: number): VRoof => {
    const f = floors(v), r = ring[v]!;
    const rise = 0.9 + 0.3 * unit(v, 31); // per-vertex rise
    if (f === 0 || terrace(v)) return PLAIN(rise);
    if (r.length !== 4) {
      // Irregular vertex: only a lone house varies (a gable whose ridge runs through a neighbour and the most opposite one); anything else keeps the hip.
      if (r.some((n) => floors(n) > 0) || unit(v, 5) < 0.2) return PLAIN(rise);
      const i = Math.floor(unit(v, 6) * r.length), j = (i + Math.round(r.length / 2)) % r.length;
      return { ...PLAIN(rise), kind: 'gable', ends: [r[i]!, r[j]!], shoulder: unit(v, 12) < 1 / 3 };
    }
    const at = (i: number) => r[((i % 4) + 4) % 4]!;
    // Neighbours at the same height: ridge partners, or terraces (a clean gable wall stands out of the deck).
    const same = [0, 1, 2, 3].filter((i) => floors(r[i]!) === f && !terrace(r[i]!));
    const deck = [0, 1, 2, 3].filter((i) => floors(r[i]!) === f && terrace(r[i]!));
    // Shoulder gables: 1 in 3 gable ends, 3 in 4 on a narrow 1-cell house whose gable end faces a street (spec R2).
    const shoulderFor = (ends: number[]) => unit(v, 12) < (ends.some(isRoad) ? 0.75 : 1 / 3);

    /** The straight run beyond `to` (excluding `from`), or null when it is not a clean single-width row (a side is built, a junction, a deck). */
    const walk = (from: number, to: number): number[] | null => {
      const out: number[] = [];
      let prev = from, cur = to;
      for (let guard = 0; guard < 24; guard++) {
        const rc = ring[cur]!;
        if (rc.length !== 4 || floors(cur) !== f || terrace(cur)) return null;
        const ip = rc.indexOf(prev);
        if (floors(rc[(ip + 1) % 4]!) > 0 || floors(rc[(ip + 3) % 4]!) > 0) return null;
        out.push(cur);
        const nxt = rc[(ip + 2) % 4]!;
        if (floors(nxt) === f && !terrace(nxt)) { prev = cur; cur = nxt; } else return floors(nxt) === f ? null : out; // a row never ends against a deck: a gable wall stands there instead
      }
      return null;
    };
    const row = (run: number[] | null): number[] | null => {
      if (!run || run.length < 3) return null;
      const o = run[0]! < run[run.length - 1]! ? run : [...run].reverse();
      return unit(o[0]!, 21) < 0.6 ? o : null;
    };
    const rowRoof = (o: number[], m: number[]): VRoof => {
      const party: number[] = [];
      const i = o.indexOf(v);
      if (i % 2 === 0 && i + 1 < o.length) party.push(o[i + 1]!);
      const sides = m.length === 1 ? [at(m[0]! + 1), at(m[0]! + 3)] : [at(m[0]! + 1), at(m[0]! + 3)];
      return { kind: 'row', ends: sides, valleys: m.map((i) => r[i]!), shoulder: false, rise, party };
    };

    if (same.length === 0) {
      if (deck.length === 1 || (deck.length === 2 && deck[1]! - deck[0]! === 2)) {
        const axis = deck[0]! % 2;
        return { ...PLAIN(rise), kind: 'gable', ends: [at(axis), at(axis + 2)], shoulder: shoulderFor([at(axis), at(axis + 2)]) };
      }
      if (deck.length > 0) return PLAIN(rise);
      if (f >= 2 && unit(v, 11) < 1 / 7) return { ...PLAIN(1.9), kind: 'cone' }; // spire only on a lone vertex
      if (unit(v, 5) < 0.2) return PLAIN(rise);
      const axis = unit(v, 6) < 0.5 ? 0 : 1;
      // Steep (1 in 5) and low (1 in 6) gables change the silhouette as much as the type does.
      const h13 = unit(v, 13);
      return { ...PLAIN(h13 < 0.2 ? 1.55 : h13 < 0.37 ? 0.78 : rise), kind: 'gable', ends: [at(axis), at(axis + 2)], shoulder: shoulderFor([at(axis), at(axis + 2)]) };
    }
    if (same.length === 1) {
      const m = same[0]!, opp = at(m + 2);
      const rw = floors(at(m + 1)) === 0 && floors(at(m + 3)) === 0 && !(floors(opp) === f && terrace(opp)) ? walk(v, r[m]!) : null;
      const o = rw ? row([v, ...rw]) : null;
      if (o) return rowRoof(o, [m]);
      // The end of a straight row: a gable end on the far side (always when a deck lies there; otherwise hips one time in four).
      if (floors(opp) === f && terrace(opp)) return { ...PLAIN(rise), kind: 'gable', ends: [opp], shoulder: shoulderFor([opp]) };
      if (unit(v, 5) < 0.2 || deck.length > 0) return PLAIN(rise);
      return { ...PLAIN(rise), kind: 'gable', ends: [opp], shoulder: shoulderFor([opp]) };
    }
    if (same.length === 2 && same[1]! - same[0]! === 2) {
      const [a, b] = same as [number, number];
      const ra = floors(at(a + 1)) === 0 && floors(at(a + 3)) === 0 ? walk(v, r[a]!) : null, rb = ra ? walk(v, r[b]!) : null;
      const o = ra && rb ? row([...[...ra].reverse(), v, ...rb]) : null;
      if (o) return rowRoof(o, [a, b]);
      return { ...PLAIN(rise), kind: 'ridge' };
    }
    return PLAIN(rise);
  };
  const roof = (v: number): VRoof => { let r = roofs.get(v); if (!r) { r = roofRaw(v); roofs.set(v, r); } return r; };
  return { terrace, roof, reset: () => { decks.clear(); roofs.clear(); } };
}
