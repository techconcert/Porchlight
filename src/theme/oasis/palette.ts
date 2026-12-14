// Palm Oasis palette and light (R11, #154): whitewash, mudbrick, earth shadow, palm wood, frond green, salt crust, door blue-green, sand and a night indigo (docs/specs/world-references.md "Palm Oasis").
// Hard white noon, a long orange evening, a star-filled indigo night. Hand-picked wall families on top of the Bay's table; the baked arrays match the family counts.
import { Color } from 'three';
import { SLOT } from '../../modules/kit';
import { col, type RGB } from '../geo';
import type { Baked, Palette, RoofColour, SkyKey, WallFamily } from '../types';
import { bayTheme } from '../bay';

/** The named colours of the world. */
export const OA = { whitewash: 0xf2ebdd, mudbrick: 0xc89a6a, earth: 0x8a5a3c, palm: 0xb98a4e, frond: 0x6f7b4a, salt: 0xe4ded0, door: 0x2f4a5a, sand: 0xebcf98, night: 0x23264a, lamp: 0xffb04a } as const;

const bp = bayTheme.palette;
const rgb = (hex: number) => new Color(hex).toArray() as RGB;

export const wallFamilies: readonly WallFamily[] = [
  { name: 'Whitewash', tones: [0xf2ebdd, 0xe9e0cf, 0xf8f3e8], weight: 2, pale: true },
  { name: 'Sand plaster', tones: [0xd9b27c, 0xcfa670, 0xe0ba86], weight: 6 },
  { name: 'Mudbrick', tones: [0xb8734a, 0xc07a50, 0xb06c44], weight: 28 },
  { name: 'Rammed earth', tones: [0xc2804f, 0xb87749, 0xc98a5a], weight: 24 },
  { name: 'Ochre', tones: [0xc98a5a, 0xc08052, 0xd09a62], weight: 14 },
  { name: 'Salt plaster', tones: [0xe4ded0, 0xd9d2c2, 0xece7db], weight: 1, pale: true },
  { name: 'Rose clay', tones: [0xb86f50, 0xae6648, 0xc27a5a], weight: 10 },
  { name: 'Dark earth', tones: [0xa6613c, 0x9c5836, 0xb06b44], weight: 8 },
  { name: 'Blue-wash', tones: [0xc8d2cf, 0xbac6c3, 0xd5ddda], weight: 1, cool: true },
];
// (flat roofs have no visible roof colour: these only tint the low roof parts that remain, in earth tones)
export const roofColours: readonly RoofColour[] = [
  { name: "Earth", rgb: 0xd2ae7e, weight: 50 }, { name: "Dry mud", rgb: 0xdcb98c, weight: 30 }, { name: "Palm thatch", rgb: 0xcba878, weight: 20 },
];
const stones = [0xcdb48a, 0xb89a72, 0xd9c49c, 0xa88a64, 0xc2a57c];
const coats = [0xf2ebdd, 0x2f4a6a, 0xe6dcc4, 0x8a5a3c, 0xc89a6a, 0x3a5a78, 0xb7573a, 0xd8c08c, 0x5f6f4a];
const pants = [0xe6dcc4, 0xd8c8a4, 0xc4b08a, 0x8a7a5a];
const cars = [0x8a5a3c, 0xb98a4e, 0xc89a6a, 0xa87852, 0x7a5638, 0xd8c08c, 0x9c6c48, 0xb7573a];

const colours = {
  ...bp,
  sky: 0xf0dcb4, water: 0x6f7f45, hover: OA.lamp, roofs: [0xc4a276, 0xd0b088, 0xc2a070],
  timber: 0x6a4a30, beam: 0x5a3e28, plank: OA.salt, stone: 0xc2a57c, mortar: 0x8a6a48, stones,
  iron: 0x4a3a2c, rib: 0xb98a4e, trim: OA.whitewash, glass: 0x2a1c12, door: OA.door, garage: 0x6a4a2c, shutter: 0x2f4a5a, chimney: 0xa88a64,
  leaf: 0x6f7b4a, awning: 0xb7573a, bay: 0xb89a72, lamp: OA.lamp, pool: OA.lamp,
  coats, pants, cars, tail: 0xffa040, road: 0xb89560, sidewalk: 0xc8a876, curb: 0xb09064, line: 0xa88a58,
  sun: 0xfff3da, skyLight: 0xffeccc, groundLight: 0xd8b888, ui: 0x6a4a2c, uiBg: 0xfaf1dc,
};

