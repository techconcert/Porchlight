// Default theme shop trades (R6 #70): bakery, cafe, grocer, florist, bookshop, fishmonger. Each has an awning colour, a hanging sign with a relief icon and a small stand by the door.
// Built in the wall frame of the street decor (see TradeKit in ../trades.ts): wall surface z = 0, +z out, x along the wall, y up from the sidewalk.
import { Builder, V, RGB, col, mulc, mixc, rnd, blob, sweep, circleSec, roundRect } from '../geo';
import type { TradeDef, TradeKit } from '../trades';
import { alongX, upright, rod, ball, rr, shade } from './decor';

/** Trades by index (the order is the `trade` number of a shop). `near` favours: water (sea, river, pier), corner (a busy junction), green (open meadow). */
const trades: readonly TradeDef[] = [
  { id: 'bakery', name: 'Bakery', awning: 0xe5a23e, weight: 1, near: { corner: 0.6 } },
  { id: 'cafe', name: 'Cafe', awning: 0x8c5640, weight: 0.8, near: { corner: 1.6 } },
  { id: 'grocer', name: 'Grocer', awning: 0x62a84a, weight: 1, near: {} },
  { id: 'florist', name: 'Florist', awning: 0xe479a2, weight: 0.7, near: { green: 1.8 } },
  { id: 'bookshop', name: 'Bookshop', awning: 0x7d5ba6, weight: 0.8, near: {} },
  { id: 'fishmonger', name: 'Fishmonger', awning: 0x3f8cc0, weight: 0.05, near: { water: 45 } },
];

const wood = col(0xc58a4c), woodD = col(0x8a5a30), iron = col(0x3c3a48), cream = col(0xf6ead0), wicker = col(0xd9a85e), zinc = col(0xb9c4cc), crust = col(0xcf8a3e);
const green = [col(0x62b049), col(0x7cc45a), col(0x93d466)];

/** A soft blob shaded from its top (lighter) to its bottom. */
const lump = (b: Builder, c: V, r: V, base: RGB, lod: number, rot = 0): void =>
  blob(b, c, r, (i) => mulc(base, 0.78 + 0.3 * (1 - i / (lod ? 2 : 3))), { rows: lod ? 2 : 3, cols: lod ? 6 : 9, rot });

// ---- Stands (by the door, at most 0.09 out) ----

/** A shallow crate on the ground: x from -w/2 to w/2, h high, 0.085 deep, with a darker rim band. */
function crate(b: Builder, cx: number, y0: number, w: number, h: number, c: RGB, lod: number): void {
  alongX(b, cx - w / 2, cx + w / 2, y0 + h / 2, 0.045, rr(0.085, h, 0.016), c);
  if (!lod) alongX(b, cx - w / 2 + 0.004, cx + w / 2 - 0.004, y0 + h - 0.005, 0.045, rr(0.092, 0.011, 0.005), mulc(c, 0.8));
}

function bakery(b: Builder, v: number, lod: number): void {
  if (v === 0) {
    crate(b, 0, 0, 0.2, 0.07, wicker, lod);
    for (const [x, r] of [[-0.062, 0.2], [0, -0.15], [0.062, 0.1]] as const) {
      lump(b, [x, 0.083, 0.045], [0.05, 0.031, 0.03], mixc(crust, col(0xe8b06a), 0.25 * rnd(x * 100, 1)), lod, r);
      if (!lod) for (const k of [-1, 0, 1]) blob(b, [x + k * 0.017, 0.098, 0.047], [0.003, 0.012, 0.004], () => mulc(cream, 0.95), { rows: 2, cols: 5, rot: r + 0.8 });
    }
    return;
  }
  // A tall basket of baguettes and a small crate of rolls.
  upright(b, -0.05, 0.05, 0, 0.1, circleSec(0.042, lod ? 7 : 10), wicker, (t) => 0.86 + 0.18 * t);
  for (let i = 0; i < (lod ? 3 : 5); i++) {
    const a = (i - 2) * 0.28, x = -0.05 + Math.sin(a) * 0.012;
    sweep(b, [[x, 0.09, 0.05], [x + 0.006 * (i - 2), 0.17, 0.05 + 0.016 * Math.cos(a)], [x + 0.02 * (i - 2), 0.235, 0.05 + 0.02 * Math.cos(a)]], circleSec(0.011, lod ? 4 : 6), (t) => mixc(crust, col(0xe8b06a), 0.3 * (1 - t)), { up: [0, 0, 1], round: 0.5 });
  }
  crate(b, 0.07, 0, 0.1, 0.05, wood, lod);
  for (const x of [0.045, 0.095]) lump(b, [x, 0.06, 0.045], [0.022, 0.018, 0.022], crust, lod);
}

