// Red Dust rovers (R12 #137): unpressurised rovers on four or six wheels (common: an open aluminium tray, two seats, a roll frame, a battery box, a whip aerial and a dish) and the slow pressurised crew rover (rare: a
// rounded white hull with a viewport, a rear hatch and a radiator). Procedural, rounded, three levels of detail, a car-sized footprint (about 0.5 long before the 1.1 scale), heading +x. They park in the marked bays
// of the Track (the engine's parking bays, drawn by `props.hitch` as a berm-edged charging bay). No asphalt cars, no tail lights but a red marker.
import { Builder, V, RGB, col, mulc, blob, sweep, circleSec, beam, roundRect, dome } from '../geo';
import { spin } from '../creatures';
import { placeFigure } from '../people';
import { residents } from './residents';
import type { MobilityKit, VehicleKind } from '../kits';

const SC = 1.1;
const WHITE = col(0xedebe6), ALU = col(0xc9ced3), ALU_D = col(0x9aa0a8), ORANGE = col(0xc0583a), TYRE = col(0x2e3034), HUB = col(0x8a9098), SEAT = col(0x4a4e54), PANEL = col(0x2b3a55), DUST = col(0x9c6b4e), LAMP = col(0xfff0d0), RED = col(0xff4a3a), VIS = col(0x1c2630);
const GLASS = col(0x3f6f8c);
const BODIES = [WHITE, ALU, col(0xe8d8b8), col(0xd8a050)];

/** A wheel at (x, z): a fat rounded tyre across the z axis with a hub; dusted a little. */
function wheel(b: Builder, x: number, z: number, r: number, lod: number): void {
  const seg = lod === 0 ? 14 : lod === 1 ? 8 : 6, w = r * 0.72, sg = Math.sign(z || 1);
  spin(b, x, r, 0, r, () => {
    sweep(b, [[x, r, z - w * 0.5], [x, r, z + w * 0.5]], circleSec(r, seg), (_t, m) => mulc(TYRE, m % 2 === 0 ? 1.35 : 1), { up: [1, 0, 0], round: 0.18, full: true });
    if (lod === 2) return;
    dome(b, [x, r, z + sg * w * 0.62], [0, 0, sg], [1, 0, 0], r * 0.56, r * 0.56, r * 0.12, () => HUB, 2, lod ? 6 : 10);
    if (lod === 0) for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; blob(b, [x + Math.cos(a) * r * 0.33, r + Math.sin(a) * r * 0.33, z + sg * w * 0.72], [r * 0.11, r * 0.11, r * 0.07], () => WHITE, { rows: 2, cols: 5 }); }
  });
  // a rounded mudguard over the wheel
  if (lod < 2) sweep(b, Array.from({ length: 6 }, (_, i): V => [x - Math.cos(0.45 + (i / 5) * 2.24) * r * 1.22, r + Math.sin(0.45 + (i / 5) * 2.24) * r * 1.22, z]), roundRect(w * 1.05, 0.014, 0.006, 1), () => ORANGE, { up: [0, 0, 1], round: 0.4 });
}
/** A suited colonist in a seat. */
function crewman(b: Builder, x: number, y: number, z: number, lod: number, seed: number): void {
  placeFigure(residents.figure, b, { x, y, z, yaw: Math.PI / 2, s: 0.66, seed, lod, sit: 'sit' });
}
function tray(b: Builder, lod: number, six: boolean, body: RGB): void {
  const L = six ? 0.27 : 0.21, W = 0.115;
  beam(b, [-L, 0.095, 0], [L, 0.095, 0], W * 2, 0.04, 0.016, (t) => mulc(body, 0.92 + 0.1 * t), { up: [0, 1, 0], round: 0.5 });
  if (lod === 2) return;
  beam(b, [-L, 0.118, 0], [-L * 0.45, 0.118, 0], W * 1.7, 0.07, 0.02, () => mulc(ORANGE, 0.95), { up: [0, 1, 0], round: 0.5 }); // the battery box
  // seats and a roll frame
  for (const sz of [-0.06, 0.06]) blob(b, [0.02, 0.15, sz], [0.04, 0.045, 0.04], () => SEAT, { rows: 2, cols: lod ? 5 : 7 });
  for (const sx of [-0.05, 0.1]) for (const sz of [-0.105, 0.105]) sweep(b, [[sx, 0.1, sz], [sx, 0.26, sz]], circleSec(0.007, 4), () => ALU_D, { up: [1, 0, 0], round: 0.3 });
  for (const sz of [-0.105, 0.105]) sweep(b, [[-0.05, 0.26, sz], [0.1, 0.26, sz]], circleSec(0.007, 4), () => ALU_D, { up: [0, 1, 0], round: 0.3 });
  if (lod === 0) {
    sweep(b, [[-0.14, 0.15, 0.08], [-0.14, 0.34, 0.08]], circleSec(0.004, 4), () => ALU, { up: [1, 0, 0] }); // a whip aerial
    blob(b, [0.2, 0.2, 0], [0.012, 0.012, 0.012], () => RED, { rows: 2, cols: 5 });
    blob(b, [-0.2, 0.185, -0.07], [0.04, 0.03, 0.005], () => PANEL, { rows: 2, cols: 6 }); // a small panel on the battery box
  }
}
function openRover(b: Builder, g: Builder, six: boolean, lod: number, body: RGB, seed: number): void {
  const L = six ? 0.27 : 0.21, r = 0.064;
  for (const x of six ? [-L + 0.03, 0, L - 0.03] : [-L + 0.03, L - 0.03]) for (const z of [-0.13, 0.13]) wheel(b, x, z, r, lod);
  tray(b, lod, six, body);
  if (lod === 2) for (const sz of [-0.056, 0.056]) blob(b, [0.02, 0.205, sz], [0.038, 0.075, 0.042], () => WHITE, { rows: 2, cols: 5 }); // the crew from afar
  if (lod < 2) for (const [i, sz] of (lod ? [-0.05] : [-0.056, 0.056]).entries()) crewman(b, 0.02, 0.125, sz, lod, seed + i * 3 + 1);
  if (lod < 2) { blob(g, [L + 0.005, 0.12, 0.07], [0.012, 0.012, 0.012], () => LAMP, { rows: 2, cols: 5 }); blob(g, [L + 0.005, 0.12, -0.07], [0.012, 0.012, 0.012], () => LAMP, { rows: 2, cols: 5 }); }
}
function crewRover(b: Builder, g: Builder, lod: number, body: RGB): void {
  const r = 0.06;
  for (const x of [-0.19, 0, 0.19]) for (const z of [-0.14, 0.14]) wheel(b, x, z, r, lod);
  // the hull: a long rounded capsule, a dust-red stripe and a rear hatch
  blob(b, [0, 0.17, 0], [0.27, 0.095, 0.13], (i) => mulc(body, 0.9 + 0.1 * (1 - i / 4)), { rows: lod ? 3 : 5, cols: lod ? 9 : 14 });
  if (lod === 2) return;
  blob(b, [0, 0.145, 0], [0.272, 0.016, 0.132], () => ORANGE, { rows: 2, cols: lod ? 9 : 14 });
  blob(b, [0.214, 0.205, 0], [0.052, 0.046, 0.086], (i) => mulc(GLASS, 1.25 - i * 0.15), { rows: 3, cols: lod ? 8 : 12 }); // the big front viewport
  blob(g, [0.264, 0.19, 0], [0.006, 0.008, 0.055], () => col(0xf0d8a8), { rows: 2, cols: 8 }); // the cabin light along it
  blob(b, [-0.27, 0.17, 0], [0.012, 0.055, 0.06], () => ALU_D, { rows: 3, cols: 7 }); // the rear hatch
  if (lod === 0) {
    blob(b, [-0.02, 0.265, 0], [0.12, 0.012, 0.09], () => PANEL, { rows: 2, cols: 8 }); // the radiator panel on top
    sweep(b, [[-0.1, 0.27, 0.07], [-0.1, 0.36, 0.07]], circleSec(0.004, 4), () => ALU, { up: [1, 0, 0] });
    blob(b, [0.1, 0.285, 0], [0.025, 0.015, 0.025], () => ALU, { rows: 2, cols: 7 }); // a dish
    blob(b, [-0.27, 0.22, 0.06], [0.01, 0.01, 0.01], () => RED, { rows: 2, cols: 5 });
  }
  blob(g, [0.275, 0.1, 0.09], [0.012, 0.012, 0.012], () => LAMP, { rows: 2, cols: 5 }); blob(g, [0.275, 0.1, -0.09], [0.012, 0.012, 0.012], () => LAMP, { rows: 2, cols: 5 });
}

