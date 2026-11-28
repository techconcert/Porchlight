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

const TABLE: Pick[] = Array.from({ length: 81 }, (_, c) => {
  const s = statesOf(c);
  let best: Pick | undefined;
  for (const { perm, mirror } of D4) {
    const canon = perm.map((i) => s[i]!) as unknown as States;
    if (!best || code(canon) < best.kind) best = { kind: code(canon), perm, mirror, canon };
  }
  return best!;
});

/** Total over all 81 state combinations. */
export const pickModule = (s: States): Pick => TABLE[code(s)]!;

/** Building cell from the 4 bottom and 4 top corner bits; total over all 256 combinations. */
export function selectBuilding(bottom: number, top: number): Pick {
  const st = (k: number) => (top >> k) & 1 ? 2 : (bottom >> k) & 1 ? 1 : 0;
  return pickModule([st(0), st(1), st(2), st(3)]);
}

export const canonicalKinds = (): number[] => [...new Set(TABLE.map((p) => p.kind))].sort((a, b) => a - b);
