// Cloudrest trades (#165 data): sail loft, weather station, rope maker, honey shop, map room, balloon shop. Each has a canvas awning, a small stand by the door and a hanging board on a wrought bracket.
// Wall frame: wall surface z = 0, +z out, x along, y up.
import { Builder, V, col, mulc, blob, sweep, circleSec, roundRect } from '../geo';
import type { TradeDef, TradeKit } from '../trades';
import { alongX, upright, rod, rr, shade } from '../bay/decor';

const trades: readonly TradeDef[] = [
  { id: 'sail', name: 'Sail loft', awning: 0xe9dcc0, weight: 1.1, near: { corner: 0.8 } },
  { id: 'weather', name: 'Weather station', awning: 0x4e5a63, weight: 0.7, near: {} },
  { id: 'rope', name: 'Rope maker', awning: 0xc9a66b, weight: 1, near: { corner: 0.6 } },
  { id: 'honey', name: 'Honey shop', awning: 0xd8a830, weight: 1, near: { green: 1.6 } },
  { id: 'map', name: 'Map room', awning: 0x8a4a3c, weight: 0.8, near: {} },
  { id: 'balloon', name: 'Balloon shop', awning: 0x9cc9e8, weight: 0.7, near: { green: 0.6 } },
];
const canvas = col(0xe9dcc0), timber = col(0x7a5230), brass = col(0xb5893a), steel = col(0x4e5a63), rope = col(0xc9a66b), honey = col(0xe0a830), paper = col(0xf0e6c8), red = col(0x8a4a3c), sky = col(0x9cc9e8), cream = col(0xf4eedc);
const lump = (b: Builder, c: V, r: V, base: [number, number, number], lod: number): void => blob(b, c, r, (i) => mulc(base, 0.8 + 0.28 * (1 - i / (lod ? 2 : 3))), { rows: lod ? 2 : 3, cols: lod ? 6 : 9 });
const ring = (b: Builder, x: number, y: number, z: number, r: number, c: [number, number, number], lod: number): void => { sweep(b, [[x, y, z - 0.01], [x, y, z + 0.01]], circleSec(r, lod ? 6 : 10), () => c, { up: [0, 1, 0], round: 0.5, full: true }); };

