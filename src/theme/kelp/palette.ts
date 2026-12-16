// Kelp Hollow palette and light (R13, #138): pale hull, teal hull, steel, brass, coral, kelp, sand, deep (docs/specs/world-references.md "Kelp Hollow").
// Underwater light: blue-green by day, reds fade first (so the fog and the light are blue-green and warm colour survives only close up and at lamps), a dark blue night with habitat glow.
import { Color } from 'three';
import { SLOT } from '../../modules/kit';
import { col, type RGB } from '../geo';
import type { Baked, Palette, RoofColour, SkyKey, WallFamily } from '../types';
import { bayTheme } from '../bay';

export const KH = { hull: 0xf0e6c8, teal: 0x2a8a8a, steel: 0x4a5862, brass: 0xc99a52, coral: 0xe0705a, kelp: 0x2f8a68, sand: 0xe8d6a8, deep: 0x0b3c5d, glow: 0x9ff2e0, lamp: 0xffc468 } as const;

const bp = bayTheme.palette;
const rgb = (hex: number) => new Color(hex).toArray() as RGB;

/** Hulls: mostly pale, many teal, some steel grey, the odd faded sea-green or sand-yellow one. */
export const wallFamilies: readonly WallFamily[] = [
  { name: 'Ochre', tones: [0xf4a02c, 0xec9424, 0xf8b040], weight: 30 },
  { name: 'Coral red', tones: [0xe8503c, 0xdc4634, 0xf06048], weight: 28 },
  { name: 'Teal', tones: [0x1f9a9a, 0x2aa59e, 0x188c90], weight: 12 },
  { name: 'Cream', tones: [0xfaf0d6, 0xf4e8c8, 0xfff6e0], weight: 20, pale: true },
  { name: 'Deep blue', tones: [0x2f6fc0, 0x387acc, 0x2862b0], weight: 5 },
  { name: 'Sea lilac', tones: [0xa890c8, 0x9c84c0, 0xb49cd0], weight: 4 },
];
export const roofColours: readonly RoofColour[] = [
  { name: 'Dark steel cap', rgb: 0x34424c, weight: 22 }, { name: 'Deep teal cap', rgb: 0x1c5c62, weight: 14 }, { name: 'Rust cap', rgb: 0xa84c36, weight: 38 }, { name: 'Sand-gold cap', rgb: 0xc89a4a, weight: 26 },
];
const stones = [0x7a8a86, 0x6a7a78, 0x8a9a94, 0x5e6e6c, 0x7e8a80];
const coats = [0xff8f80, 0xf0c060, 0x2e7d7a, 0xe8f4f6, 0x4a80c0, 0xb85a8a, 0x5f6b73];
const pants = [0x1c2630, 0x2a3844, 0x1c3a4a];
const cars = [0xe8f4f6, 0xd8a050, 0x2e7d7a, 0xe8837a];

const colours = {
  ...bp,
  sky: 0x3a8fa0, water: 0x2a7a8a, hover: KH.glow, roofs: [0x34424c, 0x1c5c62, 0x8a4a38],
  timber: KH.steel, beam: 0x2e3a42, plank: 0x8a9a94, stone: 0x6a7a78, mortar: 0x2e3a42, stones,
  iron: 0x2e3a42, rib: KH.brass, trim: 0x34424c, glass: 0xf0a640, door: 0x1f5f66, garage: 0x2e7d7a, shutter: 0x3e4a52, chimney: KH.steel,
  leaf: KH.kelp, awning: KH.coral, bay: KH.sand, lamp: 0xffc468, // (portholes glow warm amber: day softly, night strongly)
  pool: 0xffd8a4,
  coats, pants, cars, tail: 0xff5a3a, road: 0x5e7e8c, sidewalk: 0x7898a4, curb: 0x3e5662, line: 0xb8d0d4, sun: 0xfff0cc, skyLight: 0x9fd8e8, groundLight: 0x3a6a80, ui: 0x0b3c5d, uiBg: 0xe4f2f2,
};

