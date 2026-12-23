// Hearthmoor palette and light (R9-HM-01, #149): limewash and ochre daub, dark oak timber (SLOT.TIMBER is the only place the framing colour comes from), thatch and shingle roofs, mossy earthy ground,
// torch-orange light pools. Hand-picked families on top of the Bay's table; the baked arrays match the family counts.
import { Color } from 'three';
import { SLOT } from '../../modules/kit';
import { col, type RGB } from '../geo';
import type { Baked, Palette, RoofColour, SkyKey, WallFamily } from '../types';
import { bayTheme } from '../bay';

/** The named colours of the world (docs/specs/r9-requirements.md R9-HM-01). */
export const HM = { daub: 0xeadbb8, timber: 0x5a3e2b, thatch: 0xc9a45c, stone: 0x9c9486, moss: 0x6e8a4e, banner: 0xa8322d, torch: 0xffaa4a } as const;

const bp = bayTheme.palette;
const rgb = (hex: number) => new Color(hex).toArray() as RGB;

export const wallFamilies: readonly WallFamily[] = [
  { name: 'Limewash', tones: [0xeadbb8, 0xe0d0a8, 0xf1e5c8], weight: 18 },
  { name: 'Warm limewash', tones: [0xf0e2c0, 0xe6d6b0, 0xf6ebd0], weight: 10 },
  { name: 'Whitewash', tones: [0xf3eedc, 0xe8e2cd, 0xfaf6e8], weight: 6, pale: true },
  { name: 'Ochre daub', tones: [0xd2b585, 0xc7a977, 0xdcc295], weight: 12 },
  { name: 'Pink daub', tones: [0xe6c3b0, 0xddb6a2, 0xeed0c0], weight: 9 },
  { name: 'Sage daub', tones: [0xc6cfa2, 0xb9c492, 0xd2dab0], weight: 5, cool: true },
  { name: 'Buff clay', tones: [0xd8c298, 0xcdb68a, 0xe2cfa8], weight: 8 },
  { name: 'Earth daub', tones: [0xb89c74, 0xab8e66, 0xc4a97f], weight: 6 },
  { name: 'Rust ochre', tones: [0xc99468, 0xbd8760, 0xd6a47a], weight: 4 },
  { name: 'Grey lime', tones: [0xcfcab8, 0xc2bdaa, 0xdbd6c5], weight: 4 },
  { name: 'Stone grey', tones: [0xa9a294, 0x9c9486, 0xb6afa2], weight: 5, cool: true, pale: true },
];
export const roofColours: readonly RoofColour[] = [
  { name: 'Thatch Gold', rgb: 0xd6b876, weight: 34 },
  { name: 'Straw', rgb: 0xdfca90, weight: 16 },
  { name: 'Weathered Thatch', rgb: 0xbdae88, weight: 14 },
  { name: 'Mossy Thatch', rgb: 0xaaa766, weight: 10 },
  { name: 'Old Thatch', rgb: 0xb39a68, weight: 8 },
  { name: 'Stone Slate', rgb: 0x7f8088, weight: 0 },
];
const colourExclusions: readonly (readonly [string, string])[] = [['Stone Slate', 'Stone grey'], ['Mossy Thatch', 'Sage daub']];

const stones = [0xb3ab9c, 0x827b6e, 0xa59c8c, 0xc9bda2, 0x8f8a7a];
const coats = [0x8a6240, 0x5f7a45, 0xa8322d, 0xe0d4b8, 0x7a5a3c, 0x4f6a52, 0xb5603f, 0xc9b48a];
const pants = [0x4a3f33, 0x5a4a3e, 0x4b5d4a, 0x6b5b4a];
const cars = [0x8a6240, 0x7a5636, 0x9a7448, 0x6d4d34, 0xa8322d, 0x5f7a45, 0xb08a58, 0x7e6a50];

const colours = {
  ...bp,
  sky: 0xd6dcd4, water: 0x9ec4c4, hover: HM.torch, roofs: [0xd6b876, 0xdfca90, 0xc2a870],
  timber: HM.timber, beam: 0x3b281b, plank: 0xcdb284, stone: HM.stone, mortar: 0x6f6a60, stones,
  iron: 0x35323a, rib: 0xc9a45c, trim: 0xf1e8d2, glass: 0x2c1e15, door: 0x6b4a30, garage: 0x8a6a44, shutter: 0x86653f, chimney: 0x5d5f68,
  leaf: 0x7a9a52, awning: HM.banner, bay: 0xa8a090, lamp: HM.torch, pool: HM.torch,
  coats, pants, cars, tail: 0xff7a40, road: 0x8c7a5f, sidewalk: 0x969f6c, curb: 0x848e5e, line: 0x76654b,
  sun: 0xffe6c2, skyLight: 0xf6dcc0, groundLight: 0xb09c80, ui: 0x5a3e2b, uiBg: 0xfbf3e0,
};