function cafe(b: Builder, v: number, lod: number): void {
  const top = [col(0xf2c24a), col(0x6fae92), col(0xd9694f)][v % 3]!;
  upright(b, 0, 0.03, 0, 0.1, circleSec(0.008, 6), iron);
  lump(b, [0, 0.006, 0.03], [0.036, 0.008, 0.036], iron, lod);
  lump(b, [0, 0.106, 0.03], [0.066, 0.009, 0.066], top, lod); // the round table top, half of it behind the wall surface line
  for (const [x, z, c] of [[-0.028, 0.045, cream], [0.03, 0.03, mulc(top, 0.7)]] as const) {
    upright(b, x, z, 0.114, 0.14, circleSec(0.014, lod ? 6 : 8), c, (t) => 0.82 + 0.2 * t);
    if (!lod) { lump(b, [x, 0.114, z], [0.021, 0.004, 0.021], mulc(c, 0.92), 0); ball(b, [x + 0.016, 0.128, z], [0.007, 0.009, 0.004], c, 0, 2); }
  }
}

function grocer(b: Builder, v: number, lod: number): void {
  const fruit = v === 0 ? [col(0xd9483b), col(0xf08a3a)] : [col(0x62b049), col(0xe8533c)];
  crate(b, -0.02, 0, 0.2, 0.06, wood, lod);
  for (let i = 0; i < 5; i++) lump(b, [-0.1 + i * 0.045, 0.074, 0.04 + 0.012 * (i % 2)], [0.021, 0.019, 0.021], fruit[i % 2]!, lod);
  crate(b, -0.05, 0.06, 0.12, 0.05, mulc(wood, 0.92), lod);
  for (let i = 0; i < 3; i++) lump(b, [-0.09 + i * 0.04, 0.128, 0.045], [0.019, 0.017, 0.019], fruit[(i + 1) % 2]!, lod);
  if (v === 1) lump(b, [0.105, 0.04, 0.045], [0.035, 0.04, 0.03], col(0xcaa878), lod); // a sack
  else lump(b, [0.105, 0.04, 0.045], [0.032, 0.04, 0.03], green[v]!, lod); // a cabbage
}

function florist(b: Builder, v: number, lod: number): void {
  const set = [[col(0xf48fb1), col(0xfce4ec), col(0xffd54f)], [col(0xffd54f), col(0xff8a65), col(0xfff3e0)], [col(0xb39ddb), col(0xf48fb1), col(0xfff3e0)]][v % 3]!;
  for (const [bx, k] of [[-0.055, 0], [0.055, 1]] as const) {
    upright(b, bx, 0.05, 0, 0.085, circleSec(0.04, lod ? 7 : 10), mulc(zinc, 0.9 + 0.1 * k), (t) => 0.82 + 0.28 * t);
    if (!lod) alongX(b, bx - 0.043, bx + 0.043, 0.082, 0.05, rr(0.088, 0.008, 0.003), mulc(zinc, 0.8));
    const n = lod ? 3 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + k, dx = Math.cos(a) * 0.026, dz = Math.sin(a) * 0.02, top: V = [bx + dx, 0.15 + 0.015 * rnd(i, k + 3), 0.05 + dz * 0.8];
      if (!lod) sweep(b, [[bx + dx * 0.2, 0.08, 0.05], top], circleSec(0.003, 4), () => green[0]!, { up: [0, 0, 1], round: 0.5 });
      ball(b, top, [0.019, 0.016, 0.019], set[(i + k) % set.length]!, lod, i + 7 * k);
    }
    lump(b, [bx, 0.118, 0.05], [0.036, 0.024, 0.03], green[1]!, lod);
  }
}

function bookshop(b: Builder, v: number, lod: number): void {
  const cov = [col(0xb8483c), col(0x4f7fc0), col(0x5c9a6a), col(0xe0b040), col(0x7d5ba6)];
  crate(b, 0, 0, 0.17, 0.075, mulc(wood, 0.95), lod);
  const n = v === 0 ? 3 : 4;
  for (let i = 0; i < n; i++) alongX(b, -0.058 + 0.01 * rnd(i, v), 0.058 + 0.012 * rnd(i, v + 4), 0.084 + i * 0.018, 0.045, rr(0.07, 0.017, 0.006), cov[(i + v * 2) % cov.length]!);
  if (!lod) for (let i = 0; i < n; i++) alongX(b, 0.054, 0.062, 0.084 + i * 0.018, 0.045, rr(0.064, 0.012, 0.004), cream); // pages
  // Books leaning on the wall beside the crate.
  for (let i = 0; i < (lod ? 2 : 3); i++) {
    const x = 0.115 + i * 0.016, lean = 0.05;
    sweep(b, [[x, 0.01, 0.03 + lean * 0.1], [x, 0.14, 0.015]], rr(0.058, 0.012, 0.005), shade(cov[(i + 2 + v) % cov.length]!), { up: [1, 0, 0], round: 0.3 });
  }
}

