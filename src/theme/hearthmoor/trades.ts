// Hearthmoor trades (R9-HM-02, #150 data part): smithy, tavern, baker, weaver, chandler, apothecary. The baker, tavern and apothecary stands reuse the Bay's builders (bread, cup, flowers as herbs);
// the smithy, weaver and chandler have small stands and every trade its own hanging sign (an oak board on an iron bracket with a relief icon). Wall frame: wall surface z = 0, +z out, x along, y up.
import { Builder, V, col, mulc, blob, sweep, circleSec, roundRect } from '../geo';
import type { TradeDef, TradeKit } from '../trades';
import { tradeKit as bay } from '../bay/trades';
import { alongX, upright, rod, rr, shade } from '../bay/decor';
import { HM } from './palette';

const trades: readonly TradeDef[] = [
  { id: 'smithy', name: 'Smithy', awning: 0x4a4650, weight: 0.8, near: { corner: 0.4, water: 0.5 } },
  { id: 'tavern', name: 'Tavern', awning: HM.banner, weight: 1, near: { corner: 1.6 } },
  { id: 'baker', name: 'Baker', awning: 0xd49a3e, weight: 1, near: { corner: 0.6 } },
  { id: 'weaver', name: 'Weaver', awning: 0x4f6f94, weight: 0.8, near: { green: 0.8 } },
  { id: 'chandler', name: 'Chandler', awning: 0xc9a45c, weight: 0.7, near: {} },
  { id: 'apothecary', name: 'Apothecary', awning: HM.moss, weight: 0.7, near: { green: 1.8 } },
];
/** Index of the Bay's trade whose stand a trade borrows (bakery 0, cafe 1, florist 3). */
const BORROW: Record<string, number> = { baker: 0, tavern: 1, apothecary: 3 };

const oak = col(0x7a5234), oakD = col(0x5a3e2b), iron = col(0x35323a), cream = col(0xf1e8d2), crust = col(0xcf8a3e), wax = col(0xf3e6c0), flame = col(0xffb84a), cloth = [col(0xa8322d), col(0x4f6f94), col(0xd9b26a)];
const lump = (b: Builder, c: V, r: V, base: [number, number, number], lod: number, rot = 0): void => blob(b, c, r, (i) => mulc(base, 0.78 + 0.3 * (1 - i / (lod ? 2 : 3))), { rows: lod ? 2 : 3, cols: lod ? 6 : 9, rot });

function stand(b: Builder, trade: number, variant: number, lod: number): void {
  const id = trades[trade]?.id ?? '';
  const k = BORROW[id];
  if (k !== undefined) { bay.stand(b, k, variant, lod); return; }
  if (id === 'smithy') {
    // an anvil on a stump and a barrel of tongs
    upright(b, -0.04, 0.05, 0, 0.06, circleSec(0.032, lod ? 6 : 9), oak, (t) => 1 - 0.1 * t);
    lump(b, [-0.04, 0.074, 0.05], [0.05, 0.016, 0.022], iron, lod);
    lump(b, [-0.088, 0.078, 0.05], [0.016, 0.008, 0.012], iron, lod);
    upright(b, 0.06, 0.05, 0, 0.11, circleSec(0.03, lod ? 6 : 9), oak, (t) => 0.94 + 0.1 * Math.sin(t * Math.PI));
    if (!lod) for (const x of [0.05, 0.065]) sweep(b, [[x, 0.108, 0.05], [x + 0.008 * (x > 0.055 ? 1 : -1), 0.17, 0.05]], circleSec(0.004, 4), () => iron, { up: [0, 0, 1], round: 0.5 });
  } else if (id === 'weaver') {
    // bolts of cloth leaning in a basket
    alongX(b, -0.07, 0.07, 0.035, 0.05, rr(0.085, 0.07, 0.02), col(0xc9a45c));
    for (let i = 0; i < 3; i++) { const x = -0.045 + i * 0.045; sweep(b, [[x, 0.06, 0.048], [x + 0.004, 0.16, 0.044]], circleSec(0.016, lod ? 5 : 7), shade(cloth[(i + variant) % 3]!), { up: [1, 0, 0], round: 0.4 }); }
  } else if (id === 'chandler') {
    // a crate of candles with one lit stub
    alongX(b, -0.07, 0.07, 0.03, 0.05, rr(0.085, 0.06, 0.014), oak);
    for (let i = 0; i < 5; i++) { const x = -0.055 + i * 0.0275; upright(b, x, 0.05 + 0.006 * (i % 2), 0.06, 0.1 + 0.014 * (i % 3), circleSec(0.009, lod ? 4 : 6), wax); }
    if (!lod) lump(b, [0.055, 0.118, 0.056], [0.006, 0.01, 0.006], flame, 0);
  }
}

