import { hash } from '../grid/rng';
import { theme } from '../theme';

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
/** Off by decision (terrace rule, issue #8); the surface code in theme/bay/kit/roof.ts is kept for a later, rule-compatible use. */
const LEAN_TO = false;

export type RoofKind = 'hip' | 'gable' | 'ridge' | 'row' | 'cone' | 'hall' | 'lean';
/** Building archetypes (docs/visual-guide.md 6.1): A cottage, B tall townhouse, D long hall. */
export type Archetype = 'A' | 'B' | 'D';

export interface VRoof {
  kind: RoofKind;
  /** Ring neighbours across which the roof ends in a gable wall (the rest end in eaves or hips). */
  ends: number[];
  /** Ring neighbours across which the roof meets the next house in a valley (row gables): an eave at height 0 on both sides. */
  valleys: number[];
  /** The gable ends have a shoulder: the wall steps up above the roof edge and carries the chimney. */
  shoulder: boolean;
  /** Roof rise multiplier of this vertex (1 = the theme's roofRise). */
  rise: number;
  /** Row gables: party-wall partners (higher in the run) across which this vertex owns a chimney. */
  party: number[];
  /** Same for the whole block unless noted. Archetype. */
  arch: Archetype;
  /** Gambrel (on gables and ridges) or mansard (on hips): a steep lower band under a shallow upper one. */
  prof: boolean;
  /** Half-hip: the gable ends of this vertex are clipped by a small hip at the top. */
  half: boolean;
  /** Wide hall: the partner vertex across the width (the ridge runs along the border towards it, this vertex stands at half height), or -1. */
  wide: number;
  /** This vertex draws the block's cupola on its apex. */
  cupola: boolean;
  /** The block may put a gabled porch over its front door. */
  porch: boolean;
  /** Bell hub: the roof of this vertex is a dome (see `Mods.bell`). */
  bell: boolean;
}

/** Neighbours of every vertex in angular order. */
export function angularRing(pos: ArrayLike<number>, nbrs: number[][]): number[][] {
  return nbrs.map((ns, v) => [...ns].sort((a, b) => Math.atan2(pos[a * 2 + 1]! - pos[v * 2 + 1]!, pos[a * 2]! - pos[v * 2]!) - Math.atan2(pos[b * 2 + 1]! - pos[v * 2 + 1]!, pos[b * 2]! - pos[v * 2]!)));
}

export interface Roofs {
  /** Terrace (flat deck): decided per building by a deck plan, see `planDecks`. */
  terrace(v: number): boolean;
  roof(v: number): VRoof;
  /** Hub variant of v (0 star, 1 bell, 2 lantern, 3 courtyard, 4 crossing gables), or -1 when v is not a hub. */
  hub(v: number): number;
  /** Forget cached plans (call after any occupancy change). */
  reset(): void;
}

/** Terrace extent per building (seeded by its anchor): 0 strip against the taller wall (70%), 1 the whole lower wing (25%), 2 every lower section (5%). */
const unit = (v: number, tag: number) => hash(v, tag) / 4294967296;

/** Share of a building's roof area (vertices) that may be deck beyond the strip against the taller wall. */
export const DECK_CAP = 0.45;
/** Roof calm on large footprints (R5 #88): from `BIG_FROM` vertices in the block the roofs ease towards their calm form, fully at `BIG_FULL`: overall rise down by `BIG_EASE`, bell and lantern hub peaks down to these multipliers. */
const BIG_FROM = 6, BIG_FULL = 20, BIG_EASE = 0.2, BIG_BELL = 1.12, BIG_LANTERN = 1.08;
const extentOf = (anchor: number) => { const h = unit(anchor, 41); return h < 0.7 ? 0 : h < 0.95 ? 1 : 2; };

const PLAIN = (rise = 1): VRoof => ({ kind: 'hip', ends: [], valleys: [], shoulder: false, rise, party: [], arch: 'A', prof: false, half: false, wide: -1, cupola: false, porch: false, bell: false });

