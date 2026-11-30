import { hash } from '../grid/rng';

/**
 * Roof plan per vertex (the "shape layer", spec 2.2): a pure function of the heights of the vertex and its ring of
 * neighbours (angular order) plus hashes of the vertex id, so editing elsewhere never rerolls a roof and nothing flickers.
 * `ring[v]` lists the neighbours of v in angular order; irregular vertices (degree other than 4) keep a plain hip.
 */
export interface VRoof {
  /** Ring neighbours across which the roof ends in a gable wall (the rest end in eaves or hips). */
  ends: number[];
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
    if (f === 0 || r.length !== 4 || terrace(v)) return { ends: [] };
    const at = (i: number) => r[((i % 4) + 4) % 4]!;
    // Neighbours at the same height: ridge partners, or terraces (a clean gable wall stands out of the deck).
    const same = [0, 1, 2, 3].filter((i) => floors(r[i]!) === f && !terrace(r[i]!));
    const deck = [0, 1, 2, 3].filter((i) => floors(r[i]!) === f && terrace(r[i]!));
    if (same.length === 0) {
      if (deck.length === 1 || (deck.length === 2 && deck[1]! - deck[0]! === 2)) {
        const axis = deck[0]! % 2;
        return { ends: [at(axis), at(axis + 2)] };
      }
      if (deck.length > 0 || hash(v, 5) % 4 === 0) return { ends: [] };
      const axis = hash(v, 6) & 1;
      return { ends: [at(axis), at(axis + 2)] };
    }
    if (same.length === 1) {
      const m = same[0]!, opp = at(m + 2);
      // The end of a straight row: a gable end on the far side (always when a deck lies there; otherwise hips one time in four).
      if (floors(opp) === f && terrace(opp)) return { ends: [opp] };
      if (hash(v, 5) % 4 === 0 || deck.length > 0) return { ends: [] };
      return { ends: [opp] };
    }
    return { ends: [] };
  };
  return { terrace, roof };
}
