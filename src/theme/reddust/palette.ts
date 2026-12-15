// Red Dust Outpost palette and light (R12, #133): printed regolith, regolith, dust red, hab white, aluminium, solar panel blue, safety orange, greenhouse glow (docs/specs/world-references.md "Red Dust Outpost").
// Mars light: a butterscotch-tan day with a small pale sun, a blue-grey dusk, a near-black night (stars and two moons are render/marssky.ts). No blue daytime sky, no green anywhere but the greenhouse glow.
import { Color } from 'three';
import { SLOT } from '../../modules/kit';
import { col, type RGB } from '../geo';
import type { Baked, Palette, RoofColour, SkyKey, WallFamily } from '../types';
import { bayTheme } from '../bay';

/** The named colours of the world. */
export const RD = { printed: 0xb8a58c, regolith: 0x9c6b4e, dust: 0x7e3f2b, white: 0xedebe6, alu: 0xc9ced3, panel: 0x2b3a55, orange: 0xc0583a, glow: 0xd8e8e0, sky: 0xc9a27e, night: 0x0a080c, lamp: 0xffc27a } as const;

const bp = bayTheme.palette;
const rgb = (hex: number) => new Color(hex).toArray() as RGB;

/** Habitats are printed regolith (most), white fabric modules, aluminium hulls, and the odd dust-red or orange-banded one. */
export const wallFamilies: readonly WallFamily[] = [
  { name: 'Printed regolith', tones: [0xb8a58c, 0xae9b82, 0xc2b098], weight: 34 },
  { name: 'Regolith', tones: [0x9c6b4e, 0x946448, 0xa5745a], weight: 22 },
  { name: 'Hab white', tones: [0xedebe6, 0xe2e0da, 0xf4f2ee], weight: 12, pale: true },
  { name: 'Aluminium', tones: [0xc9ced3, 0xbec3c9, 0xd3d8dc], weight: 12, cool: true },
  { name: 'Dust red', tones: [0x8f4a34, 0x84432e, 0x9a5339], weight: 10 },
  { name: 'Pale dust', tones: [0xc9b49c, 0xbfa990, 0xd2bea6], weight: 10 },
];
export const roofColours: readonly RoofColour[] = [
  { name: 'Shield regolith', rgb: 0x8e6046, weight: 50 }, { name: 'Printed cap', rgb: 0xa89478, weight: 30 }, { name: 'Dust', rgb: 0x7e4a36, weight: 20 },
];
const stones = [0x9c7a62, 0x8a6650, 0xa88670, 0x7e5c48, 0x947058];
const coats = [0xedebe6, 0xc0583a, 0xc9ced3, 0xe8d8b8, 0xd8a050, 0xedebe6, 0x9fb0c0];
const pants = [0xc9ced3, 0xedebe6, 0x8a8f96];
const cars = [0xedebe6, 0xc0583a, 0xc9ced3, 0xd8a050];

const colours = {
  ...bp,
  sky: RD.sky, water: 0x6a6a62, hover: RD.lamp, roofs: [0x8e6046, 0xa89478, 0x7e4a36],
  timber: 0x6a6e74, beam: 0x4a4e54, plank: 0xb8a58c, stone: 0x9c7a62, mortar: 0x6a5240, stones,
  iron: 0x3a3e44, rib: 0xc9ced3, trim: RD.white, glass: 0x1c2630, door: RD.orange, garage: 0xc9ced3, shutter: 0x4a4e54, chimney: 0xc9ced3,
  leaf: RD.glow, awning: RD.orange, bay: 0xb8a58c, lamp: RD.lamp, pool: RD.lamp,
  coats, pants, cars, tail: 0xff5a3a, road: 0x8a6048, sidewalk: 0xa88670, curb: 0x7e5a44, line: 0xb8a58c, sun: 0xfff0dc, skyLight: 0xe8c8a0, groundLight: 0xa86a48, ui: 0x4a3028, uiBg: 0xf2e6d6,
};