function fishmonger(b: Builder, v: number, lod: number): void {
  const tub = [col(0x6d8aa0), col(0x8aa6a0)][v % 2]!, silver = [col(0x9fb6c8), col(0xc9a08a)][v % 2]!;
  crate(b, 0, 0, 0.2, 0.07, tub, lod);
  lump(b, [0, 0.072, 0.045], [0.092, 0.014, 0.036], col(0xe3f1f6), lod); // ice
  for (let i = 0; i < 3; i++) {
    const x = -0.056 + i * 0.056, r = 0.2 * (i - 1) + 0.15 * v;
    lump(b, [x, 0.092, 0.045 + 0.006 * (i % 2)], [0.04, 0.016, 0.015], silver, lod, r);
    blob(b, [x + 0.046 * Math.cos(r), 0.092, 0.045 + 0.006 * (i % 2) - 0.042 * Math.sin(r)], [0.012, 0.014, 0.003], () => mulc(silver, 0.85), { rows: 2, cols: 5, rot: r + 0.7 });
    if (!lod) ball(b, [x - 0.03 * Math.cos(r), 0.099, 0.045 + 0.006 * (i % 2) + 0.026 * Math.sin(r)], [0.003, 0.003, 0.003], iron, 0, 1);
  }
}

// ---- Signs ----

const SIGN_Z = 0.1, SIGN_Y = 0.405;

/** The pillow board on its iron bracket, `trade`'s icon in relief on the cream face. */
function sign(b: Builder, trade: number, lod: number, list: readonly TradeDef[] = trades, look: Look = {}): void {
  const w = 0.17, h = 0.13, zf = SIGN_Z + 0.019, yc = SIGN_Y;
  // The bracket: an arm out from the wall at the top of the board, and two short rods the board hangs from.
  rod(b, [0, yc + h / 2 + 0.03, 0], [0, yc + h / 2 + 0.03, SIGN_Z], 0.006, iron);
  if (!lod) {
    rod(b, [0, yc + h / 2 + 0.03 - 0.045, 0.002], [0, yc + h / 2 + 0.029, SIGN_Z * 0.55], 0.0045, iron);
    for (const sx of [-0.05, 0.05]) rod(b, [sx, yc + h / 2 + 0.03, SIGN_Z], [sx, yc + h / 2 - 0.004, SIGN_Z], 0.003, iron);
  }
  sweep(b, [[0, yc, SIGN_Z - 0.004], [0, yc, SIGN_Z + 0.004]], roundRect(w, h, 0.05, lod ? 2 : 4), shade(woodD), { up: [0, 1, 0], round: 0.3 });
  blob(b, [0, yc, zf - 0.002], [w * 0.41, h * 0.4, 0.007], (i) => mulc(cream, 0.95 + 0.05 * (1 - i / 3)), { rows: 3, cols: lod ? 8 : 12 });
  icon(b, trade, yc, zf + 0.004, lod, list, look);
}

