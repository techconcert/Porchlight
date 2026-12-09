// Lantern Valley palette and light (R9-LV-01, #144): lime plaster and dark timber walls under black and grey tile or golden thatch, lantern red and lacquer accents, pine green, blossom pink, a grey-jade water.
// Hand-picked families on top of the Bay's table; the baked arrays match the family counts. Golden-hour sky keys, paper lantern warm pools at night.
import { Color } from 'three';
import { SLOT } from '../../modules/kit';
import { col, type RGB } from '../geo';
import type { Baked, Palette, RoofColour, SkyKey, WallFamily } from '../types';
import { bayTheme } from '../bay';

/** The named colours of the world (docs/specs/world-references.md "Lantern Valley"). */
export const LV = { plaster: 0xefebe0, blackTile: 0x2b2f33, greyTile: 0x5c6266, timber: 0x6b4a2e, thatch: 0xc9a86a, red: 0xc84a2e, lacquer: 0x7a2420, pine: 0x3f6b4a, blossom: 0xf4c3cf, water: 0x6b8f94, lantern: 0xffa850 } as const;

const bp = bayTheme.palette;
const rgb = (hex: number) => new Color(hex).toArray() as RGB;

// Chinese district: lime plaster (the lime wash weathers grey at the foot); Japanese district: dark and mid timber, earth plaster. The engine's islet cottages use families 0 to 5 and roofs 0 to 4.
export const wallFamilies: readonly WallFamily[] = [
  { name: 'Lime plaster', tones: [0xefebe0, 0xe6e2d4, 0xf6f2e8], weight: 26 },
  { name: 'Weathered lime', tones: [0xdad6c8, 0xcfcbbb, 0xe4e0d2], weight: 12 },
  { name: 'Whitewash', tones: [0xf4f1e8, 0xeae6da, 0xfbf8f0], weight: 6, pale: true },
  { name: 'Dark cedar', tones: [0x5a4330, 0x4e3a29, 0x674d38], weight: 14 },
  { name: 'Weathered timber', tones: [0x7a6248, 0x6d563e, 0x877054], weight: 12 },
  { name: 'Earth plaster', tones: [0xc9b48e, 0xbca680, 0xd5c29f], weight: 10 },
  { name: 'Ochre plaster', tones: [0xd2b078, 0xc5a269, 0xdcbe8a], weight: 6 },
  { name: 'Grey plaster', tones: [0xbcb8aa, 0xaeab9c, 0xc8c5b8], weight: 6, cool: true },
  { name: 'Pale jade wash', tones: [0xc8d2bc, 0xbac6ae, 0xd4ddc8], weight: 4, cool: true },
  { name: 'Lacquer red', tones: [0x8c3a2c, 0x7e3226, 0x9a4636], weight: 4 },
];
export const roofColours: readonly RoofColour[] = [
  { name: 'Black tile', rgb: 0x2f3337, weight: 36 },
  { name: 'Grey tile', rgb: 0x5c6266, weight: 24 },
  { name: 'Blue-grey tile', rgb: 0x46535c, weight: 12 },
  { name: 'Golden thatch', rgb: 0xc9a86a, weight: 14 },
  { name: 'Weathered thatch', rgb: 0xa98d58, weight: 8 },
  { name: 'Cedar shingle', rgb: 0x8a6d4a, weight: 6 },
];
const colourExclusions: readonly (readonly [string, string])[] = [['Black tile', 'Dark cedar'], ['Cedar shingle', 'Weathered timber'], ['Grey tile', 'Grey plaster'], ['Blue-grey tile', 'Dark cedar']];

const stones = [0xa6a79c, 0x7c7e76, 0x969a90, 0xb8b6a6, 0x888b82];
// Indigo, undyed hemp, brown, madder and lacquer red accents.
const coats = [0x2f4a6e, 0x3b5a82, 0xc9bb98, 0x8a6a48, 0x5a4636, 0xc84a2e, 0x6a7a68, 0x8a8f96];
const pants = [0x2b3a52, 0x4a3f36, 0x6a6a5a, 0x3a4a5a];
const cars = [0x6b4a2e, 0x7a2420, 0x8a6240, 0x5a4636, 0x3b5a82, 0xc84a2e, 0x8a7a58, 0x4a5a48];

const colours = {
  ...bp,
  sky: 0xd4dcd8, water: 0x9fbfbb, hover: 0xffc078, roofs: roofColours.slice(0, 3).map((r) => r.rgb),
  timber: LV.timber, beam: 0x4a3322, plank: 0xb09870, stone: 0x9a9d92, mortar: 0x6e7068, stones,
  iron: 0x3a3a3e, rib: 0x8a6d4a, trim: 0x5a4330, glass: 0x2a241e, door: 0x6b4a2e, garage: 0x7a6040, shutter: 0x5a4330, chimney: 0x5c6266,
  leaf: 0x5a8a54, awning: LV.red, bay: 0xa8a49a, lamp: LV.lantern, pool: LV.lantern,
  coats, pants, cars, tail: 0xffa060, road: 0xa9a9a0, sidewalk: 0x7c9262, curb: 0x6f8458, line: 0x8e8f86,
  sun: 0xffe2bc, skyLight: 0xf4dcc6, groundLight: 0xb8a890, ui: 0x5a4330, uiBg: 0xf8f1e2,
};

