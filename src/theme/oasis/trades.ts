// Palm Oasis trades (#157 data): spice souk, potter, weaver, water seller, lamp maker, date stall. Each has an awning (the cloth of the shade over its door), a small stand by the door and a hanging board
// on a palm-wood arm (a painted plate with a relief icon). Wall frame: wall surface z = 0, +z out, x along, y up.
import { Builder, V, col, mulc, blob, sweep, circleSec, roundRect } from '../geo';
import type { TradeDef, TradeKit } from '../trades';
import { alongX, upright, rod, rr, shade } from '../bay/decor';

const trades: readonly TradeDef[] = [
  { id: 'spice', name: 'Spice souk', awning: 0xb7573a, weight: 1.2, near: { corner: 1.4 } },
  { id: 'potter', name: 'Potter', awning: 0xc89a6a, weight: 0.9, near: { green: 0.4 } },
  { id: 'weaver', name: 'Weaver', awning: 0x2f4a6a, weight: 0.9, near: { green: 0.8 } },
  { id: 'water', name: 'Water seller', awning: 0x5f8f8a, weight: 0.7, near: { water: 1, corner: 0.5 } },
  { id: 'lamp', name: 'Lamp maker', awning: 0xd6a548, weight: 0.7, near: {} },
  { id: 'dates', name: 'Date stall', awning: 0x8a5a3c, weight: 1, near: { green: 1.6 } },
];

const palm = col(0xb98a4e), palmD = col(0x8a5a3c), clay = col(0xc0714a), clayD = col(0x9a553a), cream = col(0xf2ebdd), brass = col(0xd6a548), flame = col(0xffc060), date = col(0x5a3422), mat = col(0xd8c08c);
const SPICES = [col(0xc8402a), col(0xe0a030), col(0x8a5a2c), col(0x6f7b3a), col(0xd8b878)];
const lump = (b: Builder, c: V, r: V, base: [number, number, number], lod: number, rot = 0): void => blob(b, c, r, (i) => mulc(base, 0.78 + 0.3 * (1 - i / (lod ? 2 : 3))), { rows: lod ? 2 : 3, cols: lod ? 6 : 9, rot });
/** A round jar: a belly, a neck and a lip, swept as one tube. */
const jar = (b: Builder, x: number, z: number, h: number, c: [number, number, number], lod: number): void => {
  const r = h * 0.3;
  sweep(b, [[x, 0, z], [x, h * 0.42, z], [x, h * 0.85, z], [x, h, z]], circleSec(r, lod ? 6 : 9), (t) => mulc(c, 0.85 + 0.2 * t), { up: [1, 0, 0], round: 0.5, full: true, scale: (t) => (t < 0.45 ? 0.62 + 1.1 * t : 1.12 - 1.2 * (t - 0.45) * 0.75 - (t > 0.92 ? -0.15 : 0)) });
};

function stand(b: Builder, trade: number, variant: number, lod: number): void {
  const id = trades[trade]?.id ?? '';
  // a low mud-brick counter or a mat on the ground carries the goods
  const table = (): void => { alongX(b, -0.16, 0.16, 0.03, 0.055, rr(0.1, 0.06, 0.02), mulc(palm, 0.9)); };
  if (id === 'spice') {
    table();
    for (let i = 0; i < 5; i++) lump(b, [-0.12 + i * 0.06, 0.082, 0.055], [0.024, 0.026 + 0.004 * (i % 2), 0.024], SPICES[(i + variant) % SPICES.length]!, lod); // heaped cones of spice in bowls
  } else if (id === 'potter') {
    jar(b, -0.1, 0.05, 0.1, clay, lod); jar(b, 0.0, 0.06, 0.13, clayD, lod); jar(b, 0.1, 0.05, 0.085, clay, lod);
    if (!lod) lump(b, [0.04, 0.02, 0.1], [0.03, 0.02, 0.03], mulc(clay, 1.1), lod);
  } else if (id === 'weaver') {
    // rolls of cloth leaning on a rail and a folded stack
    for (let i = 0; i < 3; i++) upright(b, -0.09 + i * 0.07, 0.06, 0.0, 0.15, circleSec(0.026, lod ? 5 : 7), [col(0x2f4a6a), col(0xb7573a), col(0xe6dcc4)][(i + variant) % 3]!, (t) => 1 - 0.04 * t);
    alongX(b, 0.07, 0.17, 0.03, 0.08, rr(0.07, 0.05, 0.012), mulc(col(0xd6a548), 0.95));
  } else if (id === 'water') {
    // big clay water jars (the gargoulette) in a ring of palm trunk stands
    jar(b, -0.07, 0.055, 0.15, mulc(clay, 1.05), lod); jar(b, 0.07, 0.06, 0.12, clayD, lod);
    if (!lod) sweep(b, [[-0.14, 0.012, 0.1], [0.14, 0.012, 0.1]], roundRect(0.05, 0.022, 0.01, 1), shade(palmD), { up: [0, 1, 0], round: 0.4 });
  } else if (id === 'lamp') {
    table();
    for (let i = 0; i < 4; i++) { const x = -0.09 + i * 0.06; blob(b, [x, 0.082, 0.055], [0.02, 0.014, 0.014], () => brass, { rows: 2, cols: lod ? 5 : 7 }); if (!lod) blob(b, [x + 0.016, 0.093, 0.055], [0.007, 0.007, 0.007], () => flame, { rows: 2, cols: 5 }); }
  } else {
    // dates: a woven basket heaped with dates and a mat of drying ones
    sweep(b, [[-0.06, 0.04, 0.06], [-0.06, 0.07, 0.06]], circleSec(0.055, lod ? 6 : 9), shade(palm), { up: [1, 0, 0], round: 0.5, full: true, scale: (t) => 1 - 0.15 * t });
    lump(b, [-0.06, 0.085, 0.06], [0.05, 0.026, 0.05], date, lod);
    alongX(b, 0.02, 0.17, 0.008, 0.075, rr(0.1, 0.012, 0.005), mat);
    lump(b, [0.095, 0.03, 0.075], [0.04, 0.02, 0.03], mulc(date, 1.2), lod);
  }
}

