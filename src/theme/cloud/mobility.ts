// Cloudrest mobility (#168): small cigar-envelope airships (common) and cargo gondolas on a cable (rare), on the road graph at a travel height above the walks, slow. No planes, no cars.
// Procedural, rounded, three levels of detail, a car-sized footprint (about 0.6 long before the 1.1 scale), heading +x. They never park on the ground (a hangar: out of sight at the bay).
import { Builder, V, RGB, col, mulc, blob, sweep, circleSec, roundRect, beam } from '../geo';
import { placeFigure } from '../people';
import { residents } from './residents';
import type { MobilityKit, VehicleKind } from '../kits';

const SC = 1.1;
const ENV = [col(0xe9dcc0), col(0xdcd2bc), col(0xf0e8d4), col(0xc9d6dc)], BAND = [col(0x8a4a3c), col(0x4e5a63), col(0xb5893a), col(0x4a6a58)];
const wood = col(0x7a5230), woodD = col(0x4a3220), brass = col(0xb5893a), steel = col(0x4e5a63), rope = col(0xc9a66b), glassC = col(0xffd890), fin = col(0xc9bfa8);
const bl = (b: Builder, c: V, r: V, colr: RGB, rows = 3, cols = 9) => blob(b, c, r, (i) => mulc(colr, 0.84 + 0.18 * (1 - i / rows)), { rows, cols });