/** Sky and light: a soft misty valley dawn, a golden-hour afternoon, a long rose dusk, and a deep indigo night with warm paper-lantern pools. */
const NIGHT = { horizon: 0x384060, top: 0x181e3c, sun: 0xc4c8d8, sunI: 1.2, hemiSky: 0x9aa0b8, hemiGround: 0x625e60, hemiI: 1.25, water: 0x34506a, exp: 1.2 };
const DAY = { horizon: 0xf4e4c4, top: 0x7aa6d0, sun: 0xffe0b4, sunI: 2.4, hemiSky: 0xc2d2e6, hemiGround: 0xf0d8b8, hemiI: 1.6, water: 0x6a9a9c, exp: 1.05 };
const skyKeys: SkyKey[] = [
  { h: 0, ...NIGHT },
  { h: 5, ...NIGHT },
  { h: 6.4, horizon: 0xdcd8d0, top: 0x94a4c0, sun: 0xffcfa4, sunI: 1.4, hemiSky: 0xd2d2dc, hemiGround: 0xe6d0b4, hemiI: 1.2, water: 0x8cb0b0, exp: 1.08 },
  { h: 8.4, horizon: 0xeae0c8, top: 0x7ca6d2, sun: 0xffe0b8, sunI: 2.1, hemiSky: 0xc6d4e6, hemiGround: 0xf0d8b8, hemiI: 1.5, water: 0x74a8aa, exp: 1.05 },
  { h: 10.5, ...DAY },
  { h: 14, ...DAY },
  { h: 16.4, horizon: 0xfbcf94, top: 0x7ea2d6, sun: 0xffb064, sunI: 3.0, hemiSky: 0xb8c8ec, hemiGround: 0xf2b684, hemiI: 1.6, water: 0x6a9ca4, exp: 1.05 }, // golden hour
  { h: 18.4, horizon: 0xf2a278, top: 0x7482bc, sun: 0xffa868, sunI: 2.3, hemiSky: 0xc8cce0, hemiGround: 0xe8b084, hemiI: 1.5, water: 0x7a94ac, exp: 1.1 },
  { h: 19.6, horizon: 0xc88a74, top: 0x4c5896, sun: 0xf0a060, sunI: 1.5, hemiSky: 0x9aa2c8, hemiGround: 0x947c6c, hemiI: 1.3, water: 0x4f6488, exp: 1.15 },
  { h: 20.6, ...NIGHT },
  { h: 24, ...NIGHT },
];

const ground = { grass: 0x6f9a52, warm: 0x86a656, cool: 0x5c8a4c, gridLine: 0x517e3f };
/** Grey-jade sea (never tropical turquoise) and a pale grey-sand shore. */
const sea = { shallow: 0x9ab8ae, mid: 0x6c8e90, deep: 0x3c5c64, day: 0x6b8f94 };
const sand = 0xcbc3a8, wet = 0xa09882;
const lift = 1.1;
const baked: Baked = {
  ...bp.baked,
  slots: { ...bp.baked.slots,
    [SLOT.TIMBER]: rgb(colours.timber), [SLOT.RAIL]: rgb(colours.beam), [SLOT.DARK]: rgb(colours.beam), [SLOT.STEP]: rgb(colours.stone), [SLOT.STONE]: rgb(colours.stone), [SLOT.SHUTTER]: rgb(colours.shutter),
    [SLOT.CHIMNEY]: rgb(colours.chimney), [SLOT.DOOR]: rgb(colours.door), [SLOT.GARAGE]: rgb(colours.garage), [SLOT.AWNING]: rgb(colours.awning), [SLOT.RIB]: rgb(colours.rib), [SLOT.TRIM]: rgb(colours.trim), [SLOT.GLASS]: rgb(colours.glass), [SLOT.SHOPGLASS]: rgb(colours.glass),
    [SLOT.ROAD]: rgb(colours.road), [SLOT.SIDEWALK]: rgb(colours.sidewalk), [SLOT.CURB]: rgb(colours.curb), [SLOT.LINE]: rgb(colours.line), [SLOT.LEAF]: rgb(colours.leaf), [SLOT.PLANK]: rgb(colours.plank), [SLOT.SAND]: rgb(sand), [SLOT.LAMP]: rgb(0xffb868),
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
  wallFamilies, roofColours, colourExclusions, skyKeys, ground, sea, sand, wet, bed: 0xd4cba8, baked,
};
export const coatsRGB: RGB[] = coats.map(col);