const SIGN_Z = 0.1, SIGN_Y = 0.405;
function icon(b: Builder, id: string, yc: number, z: number, lod: number): void {
  if (id === 'spice') { lump(b, [0, yc - 0.01, z], [0.03, 0.026, 0.01], SPICES[0]!, lod); lump(b, [0, yc + 0.014, z + 0.004], [0.016, 0.014, 0.008], SPICES[1]!, lod); }
  else if (id === 'potter') { upright(b, 0, z + 0.002, yc - 0.028, yc + 0.026, circleSec(0.017, lod ? 5 : 7), clay, (t) => 0.7 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.1))); }
  else if (id === 'weaver') { lump(b, [0, yc, z], [0.03, 0.022, 0.01], col(0x2f4a6a), lod); lump(b, [0, yc, z + 0.006], [0.02, 0.014, 0.006], col(0xb7573a), lod); }
  else if (id === 'water') { upright(b, 0, z + 0.002, yc - 0.028, yc + 0.026, circleSec(0.015, lod ? 5 : 7), col(0x5f8f8a), (t) => 0.75 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 1.1))); lump(b, [0.024, yc - 0.02, z], [0.006, 0.012, 0.006], col(0x9fd6d0), lod); }
  else if (id === 'lamp') { lump(b, [0, yc - 0.008, z], [0.026, 0.014, 0.01], brass, lod); lump(b, [0.02, yc + 0.014, z + 0.003], [0.008, 0.014, 0.006], flame, lod); }
  else { lump(b, [-0.012, yc - 0.004, z], [0.012, 0.02, 0.008], date, lod); lump(b, [0.014, yc + 0.004, z], [0.012, 0.02, 0.008], mulc(date, 1.2), lod); }
}
function sign(b: Builder, trade: number, lod: number): void {
  const id = trades[trade]?.id ?? '', w = 0.2, h = 0.15, zf = SIGN_Z + 0.019, yc = SIGN_Y;
  rod(b, [0, yc + h / 2 + 0.03, 0], [0, yc + h / 2 + 0.03, SIGN_Z], 0.007, palmD); // a palm-wood arm, no iron
  if (!lod) for (const sx of [-0.05, 0.05]) rod(b, [sx, yc + h / 2 + 0.03, SIGN_Z], [sx, yc + h / 2 - 0.004, SIGN_Z], 0.003, palmD);
  const paint = col(trades[trade]?.awning ?? 0x8a6240);
  sweep(b, [[0, yc, SIGN_Z - 0.005], [0, yc, SIGN_Z + 0.005]], roundRect(w, h, 0.05, lod ? 2 : 4), shade(palmD), { up: [0, 1, 0], round: 0.3 });
  blob(b, [0, yc, zf - 0.004], [w * 0.46, h * 0.45, 0.006], (i) => mulc(paint, 0.9 + 0.1 * (1 - i / 3)), { rows: 3, cols: lod ? 8 : 12 });
  blob(b, [0, yc, zf - 0.002], [w * 0.34, h * 0.33, 0.007], (i) => mulc(cream, 0.95 + 0.05 * (1 - i / 3)), { rows: 3, cols: lod ? 8 : 12 });
  icon(b, id, yc, zf + 0.004, lod);
}

export const tradeKit: TradeKit = { trades, standVariants: 2, sign, stand };
