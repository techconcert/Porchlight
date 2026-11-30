import { hash } from '../grid/rng';

/**
 * Roof plan per vertex (the "shape layer", spec 2.2): a pure function of the heights of the vertex and its ring of
 * neighbours (angular order) plus hashes of the vertex id, so editing elsewhere never rerolls a roof and nothing flickers.
 * `ring[v]` lists the neighbours of v in angular order; irregular vertices (degree other than 4) keep a plain hip.
 *
 * Kinds (priority order of the spec, by frequency in the study): row gables (a straight row of 3+ houses: each house its own
 * gable with the ridge across the row, valleys at the party walls, chimneys on every second party wall), tower cone (a lone
 * 2+ floor vertex, 1 in 7: steep flared roof with a finial), gable (lone house or row end; 1 in 4 with a shoulder: the end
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
  /** Terrace: a roof-level vertex with a taller neighbour (the step rule), or in a small annex (a same-height section of at most 2 vertices) that touches a taller wall. Wider wings only deck the vertices against the wall. */
  terrace(v: number): boolean;
  roof(v: number): VRoof;
}

const PLAIN = (rise = 1): VRoof => ({ kind: 'hip', ends: [], valleys: [], shoulder: false, rise, party: [] });
const unit = (v: number, tag: number) => hash(v, tag) / 4294967296;

export function makeRoofs(ring: number[][], floors: (v: number) => number): Roofs {
  const taller = (v: number) => ring[v]!.some((n) => floors(n) > floors(v));
  const terrace = (v: number): boolean => {
    const f = floors(v);
    if (f === 0) return false;
    if (taller(v)) return true;
    const sec = [v];
    for (let i = 0; i < sec.length && sec.length <= 2; i++) for (const n of ring[sec[i]!]!) if (floors(n) === f && !sec.includes(n)) sec.push(n);
    return sec.length <= 2 && sec.some(taller);
  };

  const roof = (v: number): VRoof => {
    const f = floors(v), r = ring[v]!;
    const rise = 0.9 + 0.3 * unit(v, 31); // per-vertex rise
    if (f === 0 || r.length !== 4 || terrace(v)) return PLAIN(rise);
    const at = (i: number) => r[((i % 4) + 4) % 4]!;
    // Neighbours at the same height: ridge partners, or terraces (a clean gable wall stands out of the deck).
    const same = [0, 1, 2, 3].filter((i) => floors(r[i]!) === f && !terrace(r[i]!));
    const deck = [0, 1, 2, 3].filter((i) => floors(r[i]!) === f && terrace(r[i]!));
    const shoulder = hash(v, 12) % 4 === 0;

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
        if (floors(nxt) === f && !terrace(nxt)) { prev = cur; cur = nxt; } else return out;
      }
      return null;
    };
    const row = (run: number[] | null): number[] | null => {
      if (!run || run.length < 3) return null;
      const o = run[0]! < run[run.length - 1]! ? run : [...run].reverse();
      return hash(o[0]!, 21) % 10 < 6 ? o : null;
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
        return { ...PLAIN(rise), kind: 'gable', ends: [at(axis), at(axis + 2)], shoulder };
      }
      if (deck.length > 0) return PLAIN(rise);
      if (f >= 2 && hash(v, 11) % 7 === 0) return { ...PLAIN(1.9), kind: 'cone' }; // spire only on a lone vertex
      if (hash(v, 5) % 4 === 0) return PLAIN(rise);
      const axis = hash(v, 6) & 1;
      return { ...PLAIN(hash(v, 13) % 5 === 0 ? 1.55 : rise), kind: 'gable', ends: [at(axis), at(axis + 2)], shoulder };
    }
    if (same.length === 1) {
      const m = same[0]!, opp = at(m + 2);
      const rw = floors(at(m + 1)) === 0 && floors(at(m + 3)) === 0 ? walk(v, r[m]!) : null;
      const o = rw ? row([v, ...rw]) : null;
      if (o) return rowRoof(o, [m]);
      // The end of a straight row: a gable end on the far side (always when a deck lies there; otherwise hips one time in four).
      if (floors(opp) === f && terrace(opp)) return { ...PLAIN(rise), kind: 'gable', ends: [opp], shoulder };
      if (hash(v, 5) % 4 === 0 || deck.length > 0) return PLAIN(rise);
      return { ...PLAIN(rise), kind: 'gable', ends: [opp], shoulder };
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
  return { terrace, roof };
}
