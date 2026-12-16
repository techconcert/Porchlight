// Wildwood herds (R13 #173 first pass): roe deer walk the game trails as the vehicles do (the trail graph, the same give-way rules), common; they never park. A small fox now and then. Heading +x.
import type { MobilityKit, VehicleKind } from '../kits';
import { HIP, animalAlongX } from './animals';
import { Builder, V } from '../geo';

function frame(b: Builder, g: Builder, x: number, z: number, yaw: number, fn: () => void): void {
  const xf = b.xf, gxf = g.xf, cs = Math.cos(yaw), sn = Math.sin(yaw);
  const m = (p: V): V => [p[0] * cs + p[2] * sn + x, p[1], -p[0] * sn + p[2] * cs + z];
  b.xf = (p) => xf(m(p)); g.xf = (p) => gxf(m(p));
  try { fn(); } finally { b.xf = xf; g.xf = gxf; }
}
const deer: VehicleKind = { id: 'deer', share: 60, speed: 0.55, travelHeight: 0, parks: false, hip: HIP[6]! * 1.9, build(b, g, x, z, yaw, lod) { frame(b, g, x, z, yaw, () => animalAlongX(b, 6, lod, 1.9)); } };
const fox: VehicleKind = { id: 'fox', share: 20, speed: 0.9, travelHeight: 0, parks: false, hip: HIP[0]! * 2.6, build(b, g, x, z, yaw, lod) { frame(b, g, x, z, yaw, () => animalAlongX(b, 0, lod, 2.6)); } };
const stag: VehicleKind = { id: 'stag', share: 20, speed: 0.5, travelHeight: 0, parks: false, hip: HIP[6]! * 1.9, build(b, g, x, z, yaw, lod) { frame(b, g, x, z, yaw, () => animalAlongX(b, 6, lod, 1.9, true)); } };
export const mobility: MobilityKit = { vehicles: [deer, fox, stag] };
