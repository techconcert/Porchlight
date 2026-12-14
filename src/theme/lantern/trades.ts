// Lantern Valley trades (R9-LV-02, #145 data part): teahouse, silk house, paper maker, noodle stall, apothecary, potter. Teahouse, noodle stall and apothecary reuse the Bay's stands (cup, bread, flowers as herbs);
// the silk house, paper maker and potter have their own, and every trade a hanging sign: a tall lacquered wood plaque on a bracket with a cloth noren strip in the trade's colour beneath it.
// Wall frame: wall surface z = 0, +z out, x along, y up.
import { Builder, V, col, mulc, blob, sweep, circleSec, roundRect } from '../geo';
import type { TradeDef, TradeKit } from '../trades';
import { tradeKit as bay } from '../bay/trades';
import { alongX, upright, rod, rr, shade } from '../bay/decor';

const trades: readonly TradeDef[] = [
  { id: 'teahouse', name: 'Teahouse', awning: 0xc84a2e, weight: 1.1, near: { corner: 1.4, water: 0.6 } },
  { id: 'silk', name: 'Silk house', awning: 0x35557a, weight: 0.8, near: { green: 0.8 } },
  { id: 'paper', name: 'Paper maker', awning: 0xd8c690, weight: 0.7, near: { water: 1.6 } },
  { id: 'noodle', name: 'Noodle stall', awning: 0xd6893a, weight: 1, near: { corner: 0.8 } },
  { id: 'apothecary', name: 'Apothecary', awning: 0x4f7a58, weight: 0.7, near: { green: 1.8 } },
  { id: 'potter', name: 'Potter', awning: 0x8a5a3a, weight: 0.7, near: { water: 0.5 } },
];
/** Index of the Bay's trade whose stand a trade borrows (bakery 0 for noodles, cafe 1, florist 3). */
const BORROW: Record<string, number> = { noodle: 0, teahouse: 1, apothecary: 3 };

const wood = col(0x7a5a38), woodD = col(0x4a3322), lacq = col(0x7a2420), cream = col(0xf0e8d4), clay = col(0xb5603f), clayD = col(0x8a4a30), paperC = col(0xefe6cc), straw = col(0xcfb070);
const cloth = [col(0xc84a2e), col(0x35557a), col(0xd6a24a)];
const lump = (b: Builder, c: V, r: V, base: [number, number, number], lod: number, rot = 0): void => blob(b, c, r, (i) => mulc(base, 0.78 + 0.3 * (1 - i / (lod ? 2 : 3))), { rows: lod ? 2 : 3, cols: lod ? 6 : 9, rot });

function stand(b: Builder, trade: number, variant: number, lod: number): void {
  const id = trades[trade]?.id ?? '';
  const k = BORROW[id];
  if (k !== undefined) { bay.stand(b, k, variant, lod); return; }
  if (id === 'silk') {
    // bolts of silk leaning in a basket
    alongX(b, -0.07, 0.07, 0.035, 0.05, rr(0.085, 0.07, 0.02), straw);
    for (let i = 0; i < 3; i++) { const x = -0.045 + i * 0.045; sweep(b, [[x, 0.06, 0.048], [x + 0.004, 0.16, 0.044]], circleSec(0.016, lod ? 5 : 7), shade(cloth[(i + variant) % 3]!), { up: [1, 0, 0], round: 0.4 }); }
  } else if (id === 'paper') {
    // a stack of drying sheets on a board, and a roll
    alongX(b, -0.07, 0.07, 0.03, 0.05, rr(0.085, 0.05, 0.012), wood);
    lump(b, [0, 0.07, 0.05], [0.058, 0.02, 0.034], paperC, lod);
    upright(b, 0.06, 0.07, 0.05, 0.14, circleSec(0.017, lod ? 5 : 7), mulc(paperC, 0.95));
  } else if (id === 'potter') {
    // three round jars of different sizes on a plank
    alongX(b, -0.075, 0.075, 0.02, 0.05, rr(0.085, 0.03, 0.01), wood);
    for (const [x, h, r] of [[-0.045, 0.1, 0.034], [0.012, 0.075, 0.03], [0.058, 0.055, 0.02]] as const) upright(b, x, 0.05, 0.03, 0.03 + h, circleSec(r, lod ? 6 : 9), x > 0.03 ? clayD : clay, (t) => 0.75 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.5);
  }
}

