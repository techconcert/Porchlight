// Wildwood feeding spots (R13 #169): berry thicket, nut stump table, fishing rock pond, beehive oak, clover and mushroom patch, salt lick. A feeding spot is a Shop (a den) with its food at the mouth; the signs are nothing (animals do not read).
import { Builder, V, col, mulc, rnd, blob } from '../geo';
import type { TradeDef, TradeKit } from '../trades';

const trades: readonly TradeDef[] = [
  { id: 'berries', name: 'Berry thicket', awning: 0xb8405a, weight: 1.3, near: { green: 1.4 } },
  { id: 'acorns', name: 'Nut stump table', awning: 0x8a5a2a, weight: 1, near: { green: 1.6 } },
  { id: 'pool', name: 'Fishing rock pond', awning: 0x4c8f86, weight: 0.9, near: { water: 2 } },
  { id: 'hive', name: 'Beehive oak', awning: 0xe8b23f, weight: 1.5, near: { green: 0.6 } },
  { id: 'mushrooms', name: 'Clover and mushroom patch', awning: 0xc8a070, weight: 0.8, near: { green: 1 } },
  { id: 'rock', name: 'Salt lick', awning: 0x9a9488, weight: 0.7, near: { corner: 0.6 } },
];
const leaf = col(0x4e7a3c), berry = col(0xb8405a), acorn = col(0x8a5a2a), water = col(0x6a9a90), rockC = col(0x9a9488), bark = col(0x5c4632), comb = col(0xe0b040), cap = col(0xc8a070), spot = col(0xe8e0d0);
const lump = (b: Builder, c: V, r: V, base: [number, number, number], lod: number): void => blob(b, c, r, (i) => mulc(base, 0.82 + 0.26 * (1 - i / (lod ? 2 : 3))), { rows: lod ? 2 : 3, cols: lod ? 6 : 8 });
// Wall frame: wall surface z = 0, +z out, x along, y up; a stand reaches no further than 0.09 out.
function stand(b: Builder, trade: number, variant: number, lod: number): void {
  const id = trades[trade]?.id ?? '', o = variant ? 0.05 : -0.05;
  if (id === 'berries') { lump(b, [o, 0.05, 0.05], [0.07, 0.05, 0.05], leaf, lod); for (let k = 0; k < 7; k++) lump(b, [o - 0.05 + 0.017 * k, 0.05 + 0.03 * rnd(k, 1), 0.095 + 0.01 * rnd(k, 2)], [0.01, 0.01, 0.01], berry, 2); }
  else if (id === 'acorns') { lump(b, [o, 0.04, 0.05], [0.07, 0.025, 0.05], [0.55, 0.45, 0.28], lod); for (let k = 0; k < 6; k++) lump(b, [o - 0.045 + 0.018 * k, 0.065, 0.06 + 0.02 * rnd(k, 1)], [0.009, 0.011, 0.009], acorn, 2); }
  else if (id === 'pool') { lump(b, [o, 0.012, 0.06], [0.08, 0.012, 0.05], rockC, lod); lump(b, [o, 0.022, 0.06], [0.06, 0.006, 0.036], water, 2); }
  else if (id === 'hive') { lump(b, [o, 0.05, 0.04], [0.045, 0.06, 0.04], bark, lod); lump(b, [o, 0.07, 0.08], [0.014, 0.014, 0.01], col(0x14100c), 2); lump(b, [o + 0.02, 0.04, 0.075], [0.01, 0.014, 0.01], comb, 2); }
  else if (id === 'mushrooms') { for (let k = 0; k < 5; k++) { const x = o - 0.06 + 0.03 * k, r = 0.013 + 0.007 * rnd(k, 2); lump(b, [x, r * 0.6, 0.06 + 0.02 * (k % 2)], [r * 0.35, r * 0.7, r * 0.35], spot, 2); lump(b, [x, r * 1.4, 0.06 + 0.02 * (k % 2)], [r, r * 0.55, r], cap, lod); } }
  else { lump(b, [o, 0.05, 0.05], [0.08, 0.05, 0.05], rockC, lod); lump(b, [o - 0.02, 0.095, 0.045], [0.05, 0.012, 0.035], [0.45, 0.6, 0.3], lod); }
}
const sign = (b: Builder): void => { blob(b, [0, -3, 0], [0.001, 0.001, 0.001], () => col(0x000000), { rows: 2, cols: 4 }); }; // (underground: nothing to read)
export const tradeKit: TradeKit = { trades, standVariants: 2, sign, stand };
