// Wildwood animal figure kit (R13 #170): fox, rabbit, badger, hedgehog, squirrel, beaver, roe deer. Procedural, rounded, three levels of detail, facing +z with the feet at y = 0 (a person is 0.26 tall; the
// animals are 0.07 to 0.2). The legs end at each species' hip height (`HIP`): the figure renderer swings everything below it in diagonal pairs (a trot) and bobs the body. Colours are baked (no coat marker).
import { Builder, RGB, col, mulc, blob, sweep, circleSec, beam } from '../geo';
import type { FigureBuilder } from '../kits';
import type { PersonKind } from '../types';

export const SPECIES = ['fox', 'rabbit', 'badger', 'hedgehog', 'squirrel', 'beaver', 'deer'] as const;
/** Hip height of each species in its frame: legs are below, the belly sits on it. */
export const HIP = [0.045, 0.034, 0.026, 0.014, 0.026, 0.02, 0.1] as const;
const dark = col(0x1c1812), nose = col(0x2a2220), white = col(0xf2eee4);

interface Look { len: number; w: number; h: number; hip: number; fur: RGB; belly: RGB; leg: RGB; head: number; snout: number; ear: number; earTall: boolean }
const LOOK: Look[] = [
  { len: 0.075, w: 0.034, h: 0.034, hip: HIP[0], fur: col(0xc8601c), belly: col(0xf0e4cc), leg: col(0x3a2a22), head: 0.03, snout: 0.034, ear: 0.017, earTall: true },
  { len: 0.052, w: 0.03, h: 0.032, hip: HIP[1], fur: col(0x9a8466), belly: col(0xe8dcc4), leg: col(0x8a7456), head: 0.025, snout: 0.016, ear: 0.032, earTall: true },
  { len: 0.082, w: 0.045, h: 0.036, hip: HIP[2], fur: col(0x77746c), belly: col(0x3c3a36), leg: col(0x2c2a28), head: 0.03, snout: 0.032, ear: 0.011, earTall: false },
  { len: 0.05, w: 0.036, h: 0.036, hip: HIP[3], fur: col(0x6a5238), belly: col(0xc8b090), leg: col(0xc8b090), head: 0.018, snout: 0.02, ear: 0.01, earTall: false },
  { len: 0.046, w: 0.022, h: 0.026, hip: HIP[4], fur: col(0xb5541c), belly: col(0xf2e8d4), leg: col(0x9a4818), head: 0.02, snout: 0.012, ear: 0.016, earTall: true },
  { len: 0.075, w: 0.04, h: 0.036, hip: HIP[5], fur: col(0x6e4a2c), belly: col(0x8a6440), leg: col(0x3a2818), head: 0.027, snout: 0.016, ear: 0.01, earTall: false },
  { len: 0.115, w: 0.036, h: 0.046, hip: HIP[6], fur: col(0xb08048), belly: col(0xe6d6b8), leg: col(0x8a6238), head: 0.032, snout: 0.04, ear: 0.024, earTall: true },
];

const shade = (c: RGB, i: number, rows: number) => mulc(c, 0.84 + 0.2 * (1 - i / rows));

