// Red Dust trades (R12 #134 data, #192 looks): lab, canteen, greenhouse, ISRU oxygen plant, rover garage, clinic. Names and panel colours are data (`awning` is the colour band over the door and the trade colour of the lit sign).
// Own outpost props: an aluminium-framed counter with a service hatch, crates and a canister rack by the door, and a small lit panel sign on a short aluminium arm (no wooden boards, awnings or Bay stands).
// Wall frame: wall surface z = 0, +z out, x along, y up.
import { Builder, V, col, mulc, blob, sweep, circleSec, roundRect } from '../geo';
import type { TradeDef, TradeKit } from '../trades';
import { alongX, upright, rod, rr, shade } from '../bay/decor';

const trades: readonly TradeDef[] = [
  { id: 'lab', name: 'Lab', awning: 0x5a8aa8, weight: 1.2, near: { corner: 0.4 } },
  { id: 'canteen', name: 'Canteen', awning: 0xc0583a, weight: 1, near: { corner: 1.4 } },
  { id: 'greenhouse', name: 'Greenhouse', awning: 0x6aa07a, weight: 0.8, near: { green: 1.6 } },
  { id: 'isru', name: 'Oxygen plant', awning: 0xc9ced3, weight: 0.7, near: {} },
  { id: 'garage', name: 'Rover garage', awning: 0xd8a050, weight: 0.8, near: { corner: 0.6 } },
  { id: 'clinic', name: 'Clinic', awning: 0xedebe6, weight: 0.7, near: {} },
];
const alu = col(0xb4bcc4), aluD = col(0x7c858e), dark = col(0x2a2d33), crateC = col(0xc9ced3), orange = col(0xd9692f), cream = col(0xf2efe6);
const lump = (b: Builder, c: V, r: V, base: [number, number, number], lod: number): void => blob(b, c, r, (i) => mulc(base, 0.82 + 0.26 * (1 - i / (lod ? 2 : 3))), { rows: lod ? 2 : 3, cols: lod ? 6 : 9 });

function crate(b: Builder, cx: number, y0: number, w: number, h: number, c: [number, number, number], lod: number): void {
  alongX(b, cx - w / 2, cx + w / 2, y0 + h / 2, 0.05, rr(0.09, h, 0.014), c);
  if (!lod) alongX(b, cx - w / 2 + 0.004, cx + w / 2 - 0.004, y0 + h * 0.5, 0.05, rr(0.096, 0.012, 0.005), mulc(c, 0.78)); // a darker strap band
}

/** Counter (0.3 wide) with an aluminium frame, a dark service hatch and a raised flap; plus crates (variant 0) or a canister rack (variant 1). */
function stand(b: Builder, trade: number, variant: number, lod: number): void {
  const id = trades[trade]?.id ?? '', accent = col(trades[trade]?.awning ?? 0xc9ced3);
  // the counter body and its top plate
  alongX(b, -0.14, 0.04, 0.045, 0.048, rr(0.095, 0.09, 0.014), mulc(alu, 0.95));
  alongX(b, -0.15, 0.05, 0.095, 0.05, rr(0.105, 0.014, 0.006), alu);
  // the hatch: a dark opening in the front with a trade-coloured flap lifted above it
  alongX(b, -0.105, -0.015, 0.05, 0.0925, rr(0.012, 0.045, 0.005), dark);
  if (!lod) {
    alongX(b, -0.11, -0.01, 0.075, 0.1, rr(0.092, 0.006, 0.003), accent);
    for (const x of [-0.13, 0.03]) upright(b, x, 0.1, 0.005, 0.1, circleSec(0.005, 5), aluD); // frame posts
  }
  // trade hint on the counter
  if (id === 'lab') lump(b, [-0.02, 0.118, 0.05], [0.014, 0.018, 0.014], col(0x9fd0e6), lod);
  else if (id === 'greenhouse') lump(b, [-0.02, 0.116, 0.05], [0.02, 0.014, 0.02], col(0x6aa86a), lod);
  else if (id === 'canteen') lump(b, [-0.02, 0.114, 0.05], [0.02, 0.01, 0.02], cream, lod);
  if (variant === 0) {
    crate(b, 0.11, 0, 0.1, 0.06, crateC, lod);
    crate(b, 0.11, 0.06, 0.08, 0.05, mulc(crateC, 0.9), lod);
  } else {
    // a canister rack: an aluminium frame with three upright gas canisters
    if (!lod) for (const x of [0.065, 0.165]) upright(b, x, 0.05, 0, 0.17, circleSec(0.006, 5), aluD);
    alongX(b, 0.06, 0.17, 0.05, 0.05, rr(0.07, 0.012, 0.005), aluD);
    for (let i = 0; i < 3; i++) {
      const x = 0.08 + i * 0.037;
      upright(b, x, 0.055, 0.02, 0.15, circleSec(0.015, lod ? 6 : 8), i === 1 ? orange : crateC, (t) => 0.9 + 0.1 * Math.sin(t * 3.1));
      lump(b, [x, 0.15, 0.055], [0.014, 0.012, 0.014], aluD, lod);
    }
  }
}

