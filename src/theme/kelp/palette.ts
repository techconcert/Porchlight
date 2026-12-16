// Kelp Hollow palette and light (R13, #138): pale hull, teal hull, steel, brass, coral, kelp, sand, deep (docs/specs/world-references.md "Kelp Hollow").
// Underwater light: blue-green by day, reds fade first (so the fog and the light are blue-green and warm colour survives only close up and at lamps), a dark blue night with habitat glow.
import { Color } from 'three';
import { SLOT } from '../../modules/kit';
import { col, type RGB } from '../geo';
import type { Baked, Palette, RoofColour, SkyKey, WallFamily } from '../types';
import { bayTheme } from '../bay';

export const KH = { hull: 0xe8f4f6, teal: 0x2e7d7a, steel: 0x5f6b73, brass: 0xb5893a, coral: 0xe8837a, kelp: 0x4e7d3a, sand: 0xe8dcc0, deep: 0x0b3c5d, glow: 0x9ff2e0, lamp: 0xffd9a0 } as const;

const bp = bayTheme.palette;
const rgb = (hex: number) => new Color(hex).toArray() as RGB;

/** Hulls: mostly pale, many teal, some steel grey, the odd faded sea-green or sand-yellow one. */
export const wallFamilies: readonly WallFamily[] = [
  { name: 'Pale hull', tones: [0xe8f4f6, 0xdcecef, 0xf0f8f9], weight: 34, pale: true },
  { name: 'Teal hull', tones: [0x2e7d7a, 0x378a86, 0x276f6c], weight: 30 },
  { name: 'Steel', tones: [0x7e8d95, 0x748189, 0x8a979e], weight: 16, cool: true },
  { name: 'Sea green', tones: [0x6aa89a, 0x5f9d8f, 0x76b3a5], weight: 12 },
  { name: 'Sea lilac', tones: [0xb8a8d8, 0xaea0d0, 0xc4b6e0], weight: 8 },
];
export const roofColours: readonly RoofColour[] = [
  { name: 'Pale cap', rgb: 0xdcecef, weight: 40 }, { name: 'Teal cap', rgb: 0x2e7d7a, weight: 40 }, { name: 'Steel cap', rgb: 0x7e8d95, weight: 20 },
];
const stones = [0x7a8a86, 0x6a7a78, 0x8a9a94, 0x5e6e6c, 0x7e8a80];
const coats = [0xe8837a, 0xd8a050, 0x2e7d7a, 0xe8f4f6, 0x4a80c0, 0xb85a8a, 0x5f6b73];
const pants = [0x1c2630, 0x2a3844, 0x1c3a4a];
const cars = [0xe8f4f6, 0xd8a050, 0x2e7d7a, 0xe8837a];

const colours = {
  ...bp,
  sky: 0x3a8fa0, water: 0x2a7a8a, hover: KH.glow, roofs: [0xdcecef, 0x2e7d7a, 0x7e8d95],
  timber: KH.steel, beam: 0x3e4a52, plank: 0x8a9a94, stone: 0x7a8a86, mortar: 0x3e4a52, stones,
  iron: 0x2e3a42, rib: KH.brass, trim: KH.hull, glass: 0x15485a, door: 0x1f5f66, garage: 0x2e7d7a, shutter: 0x3e4a52, chimney: KH.steel,
  leaf: KH.kelp, awning: KH.coral, bay: KH.sand, lamp: 0xbff5ea, // (habitat windows glow cool: warm light only from the lamp pods themselves)
  pool: 0x7fe0d0,
  coats, pants, cars, tail: 0xff5a3a, road: 0xc8bc9c, sidewalk: 0xd6caa8, curb: 0xb8ac8c, line: 0xe8dcc0, sun: 0xd8fff0, skyLight: 0x9fe0e0, groundLight: 0x6aa8a0, ui: 0x0b3c5d, uiBg: 0xe4f2f2,
};

