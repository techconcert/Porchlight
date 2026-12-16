// Kelp Hollow subs (R13 #143 first pass): the small submersible (common: a rounded two-seat hull with an acrylic bubble forward, a stern thruster with a ring, a nav light and skids) and the diver propulsion scooter (rare:
// a torpedo body with a ring prop, two handles and a lamp, a diver holding on), both gliding at a travel height above the road graph (the Tube, for now a plain road). Procedural, rounded, three levels of detail,
// a car-sized footprint, heading +x. No wheels, no tail lights but a small red marker. They park in the marked bays of the Tube (hidden while parked: `parks: false` drives them like any car).
import { Builder, V, RGB, col, mulc, blob, sweep, beam, circleSec } from '../geo';
import type { MobilityKit, VehicleKind } from '../kits';

const SC = 1.15;
const HULL = col(0xe8f4f6), TEAL = col(0x2e7d7a), STEEL = col(0x5f6b73), BRASS = col(0x7fbfb2), DOME = col(0x6ab8c8), LAMP = col(0xfff0d0), RED = col(0xff4a3a), CREW = col(0xe8883a), CREWB = col(0x2f6fa8), YEL = col(0xf2c94a), MASK = col(0x9fd8e8);
const BODIES = [HULL, col(0xf0a070), col(0xe8837a), col(0x6aa89a)];