/** Sky and light keys: a hard white noon, a low long orange evening, ochre dawn haze and a deep indigo night full of stars (the stars are the engine's). */
const NIGHT = { horizon: 0x343766, top: 0x161a3e, sun: 0xb8c0e0, sunI: 1.3, hemiSky: 0x8a90c0, hemiGround: 0x5a4a50, hemiI: 1.25, water: 0x28365a, exp: 1.2 };
const NOON = { horizon: 0xf6e6c4, top: 0x7fa8d8, sun: 0xfffaf0, sunI: 3.2, hemiSky: 0xe8ddc8, hemiGround: 0xf0d8aa, hemiI: 1.45, water: 0x7a8a4e, exp: 1.12 };
const skyKeys: SkyKey[] = [
  { h: 0, ...NIGHT },
  { h: 4.8, ...NIGHT },
  { h: 6.2, horizon: 0xf0b88a, top: 0x6a7ab8, sun: 0xffb878, sunI: 1.6, hemiSky: 0xe6cfbc, hemiGround: 0xe0b48a, hemiI: 1.2, water: 0x7a8a4e, exp: 1.1 },
  { h: 8, horizon: 0xf4dcb4, top: 0x7ba2d6, sun: 0xffe2b8, sunI: 2.5, hemiSky: 0xe8dcc6, hemiGround: 0xf0d4a4, hemiI: 1.4, water: 0x7a8a4e, exp: 1.1 },
  { h: 10.5, ...NOON },
  { h: 14, ...NOON },
  { h: 16.8, horizon: 0xf8c488, top: 0x7a9ad6, sun: 0xffa458, sunI: 3.0, hemiSky: 0xe4d2c2, hemiGround: 0xf0b078, hemiI: 1.45, water: 0x7a8a4e, exp: 1.08 },
  { h: 18.6, horizon: 0xee8a52, top: 0x6a6ab0, sun: 0xff8a4a, sunI: 2.4, hemiSky: 0xe0c0b0, hemiGround: 0xe0905e, hemiI: 1.4, water: 0x7a8a4e, exp: 1.12 },
  { h: 19.8, horizon: 0xb8604a, top: 0x3e3e88, sun: 0xe88a50, sunI: 1.5, hemiSky: 0x8c88b8, hemiGround: 0x8a5a48, hemiI: 1.25, water: 0x4a4a78, exp: 1.18 },
  { h: 20.8, ...NIGHT },
  { h: 24, ...NIGHT },
];

const SAND = OA.sand;
const ground = { grass: 0xe6c88e, warm: 0xecd29c, cool: 0xdcbc82, gridLine: 0xcfae74 };
/** No water beyond the land (plain surround); these only feed the baked bank and beach mixes and the River tool's channel tint. */
const sea = { shallow: 0x98a063, mid: 0x6f7f45, deep: 0x56633a, day: 0x78884c };
const wet = 0xb89a68;
const lift = 1.0;
const baked: Baked = {
  ...bp.baked,
  slots: { ...bp.baked.slots,
    [SLOT.TIMBER]: rgb(colours.timber), [SLOT.RAIL]: rgb(colours.beam), [SLOT.DARK]: rgb(colours.beam), [SLOT.STEP]: rgb(0xb89a72), [SLOT.STONE]: rgb(0x9a7550), [SLOT.SHUTTER]: rgb(colours.shutter),
    [SLOT.CHIMNEY]: rgb(colours.chimney), [SLOT.DOOR]: rgb(colours.door), [SLOT.GARAGE]: rgb(colours.garage), [SLOT.AWNING]: rgb(colours.awning), [SLOT.RIB]: rgb(colours.rib), [SLOT.TRIM]: rgb(colours.trim), [SLOT.GLASS]: rgb(colours.glass), [SLOT.SHOPGLASS]: rgb(colours.glass),
    [SLOT.ROAD]: rgb(colours.road), [SLOT.SIDEWALK]: rgb(colours.sidewalk), [SLOT.CURB]: rgb(colours.curb), [SLOT.LINE]: rgb(colours.line), [SLOT.LEAF]: rgb(colours.leaf), [SLOT.PLANK]: rgb(0xc4a478), [SLOT.SAND]: rgb(SAND), [SLOT.LAMP]: rgb(0xffb868),
    [SLOT.BANKMIX]: rgb(0x9a7550), [SLOT.BANKWET]: rgb(0x9a7550).map((x) => x * 0.62) as RGB,
    [SLOT.STONE1]: rgb(stones[0]!), [SLOT.STONE2]: rgb(stones[1]!), [SLOT.STONE3]: rgb(stones[2]!), [SLOT.STONE4]: rgb(stones[3]!), [SLOT.STONE5]: rgb(stones[4]!), [SLOT.MORTAR]: rgb(colours.mortar),
  },
  mixTo: { [SLOT.MEADOW]: rgb(SAND), [SLOT.BANKMIX]: rgb(SAND), [SLOT.BANKWET]: rgb(wet) },
  stone: [colours.stone, ...stones].map(rgb),
  wall: wallFamilies.map((f) => f.tones.map(rgb)),
  roof: roofColours.map((r) => rgb(r.rgb).map((x) => Math.min(1, x * lift)) as RGB),
};

export const palette: Palette = {
  ...bp,
  ...colours,
  paleChance: { tower: 0, tall: 0.01, other: 0.01 }, twoToneChance: 0, roofWallLuma: -1, /* Phase 7: the Bay rule (wall lighter than roof by 0.1) excluded every mud wall, leaving only the pale families, and a two-tone ground floor read as a cream band; walls are free of the roof, one tone top to bottom */ wallFamilies, roofColours, colourExclusions: [], skyKeys, ground, sea, sand: SAND, wet, bed: 0xdcc490, baked, contactInk: 0x5a3a1c,
};
export const coatsRGB: RGB[] = coats.map(col);