/** An airship at origin heading +x: a long cigar envelope with a coloured band, a gondola slung under it by ropes, cruciform tail fins and a propeller on the gondola side. y = 0 is the keel of the gondola. */
function airship(b: Builder, g: Builder, lod: number, seed: number): void {
  const env = ENV[seed % ENV.length]!, band = BAND[(seed >> 1) % BAND.length]!, EY = 0.2, EL = 0.3, ER = 0.082;
  if (lod === 2) {
    bl(b, [0, EY, 0], [EL, ER, ER], env, 2, 7);
    bl(b, [0.02, 0.04, 0], [0.07, 0.03, 0.035], wood, 2, 5);
    return;
  }
  const rows = lod ? 4 : 6, cols = lod ? 10 : 16;
  blob(b, [0, EY, 0], [EL, ER, ER], (i, _j, p) => { const k = 0.86 + 0.16 * (1 - i / rows); return Math.abs(p[0]) < 0.035 ? mulc(band, k) : mulc(env, k * (p[1] < EY - ER * 0.4 ? 0.82 : 1)); }, { rows, cols });
  // a rounded nose cap and a tail cone
  bl(b, [EL * 0.93, EY, 0], [0.03, 0.03, 0.03], steel, 2, 7);
  // gondola: a rounded timber car with a lit window band and a small brass rail
  bl(b, [0.02, 0.045, 0], [0.095, 0.034, 0.042], wood, 3, lod ? 8 : 12);
  bl(b, [0.02, 0.067, 0], [0.088, 0.008, 0.038], woodD, 2, 8);
  placeFigure(residents.figure, b, { x: 0.045, y: 0.062, z: 0, yaw: Math.PI / 2, s: 0.46, seed: seed + 2, lod, sit: 'sit' }); // the skipper in the open car
  if (lod === 0) {
    for (let i = 0; i < 4; i++) bl(g, [-0.03 + i * 0.034, 0.047, 0.04], [0.011, 0.012, 0.004], glassC, 2, 6);
    for (let i = 0; i < 4; i++) bl(g, [-0.03 + i * 0.034, 0.047, -0.04], [0.011, 0.012, 0.004], glassC, 2, 6);
    bl(g, [-0.095, EY - 0.065, 0], [0.008, 0.008, 0.008], col(0xff6a40), 2, 5); // a red stern lamp
  }
  // suspension: four ropes up to the envelope
  for (const [x, z] of [[-0.04, 0.03], [0.07, 0.03], [-0.04, -0.03], [0.07, -0.03]] as const) beam(b, [x, 0.07, z * 0.7], [x, EY - ER * 0.9, z * 1.2], 0.004, 0.004, 0.002, () => rope);
  // fins: four soft blades at the tail
  for (const [dy, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
    sweep(b, [[-EL * 0.55, EY + dy * ER * 0.5, dz * ER * 0.5], [-EL * 0.97, EY + dy * ER * 1.55, dz * ER * 1.55]], roundRect(0.075, 0.008, 0.003, 1), () => fin, { up: dz ? [0, 1, 0] : [0, 0, 1], round: 0.3, scale: (t) => 1 - 0.6 * t });
  }
  // propeller on a short strut at the stern of the gondola
  if (lod === 0) {
    beam(b, [-0.06, 0.05, 0.03], [-0.1, 0.05, 0.05], 0.007, 0.007, 0.003, () => steel);
    for (const a of [0, Math.PI / 2]) sweep(b, [[-0.108, 0.05 + Math.cos(a) * 0.035, 0.05 + Math.sin(a) * 0.035], [-0.108, 0.05 - Math.cos(a) * 0.035, 0.05 - Math.sin(a) * 0.035]], roundRect(0.009, 0.004, 0.0015, 1), () => brass, { up: [1, 0, 0], round: 0.3 });
  } else bl(b, [-0.108, 0.05, 0.05], [0.004, 0.034, 0.034], brass, 2, 6);
}

/** A cargo gondola: a small open timber car with crates hanging under a pulley on a cable (a length of cable passes through the hanger and is drawn with it). */
function cargo(b: Builder, g: Builder, lod: number, seed: number): void {
  const CY = 0.34;
  if (lod === 2) { bl(b, [0, 0.1, 0], [0.09, 0.07, 0.06], wood, 2, 6); beam(b, [-0.3, CY, 0], [0.3, CY, 0], 0.006, 0.006, 0.002, () => steel); return; }
  sweep(b, [[0, 0.04, 0], [0, 0.17, 0]], roundRect(0.17, 0.12, 0.03, lod ? 1 : 2), (_t, m) => mulc(wood, m % 4 === 3 ? 0.8 : 1), { up: [1, 0, 0], round: 0.5 });
  bl(b, [0, 0.045, 0], [0.09, 0.012, 0.06], woodD, 2, 8);
  if (lod === 0) { for (let i = 0; i < 3; i++) bl(b, [-0.04 + i * 0.04, 0.195 + 0.012 * (i % 2), 0], [0.02, 0.022, 0.026], [col(0xb89868), col(0xe9dcc0), col(0x8a4a3c)][(i + seed) % 3]!, 2, 6); bl(g, [0.095, 0.1, 0], [0.006, 0.01, 0.006], glassC, 2, 5); }
  if (lod < 2) placeFigure(residents.figure, b, { x: lod ? 0 : 0.035, y: 0.165, z: 0.028, yaw: Math.PI / 2, s: 0.5, seed: seed + 7, lod, sit: 'sit' }); // a porter riding with the load
  for (const dx of [-0.07, 0.07]) beam(b, [dx, 0.17, 0], [dx * 0.2, CY - 0.02, 0], 0.005, 0.005, 0.002, () => rope);
  bl(b, [0, CY, 0], [0.04, 0.03, 0.02], steel, 2, 7); // the pulley block
  beam(b, [-0.34, CY + 0.03, 0], [0.34, CY + 0.03, 0], 0.007, 0.007, 0.003, () => steel);
  if (lod === 0) for (const sx of [-0.34, 0.34]) bl(b, [sx, CY + 0.03, 0], [0.012, 0.012, 0.012], steel, 2, 5);
}

function withFrame(b: Builder, g: Builder, x: number, z: number, yaw: number, fn: () => void): void {
  const xf = b.xf, gxf = g.xf, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const m = (p: V): V => [(p[0] * cs + p[2] * sn) * SC + x, p[1] * SC, (-p[0] * sn + p[2] * cs) * SC + z];
  b.xf = (p) => xf(m(p)); g.xf = (p) => gxf(m(p));
  try { fn(); } finally { b.xf = xf; g.xf = gxf; }
}

const ship: VehicleKind = { id: 'airship', share: 88, speed: 0.55, travelHeight: 0.55, parks: false, build(b, g, x, z, yaw, lod, seed = 0) { withFrame(b, g, x, z, yaw, () => airship(b, g, lod, seed)); } };
const gondola: VehicleKind = { id: 'cargo-gondola', share: 12, speed: 0.45, travelHeight: 0.4, parks: false, build(b, g, x, z, yaw, lod, seed = 0) { withFrame(b, g, x, z, yaw, () => cargo(b, g, lod, seed)); } };
export const mobility: MobilityKit = { vehicles: [ship, gondola] };
/** The drifting airship of the cloud sea, built at the origin (the surround scales it). */
export const skyShip = (b: Builder, lod: number): void => { const g = new Builder(); airship(b, g, lod ? 1 : 1, 1); };
void circleSec;