const SIGN_Z = 0.1, SIGN_Y = 0.405;
function icon(b: Builder, id: string, yc: number, z: number, lod: number): void {
  const c = col(trades.find((t) => t.id === id)?.awning ?? 0x8a6240);
  if (id === 'teahouse') { lump(b, [0, yc - 0.004, z], [0.026, 0.016, 0.01], cream, lod); lump(b, [0, yc + 0.014, z + 0.002], [0.014, 0.006, 0.008], c, lod); }
  else if (id === 'silk') { lump(b, [0, yc, z], [0.026, 0.026, 0.01], c, lod); lump(b, [0, yc, z + 0.006], [0.014, 0.014, 0.006], cream, lod); }
  else if (id === 'paper') { lump(b, [0, yc, z], [0.03, 0.03, 0.008], paperC, lod); if (!lod) sweep(b, [[-0.02, yc - 0.01, z + 0.006], [0.02, yc - 0.01, z + 0.006]], circleSec(0.003, 4), () => woodD, { up: [0, 0, 1], round: 0.5 }); }
  else if (id === 'noodle') { for (const k of [-1, 0, 1]) lump(b, [k * 0.014, yc, z], [0.005, 0.026, 0.007], cream, lod); lump(b, [0, yc - 0.022, z], [0.028, 0.012, 0.01], c, lod); }
  else if (id === 'apothecary') { lump(b, [0, yc - 0.008, z], [0.02, 0.02, 0.01], col(0x4f7a58), lod); upright(b, 0, z, yc + 0.006, yc + 0.03, circleSec(0.007, 5), cream); }
  else { lump(b, [0, yc - 0.004, z], [0.022, 0.024, 0.01], clay, lod); lump(b, [0, yc + 0.02, z], [0.012, 0.007, 0.007], clayD, lod); }
}
function sign(b: Builder, trade: number, lod: number): void {
  const id = trades[trade]?.id ?? '', w = 0.12, h = 0.2, zf = SIGN_Z + 0.019, yc = SIGN_Y;
  rod(b, [0, yc + h / 2 + 0.03, 0], [0, yc + h / 2 + 0.03, SIGN_Z], 0.006, woodD);
  if (!lod) for (const sx of [-0.035, 0.035]) rod(b, [sx, yc + h / 2 + 0.03, SIGN_Z], [sx, yc + h / 2 - 0.004, SIGN_Z], 0.003, woodD);
  // a tall lacquer plaque with a pale plate, the trade's picture and a short noren strip of cloth below it
  sweep(b, [[0, yc, SIGN_Z - 0.005], [0, yc, SIGN_Z + 0.005]], roundRect(w, h, 0.04, lod ? 2 : 4), shade(lacq), { up: [0, 1, 0], round: 0.3 });
  blob(b, [0, yc, zf - 0.002], [w * 0.36, h * 0.36, 0.007], (i) => mulc(cream, 0.95 + 0.05 * (1 - i / 3)), { rows: 3, cols: lod ? 8 : 12 });
  icon(b, id, yc, zf + 0.004, lod);
  const paint = col(trades[trade]?.awning ?? 0x8a6240);
  for (const sx of [-1, 1]) sweep(b, [[sx * 0.03, yc - h / 2 - 0.004, SIGN_Z], [sx * 0.03, yc - h / 2 - 0.05, SIGN_Z + 0.004]], roundRect(0.05, 0.004, 0.0015, 0), () => mulc(paint, 0.95), { up: [0, 0, 1], round: 0.1 });
}

export const tradeKit: TradeKit = { trades, standVariants: 2, sign, stand };