function stand(b: Builder, trade: number, variant: number, lod: number): void {
  const id = trades[trade]?.id ?? '';
  alongX(b, -0.16, 0.16, 0.03, 0.055, rr(0.1, 0.06, 0.02), mulc(timber, 0.95));
  if (id === 'sail') { for (let i = 0; i < 3; i++) alongX(b, -0.12 + i * 0.01, 0.1 - i * 0.01, 0.07 + i * 0.02, 0.06, rr(0.07, 0.02, 0.008), mulc(canvas, 0.9 + 0.06 * i)); }
  else if (id === 'weather') { upright(b, -0.08, 0.06, 0.06, 0.2, circleSec(0.008, 5), steel); for (let i = 0; i < 3; i++) lump(b, [-0.08 + 0.015 * Math.cos(i * 2.1), 0.2, 0.06 + 0.015 * Math.sin(i * 2.1)], [0.013, 0.01, 0.013], brass, lod); lump(b, [0.07, 0.09, 0.06], [0.04, 0.025, 0.03], brass, lod); }
  else if (id === 'rope') { for (let i = 0; i < 3; i++) sweep(b, [[-0.1 + i * 0.1, 0.085 + 0.012 * i, 0.06], [-0.1 + i * 0.1, 0.1 + 0.012 * i, 0.06]], circleSec(0.045 - 0.006 * i, lod ? 6 : 9), () => mulc(rope, 0.9 + 0.08 * i), { up: [1, 0, 0], round: 0.6, full: true }); }
  else if (id === 'honey') { for (let i = 0; i < 4; i++) { const x = -0.11 + i * 0.075; sweep(b, [[x, 0.085, 0.06], [x, 0.14, 0.06]], circleSec(0.026, lod ? 6 : 8), () => mulc(honey, 0.85 + 0.12 * (i % 2)), { up: [1, 0, 0], round: 0.5, full: true }); lump(b, [x, 0.145, 0.06], [0.026, 0.01, 0.026], timber, lod); } }
  else if (id === 'map') { for (let i = 0; i < 3; i++) upright(b, -0.08 + i * 0.07, 0.065, 0.085, 0.2 + 0.01 * i, circleSec(0.016, lod ? 5 : 7), mulc(paper, 0.92 + 0.05 * i)); }
  else { for (let i = 0; i < 3; i++) lump(b, [-0.09 + i * 0.09, 0.18 + 0.02 * ((i + variant) % 2), 0.06], [0.04, 0.05, 0.04], [col(0x9cc9e8), col(0xc9684a), col(0xe0b84a)][i]!, lod); }
}
const SIGN_Z = 0.1, SIGN_Y = 0.405;
function icon(b: Builder, id: string, yc: number, z: number, lod: number): void {
  if (id === 'sail') { sweep(b, [[0, yc - 0.03, z], [0, yc + 0.03, z]], roundRect(0.05, 0.004, 0.002, 1), () => canvas, { up: [0, 0, 1], round: 0.1, scale: (t) => 1 - 0.8 * t }); lump(b, [0, yc - 0.035, z], [0.034, 0.006, 0.01], timber, lod); }
  else if (id === 'weather') { ring(b, 0, yc, z, 0.028, steel, lod); lump(b, [0, yc, z + 0.004], [0.004, 0.022, 0.004], brass, lod); }
  else if (id === 'rope') { ring(b, 0, yc, z, 0.03, rope, lod); ring(b, 0, yc, z + 0.005, 0.016, mulc(rope, 0.75), lod); }
  else if (id === 'honey') { lump(b, [0, yc, z], [0.026, 0.03, 0.01], honey, lod); lump(b, [0, yc + 0.026, z], [0.02, 0.008, 0.008], timber, lod); }
  else if (id === 'map') { lump(b, [0, yc, z], [0.032, 0.026, 0.006], paper, lod); lump(b, [0.008, yc - 0.004, z + 0.005], [0.01, 0.01, 0.004], red, lod); }
  else { lump(b, [0, yc + 0.006, z], [0.026, 0.032, 0.01], sky, lod); lump(b, [0, yc - 0.036, z], [0.008, 0.006, 0.006], timber, lod); }
}
function sign(b: Builder, trade: number, lod: number): void {
  const id = trades[trade]?.id ?? '', w = 0.2, h = 0.15, zf = SIGN_Z + 0.019, yc = SIGN_Y;
  rod(b, [0, yc + h / 2 + 0.03, 0], [0, yc + h / 2 + 0.03, SIGN_Z], 0.007, steel);
  if (!lod) for (const sx of [-0.05, 0.05]) rod(b, [sx, yc + h / 2 + 0.03, SIGN_Z], [sx, yc + h / 2 - 0.004, SIGN_Z], 0.003, steel);
  const paint = col(trades[trade]?.awning ?? 0x8a6240);
  sweep(b, [[0, yc, SIGN_Z - 0.005], [0, yc, SIGN_Z + 0.005]], roundRect(w, h, 0.05, lod ? 2 : 4), shade(timber), { up: [0, 1, 0], round: 0.3 });
  blob(b, [0, yc, zf - 0.004], [w * 0.46, h * 0.45, 0.006], (i) => mulc(paint, 0.9 + 0.1 * (1 - i / 3)), { rows: 3, cols: lod ? 8 : 12 });
  blob(b, [0, yc, zf - 0.002], [w * 0.34, h * 0.33, 0.007], (i) => mulc(cream, 0.95 + 0.05 * (1 - i / 3)), { rows: 3, cols: lod ? 8 : 12 });
  icon(b, id, yc, zf + 0.004, lod);
}
export const tradeKit: TradeKit = { trades, standVariants: 2, sign, stand };