function animal(b: Builder, s: number, lod: number): void {
  const L = LOOK[s]!, rows = lod === 2 ? 2 : lod ? 3 : 4, cols = lod === 2 ? 5 : lod ? 7 : 10, cy = L.hip + L.h;
  const legR = s === 6 ? 0.009 : 0.011;
  // body, with a paler belly
  blob(b, [0, cy, 0], [L.w, L.h, L.len], (i, _j, p) => (p && p[1] < cy - L.h * 0.45 ? L.belly : shade(L.fur, i, rows)), { rows, cols });
  // head and snout
  const hz = L.len * 0.92, hy = cy + (s === 6 ? 0.07 : L.h * 0.35), hr = L.head;
  blob(b, [0, hy, hz], [hr, hr * 0.92, hr * 1.05], (i) => shade(L.fur, i, rows), { rows, cols: lod === 2 ? 5 : 8 });
  if (lod < 2) {
    blob(b, [0, hy - hr * 0.2, hz + hr * 0.9 + L.snout * 0.5], [hr * 0.5, hr * 0.42, L.snout * 0.8], (i) => shade(s === 2 ? white : L.fur, i, rows), { rows: 2, cols: 6 });
    blob(b, [0, hy - hr * 0.12, hz + hr + L.snout * 1.1], [0.006, 0.005, 0.006], () => nose, { rows: 2, cols: 5 });
  }
  if (s === 6) beam(b, [0, cy + L.h * 0.4, L.len * 0.7], [0, hy - hr * 0.3, hz - hr * 0.3], 0.03, 0.03, 0.01, () => L.fur); // the neck
  if (lod === 2) {
    if (s === 5 || s === 4 || s === 0) blob(b, [0, cy + (s === 4 ? 0.03 : 0), -L.len - 0.03], [0.02, s === 4 ? 0.04 : 0.016, 0.04], () => (s === 0 ? white : L.fur), { rows: 2, cols: 4 });
    return;
  }
  // legs: short rounded stems below the hip (they swing as pairs); paws a shade darker
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * L.w * 0.62, z = sz * L.len * 0.58;
    blob(b, [x, L.hip * 0.5, z], [legR, L.hip * 0.5, legR * 1.05], () => L.leg, { rows: 2, cols: lod ? 5 : 6 });
  }
  // ears
  for (const sx of [-1, 1]) {
    if (s === 3) continue;
    blob(b, [sx * hr * 0.55, hy + hr * (L.earTall ? 0.95 : 0.7), hz - hr * 0.35], [L.ear * (L.earTall ? 0.45 : 0.9), L.ear * (L.earTall ? 1.4 : 0.8), L.ear * 0.4], () => (s === 0 ? L.leg : mulc(L.fur, 0.9)), { rows: 2, cols: 5 });
  }
  if (lod === 0) for (const sx of [-1, 1]) blob(b, [sx * hr * 0.55, hy + hr * 0.18, hz + hr * 0.78], [0.004, 0.004, 0.003], () => dark, { rows: 2, cols: 4 }); // eyes
  // species marks
  if (s === 0) { // fox: a bushy white-tipped tail, white cheeks
    blob(b, [0, cy + 0.004, -L.len - 0.035], [0.017, 0.017, 0.05], (i) => shade(L.fur, i, rows), { rows, cols: 7, tilt: [0.25, 0, 0] });
    blob(b, [0, cy - 0.004, -L.len - 0.075], [0.014, 0.014, 0.022], () => white, { rows: 2, cols: 6 });
  } else if (s === 1) { // rabbit: a white scut
    blob(b, [0, cy + 0.006, -L.len - 0.008], [0.012, 0.012, 0.012], () => white, { rows: 2, cols: 6 });
    blob(b, [0, cy + 0.01, -L.len * 0.4], [L.w * 0.9, L.h * 1.1, L.len * 0.7], (i) => shade(L.fur, i, rows), { rows, cols });
  } else if (s === 2) { // badger: the white head stripes
    for (const sx of [-1, 1]) blob(b, [sx * hr * 0.55, hy + hr * 0.3, hz + hr * 0.3], [hr * 0.28, hr * 0.5, hr * 1.2], () => white, { rows: 2, cols: 5 });
    blob(b, [0, hy + hr * 0.5, hz + hr * 0.35], [hr * 0.3, hr * 0.14, hr * 1.1], () => dark, { rows: 2, cols: 5 });
  } else if (s === 3) { // hedgehog: a dome of spines over the back
    blob(b, [0, cy + 0.006, -L.len * 0.25], [L.w * 1.08, L.h * 1.15, L.len * 0.95], (i, j) => mulc(L.fur, (j % 2 ? 0.8 : 1) * (0.78 + 0.28 * (1 - i / rows))), { rows, cols: 11 });
  } else if (s === 4) { // squirrel: a big plume tail curled up behind
    sweep(b, [[0, cy - 0.005, -L.len * 0.9], [0, cy + 0.025, -L.len - 0.03], [0, cy + 0.075, -L.len - 0.025], [0, cy + 0.098, -L.len + 0.012]], circleSec(0.017, 7), (t) => mulc(L.fur, 0.9 + 0.2 * t), { up: [1, 0, 0], round: 0.9, scale: (t) => 0.85 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.15)) });
  } else if (s === 5) { // beaver: a flat scaly tail and orange teeth
    beam(b, [0, 0.012, -L.len - 0.01], [0, 0.011, -L.len - 0.07], 0.034, 0.008, 0.004, () => col(0x3a2c20), { up: [0, 1, 0] });
    blob(b, [0, hy - hr * 0.42, hz + hr * 1.2], [0.006, 0.004, 0.004], () => col(0xe08a2a), { rows: 2, cols: 4 });
  } else if (s === 6) { // deer: a white rump, a short tail, antlers on a few (the seed is not here: all bucks are young)
    blob(b, [0, cy + 0.004, -L.len * 0.9], [L.w * 0.9, L.h * 0.9, L.len * 0.3], () => white, { rows: 2, cols: 6 });
    blob(b, [0, hy - hr * 0.1, hz + hr * 1.0], [0.005, 0.005, 0.005], () => nose, { rows: 2, cols: 4 });
  }
}

const KIND_OF = (i: number): PersonKind => (['adult', 'kid', 'dress'] as const)[i % 3]!;
void KIND_OF;
/** The residents' figure: the species index is the figure variant (`seed - 1`). */
export const figure: FigureBuilder = (b: Builder, _kind: PersonKind, x: number, z: number, yaw: number, lod: number, seed = 1) => {
  const s = ((seed - 1) % SPECIES.length + SPECIES.length) % SPECIES.length, xf = b.xf, cs = Math.cos(yaw), sn = Math.sin(yaw), k = 1.5;
  b.xf = (p) => xf([(p[0] * cs + p[2] * sn) * k + x, p[1] * k, (-p[0] * sn + p[2] * cs) * k + z]);
  try { animal(b, s, lod); } finally { b.xf = xf; }
};
/** An animal in vehicle frame (heading +x), for the herd on the trails: species s built forward along +x. */
export function animalAlongX(b: Builder, s: number, lod: number, scale: number): void {
  const xf = b.xf;
  b.xf = (p) => xf([p[2] * scale, p[1] * scale, -p[0] * scale]);
  try { animal(b, s, lod); } finally { b.xf = xf; }
}
