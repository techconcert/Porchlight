// Wildwood palette and light (R13, #169): moss, earth, rock, bark, fern, berry, firefly (docs/specs/r9-requirements.md R9-WW-01) under dappled forest light: pale dawn mist, green-gold noon, a long amber dusk, blue moonlight.
import { Color } from 'three';
import { SLOT } from '../../modules/kit';
import { col, type RGB } from '../geo';
import type { Baked, Palette, RoofColour, SkyKey, WallFamily } from '../types';
import { bayTheme } from '../bay';

export const WW = { moss: 0x6f8f4e, earth: 0x8a6a4a, rock: 0x9a9488, bark: 0x5c4632, fern: 0x4e7a3c, berry: 0xb8405a, firefly: 0xe8f27a } as const;
const bp = bayTheme.palette;
const rgb = (hex: number) => new Color(hex).toArray() as RGB;

/** Dens are earth, rock and bark: nothing painted. */
export const wallFamilies: readonly WallFamily[] = [
  { name: 'Earth', tones: [0x8a6a4a, 0x7e5f42, 0x967654], weight: 36 },
  { name: 'Grey rock', tones: [0x9a9488, 0x8c867a, 0xa6a094], weight: 26 },
  { name: 'Mossy rock', tones: [0x7d8a62, 0x70805a, 0x8a966c], weight: 16 },
  { name: 'Dark loam', tones: [0x6a5238, 0x5e4830, 0x765c40], weight: 12 },
  { name: 'Bark', tones: [0x5c4632, 0x523e2c, 0x68503a], weight: 6 },
  { name: 'Clay', tones: [0xa57e5a, 0x9a7452, 0xb08864], weight: 4 },
];
export const roofColours: readonly RoofColour[] = [
  { name: 'Moss', rgb: 0x6f8f4e, weight: 46 }, { name: 'Fern', rgb: 0x4e7a3c, weight: 30 }, { name: 'Lichen moss', rgb: 0x7a8a4a, weight: 24 },
];
const stones = [0x9a9488, 0x8c867a, 0xa6a094, 0x7e796e, 0xb0aa9c];
const coats = [0xb8742e, 0x8a6a4a, 0x7a6a58, 0x6a5a48, 0xa87a48, 0x5c4632, 0x9a8a70];
const pants = [0x4a4238, 0x5a5448, 0x3a4048];
const cars = [0x9a7448, 0x8a6a4a, 0x7a5c3c];

const colours = {
  ...bp,
  sky: 0xbcd6c0, water: 0x5f9a8a, hover: WW.firefly, roofs: roofColours.map((r) => r.rgb),
  timber: 0x5c4632, beam: 0x4a3828, plank: 0x8a6a4a, stone: 0x9a9488, mortar: 0x6a6258, stones,
  iron: 0x4a4238, rib: 0x6a5238, trim: 0x8a7a62, glass: 0x1c2018, door: 0x1c1812, garage: 0x2a2218, shutter: 0x4a3828, chimney: 0x8c867a,
  leaf: WW.fern, awning: WW.berry, bay: 0x7a5c3c, lamp: WW.firefly, pool: WW.firefly,
  coats, pants, skin: bp.skin, cars, tail: 0xffffff, road: 0x76624c, sidewalk: 0x8a6a4a, curb: 0x6a4e32, line: 0x76624c, sun: 0xfff0c8, skyLight: 0xcfe6c8, groundLight: 0x8aa060, ui: 0x3a4a2c, uiBg: 0xeef0e0,
};