function sub(b: Builder, g: Builder, lod: number, body: RGB): void {
  const cols = lod ? 8 : 22, rows = lod ? 3 : 9;
  blob(b, [0, 0.17, 0], [0.25, 0.1, 0.125], (i) => mulc(body, 0.9 + 0.1 * (1 - i / 4)), { rows, cols }); // the pressure hull, a rounded egg
  blob(b, [-0.2, 0.165, 0], [0.12, 0.06, 0.06], (i) => mulc(body, 0.85 + 0.1 * (1 - i / 3)), { rows: lod ? 2 : 5, cols: lod ? 6 : 14 }); // a tapered tail cone
  if (lod === 2) return;
  blob(b, [0, 0.145, 0], [0.252, 0.014, 0.127], () => TEAL, { rows: 2, cols: lod ? cols : 28 }); // a teal belt
  blob(b, [0.115, 0.225, 0], [0.105, 0.085, 0.105], () => DOME, { rows: lod ? 3 : 7, cols: lod ? 7 : 18 }); // the acrylic crew bubble, big and forward
  blob(b, [0.17, 0.12, 0], [0.04, 0.03, 0.07], () => mulc(TEAL, 0.9), { rows: 2, cols: lod ? 6 : 8 }); // a nose bumper under the bubble
  for (const sz of [-0.07, 0.07]) sweep(b, [[-0.16, 0.06, sz], [0.16, 0.06, sz]], circleSec(0.012, lod ? 4 : 6), () => STEEL, { up: [0, 1, 0], round: 0.5, full: true }); // skids
  beam(b, [-0.27, 0.19, 0], [-0.33, 0.31, 0], 0.016, 0.05, 0.006, () => TEAL, { up: [0, 0, 1], round: 0.5 }); // the tail fin
  if (lod === 0) {
    for (const sx of [-0.1, 0.1]) for (const sz of [-0.07, 0.07]) sweep(b, [[sx, 0.06, sz], [sx, 0.12, sz * 0.8]], circleSec(0.007, 4), () => STEEL, { up: [1, 0, 0], round: 0.3 });
    for (const sz of [-1, 1]) {
      beam(b, [-0.22, 0.16, sz * 0.045], [-0.3, 0.16, sz * 0.15], 0.05, 0.012, 0.005, () => TEAL, { up: [0, 1, 0], round: 0.5 }); // tail planes
      blob(b, [-0.02, 0.13, sz * 0.135], [0.06, 0.028, 0.028], () => STEEL, { rows: 3, cols: 8 }); // side thruster pods
      blob(b, [0.12, 0.2, sz * 0.095], [0.02, 0.012, 0.012], () => LAMP, { rows: 2, cols: 5 });
    }
    blob(b, [-0.33, 0.17, 0], [0.022, 0.05, 0.05], () => TEAL, { rows: 4, cols: 12 }); // the thruster shroud
    blob(b, [-0.345, 0.17, 0], [0.012, 0.026, 0.026], () => STEEL, { rows: 2, cols: 8 }); // the prop hub
    blob(b, [-0.05, 0.268, 0], [0.012, 0.016, 0.012], () => RED, { rows: 2, cols: 5 }); // marker
    for (const [sz, cc] of [[0.035, CREW], [-0.035, CREWB]] as const) { blob(b, [0.06, 0.215, sz], [0.03, 0.03, 0.026], () => cc, { rows: 3, cols: 8 }); blob(b, [0.075, 0.255, sz], [0.02, 0.02, 0.02], () => mulc(cc, 1.15), { rows: 3, cols: 8 }); } // two crew in the bubble
  }
  blob(g, [0.235, 0.17, 0.055], [0.016, 0.016, 0.016], () => LAMP, { rows: 2, cols: 5 }); blob(g, [0.235, 0.17, -0.055], [0.016, 0.016, 0.016], () => LAMP, { rows: 2, cols: 5 });
  blob(g, [-0.05, 0.27, 0], [0.01, 0.012, 0.01], () => LAMP, { rows: 2, cols: 5 }); // the nav light
}
function scooter(b: Builder, g: Builder, lod: number, body: RGB): void {
  blob(b, [0, 0.16, 0], [0.16, 0.045, 0.045], (i) => mulc(body, 0.9 + 0.1 * (1 - i / 3)), { rows: lod ? 2 : 7, cols: lod ? 7 : 18 });
  if (lod === 2) { blob(b, [-0.02, 0.2, 0], [0.04, 0.05, 0.04], () => CREW, { rows: 2, cols: 5 }); return; }
  sweep(b, [[-0.16, 0.16, 0], [-0.19, 0.16, 0]], circleSec(0.05, lod ? 9 : 16), () => BRASS, { up: [1, 0, 0], round: 0.6, full: true }); // the ring prop
  for (const sz of [-0.05, 0.05]) sweep(b, [[0.02, 0.16, sz], [0.08, 0.2, sz * 1.3]], circleSec(0.007, 4), () => STEEL, { up: [1, 0, 0], round: 0.4 }); // handles
  // the diver lying along the scooter: torso, head with a mask, fins trailing
  blob(b, [-0.04, 0.215, 0], [0.085, 0.036, 0.046], () => CREW, { rows: lod ? 2 : 5, cols: lod ? 5 : 12 });
  if (lod === 0) blob(b, [-0.05, 0.245, 0], [0.04, 0.02, 0.032], () => YEL, { rows: 3, cols: 8 }); // the tank on his back
  blob(b, [0.06, 0.228, 0], [0.032, 0.032, 0.032], () => mulc(CREW, 1.15), { rows: lod ? 2 : 5, cols: lod ? 6 : 12 });
  blob(b, [0.082, 0.232, 0], [0.016, 0.02, 0.026], () => MASK, { rows: lod ? 2 : 3, cols: lod ? 5 : 8 });
  if (lod === 0) for (const sz of [-0.016, 0.016]) blob(b, [-0.17, 0.2, sz], [0.055, 0.006, 0.026], () => TEAL, { rows: 3, cols: 7 });
  blob(g, [0.165, 0.16, 0], [0.014, 0.014, 0.014], () => LAMP, { rows: 2, cols: 5 });
}
function withFrame(b: Builder, g: Builder, x: number, z: number, yaw: number, fn: () => void): void {
  const xf = b.xf, gxf = g.xf, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const m = (p: V): V => { const lz = p[2] * 0.8; return [(p[0] * cs + lz * sn) * SC + x, p[1] * SC, (-p[0] * sn + lz * cs) * SC + z]; };
  b.xf = (p) => xf(m(p)); g.xf = (p) => gxf(m(p));
  try { fn(); } finally { b.xf = xf; g.xf = gxf; }
}
// they glide above the road line (a travel height of 0.62 clears the top of a level-1 tube, 0.52 above the ground)
const submersible: VehicleKind = { id: 'sub', share: 85, speed: 0.8, travelHeight: 0.62, parks: false, build(b, g, x, z, yaw, lod, seed = 0) { withFrame(b, g, x, z, yaw, () => sub(b, g, lod, BODIES[seed % BODIES.length]!)); } };
const dpv: VehicleKind = { id: 'scooter', share: 15, speed: 1.1, travelHeight: 0.66, parks: false, build(b, g, x, z, yaw, lod, seed = 0) { withFrame(b, g, x, z, yaw, () => scooter(b, g, lod, BODIES[(seed + 1) % BODIES.length]!)); } };

export const mobility: MobilityKit = { vehicles: [submersible, dpv] };