const SIGN_Z = 0.1, SIGN_Y = 0.405;
function icon(b: Builder, id: string, yc: number, z: number, lod: number): void {
  if (id === 'smithy') { lump(b, [0, yc - 0.006, z], [0.034, 0.012, 0.012], iron, lod); lump(b, [0, yc + 0.014, z], [0.02, 0.012, 0.01], iron, lod); lump(b, [-0.034, yc + 0.002, z], [0.012, 0.006, 0.008], iron, lod); lump(b, [0, yc - 0.024, z], [0.014, 0.01, 0.01], iron, lod); }
  else if (id === 'tavern') { upright(b, -0.006, z + 0.002, yc - 0.024, yc + 0.018, rr(0.026, 0.042, 0.01), col(0xa86a38), (t) => 0.88 + 0.12 * t); lump(b, [-0.006, yc + 0.02, z + 0.002], [0.017, 0.006, 0.009], cream, lod); if (!lod) sweep(b, Array.from({ length: 6 }, (_, i) => { const a = -1.2 + (i / 5) * 2.4; return [0.016 + Math.cos(a) * 0.012, yc - 0.002 + Math.sin(a) * 0.012, z + 0.005] as V; }), circleSec(0.0035, 4), () => col(0xa86a38), { up: [0, 0, 1], round: 0.5 }); }
  else if (id === 'baker') { lump(b, [0, yc - 0.002, z], [0.036, 0.021, 0.012], crust, lod); if (!lod) for (const k of [-1, 0, 1]) sweep(b, [[k * 0.017 - 0.006, yc - 0.01, z + 0.009], [k * 0.017 + 0.006, yc + 0.012, z + 0.009]], circleSec(0.0028, 4), () => cream, { up: [0, 0, 1], round: 0.5 }); }
  else if (id === 'weaver') { lump(b, [0, yc, z], [0.03, 0.026, 0.01], cloth[1]!, lod); lump(b, [0, yc, z + 0.006], [0.02, 0.018, 0.006], cloth[2]!, lod); if (!lod) { sweep(b, [[-0.038, yc + 0.026, z + 0.004], [0.002, yc, z + 0.012]], circleSec(0.0025, 4), () => cream, { up: [0, 0, 1], round: 0.5 }); } }
  else if (id === 'chandler') { upright(b, 0, z + 0.002, yc - 0.026, yc + 0.012, circleSec(0.011, lod ? 5 : 7), wax); lump(b, [0, yc + 0.026, z + 0.003], [0.008, 0.015, 0.006], flame, lod); }
  else { lump(b, [0, yc - 0.01, z], [0.022, 0.02, 0.01], col(HM.moss), lod); upright(b, 0, z, yc + 0.006, yc + 0.03, circleSec(0.007, 5), cream); lump(b, [0, yc + 0.032, z], [0.011, 0.005, 0.006], cream, lod); }
}
function sign(b: Builder, trade: number, lod: number): void {
  const id = trades[trade]?.id ?? '', w = 0.2, h = 0.15, zf = SIGN_Z + 0.019, yc = SIGN_Y;
  rod(b, [0, yc + h / 2 + 0.03, 0], [0, yc + h / 2 + 0.03, SIGN_Z], 0.006, iron);
  if (!lod) {
    rod(b, [0, yc + h / 2 + 0.03 - 0.045, 0.002], [0, yc + h / 2 + 0.029, SIGN_Z * 0.55], 0.0045, iron);
    for (const sx of [-0.05, 0.05]) rod(b, [sx, yc + h / 2 + 0.03, SIGN_Z], [sx, yc + h / 2 - 0.004, SIGN_Z], 0.003, iron);
  }
  // the board is painted in the trade's colour inside a dark oak frame, with a pale plate carrying the picture
  const paint = col(trades[trade]?.awning ?? 0x8a6240);
  sweep(b, [[0, yc, SIGN_Z - 0.005], [0, yc, SIGN_Z + 0.005]], roundRect(w, h, 0.05, lod ? 2 : 4), shade(oakD), { up: [0, 1, 0], round: 0.3 });
  blob(b, [0, yc, zf - 0.004], [w * 0.46, h * 0.45, 0.006], (i) => mulc(paint, 0.9 + 0.1 * (1 - i / 3)), { rows: 3, cols: lod ? 8 : 12 });
  blob(b, [0, yc, zf - 0.002], [w * 0.34, h * 0.33, 0.007], (i) => mulc(cream, 0.95 + 0.05 * (1 - i / 3)), { rows: 3, cols: lod ? 8 : 12 });
  icon(b, id, yc, zf + 0.004, lod);
}

export const tradeKit: TradeKit = { trades, standVariants: 2, sign, stand };