const NIGHT = { horizon: 0x1e2c3c, top: 0x080e1c, sun: 0x9eb0e0, sunI: 1.35, hemiSky: 0x6a7ca8, hemiGround: 0x3a4658, hemiI: 1.2, water: 0x2a4258, exp: 1.38 };
const NOON = { horizon: 0xc8e0c0, top: 0x6aa0c8, sun: 0xfff2cc, sunI: 3.0, hemiSky: 0xd2e8cc, hemiGround: 0x9aae70, hemiI: 1.4, water: 0x5f9a8a, exp: 1.08 };
const skyKeys: SkyKey[] = [
  { h: 0, ...NIGHT }, { h: 4.6, ...NIGHT },
  { h: 5.8, horizon: 0xd4dcd0, top: 0x8aa0b8, sun: 0xffe0b0, sunI: 1.5, hemiSky: 0xd0dcd0, hemiGround: 0x8a9a78, hemiI: 1.2, water: 0x6a9a90, exp: 1.12 }, // dawn mist
  { h: 7.5, horizon: 0xdce8d4, top: 0x86b0cc, sun: 0xffeec8, sunI: 2.4, hemiSky: 0xd8e8d0, hemiGround: 0x98aa70, hemiI: 1.3, water: 0x62988a, exp: 1.1 },
  { h: 10.5, ...NOON }, { h: 14.5, ...NOON },
  { h: 17, horizon: 0xe8dcb0, top: 0x72a4c8, sun: 0xffd890, sunI: 2.8, hemiSky: 0xe0e4c8, hemiGround: 0xa8a068, hemiI: 1.35, water: 0x5c9488, exp: 1.08 },
  { h: 18.8, horizon: 0xf0a868, top: 0x6a74a8, sun: 0xffa860, sunI: 2.2, hemiSky: 0xe0b8a0, hemiGround: 0x9a7a58, hemiI: 1.3, water: 0x587a88, exp: 1.12 },
  { h: 20, horizon: 0x7a5a78, top: 0x2c3068, sun: 0xd89070, sunI: 1.4, hemiSky: 0x8a80a8, hemiGround: 0x5a5058, hemiI: 1.2, water: 0x3a5068, exp: 1.18 },
  { h: 21, ...NIGHT }, { h: 24, ...NIGHT },
];

const SAND = 0xb8aa84, wet = 0x8a7c5c, EARTH = 0x80684a; // (EARTH: worn paths and den doorsteps, the MEADOW mix)
const ground = { grass: 0x869a66, warm: 0x93a26c, cool: 0x788f60, gridLine: 0x5a7a40 };
const sea = { shallow: 0x8ac4b0, mid: 0x4c8f86, deep: 0x2f6a6c, day: 0x4c8f86 };
const baked: Baked = {
  ...bp.baked,
  slots: { ...bp.baked.slots,
    [SLOT.TIMBER]: rgb(0x735a42), [SLOT.RAIL]: rgb(colours.beam), [SLOT.DARK]: rgb(0x14100c), [SLOT.STONE]: rgb(colours.stone), [SLOT.SHUTTER]: rgb(colours.shutter),
    [SLOT.CHIMNEY]: rgb(colours.chimney), [SLOT.DOOR]: rgb(colours.door), [SLOT.GARAGE]: rgb(colours.garage), [SLOT.AWNING]: rgb(colours.awning), [SLOT.RIB]: rgb(colours.rib), [SLOT.TRIM]: rgb(colours.trim),
    [SLOT.ROAD]: rgb(colours.road), [SLOT.SIDEWALK]: rgb(colours.sidewalk), [SLOT.CURB]: rgb(colours.curb), [SLOT.LINE]: rgb(colours.line), [SLOT.LEAF]: rgb(colours.leaf), [SLOT.PLANK]: rgb(0x6c5438), [SLOT.SAND]: rgb(SAND),
    [SLOT.MOSSMIX]: rgb(0x938d80), [SLOT.STONE1]: rgb(stones[0]!), [SLOT.STONE2]: rgb(stones[1]!), [SLOT.STONE3]: rgb(stones[2]!), [SLOT.STONE4]: rgb(stones[3]!), [SLOT.STONE5]: rgb(stones[4]!), [SLOT.MORTAR]: rgb(colours.mortar),
  },
  mixTo: { [SLOT.MEADOW]: rgb(EARTH), [SLOT.MOSSMIX]: rgb(0x55803a), [SLOT.BANKMIX]: rgb(SAND), [SLOT.BANKWET]: rgb(wet) },
  stone: [colours.stone, ...stones].map(rgb),
  wall: wallFamilies.map((f) => f.tones.map(rgb)),
  roof: roofColours.map((r) => rgb(r.rgb)),
};

export const palette: Palette = {
  ...bp, ...colours,
  paleChance: { tower: 0, tall: 0, other: 0 }, twoToneChance: 0.2, roofWallLuma: 0, wallFamilies, roofColours,
  colourExclusions: [], skyKeys, ground, sea, sand: SAND, wet, bed: 0x6a6048, baked, noPools: true, lowDens: true, canopyFloor: 0x625434, canopySpread: 1.7,
};
export const coatsRGB: RGB[] = coats.map(col);