const NIGHT = { horizon: 0x051624, top: 0x030c16, sun: 0x6aa0c8, sunI: 0.7, hemiSky: 0x3a6488, hemiGround: 0x1a3450, hemiI: 1.15, water: 0x061c2c, exp: 1.2 };
// (day: a warm-white sun through the surface, a deep blue-teal fill, so painted hulls keep their colour and the far water falls to a dark blue-teal)
const NOON = { horizon: 0x145a78, top: 0x0f4a6c, sun: 0xfff0cc, sunI: 2.5, hemiSky: 0xa4d4e4, hemiGround: 0x3a6478, hemiI: 1.15, water: 0x1a7a98, exp: 1.08 };
const skyKeys: SkyKey[] = [
  { h: 0, ...NIGHT },
  { h: 4.8, ...NIGHT },
  { h: 6.2, horizon: 0x104a68, top: 0x0c3c5c, sun: 0xffd8a8, sunI: 1.4, hemiSky: 0x6a9cb4, hemiGround: 0x244a64, hemiI: 1.05, water: 0x145a78, exp: 1.12 },
  { h: 8, horizon: 0x125478, top: 0x0e4468, sun: 0xffe8c0, sunI: 2.0, hemiSky: 0x90c4d8, hemiGround: 0x285672, hemiI: 1.1, water: 0x186c8c, exp: 1.08 },
  { h: 10.5, ...NOON },
  { h: 14, ...NOON },
  { h: 16.8, horizon: 0x125478, top: 0x0e4468, sun: 0xffe0b0, sunI: 2.0, hemiSky: 0x90c4d8, hemiGround: 0x285672, hemiI: 1.1, water: 0x186c8c, exp: 1.08 },
  { h: 18.4, horizon: 0x0e3e5e, top: 0x0a3050, sun: 0xe8b890, sunI: 1.3, hemiSky: 0x5088a8, hemiGround: 0x204860, hemiI: 1.0, water: 0x104a68, exp: 1.14 },
  { h: 19.6, horizon: 0x082a46, top: 0x061c30, sun: 0x78a8d0, sunI: 0.95, hemiSky: 0x386888, hemiGround: 0x1a3248, hemiI: 1.0, water: 0x0a2c44, exp: 1.18 },
  { h: 20.8, ...NIGHT },
  { h: 24, ...NIGHT },
];

const ground = { grass: 0xe6d2a4, warm: 0xecd9ac, cool: 0xd8c496, gridLine: 0xb8a47a };
/** No waterline: the whole world is under water (the sea-floor surround); these only feed the baked bank mixes. */
const sea = { shallow: 0x2a8aa0, mid: 0x1c6478, deep: 0x0b3c5d, day: 0x1c6478 };
const wet = 0xb8a47a, SAND = KH.sand;
const baked: Baked = {
  ...bp.baked,
  slots: { ...bp.baked.slots,
    [SLOT.TIMBER]: rgb(colours.timber), [SLOT.RAIL]: rgb(0x34424c), [SLOT.DARK]: rgb(0x242e36), [SLOT.STEP]: rgb(0x7898a4), [SLOT.STONE]: rgb(0x7a8a86), [SLOT.SHUTTER]: rgb(colours.shutter),
    [SLOT.CHIMNEY]: rgb(colours.chimney), [SLOT.DOOR]: rgb(colours.door), [SLOT.GARAGE]: rgb(colours.garage), [SLOT.AWNING]: rgb(KH.coral), [SLOT.RIB]: rgb(KH.brass), [SLOT.TRIM]: rgb(colours.trim), [SLOT.GLASS]: rgb(colours.glass), [SLOT.SHOPGLASS]: rgb(colours.glass),
    [SLOT.ROAD]: rgb(colours.road), [SLOT.SIDEWALK]: rgb(colours.sidewalk), [SLOT.CURB]: rgb(colours.curb), [SLOT.LINE]: rgb(colours.line), [SLOT.LEAF]: rgb(colours.leaf), [SLOT.PLANK]: rgb(0xb070d0), [SLOT.SAND]: rgb(SAND), [SLOT.LAMP]: rgb(0xffc468),
    [SLOT.BANKMIX]: rgb(0xc8b48a), [SLOT.BANKWET]: rgb(0xc8b48a).map((x) => x * 0.7) as RGB,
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
  paleChance: { tower: 0.15, tall: 0.1, other: 0.1 }, twoToneChance: 0, roofWallLuma: -1, wallFamilies, roofColours, colourExclusions: [], skyKeys, ground, sea, sand: SAND, wet, bed: 0xc8b48a, baked, contactInk: 0x0e2a34, poolGain: 1.7,
};
export const coatsRGB: RGB[] = coats.map(col);
void pants; void cars;
