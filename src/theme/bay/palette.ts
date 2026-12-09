import { Color } from 'three';
import { SLOT } from '../../modules/kit';
import type { RGB } from '../geo';
import type { Baked, Palette, RoofColour, SkyKey, WallFamily } from '../types';

/**
 * Named palettes (stage 4, spec 5.2). Wall families carry the variety: three close tones each (picked per vertex), a selection weight, and cool
 * families (white, sky, sage) are weighted down against our cool roofs. `pale` families are only for civic buildings (towers, halls).
 * Roofs are one dominant slate-blue family of four close shades (the icon's greyer slate) plus rare accents; hex values are the main tone.
 */
const wallFamilies: readonly WallFamily[] = [
  { name: 'Cream', tones: [0xfbe2ae, 0xf6d79c, 0xfdeac2], weight: 13 },
  { name: 'Oat', tones: [0xf0d8a8, 0xe7cc96, 0xf6e3be], weight: 6 },
  { name: 'Chalk', tones: [0xf6f6f2, 0xeaeae6, 0xfffffb], weight: 8, cool: true, pale: true },
  { name: 'Pale stone', tones: [0xdcdcda, 0xcfcfcc, 0xe8e8e5], weight: 0, cool: true, pale: true },
  { name: 'Butter', tones: [0xf8d152, 0xf2c23e, 0xffde72], weight: 14 },
  { name: 'Peach', tones: [0xf6a872, 0xee9660, 0xfbbd8a], weight: 12 },
  { name: 'Blush', tones: [0xee8f86, 0xe37b72, 0xf5a59c], weight: 8 },
  { name: 'Sage plaster', tones: [0xb4d98a, 0xa4cc78, 0xc4e5a2], weight: 10, cool: true },
  { name: 'Sky wash', tones: [0x8ec8e0, 0x7abad6, 0xa4d6ea], weight: 8, cool: true },
  { name: 'Seafoam', tones: [0x7cc4b0, 0x6bb6a2, 0x92d2c2], weight: 5, cool: true },
  { name: 'Clay', tones: [0xd98458, 0xcc7448, 0xe49a70], weight: 8 },
];
/** Roof families (docs/specs/art-direction.md 7): `rgb` is the mid tile tone; `weight` is the share target in percent. */
const roofColours: readonly RoofColour[] = [
  { name: 'Slate Blue', rgb: 0x6c82ba, weight: 25 },
  { name: 'Terracotta', rgb: 0xb8694f, weight: 20 },
  { name: 'Brick Red', rgb: 0x9a5750, weight: 10 },
  { name: 'Moss Green', rgb: 0x6d8a58, weight: 10 },
  { name: 'Teal', rgb: 0x5e8199, weight: 12 },
  { name: 'Warm Brown', rgb: 0x8a6c4e, weight: 13 },
  { name: 'Grey Slate', rgb: 0x838894, weight: 10 },
];
/** Hard hue pairings that never occur: [roof name, wall name]. Pairs with a luma difference under ROOF_WALL_LUMA are excluded as well (town/palette.ts). */
const colourExclusions: readonly (readonly [string, string])[] = [
  ['Terracotta', 'Clay'], ['Terracotta', 'Blush'], ['Brick Red', 'Clay'], ['Brick Red', 'Blush'], ['Moss Green', 'Sage plaster'], ['Teal', 'Seafoam'], ['Teal', 'Sky wash'], ['Slate Blue', 'Sky wash'], ['Warm Brown', 'Clay'],
];
const roofWallLuma = 0.1;
/** Share of buildings that are pale civic (towers always, tall and wide ones more often), two-tone floors, and share of a district on its dominant wall and roof. */
const paleChance = { tower: 1, tall: 0.35, other: 0.15 } as const;
const twoToneChance = 0.17;
const districtWallShare = [0.68, 0.17] as const;
const districtRoofShare = 0.7;

