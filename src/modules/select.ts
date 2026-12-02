/**
 * Module selection from corner states (marching-cubes style).
 * A module slot (quad x level) has 4 corners, each in one of 3 states, so only 81
 * combinations exist. Every combination is a rotation/mirror of one of 21 canonical
 * patterns, and the table below is computed (not hand-written), so it has no gaps.
 *
 *  - Building cell: state per corner = 0 empty, 1 roof level (house ends here), 2 wall continues.
 *  - Ground slot:   state per corner = 0 empty, 1 house, 2 road.
 */
export type States = readonly [number, number, number, number];
export type Perm = readonly [number, number, number, number];

export interface Pick {
  /** Canonical pattern id (its base-3 code). 0 means no geometry. */
  kind: number;
  /** Canonical corner k sits on instance corner perm[k]. */
  perm: Perm;
  /** The transform reverses winding. */
  mirror: boolean;
  canon: States;
}

export const code = (s: States) => s[0] + s[1] * 3 + s[2] * 9 + s[3] * 27;
export const statesOf = (c: number): States => [c % 3, Math.floor(c / 3) % 3, Math.floor(c / 9) % 3, Math.floor(c / 27)];

// The 8 symmetries of the square: 4 rotations, each optionally mirrored.
const D4: { perm: Perm; mirror: boolean }[] = [];
for (const mirror of [false, true]) {
  for (let r = 0; r < 4; r++) {
    D4.push({ perm: [0, 1, 2, 3].map((k) => ((mirror ? 4 - k : k) + r) % 4) as unknown as Perm, mirror });
  }
}

/** Canonical form of every state combination in a base-`base` code (base 3 for building cells, 7 for ground slots). */
function table(base: number): Pick[] {
  const c4 = (s: States) => s[0] + s[1] * base + s[2] * base * base + s[3] * base ** 3;
  return Array.from({ length: base ** 4 }, (_, c) => {
    const s: States = [c % base, Math.floor(c / base) % base, Math.floor(c / base ** 2) % base, Math.floor(c / base ** 3)];
    let best: Pick | undefined;
    for (const { perm, mirror } of D4) {
      const canon = perm.map((i) => s[i]!) as unknown as States;
      if (!best || c4(canon) < best.kind) best = { kind: c4(canon), perm, mirror, canon };
    }
    return best!;
  });
}
const TABLE = table(3);
/** Ground slot corner alphabet: 0 empty, 1 house, 2 road, 3 river, 4 bridge, 5 sea, 6 stilt house in the shallows, 7 pier, 8 causeway. */
export const GROUND_BASE = 9;
const GROUND = table(GROUND_BASE);
export const groundCode = (s: States) => s[0] + s[1] * GROUND_BASE + s[2] * GROUND_BASE ** 2 + s[3] * GROUND_BASE ** 3;
export const groundStates = (c: number): States => [c % GROUND_BASE, Math.floor(c / GROUND_BASE) % GROUND_BASE, Math.floor(c / GROUND_BASE ** 2) % GROUND_BASE, Math.floor(c / GROUND_BASE ** 3)];
/** Ground slot: total over every GROUND_BASE^4 combination. */
export const pickGround = (s: States): Pick => GROUND[groundCode(s)]!;
export const canonicalGroundKinds = (): number[] => [...new Set(GROUND.map((p) => p.kind))].sort((a, b) => a - b);

/** Total over all 81 state combinations. */
export const pickModule = (s: States): Pick => TABLE[code(s)]!;

/** Building cell from the 4 bottom and 4 top corner bits; total over all 256 combinations. */
export function selectBuilding(bottom: number, top: number): Pick {
  const st = (k: number) => (top >> k) & 1 ? 2 : (bottom >> k) & 1 ? 1 : 0;
  return pickModule([st(0), st(1), st(2), st(3)]);
}

export const canonicalKinds = (): number[] => [...new Set(TABLE.map((p) => p.kind))].sort((a, b) => a - b);