/** Sky and light keys: the Bay's dome, warmer, a foggy mist-tinted dawn and morning, torchlit warm nights. */
const NIGHT = { horizon: 0x3e4260, top: 0x1c2240, sun: 0xcaccd6, sunI: 1.2, hemiSky: 0xa0a2b0, hemiGround: 0x64605e, hemiI: 1.25, water: 0x35507a, exp: 1.2 };
const DAY = { horizon: 0xf3e0bf, top: 0x679ede, sun: 0xffdcae, sunI: 2.5, hemiSky: 0xbed0ec, hemiGround: 0xf2d7b4, hemiI: 1.6, water: 0x66b4c0, exp: 1.05 };
const skyKeys: SkyKey[] = [
  { h: 0, ...NIGHT },
  { h: 5, ...NIGHT },
  { h: 6.5, horizon: 0xd9d6cc, top: 0x8ea3c2, sun: 0xffc9a0, sunI: 1.4, hemiSky: 0xd0d0dc, hemiGround: 0xe6cdb0, hemiI: 1.2, water: 0x8fb0b6, exp: 1.08 },
  { h: 8.5, horizon: 0xe6e0cc, top: 0x749fd6, sun: 0xffdcb4, sunI: 2.1, hemiSky: 0xc4d2e8, hemiGround: 0xf0d8b8, hemiI: 1.5, water: 0x78b4bc, exp: 1.05 },
  { h: 10.5, ...DAY },
  { h: 14.5, ...DAY },
  { h: 17.2, horizon: 0xf8c996, top: 0x6f9ade, sun: 0xffae68, sunI: 3.0, hemiSky: 0xb6c8ee, hemiGround: 0xf2b484, hemiI: 1.6, water: 0x6aa8b8, exp: 1.05 },
  { h: 18.8, horizon: 0xf0a078, top: 0x6f82c0, sun: 0xffa868, sunI: 2.3, hemiSky: 0xc8cce0, hemiGround: 0xe8b084, hemiI: 1.5, water: 0x7a94b0, exp: 1.1 },
  { h: 19.8, horizon: 0xc88a68, top: 0x4a5894, sun: 0xf0a060, sunI: 1.5, hemiSky: 0x9aa2c8, hemiGround: 0x947c68, hemiI: 1.3, water: 0x4f6488, exp: 1.15 },
  { h: 20.6, ...NIGHT },
  { h: 24, ...NIGHT },
];

const ground = { grass: 0x849858, warm: 0x95a562, cool: 0x728850, gridLine: 0x527a3a };
/** A north-west Europe sea: murky grey-green shallows, a grey-blue deep, and a shingle beach. */
const sea = { shallow: 0x8db09c, mid: 0x5b8a88, deep: 0x2c5360, day: 0x6c9896 };
const sand = 0xc9bd9d, wet = 0x9c9078;
const lift = 1.1;
const baked: Baked = {
  ...bp.baked,
  slots: { ...bp.baked.slots,
    [SLOT.TIMBER]: rgb(colours.timber), [SLOT.RAIL]: rgb(colours.beam), [SLOT.DARK]: rgb(colours.beam), [SLOT.STEP]: rgb(colours.stone), [SLOT.STONE]: rgb(colours.stone), [SLOT.SHUTTER]: rgb(colours.shutter),
    [SLOT.CHIMNEY]: rgb(colours.chimney), [SLOT.DOOR]: rgb(colours.door), [SLOT.GARAGE]: rgb(colours.garage), [SLOT.AWNING]: rgb(colours.awning), [SLOT.RIB]: rgb(colours.rib), [SLOT.TRIM]: rgb(colours.trim), [SLOT.GLASS]: rgb(colours.glass), [SLOT.SHOPGLASS]: rgb(colours.glass),
    [SLOT.ROAD]: rgb(colours.road), [SLOT.SIDEWALK]: rgb(colours.sidewalk), [SLOT.CURB]: rgb(colours.curb), [SLOT.LINE]: rgb(colours.line), [SLOT.LEAF]: rgb(colours.leaf), [SLOT.PLANK]: rgb(colours.plank), [SLOT.SAND]: rgb(sand), [SLOT.LAMP]: rgb(0xffbd70),
    [SLOT.BANKMIX]: rgb(colours.stone), [SLOT.BANKWET]: rgb(colours.stone).map((x) => x * 0.62) as RGB,
    [SLOT.STONE1]: rgb(stones[0]!), [SLOT.STONE2]: rgb(stones[1]!), [SLOT.STONE3]: rgb(stones[2]!), [SLOT.STONE4]: rgb(stones[3]!), [SLOT.STONE5]: rgb(stones[4]!), [SLOT.MORTAR]: rgb(colours.mortar),
  },
  mixTo: { [SLOT.MEADOW]: rgb(sand), [SLOT.BANKMIX]: rgb(sand), [SLOT.BANKWET]: rgb(wet) },
  stone: [colours.stone, ...stones].map(rgb),
  wall: wallFamilies.map((f) => f.tones.map(rgb)),
  roof: roofColours.map((r) => rgb(r.rgb).map((x) => Math.min(1, x * lift)) as RGB),
};

export const palette: Palette = {
  ...bp,
  ...colours,
  wallFamilies, roofColours, colourExclusions, skyKeys, ground, sea, sand, wet, bed: 0xdccfa0, baked, poolGain: 0.75,
  roofWallLuma: 0, // (straw thatch is as light as limewash: the Bay rule would leave only the pale walls)
};
export const coatsRGB: RGB[] = coats.map(col);