const NIGHT = { horizon: 0x061a2a, top: 0x030e18, sun: 0x6aa0c8, sunI: 0.8, hemiSky: 0x2a5878, hemiGround: 0x142a3a, hemiI: 1.15, water: 0x082030, exp: 1.2 };
const NOON = { horizon: 0x2f93a0, top: 0x1f7a96, sun: 0xd8fff0, sunI: 2.1, hemiSky: 0x8ee0e0, hemiGround: 0x4a9a98, hemiI: 1.45, water: 0x2a8aa0, exp: 1.08 };
const skyKeys: SkyKey[] = [
  { h: 0, ...NIGHT },
  { h: 4.8, ...NIGHT },
  { h: 6.2, horizon: 0x1c6478, top: 0x124a68, sun: 0xa8e8e8, sunI: 1.3, hemiSky: 0x5aa8b8, hemiGround: 0x2e6a78, hemiI: 1.2, water: 0x1c6478, exp: 1.12 },
  { h: 8, horizon: 0x2a8898, top: 0x1c7090, sun: 0xc8f8ec, sunI: 1.8, hemiSky: 0x78c8d4, hemiGround: 0x3e8a8c, hemiI: 1.35, water: 0x24809a, exp: 1.08 },
  { h: 10.5, ...NOON },
  { h: 14, ...NOON },
  { h: 16.8, horizon: 0x2a8898, top: 0x1c7090, sun: 0xc8f0e0, sunI: 1.8, hemiSky: 0x78c8d4, hemiGround: 0x3e8a8c, hemiI: 1.35, water: 0x24809a, exp: 1.08 },
  { h: 18.4, horizon: 0x1c5a78, top: 0x103e60, sun: 0x98d0e8, sunI: 1.3, hemiSky: 0x5090b0, hemiGround: 0x285870, hemiI: 1.2, water: 0x1c5a78, exp: 1.14 },
  { h: 19.6, horizon: 0x0c3050, top: 0x072038, sun: 0x78a8d0, sunI: 1.0, hemiSky: 0x386888, hemiGround: 0x1c3c52, hemiI: 1.1, water: 0x0e3048, exp: 1.18 },
  { h: 20.8, ...NIGHT },
  { h: 24, ...NIGHT },
];

const ground = { grass: 0xcfc4a2, warm: 0xd8cca8, cool: 0xbcb494, gridLine: 0xa89c7c };
/** No waterline: the whole world is under water (the sea-floor surround); these only feed the baked bank mixes. */
const sea = { shallow: 0x2a8aa0, mid: 0x1c6478, deep: 0x0b3c5d, day: 0x1c6478 };
const wet = 0xb8ac8c, SAND = KH.sand;
const baked: Baked = {
  ...bp.baked,
  slots: { ...bp.baked.slots,
    [SLOT.TIMBER]: rgb(colours.timber), [SLOT.RAIL]: rgb(0x6a7c84), [SLOT.DARK]: rgb(0x33424a), [SLOT.STEP]: rgb(0xc8bc9c), [SLOT.STONE]: rgb(0x7a8a86), [SLOT.SHUTTER]: rgb(colours.shutter),
    [SLOT.CHIMNEY]: rgb(colours.chimney), [SLOT.DOOR]: rgb(colours.door), [SLOT.GARAGE]: rgb(colours.garage), [SLOT.AWNING]: rgb(KH.coral), [SLOT.RIB]: rgb(KH.brass), [SLOT.TRIM]: rgb(colours.trim), [SLOT.GLASS]: rgb(colours.glass), [SLOT.SHOPGLASS]: rgb(colours.glass),
    [SLOT.ROAD]: rgb(colours.road), [SLOT.SIDEWALK]: rgb(colours.sidewalk), [SLOT.CURB]: rgb(colours.curb), [SLOT.LINE]: rgb(colours.line), [SLOT.LEAF]: rgb(colours.leaf), [SLOT.PLANK]: rgb(0xa86a98), [SLOT.SAND]: rgb(SAND), [SLOT.LAMP]: rgb(0xbff5ea),
    [SLOT.BANKMIX]: rgb(0xb8ac8c), [SLOT.BANKWET]: rgb(0xb8ac8c).map((x) => x * 0.7) as RGB,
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
  paleChance: { tower: 0.4, tall: 0.3, other: 0.3 }, twoToneChance: 0, roofWallLuma: -1, wallFamilies, roofColours, colourExclusions: [], skyKeys, ground, sea, sand: SAND, wet, bed: 0xb8ac8c, baked, contactInk: 0x0e2a34,
};
export const coatsRGB: RGB[] = coats.map(col);
void pants; void cars;