const SIGN_Z = 0.1, SIGN_Y = 0.405;
function icon(b: Builder, id: string, yc: number, z: number, accent: [number, number, number], lod: number): void {
  const glow = mulc(cream, 1.08);
  if (id === 'lab') { upright(b, 0, z, yc - 0.03, yc + 0.012, rr(0.012, 0.04, 0.005), glow); lump(b, [0, yc - 0.02, z + 0.002], [0.022, 0.014, 0.008], glow, lod); }
  else if (id === 'canteen') { lump(b, [0, yc - 0.004, z], [0.028, 0.014, 0.008], glow, lod); if (!lod) for (const x of [-0.012, 0.012]) alongX(b, x - 0.003, x + 0.003, yc + 0.026, z + 0.002, rr(0.006, 0.02, 0.003), glow); }
  else if (id === 'greenhouse') { lump(b, [0, yc - 0.008, z], [0.032, 0.02, 0.008], glow, lod); lump(b, [0, yc + 0.006, z + 0.004], [0.012, 0.016, 0.006], accent, lod); }
  else if (id === 'isru') { sweep(b, [[0, yc, z - 0.002], [0, yc, z + 0.006]], circleSec(0.028, lod ? 6 : 10), () => glow, { up: [0, 1, 0], round: 0.4, full: true }); lump(b, [0, yc, z + 0.007], [0.012, 0.012, 0.004], accent, lod); }
  else if (id === 'garage') { for (const x of [-0.02, 0.02]) sweep(b, [[x, yc - 0.012, z], [x, yc - 0.012, z + 0.006]], circleSec(0.015, lod ? 6 : 8), () => glow, { up: [0, 1, 0], round: 0.4, full: true }); lump(b, [0, yc + 0.012, z], [0.03, 0.01, 0.006], glow, lod); }
  else { alongX(b, -0.022, 0.022, yc, z, rr(0.012, 0.044, 0.005), glow); alongX(b, -0.006, 0.006, yc, z, rr(0.044, 0.012, 0.005), glow); } // clinic cross
}

/** A small illuminated panel: a flat aluminium-rimmed rounded panel lit in the trade colour, on a short aluminium arm. */
function sign(b: Builder, trade: number, lod: number): void {
  const id = trades[trade]?.id ?? '', w = 0.19, h = 0.13, yc = SIGN_Y, zf = SIGN_Z + 0.012;
  const accent = col(trades[trade]?.awning ?? 0xc9ced3), lit = mulc(accent, 1.15);
  rod(b, [0, yc + h / 2 + 0.02, 0], [0, yc + h / 2 + 0.02, SIGN_Z], 0.006, aluD);
  if (!lod) for (const sx of [-0.05, 0.05]) rod(b, [sx, yc + h / 2 + 0.02, SIGN_Z], [sx, yc + h / 2 - 0.004, SIGN_Z], 0.003, aluD);
  sweep(b, [[0, yc, SIGN_Z - 0.004], [0, yc, SIGN_Z + 0.004]], roundRect(w, h, 0.04, lod ? 2 : 4), shade(alu), { up: [0, 1, 0], round: 0.3 });
  blob(b, [0, yc, zf - 0.002], [w * 0.43, h * 0.42, 0.005], (i) => mulc(lit, 0.96 + 0.1 * (1 - i / 3)), { rows: 3, cols: lod ? 8 : 12 });
  icon(b, id, yc, zf + 0.002, accent, lod);
}

export const tradeKit: TradeKit = { trades, standVariants: 2, sign, stand };