const colours = {
  sky: 0xc4dde0,
  water: 0xa3d0d6,
  hover: 0xffb86b,
  roofs: [0x6c82ba, 0x6076b0, 0x7a8ec4],
  timber: 0xd99552,
  /** Dark timber of stilt frames (posts, beams, braces, soffits). */
  beam: 0x4a3224,
  /** Weathered deck planks (piers, v3 #36). */
  plank: 0xdcc08e,
  stone: 0x94adda,
  /** Stone palette tones 1 to 5 beside `stone` (tone 0): pale grey, deep slate, lilac grey, warm buff, ochre (R4 #47). */
  /** Mortar between wall stones. */
  mortar: 0x75737f,
  stones: [0xa9b9d0, 0x7e93c0, 0xb0b4c4, 0xc9bda2, 0xbc9f7a] as number[],
  iron: 0x3c3a48,
  rib: 0xe8b774,
  trim: 0xf6ecd9,
  glass: 0x8fc4de,
  door: 0x9a6035,
  garage: 0xc58a4c,
  shutter: 0x7d9a86,
  chimney: 0xb5573f,
  leaf: 0x86a864,
  awning: 0xd9694f,
  bay: 0xb4adb0,
  lamp: 0xffd98a,
  pool: 0xffa854,
  coats: [0xd9694f, 0x5d6b7a, 0xf0c27b, 0x7d9a86, 0xd98c7a, 0x6b5b73, 0xf6ecd9, 0xe9a57a],
  pants: [0x4a4358, 0x5d6b7a, 0x8a5a44, 0x6b5b73],
  skin: [0xf2c9a5, 0xdfaa84, 0xb98060, 0x8a5a44],
  cars: [0xd9694f, 0xf0c27b, 0x7d9a86, 0x5d6b7a, 0xf6ecd9, 0xa9c4a0, 0xd98c7a, 0x6b5b73],
  tail: 0xff6a58,
  road: 0x8a8a90,
  sidewalk: 0xe6dac6,
  curb: 0xd2c6b0,
  line: 0xf3dca0,
  sun: 0xfff0d6,
  skyLight: 0xfbe3c8,
  groundLight: 0xb9a58c,
  debugRoad: 0xd9694f,
  debugWalk: 0x3f7f8a,
  debugPark: 0xffb86b,
  danger: 0xc4543f,
  dangerGlow: 0xff4a36,
  ui: 0x6b5b73,
  uiBg: 0xfff7ea,
} as const;

/** Photo mode grades (docs/specs/r6-79.md): warm and gentle, never harsh. */
const grades: Palette['grades'] = {
  none: { tint: 0xffffff, shadow: 0x000000, sat: 1, contrast: 1, lift: 0, vignette: 0, mids: 1 },
  golden: { tint: 0xffebc8, shadow: 0x9a6a48, sat: 1.1, contrast: 1.03, lift: 0.06, vignette: 0.18, mids: 1 },
  soft: { tint: 0xfff0e4, shadow: 0xc9a9b8, sat: 0.9, contrast: 0.86, lift: 0.07, vignette: 0.14, mids: 1 },
  dusk: { tint: 0xffd8d0, shadow: 0x4f6aa8, sat: 1.18, contrast: 1.14, lift: 0.1, vignette: 0.24, mids: 1.45 },
};

/**
 * Sky and light keys (hero grade, docs/specs/art-direction.md 2.6): blue top over a warm horizon, warm key, cool lavender fill, golden hour
 * from 17 to 19, teal-violet dusk. `exp` is the tone mapping exposure.
 */
const NIGHT = { horizon: 0x34446c, top: 0x182244, sun: 0xbcc6e0, sunI: 1.25, hemiSky: 0x8c98b4, hemiGround: 0x565b68, hemiI: 1.25, water: 0x35507a, exp: 1.2 };
const DAY = { horizon: 0xf3e2c4, top: 0x5f9fe0, sun: 0xffe2bc, sunI: 2.5, hemiSky: 0xbcd2f0, hemiGround: 0xf6dcc0, hemiI: 1.6, water: 0x66bfd0, exp: 1.05 };
const skyKeys: SkyKey[] = [
  { h: 0, ...NIGHT },
  { h: 5, ...NIGHT },
  { h: 6.5, horizon: 0xf6c9a0, top: 0x7f9fd0, sun: 0xffb98a, sunI: 1.7, hemiSky: 0xc8c4e0, hemiGround: 0xf0c4a0, hemiI: 1.25, water: 0x7fb6c4, exp: 1.05 },
  { h: 8.5, ...DAY },
  { h: 14.5, ...DAY },
  { h: 17.2, horizon: 0xf8cf9c, top: 0x6f9ede, sun: 0xffb06e, sunI: 3.0, hemiSky: 0xb4ccf2, hemiGround: 0xf2b88c, hemiI: 1.6, water: 0x6ab0c6, exp: 1.05 },
  { h: 18.8, horizon: 0xf2a47e, top: 0x6f84c4, sun: 0xffb070, sunI: 2.4, hemiSky: 0xc8d0e4, hemiGround: 0xe8b488, hemiI: 1.5, water: 0x7a98b8, exp: 1.1 },
  { h: 19.8, horizon: 0xc89070, top: 0x4a5a9a, sun: 0xf0a468, sunI: 1.5, hemiSky: 0x98a4cc, hemiGround: 0x908070, hemiI: 1.3, water: 0x4f6690, exp: 1.15 },
  { h: 20.6, ...NIGHT },
  { h: 24, ...NIGHT },
];

