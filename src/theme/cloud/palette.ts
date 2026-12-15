// Cloudrest palette and light (R12, #164): canvas, timber, brass, riveted steel, rope, slate, cream plaster, moss and sky (docs/specs/world-references.md "Cloudrest").
// Crisp high-altitude noon, a pink and gold cloud sea at sunset (the sky key's `water` colour is the cloud tint), a cold starry night.
import { Color } from 'three';
import { SLOT } from '../../modules/kit';
import { col, type RGB } from '../geo';
import type { Baked, Palette, RoofColour, SkyKey, WallFamily } from '../types';
import { bayTheme } from '../bay';

export const CL = { canvas: 0xe9dcc0, timber: 0x7a5230, brass: 0xb5893a, steel: 0x4e5a63, rope: 0xc9a66b, slate: 0x4a5561, cream: 0xf4eedc, moss: 0x6e8b4e, sky: 0x9cc9e8, lamp: 0xffc470 } as const;
const bp = bayTheme.palette;
const rgb = (hex: number) => new Color(hex).toArray() as RGB;

export const wallFamilies: readonly WallFamily[] = [
  { name: 'Cream plaster', tones: [0xf4eedc, 0xece4cf, 0xf8f3e6], weight: 20, pale: true },
  { name: 'Canvas', tones: [0xe9dcc0, 0xdfd0b0, 0xefe4cc], weight: 14 },
  { name: 'Weathered timber', tones: [0x8a6038, 0x7a5230, 0x96683f], weight: 26 },
  { name: 'Larch', tones: [0xa87a4c, 0x9a6e42, 0xb4865a], weight: 14 },
  { name: 'Grey stone', tones: [0xa8a69e, 0x9a9890, 0xb4b2aa], weight: 8 },
  { name: 'Sage wash', tones: [0xb8c4a0, 0xaab792, 0xc4cfae], weight: 6 },
  { name: 'Sky wash', tones: [0xb4cce0, 0xa6c0d6, 0xc2d6e6], weight: 6, cool: true },
  { name: 'Ox-blood', tones: [0x8a4a3c, 0x7c4034, 0x985646], weight: 6 },
];
export const roofColours: readonly RoofColour[] = [
  { name: 'Slate', rgb: 0x4a5561, weight: 34 }, { name: 'Dark shingle', rgb: 0x5e4630, weight: 28 }, { name: 'Verdigris', rgb: 0x6f9a8a, weight: 10 },
  { name: 'Larch shingle', rgb: 0x8a6a48, weight: 18 }, { name: 'Brick tile', rgb: 0x9a4a38, weight: 10 },
];
const stones = [0xa8a69e, 0x9a9890, 0xb4b2aa, 0x8c8a82, 0xa09c90];
const coats = [0x7a6a52, 0x4e5a63, 0xc9a66b, 0x8a4a3c, 0x5a6a52, 0xe9dcc0, 0x3a4a6a, 0x6a5a48, 0x9a7a4a];
const pants = [0x4a4238, 0x5a5448, 0x3a4048, 0x6a5a48];
const cars = [0xe9dcc0, 0xc9a66b, 0x9cc9e8, 0xb5893a, 0xf4eedc, 0x8a4a3c];

const colours = {
  ...bp,
  sky: CL.sky, water: 0xf2f6fb, hover: CL.lamp, roofs: roofColours.map((r) => r.rgb),
  timber: CL.timber, beam: 0x5a3c24, plank: 0xb89868, stone: 0xa8a69e, mortar: 0x7a7870, stones: stones,
  iron: CL.steel, rib: CL.brass, trim: CL.cream, glass: 0x9cc0d8, door: 0x4a6a58, garage: 0x6a5238, shutter: 0x4a6a58, chimney: 0x8a8880,
  leaf: 0x4f7a50, awning: 0xe9dcc0, bay: CL.brass, lamp: CL.lamp, pool: CL.lamp,
  coats, pants, skin: bp.skin, cars, tail: 0xff8a50, road: 0xa8a090, sidewalk: 0xb8b0a0, curb: 0xa09888, line: 0x98907e,
  sun: 0xfff4de, skyLight: 0xdceaf6, groundLight: 0xb8c4a0, ui: 0x4e5a63, uiBg: 0xf4eedc,
};