/** Light keys: a thin butterscotch noon with a small sun, the blue-grey dusk of fine dust, a near-black night. (hemisphere light stays warm and low: nothing blue by day.) */
const NIGHT = { horizon: 0x1a1214, top: 0x07060a, sun: 0x8f9ac0, sunI: 0.9, hemiSky: 0x4a4458, hemiGround: 0x2c2024, hemiI: 1.05, water: 0x1c1820, exp: 1.15 };
const NOON = { horizon: 0xc9a27e, top: 0xb88e66, sun: 0xfff0dc, sunI: 2.5, hemiSky: 0xdcb890, hemiGround: 0xa86a48, hemiI: 1.35, water: 0x8a7a68, exp: 1.08 };
const skyKeys: SkyKey[] = [
  { h: 0, ...NIGHT },
  { h: 4.8, ...NIGHT },
  { h: 6.2, horizon: 0x7c88a4, top: 0x5a4c58, sun: 0xffd8b0, sunI: 1.5, hemiSky: 0xc8a890, hemiGround: 0x946048, hemiI: 1.15, water: 0x8a7a68, exp: 1.12 },
  { h: 8, horizon: 0xcfa982, top: 0xb88c64, sun: 0xffe6c4, sunI: 2.2, hemiSky: 0xd8b48c, hemiGround: 0xa06848, hemiI: 1.3, water: 0x8a7a68, exp: 1.08 },
  { h: 10.5, ...NOON },
  { h: 14, ...NOON },
  { h: 16.8, horizon: 0xd0a07a, top: 0xb08460, sun: 0xffd8a8, sunI: 2.3, hemiSky: 0xd4ac88, hemiGround: 0x9c6444, hemiI: 1.3, water: 0x8a7a68, exp: 1.08 },
  { h: 18.4, horizon: 0x6f86a8, top: 0x6a5460, sun: 0xe8c8b0, sunI: 1.7, hemiSky: 0xb8a0a0, hemiGround: 0x84543e, hemiI: 1.15, water: 0x6a6a72, exp: 1.14 },
  { h: 19.6, horizon: 0x3a4262, top: 0x2a1e2a, sun: 0xb8a8b8, sunI: 1.2, hemiSky: 0x7a6878, hemiGround: 0x4a3030, hemiI: 1.05, water: 0x2c2a38, exp: 1.18 },
  { h: 20.8, ...NIGHT },
  { h: 24, ...NIGHT },
];

const ground = { grass: 0x9c6b4e, warm: 0xa8765a, cool: 0x8e6046, gridLine: 0x7e5238 };
/** No water on Mars (plain surround); these only feed the baked bank mixes. */
const sea = { shallow: 0x8a6a52, mid: 0x7a5a44, deep: 0x6a4c3a, day: 0x7a5a44 };
const wet = 0x7a5a44, SAND = 0xb8a58c;
const baked: Baked = {
  ...bp.baked,
  slots: { ...bp.baked.slots,
    [SLOT.TIMBER]: rgb(colours.timber), [SLOT.RAIL]: rgb(colours.beam), [SLOT.DARK]: rgb(colours.beam), [SLOT.STEP]: rgb(0xa88670), [SLOT.STONE]: rgb(0x9c7a62), [SLOT.SHUTTER]: rgb(colours.shutter),
    [SLOT.CHIMNEY]: rgb(colours.chimney), [SLOT.DOOR]: rgb(colours.door), [SLOT.GARAGE]: rgb(colours.garage), [SLOT.AWNING]: rgb(colours.awning), [SLOT.RIB]: rgb(colours.rib), [SLOT.TRIM]: rgb(colours.trim), [SLOT.GLASS]: rgb(colours.glass), [SLOT.SHOPGLASS]: rgb(colours.glass),
    [SLOT.ROAD]: rgb(colours.road), [SLOT.SIDEWALK]: rgb(colours.sidewalk), [SLOT.CURB]: rgb(colours.curb), [SLOT.LINE]: rgb(colours.line), [SLOT.LEAF]: rgb(colours.leaf), [SLOT.PLANK]: rgb(0xb8a58c), [SLOT.SAND]: rgb(0x8a5a40), [SLOT.LAMP]: rgb(0xffc27a),
    [SLOT.BANKMIX]: rgb(0x9c7a62), [SLOT.BANKWET]: rgb(0x9c7a62).map((x) => x * 0.7) as RGB,
    [SLOT.STONE1]: rgb(stones[0]!), [SLOT.STONE2]: rgb(stones[1]!), [SLOT.STONE3]: rgb(stones[2]!), [SLOT.STONE4]: rgb(stones[3]!), [SLOT.STONE5]: rgb(stones[4]!), [SLOT.MORTAR]: rgb(colours.mortar),
  },
  mixTo: { [SLOT.MEADOW]: rgb(SAND), [SLOT.BANKMIX]: rgb(SAND), [SLOT.BANKWET]: rgb(wet) },
  stone: [colours.stone, ...stones].map(rgb),
  wall: wallFamilies.map((f) => f.tones.map(rgb)),
  roof: roofColours.map((r) => rgb(r.rgb)),
};

export const palette: Palette = {
  ...bp,
  ...colours,
  paleChance: { tower: 0.4, tall: 0.1, other: 0.04 }, twoToneChance: 0, roofWallLuma: -1, wallFamilies, roofColours, colourExclusions: [], skyKeys, ground, sea, sand: SAND, wet, bed: 0x7a5a44, baked, contactInk: 0x3a1e12,
};
export const coatsRGB: RGB[] = coats.map(col);