/** Ground: saturated grass (icon: #7DBE4E to #5FA03C) and the faint grid line colour. The island edge is beach and seabed now (render/sea.ts), no soil rim. */
const ground = { grass: 0x7ac04a, warm: 0x92cc50, cool: 0x62ae40, gridLine: 0x5a9a36 };

/** Sea, sand and seabed colours (docs/design-guidelines.md "v3: sea and coast"): sea shallows (the buildable band), clear mid, deep limit, and the day water tone; the dry beach, wet sand at the water, and seabed. */
const sea = { shallow: 0x68ddd0, mid: 0x3fb4cf, deep: 0x1c5fae, day: 0x66bfd0 };

const rgb = (hex: number) => new Color(hex).toArray() as RGB;
const sand = 0xf1dcaa, wet = 0xcfb888;
/** Roof colours are lifted (slate blue also towards the periwinkle of the style target); the baked tile tone then varies around 1. */
const ROOF_LIFT = 1.16;

/** The colours the town bakes into its vertices (linear RGB): one per fixed slot, the family tones of walls, roofs and stone, and what the sand mix of a river bank and the meadow blends toward. */
const baked: Baked = {
  slots: {
    [SLOT.TRIM]: rgb(colours.trim), [SLOT.GLASS]: rgb(colours.glass), [SLOT.SHOPGLASS]: rgb(colours.glass), [SLOT.AWNING]: rgb(colours.awning), [SLOT.DOOR]: rgb(colours.door),
    [SLOT.SHUTTER]: rgb(colours.shutter), [SLOT.TIMBER]: rgb(colours.timber), [SLOT.IRON]: rgb(colours.iron), [SLOT.STEP]: rgb(colours.stone), [SLOT.STONE]: rgb(colours.stone), [SLOT.CHIMNEY]: rgb(colours.chimney), [SLOT.ROAD]: rgb(colours.road),
    [SLOT.GARAGE]: rgb(colours.garage), [SLOT.RIB]: rgb(colours.rib), [SLOT.SIDEWALK]: rgb(colours.sidewalk), [SLOT.CURB]: rgb(colours.curb), [SLOT.LINE]: rgb(colours.line), [SLOT.WATER]: rgb(colours.water), [SLOT.LEAF]: rgb(colours.leaf), [SLOT.RAIL]: rgb(colours.beam), [SLOT.BLOOM]: rgb(0xf08aa8), [SLOT.LAMP]: rgb(0xffcf80), [SLOT.DARK]: rgb(colours.beam), [SLOT.PLANK]: rgb(colours.plank), [SLOT.SAND]: rgb(sand),
    [SLOT.BANKMIX]: rgb(colours.stone), [SLOT.BANKWET]: rgb(colours.stone).map((x) => x * 0.62) as RGB,
    [SLOT.STONE1]: rgb(colours.stones[0]!), [SLOT.STONE2]: rgb(colours.stones[1]!), [SLOT.STONE3]: rgb(colours.stones[2]!), [SLOT.STONE4]: rgb(colours.stones[3]!), [SLOT.STONE5]: rgb(colours.stones[4]!), [SLOT.MORTAR]: rgb(colours.mortar),
  },
  mixTo: { [SLOT.MEADOW]: rgb(sand), [SLOT.BANKMIX]: rgb(sand), [SLOT.BANKWET]: rgb(wet) },
  stone: [colours.stone, ...colours.stones].map(rgb),
  wall: wallFamilies.map((f) => f.tones.map(rgb)),
  roof: roofColours.map((r, k) => rgb(r.rgb).map((x, i) => Math.min(1, x * ROOF_LIFT) * (k === 0 ? 0.8 : 1) + (k === 0 ? [0.68, 0.8, 0.99][i]! * 0.2 : 0)) as RGB),
};

export const palette: Palette = {
  ...colours,
  wallFamilies,
  roofColours,
  colourExclusions,
  roofWallLuma,
  paleChance,
  twoToneChance,
  districtWallShare,
  districtRoofShare,
  skyKeys,
  ground,
  sea,
  sand,
  wet,
  bed: 0xe9dcb2,
  baked,
  grades,
};