const NIGHT = { horizon: 0x2c3860, top: 0x0c1230, sun: 0xaab8e0, sunI: 1.25, hemiSky: 0x7a88b8, hemiGround: 0x4a4a68, hemiI: 1.2, water: 0x3a4670, exp: 1.2 };
const NOON = { horizon: 0xd2e6f4, top: 0x5f9ede, sun: 0xfffaf0, sunI: 3.3, hemiSky: 0xdcecf8, hemiGround: 0xc4d0b0, hemiI: 1.4, water: 0xf6f9fd, exp: 1.1 };
const skyKeys: SkyKey[] = [
  { h: 0, ...NIGHT }, { h: 4.8, ...NIGHT },
  { h: 6.2, horizon: 0xf6c4a4, top: 0x6a84c4, sun: 0xffc090, sunI: 1.7, hemiSky: 0xe8d4d0, hemiGround: 0xc8a8a0, hemiI: 1.2, water: 0xf6d2c4, exp: 1.1 },
  { h: 8, horizon: 0xe2eaf2, top: 0x6aa4e0, sun: 0xffeccc, sunI: 2.6, hemiSky: 0xdce8f4, hemiGround: 0xc8d0b8, hemiI: 1.35, water: 0xf4f8fc, exp: 1.1 },
  { h: 10.5, ...NOON }, { h: 14.5, ...NOON },
  { h: 17, horizon: 0xf8d4a0, top: 0x6a9ae0, sun: 0xffc880, sunI: 3.0, hemiSky: 0xe8e0d4, hemiGround: 0xd8b890, hemiI: 1.4, water: 0xfbe4c0, exp: 1.08 },
  { h: 18.7, horizon: 0xf4907a, top: 0x6a68b8, sun: 0xff9a5a, sunI: 2.4, hemiSky: 0xe8c0c0, hemiGround: 0xd8987a, hemiI: 1.35, water: 0xf8b0a0, exp: 1.12 },
  { h: 19.9, horizon: 0xa8588a, top: 0x34327a, sun: 0xe08a6a, sunI: 1.5, hemiSky: 0x9088b8, hemiGround: 0x8a6070, hemiI: 1.2, water: 0x9a6a90, exp: 1.18 },
  { h: 20.9, ...NIGHT }, { h: 24, ...NIGHT },
];

const SAND = 0xa8a69e;
const ground = { grass: 0x7fa65a, warm: 0x8ab062, cool: 0x6e9a58, gridLine: 0x6e8f50 };
const sea = { shallow: 0xdce8f4, mid: 0xc8d8ea, deep: 0xb4c6dc, day: 0xf4f8fc };
const wet = 0x8a8880;
const baked: Baked = {
  ...bp.baked,
  slots: { ...bp.baked.slots,
    [SLOT.TIMBER]: rgb(colours.timber), [SLOT.RAIL]: rgb(colours.beam), [SLOT.DARK]: rgb(colours.beam), [SLOT.STONE]: rgb(0x9a9890), [SLOT.SHUTTER]: rgb(colours.shutter),
    [SLOT.CHIMNEY]: rgb(colours.chimney), [SLOT.DOOR]: rgb(colours.door), [SLOT.GARAGE]: rgb(colours.garage), [SLOT.AWNING]: rgb(colours.awning), [SLOT.RIB]: rgb(colours.rib), [SLOT.TRIM]: rgb(colours.trim),
    [SLOT.ROAD]: rgb(colours.road), [SLOT.SIDEWALK]: rgb(colours.sidewalk), [SLOT.CURB]: rgb(colours.curb), [SLOT.LINE]: rgb(colours.line), [SLOT.LEAF]: rgb(colours.leaf), [SLOT.PLANK]: rgb(0xb89868), [SLOT.SAND]: rgb(SAND), [SLOT.LAMP]: rgb(CL.lamp),
    [SLOT.STONE1]: rgb(stones[0]!), [SLOT.STONE2]: rgb(stones[1]!), [SLOT.STONE3]: rgb(stones[2]!), [SLOT.STONE4]: rgb(stones[3]!), [SLOT.STONE5]: rgb(stones[4]!), [SLOT.MORTAR]: rgb(colours.mortar),
  },
  mixTo: { [SLOT.MEADOW]: rgb(SAND), [SLOT.BANKMIX]: rgb(SAND), [SLOT.BANKWET]: rgb(wet) },
  stone: [colours.stone, ...stones].map(rgb),
  wall: wallFamilies.map((f) => f.tones.map(rgb)),
  roof: roofColours.map((r) => rgb(r.rgb)),
};

export const palette: Palette = {
  ...bp, ...colours,
  paleChance: { tower: 0.2, tall: 0.1, other: 0.08 }, twoToneChance: 0.35, roofWallLuma: 0.06, wallFamilies, roofColours,
  colourExclusions: [['Brick tile', 'Ox-blood'], ['Verdigris', 'Sky wash']], skyKeys, ground, sea, sand: SAND, wet, bed: 0x8a8880, baked,
};
export const coatsRGB: RGB[] = coats.map(col);