function withFrame(b: Builder, g: Builder, x: number, z: number, yaw: number, fn: () => void): void {
  const xf = b.xf, gxf = g.xf, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const m = (p: V): V => { const lz = p[2] * 0.78; return [(p[0] * cs + lz * sn) * SC + x, p[1] * SC, (-p[0] * sn + lz * cs) * SC + z]; }; // (a slimmer car-sized body: local z is squeezed)
  b.xf = (p) => xf(m(p)); g.xf = (p) => gxf(m(p));
  try { fn(); } finally { b.xf = xf; g.xf = gxf; }
}
const rover4: VehicleKind = { id: 'rover4', share: 45, speed: 0.8, travelHeight: 0, parks: true, build(b, g, x, z, yaw, lod, seed = 0) { withFrame(b, g, x, z, yaw, () => openRover(b, g, false, lod, BODIES[seed % BODIES.length]!, seed)); } };
const rover6: VehicleKind = { id: 'rover6', share: 40, speed: 0.8, travelHeight: 0, parks: true, build(b, g, x, z, yaw, lod, seed = 0) { withFrame(b, g, x, z, yaw, () => openRover(b, g, true, lod, BODIES[(seed + 1) % BODIES.length]!, seed)); } };
const crew: VehicleKind = { id: 'crew', share: 15, speed: 0.55, travelHeight: 0, parks: true, build(b, g, x, z, yaw, lod, seed = 0) { withFrame(b, g, x, z, yaw, () => crewRover(b, g, lod, BODIES[seed % 2]!)); } };

export const mobility: MobilityKit = { vehicles: [rover4, rover6, crew] };
void DUST;