/** Icons are made of soft blobs and rounded sweeps no deeper than 0.015 above the face; they fit in about 0.075 x 0.06 around (0, yc). */
function icon(b: Builder, trade: number, yc: number, z: number, lod: number, list: readonly TradeDef[] = trades, look: Look = {}): void {
  const T = list[trade]!, id = look[T.id] ?? T.id, accent = col(T.awning);
  if (id === 'bakery') {
    lump(b, [0, yc - 0.002, z], [0.036, 0.021, 0.012], crust, lod);
    if (!lod) for (const k of [-1, 0, 1]) sweep(b, [[k * 0.017 - 0.006, yc - 0.01, z + 0.009], [k * 0.017 + 0.006, yc + 0.012, z + 0.009]], circleSec(0.0028, 4), () => cream, { up: [0, 0, 1], round: 0.5 });
  } else if (id === 'cafe') {
    upright(b, -0.006, z + 0.002, yc - 0.022, yc + 0.014, rr(0.016, 0.04, 0.007), accent, (t) => 0.86 + 0.14 * t);
    lump(b, [-0.006, yc + 0.014, z + 0.002], [0.021, 0.004, 0.009], cream, lod);
    if (!lod) sweep(b, Array.from({ length: 7 }, (_, i) => { const a = -1.3 + (i / 6) * 2.6; return [0.014 + Math.cos(a) * 0.014, yc - 0.004 + Math.sin(a) * 0.014, z + 0.005] as V; }), circleSec(0.0035, 4), () => accent, { up: [0, 0, 1], round: 0.5 });
    for (const x of lod ? [0] : [-0.014, 0.004]) blob(b, [x, yc + 0.028, z + 0.004], [0.004, 0.009, 0.003], () => mulc(cream, 1.05), { rows: 2, cols: 5, rot: x });
  } else if (id === 'grocer') {
    lump(b, [0, yc - 0.002, z], [0.027, 0.025, 0.014], col(0xd9483b), lod);
    if (!lod) { sweep(b, [[0.001, yc + 0.02, z], [0.003, yc + 0.03, z]], circleSec(0.0025, 4), () => woodD, { up: [0, 0, 1], round: 0.5 }); lump(b, [0.014, yc + 0.026, z + 0.002], [0.011, 0.005, 0.004], green[0]!, 0, -0.5); }
  } else if (id === 'florist') {
    if (!lod) sweep(b, [[0, yc - 0.006, z], [0.003, yc - 0.03, z]], circleSec(0.003, 4), () => green[0]!, { up: [0, 0, 1], round: 0.5 });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28 + 0.3; lump(b, [Math.cos(a) * 0.019, yc + 0.012 + Math.sin(a) * 0.019, z], [0.0125, 0.0125, 0.007], accent, lod); }
    lump(b, [0, yc + 0.012, z + 0.004], [0.0095, 0.0095, 0.006], col(0xffd54f), lod);
    if (!lod) lump(b, [0.013, yc - 0.019, z], [0.011, 0.005, 0.003], green[1]!, 0, 0.5);
  } else if (id === 'bookshop') {
    sweep(b, [[0, yc, z - 0.002], [0, yc, z + 0.006]], rr(0.048, 0.062, 0.01), shade(accent), { up: [0, 1, 0], round: 0.3 });
    sweep(b, [[-0.019, yc, z + 0.003], [-0.019, yc, z + 0.008]], rr(0.009, 0.062, 0.004), shade(mulc(accent, 0.7)), { up: [0, 1, 0], round: 0.3 });
    sweep(b, [[0.026, yc, z - 0.002], [0.026, yc, z + 0.004]], rr(0.006, 0.056, 0.002), shade(cream), { up: [0, 1, 0], round: 0.3 });
    if (!lod) sweep(b, [[0.003, yc + 0.012, z + 0.007], [0.003, yc + 0.012, z + 0.011]], rr(0.026, 0.018, 0.006), shade(cream), { up: [0, 1, 0], round: 0.3 });
  } else if (id === 'fishmonger') {
    lump(b, [-0.006, yc, z], [0.03, 0.016, 0.01], accent, lod, 0);
    blob(b, [0.03, yc, z], [0.012, 0.016, 0.004], () => mulc(accent, 0.85), { rows: 2, cols: 5, rot: 0 });
    if (!lod) ball(b, [-0.026, yc + 0.004, z + 0.008], [0.0035, 0.0035, 0.003], iron, 0, 1);
    if (!lod) blob(b, [-0.006, yc - 0.004, z + 0.006], [0.02, 0.006, 0.004], () => mulc(cream, 0.95), { rows: 2, cols: 6 });
  } else {
    lump(b, [0, yc, z], [0.03, 0.03, 0.01], accent, lod); // an unknown trade of another theme: a plain disc
  }
}

/** Another theme's trades drawn with these builders: `look` maps a trade id to the id of the Bay trade whose sign icon and stand it takes (the colours come from `defs`). */
type Look = Readonly<Record<string, string>>;
export const tradeKitFor = (defs: readonly TradeDef[], look: Look, standVariants = 2): TradeKit => ({
  trades: defs, standVariants,
  sign: (b, trade, lod) => sign(b, trade, lod, defs, look),
  stand: (b, trade, variant, lod) => stand(b, trade, variant, lod, defs, look),
});

function stand(b: Builder, trade: number, variant: number, lod: number, list: readonly TradeDef[] = trades, look: Look = {}): void {
    const T = list[trade], id = T ? look[T.id] ?? T.id : undefined;
    if (id === 'bakery') bakery(b, variant, lod);
    else if (id === 'cafe') cafe(b, variant, lod);
    else if (id === 'grocer') grocer(b, variant, lod);
    else if (id === 'florist') florist(b, variant, lod);
    else if (id === 'bookshop') bookshop(b, variant, lod);
    else if (id === 'fishmonger') fishmonger(b, variant, lod);
}

export const tradeKit: TradeKit = {
  trades,
  standVariants: 2,
  sign: (b, trade, lod) => sign(b, trade, lod),
  stand: (b, trade, variant, lod) => stand(b, trade, variant, lod),
};