/** `isRoad(v)`: the vertex is a street (shoulders are likelier on gable ends that face one). */
export function makeRoofs(ring: number[][], floors: (v: number) => number, force?: 0 | 1 | 2, isRoad: (v: number) => boolean = () => false, coneFrom = Infinity, noDecks = false, bay?: { deckShare?: number; rise?: number; bowed?: boolean; /** No gambrel or mansard profile and no dome: the eaves run straight (curved lower bands read as wings on stone halls). */ straight?: boolean }): Roofs {
  const deckShare = bay?.deckShare;
  const taller = (v: number) => ring[v]!.some((n) => floors(n) > floors(v));
  const decks = new Map<number, boolean>();
  const roofs = new Map<number, VRoof>();
  const leans = new Set<number>();
  const blockFlags = new Map<Block, { plain: boolean; allHip: boolean }>();

  // ---- Block-level plan: archetype, ladders (wide halls), profile, cupola. Pure functions of the block's vertices and the anchor's hash.
  interface Block { anchor: number; vs: number[]; mx: number }
  const blockMemo = new Map<number, Block>();
  const block = (v: number): Block => {
    let b = blockMemo.get(v);
    if (b) return b;
    // The whole connected block, however big (a capped search would give each vertex of a large town a different block, and neighbouring roofs different styles).
    const vs = [v], inB = new Set(vs);
    for (let i = 0; i < vs.length; i++) for (const n of ring[vs[i]!]!) if (floors(n) > 0 && !inB.has(n)) { inB.add(n); vs.push(n); }
    b = { anchor: vs.reduce((a, x) => Math.min(a, x)), vs, mx: vs.reduce((a, x) => Math.max(a, floors(x)), 0) };
    for (const x of vs) blockMemo.set(x, b);
    return b;
  };
  const archOf = (b: Block): Archetype => {
    const h = unit(b.anchor, 201);
    if (b.vs.length === 1) return b.mx >= 2 ? (h < 0.45 ? 'B' : h < 0.8 ? 'A' : 'D') : h < 0.75 ? 'A' : 'D';
    return h < 0.3 ? 'A' : h < 0.55 ? (b.mx >= 2 ? 'B' : 'A') : 'D';
  };
  const archRise = (b: Block, a: Archetype) => (a === 'B' ? (b.mx >= 2 ? 1.25 : 1.1) : a === 'D' ? 0.65 : 1);
  /** A 2 x m ladder of same-height vertices (m >= 3): partner across the width of every vertex, or null. */
  const ladderMemo = new Map<Block, Map<number, number> | null>();
  const ladderOf = (b: Block): Map<number, number> | null => {
    if (ladderMemo.has(b)) return ladderMemo.get(b)!;
    let res: Map<number, number> | null = null;
    const n = b.vs.length;
    if (n >= 6 && n % 2 === 0 && b.vs.every((x) => floors(x) === floors(b.vs[0]!) && ring[x]!.length === 4)) {
      const filled = (x: number) => ring[x]!.filter((y) => floors(y) > 0);
      const two = b.vs.filter((x) => filled(x).length === 2), three = b.vs.filter((x) => filled(x).length === 3);
      if (two.length === 4 && three.length === n - 4) {
        const part = new Map<number, number>();
        for (const x of three) { const rg = ring[x]!, e = rg.findIndex((y) => floors(y) === 0); part.set(x, rg[(e + 2) % 4]!); }
        for (const x of two) { const c = filled(x).filter((y) => two.includes(y)); if (c.length === 1) part.set(x, c[0]!); }
        if (b.vs.every((x) => part.has(x) && part.get(part.get(x)!) === x)) res = part;
      }
    }
    ladderMemo.set(b, res);
    return res;
  };
  /**
   * Hubs (issue #26): a vertex with 4 to 6 arms that are all built at its own height. Its roof was always the same star of radial hips; the variant is chosen
   * per hub from a hash: 0 star (kept), 1 bell (a very tall dominant centre, the arms butt into it), 2 lantern (a raised centre with a cupola, and no other cupola in the block),
   * 3 courtyard (a flat roof garden with a rail, the arms pitched around it), 4 crossing gables (two opposite arms keep the full ridge, the others drop to low wings).
   */
  const isHub = (v: number): boolean => floors(v) > 0 && ring[v]!.length >= 4 && ring[v]!.every((n) => floors(n) === floors(v));
  const hubVariant = (v: number): number => { if (noDecks || !isHub(v)) return -1; const h = unit(v, 41); const k = h < 0.3 ? 0 : h < 0.5 ? 1 : h < 0.65 ? 2 : h < 0.8 ? 3 : 4; return k === 3 && deckShare !== undefined ? 0 : k; }; // (a courtyard is a deck with no taller wall)
  /** The two opposite arms of a crossing-gables hub that keep the full ridge. */
  const crossAxis = (hub: number): number[] => { const rg = ring[hub]!, i = Math.floor(unit(hub, 43) * rg.length); return [rg[i]!, rg[(i + Math.round(rg.length / 2)) % rg.length]!]; };
  const hallOf = (v: number): number => { const b = block(v), l = ladderOf(b); return l && unit(b.anchor, 205) < 0.7 ? l.get(v)! : -1; };

  /**
   * Deck plan of the building holding `start` (spec 2.3 and the user's rule: terraces vary but never read as deck > roof > deck):
   * 1. base decks by the building's extent (strip against the wall, whole lower wing, or every lower section; small annexes of
   *    at most 2 vertices are always fully deck);
   * 2. merge: a pitched section of 2 vertices or fewer touching two or more deck vertices, or any pitched section enclosed by 3+, becomes deck;
   * 3. no pit: a deck region with no open edge (an empty or lower neighbour: where the rail stands) swallows its pitched neighbours.
   */
  const plan = (start: number): void => {
    // With `deckShare` (the Bay): a flat deck only where a lower part leans on a taller wall, and only in that share of such sections; the others carry a lean-to roof up to the wall.
    if (deckShare !== undefined) {
      const sec = [start], inS = new Set(sec);
      for (let i = 0; i < sec.length; i++) for (const n of ring[sec[i]!]!) if (floors(n) === floors(start) && !inS.has(n)) { inS.add(n); sec.push(n); }
      const flat = unit(sec.reduce((a, x) => Math.min(a, x)), 44) < deckShare;
      for (const v of sec) { decks.set(v, flat && taller(v)); if (!flat && taller(v)) leans.add(v); }
      return;
    }
    // The whole connected building, however big: the plan of a vertex must not depend on which vertex of a large town was asked about first.
    const comp = [start], seen = new Set(comp);
    for (let i = 0; i < comp.length; i++) for (const n of ring[comp[i]!]!) if (floors(n) > 0 && !seen.has(n)) { seen.add(n); comp.push(n); }
    const mx = comp.reduce((a, x) => Math.max(a, floors(x)), 0), mode = force ?? extentOf(comp.reduce((a, x) => Math.min(a, x)));
    const section = (v: number, inSet: (x: number) => boolean): number[] => {
      const sec = [v], inS = new Set(sec);
      for (let i = 0; i < sec.length; i++) for (const n of ring[sec[i]!]!) if (floors(n) === floors(v) && inSet(n) && !inS.has(n)) { inS.add(n); sec.push(n); }
      return sec;
    };
    // Sections of equal height regardless of deck state (a pure function of the heights): found once per vertex.
    const whole = new Map<number, number[]>();
    const full = (v: number): number[] => { let sec = whole.get(v); if (!sec) { sec = section(v, () => true); for (const x of sec) whole.set(x, sec); } return sec; };
    const deck = new Set<number>();
    // Hard rule: a section with no taller vertex next to it (the highest level, a local peak) is never a deck.
    const lower = (P: number[]) => P.some(taller);
    for (const v of comp) {
      if (deck.has(v)) continue;
      const sec = full(v);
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
    const far = [...deck].filter((v) => !strip.has(v) && full(v).length > 2).sort((a, b) => (dist.get(b) ?? 99) - (dist.get(a) ?? 99) || b - a);
    while (deck.size > DECK_CAP * comp.length && far.length) deck.delete(far.shift()!);
    for (const v of comp) if (!noDecks && hubVariant(v) === 3) deck.add(v); // courtyard hubs: a flat roof garden in the middle, whatever the rules above decided
    // A world without terraces (`BuildRules.terraces` false, Hearthmoor): what would be a deck is a low pitched lean-to against the taller wall (or a low hip), never a flat roof.
    if (noDecks) { for (const v of comp) { decks.set(v, false); if (deck.has(v)) leans.add(v); } return; }
    for (const v of comp) decks.set(v, deck.has(v));
    // Lean-to (a lone annex whose roof rises towards ONE taller wall) is OFF: it breaks the terrace rule (issue #8, user): a lower roof meeting a taller wall is a terrace.
    if (LEAN_TO && force === undefined) for (const v of comp) {
      if (!deck.has(v) || ring[v]!.length !== 4) continue;
      const nb = ring[v]!;
      if (nb.filter((n) => floors(n) > floors(v)).length === 1 && nb.every((n) => floors(n) > floors(v) || floors(n) === 0) && unit(v, 300) < 0.45) { decks.set(v, false); leans.add(v); }
    }
  };
  const terrace = (v: number): boolean => {
    if (floors(v) === 0 || noDecks) return false;
    if (!decks.has(v)) plan(v);
    return decks.get(v)!;
  };

  const rawMemo = new Map<number, VRoof>();
  const roofRaw = (v: number): VRoof => { let r = rawMemo.get(v); if (!r) { r = computeRaw(v); rawMemo.set(v, r); } return r; };
  const computeRaw = (v: number): VRoof => {
    const f = floors(v), r = ring[v]!;
    const b2 = f > 0 ? block(v) : null;
    const hv = hubVariant(v), hubArm = hv < 0 ? r.find((n) => hubVariant(n) === 4 && !crossAxis(n).includes(v)) : undefined;
    // Per-vertex rise (times the archetype factor); a bell hub is tall, a lantern hub raised, the side arms of a crossing-gables hub low wings.
    // Large merged roofs stay calm (R5 #88): with the block's size the random spread of the rise, the overall rise and the hub peaks all ease off, so a big roof is a soft rolling surface, never a range of mountains.
    const big = b2 ? Math.min(1, Math.max(0, (b2.vs.length - BIG_FROM) / (BIG_FULL - BIG_FROM))) : 0;
    const hubUp = hv === 1 ? 3.2 + (BIG_BELL - 3.2) * big : hv === 2 ? 2.2 + (BIG_LANTERN - 2.2) * big : hubArm !== undefined ? 0.55 : 1;
    const rise = (1 + (unit(v, 31) * 0.3 - 0.1 + 0.0) * (1 - big)) * (1 - BIG_EASE * big) * (b2 ? archRise(b2, archOf(b2)) : 1) * hubUp;
    if (f === 0 || terrace(v)) return PLAIN(rise);
    if (noDecks && f > 0 && r.some((n) => floors(n) > f)) leans.add(v); // (with `deckShare` the plan has already marked its lean-tos)
    if (leans.has(v)) return { ...PLAIN(0.37), kind: 'lean' };
    const pw = hallOf(v);
    if (pw >= 0) return { ...PLAIN(rise * 0.5), kind: 'hall', wide: pw };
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
        if (rc.length !== 4 || floors(cur) !== f || terrace(cur) || leans.has(cur)) return null; // (a lean-to knows no valley: a row against it would leave a step on their border)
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
      return { ...PLAIN(rise), kind: 'row', ends: sides, valleys: m.map((i) => r[i]!), party };
    };

    if (same.length === 0) {
      if (deck.length === 1 || (deck.length === 2 && deck[1]! - deck[0]! === 2)) {
        const axis = deck[0]! % 2;
        return { ...PLAIN(rise), kind: 'gable', ends: [at(axis), at(axis + 2)], shoulder: shoulderFor([at(axis), at(axis + 2)]) };
      }
      if (deck.length > 0) return PLAIN(rise);
      if ((f >= 2 && theme().build.spires !== false && unit(v, 11) < 1 / 7) || f >= coneFrom) return { ...PLAIN(1.9), kind: 'cone' }; // spire only on a lone vertex (`coneFrom`: a world whose tall vertices are all towers)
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
  /** Block-level S4 flags on a raw roof: archetype, profile (gambrel or mansard), half-hip, porch and cupola. */
  const finish = (v: number, r: VRoof): VRoof => {
    if (floors(v) === 0 || terrace(v)) return r;
    const b = block(v), arch = archOf(b);
    r.arch = arch;
    r.porch = arch === 'B';
    // Bowed halls (Frostfjord): plain saddle roofs only (no gambrel, half-hip, shoulder or cupola), the ridge riding up at the gables and sagging between them like a keel.
    if (bay?.bowed) { if (r.kind === 'gable') r.rise *= 1.12; else if (r.kind === 'ridge') r.rise *= 0.9; r.shoulder = false; return r; }
    // The same for every vertex of the block: the profile needs every vertex to be a plain roof, and the chance depends on whether they are all hips (a mansard hip beside a plain gable would leave a step along
    // their shared border, roofgap.test.ts).
    let fl = blockFlags.get(b);
    if (!fl) {
      const plainKinds = (x: number) => { const k = roofRaw(x); return !terrace(x) && !leans.has(x) && (k.kind === 'gable' || k.kind === 'ridge' || k.kind === 'hip'); };
      fl = { plain: b.vs.every(plainKinds), allHip: b.vs.every((x) => roofRaw(x).kind === 'hip' && !terrace(x)) };
      blockFlags.set(b, fl);
    }
    r.prof = (r.kind === 'gable' || r.kind === 'ridge' || r.kind === 'hip') && fl.plain && unit(b.anchor, 202) < (arch === 'D' ? 0 : fl.allHip ? 0.5 : arch === 'A' ? 0.25 : 0.35);
    if (bay?.straight) r.prof = false;
    r.half = r.kind === 'gable' && !r.shoulder && unit(b.anchor, 203) < (arch === 'D' ? 0.7 : arch === 'A' ? 0.3 : 0);
    const hv = hubVariant(v);
    if (hv > 0 || b.vs.some((x) => hubVariant(x) > 0)) r.prof = false; // a profile (mansard) next to a hub that has none would leave a step on their shared border
    r.bell = hv === 1 && !bay?.straight;
    if (hv === 2) r.cupola = true;
    else if (hv < 0 && b.vs.some((x) => hubVariant(x) === 2)) r.cupola = false; // the lantern hub owns the block's cupola
    else if (arch === 'D' && unit(b.anchor, 204) < 0.75) {
      const first = [...b.vs].sort((x, y) => x - y).find((x) => { if (terrace(x)) return false; const k = roofRaw(x).kind; return k === 'hip' || k === 'ridge' || k === 'gable'; });
      r.cupola = first === v;
    }
    return r;
  };
  const roof = (v: number): VRoof => { let r = roofs.get(v); if (!r) { r = finish(v, roofRaw(v)); r = { ...r, rise: r.rise * (bay?.rise ?? 1) }; roofs.set(v, r); } return r; };
  return { terrace, roof, hub: hubVariant, reset: () => { decks.clear(); roofs.clear(); rawMemo.clear(); blockFlags.clear(); leans.clear(); blockMemo.clear(); ladderMemo.clear(); } };
}
