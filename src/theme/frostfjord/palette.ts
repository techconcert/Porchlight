// Frostfjord palette and light (R10 #159): barn red, ochre and timber white walls under dark turf and charcoal roofs, a snowy ground, a cold steel sea, a short pale-gold day, a long blue twilight, a deep blue night.
// Colours are hand-picked, not hue-turned from the Bay. The snow itself is the engine's winter shader: the ground's base is a muted grey-green that shows through as faint patches where the snow is thin.
import { SLOT } from '../../modules/kit';
import { col, type RGB } from '../geo';
import type { Palette, RoofColour, SkyKey, WallFamily } from '../types';
import { bayTheme } from '../bay';

/** The named colours of the world (docs/specs/r9-requirements.md R9-FF-01). */
export const NAMED = { barn: 0xa63a2e, ochre: 0xd29a3a, timber: 0xefeae0, snow: 0xf4f7fa, ice: 0xbfd9e6, fir: 0x2e5240, aurora: 0x6ee7b7 } as const;

const bp = bayTheme.palette;

// (the engine's islet cottages index wall families 0 to 5 and roofs 0 to 4, so a world keeps at least six and five)
const wallFamilies: readonly WallFamily[] = [
  { name: 'Falu red', tones: [0xa63a2e, 0x9a3328, 0xb44636], weight: 42 },
  { name: 'Oxide red', tones: [0x8f3a2c, 0x84322a, 0x9c4634], weight: 10 },
  { name: 'Ochre', tones: [0xd29a3a, 0xc78d2f, 0xdca84c], weight: 24 },
  { name: 'Timber white', tones: [0xefeae0, 0xe4ded2, 0xf6f2ea], weight: 7, pale: true },
  { name: 'Fjord grey', tones: [0x7d8fa0, 0x71849a, 0x8d9fb0], weight: 4, cool: true },
  { name: 'Pale ochre', tones: [0xe6bf72, 0xdcb263, 0xefcc88], weight: 4 },
];
const roofColours: readonly RoofColour[] = [
  { name: 'Dark turf', rgb: 0x3d4932, weight: 34 },
  { name: 'Peat brown', rgb: 0x4a3d31, weight: 16 },
  { name: 'Charcoal', rgb: 0x363b42, weight: 38 },
  { name: 'Tar', rgb: 0x2f3338, weight: 8 },
  { name: 'Moss turf', rgb: 0x44502f, weight: 8 },
];

// ---- named colour table
const colours = {
  sky: 0xb7cde0, water: 0x5f86a6, hover: 0xffd98a,
  roofs: roofColours.map((r) => r.rgb), timber: 0xe9e0cc, beam: 0x4a3224, plank: 0xc6c3b8,
  stone: 0x8a949c, mortar: 0x6b7078, stones: [0x9aa3aa, 0x707b86, 0xa6a3a0, 0xb4aa98, 0x8c7f70],
  iron: 0x3a3d45, rib: 0xe7dcc4, trim: 0xf2ede2, glass: 0x9fc3da, door: 0x35607a, garage: 0x7b5238, shutter: 0x2e5240, chimney: 0x4a4d55, leaf: 0x2e5240, awning: 0xd29a3a, bay: 0xb4adb0, lamp: 0xffd98a, pool: 0xffa854,
  // knit reds, navy, cream and mustard
  coats: [0xb8403a, 0x2d4272, 0xece0c8, 0xd9a33f, 0x9b3042, 0x3a5f7a, 0xc9573a, 0x5d7a62],
  pants: [0x2d3340, 0x4a3f3a, 0x38444f, 0x5a4a3e],
  cars: [0xa63a2e, 0xd29a3a, 0xefeae0, 0x2e5240, 0x35607a, 0x7a5238, 0xc9573a, 0x5d6b7a],
  // packed snow lanes with darker ruts (the lane line), a cleared and trodden walk with a stone kerb: clearly raised and darker than the lane
  road: 0xdde6ee, sidewalk: 0xb9b2a4, curb: 0x8e8a82, line: 0xb4c2d0,
  sun: 0xffeccc, skyLight: 0xdbe6f5, groundLight: 0xc8d4e0,
} as const;

/** Photo grades: cold and clean, the gold one keeps the low sun. */
const grades: Palette['grades'] = {
  none: bp.grades.none,
  golden: { tint: 0xffecc8, shadow: 0x4f5f8a, sat: 1.08, contrast: 1.05, lift: 0.06, vignette: 0.18, mids: 1 },
  soft: { tint: 0xf2f6ff, shadow: 0xa9b8d0, sat: 0.86, contrast: 0.86, lift: 0.08, vignette: 0.14, mids: 1 },
  dusk: { tint: 0xe4ecff, shadow: 0x2f4a8a, sat: 1.2, contrast: 1.14, lift: 0.1, vignette: 0.26, mids: 1.4 },
};

// ---- sky: night to 5.5, a long blue twilight from 6.5, a pale-gold day from about 9.5 to 13.5, low gold sun, a blue twilight again until 20, night
const NIGHT = { horizon: 0x1f2f55, top: 0x0c1633, sun: 0xb4c4e8, sunI: 1.25, hemiSky: 0x7d8fb8, hemiGround: 0x4a5568, hemiI: 1.25, water: 0x203858, exp: 1.2 };
const TWI = { horizon: 0x6f8fc0, top: 0x2c4a86, sun: 0x9db4e6, sunI: 1.35, hemiSky: 0x8aa4d4, hemiGround: 0x8d9ab4, hemiI: 1.35, water: 0x3d6a98, exp: 1.12 };
const DAY = { horizon: 0xf7e4b8, top: 0x8fb4dc, sun: 0xfff0d6, sunI: 2.1, hemiSky: 0xc4d8f0, hemiGround: 0xe8e4e0, hemiI: 1.7, water: 0x5f8fb0, exp: 1.05 };
const skyKeys: SkyKey[] = [
  { h: 0, ...NIGHT }, { h: 5.5, ...NIGHT },
  { h: 7, ...TWI },
  { h: 8.6, horizon: 0xf2c890, top: 0x6f94cc, sun: 0xffc48a, sunI: 1.6, hemiSky: 0xb4c6e4, hemiGround: 0xd8d0d0, hemiI: 1.5, water: 0x5a86aa, exp: 1.06 },
  { h: 10.2, ...DAY }, { h: 13.2, ...DAY },
  { h: 14.8, horizon: 0xf4c98e, top: 0x7fa0d0, sun: 0xffb878, sunI: 1.9, hemiSky: 0xb8c8e6, hemiGround: 0xdcc8c0, hemiI: 1.55, water: 0x5a84a8, exp: 1.06 },
  { h: 16.2, horizon: 0xc99aa0, top: 0x4a64a4, sun: 0xf0a484, sunI: 1.5, hemiSky: 0x98a8d4, hemiGround: 0x9a90a0, hemiI: 1.4, water: 0x45709c, exp: 1.1 },
  { h: 17.6, ...TWI }, { h: 20, ...TWI, horizon: 0x3a5088, top: 0x182a5c, sunI: 1.28, water: 0x2c4c78 },
  { h: 21.2, ...NIGHT }, { h: 24, ...NIGHT },
];

/** Ground: a pale grey-green under the snow (the winter shader lays the white over it, thin where the drifts are). */
const ground = { grass: 0x9ab494, warm: 0xa8bb9a, cool: 0x8aa890, gridLine: 0x7e9a86 };
/** A cold steel sea. */
const sea = { shallow: 0x86a9bd, mid: 0x4a6f8c, deep: 0x27486a, day: 0x5f86a6 };
/** A pale shingle beach with frost. */
const sand = 0xd4d8d6, wet = 0x9aa4a8, bed = 0xb8c0c4;

const rgb = (hex: number): RGB => col(hex);
const slots = (): Record<number, RGB> => ({
  ...bp.baked.slots,
  [SLOT.TRIM]: rgb(colours.trim), [SLOT.GLASS]: rgb(colours.glass), [SLOT.SHOPGLASS]: rgb(colours.glass), [SLOT.AWNING]: rgb(colours.awning), [SLOT.DOOR]: rgb(colours.door),
  [SLOT.SHUTTER]: rgb(colours.shutter), [SLOT.TIMBER]: rgb(colours.timber), [SLOT.IRON]: rgb(colours.iron), [SLOT.STEP]: rgb(colours.stone), [SLOT.STONE]: rgb(colours.stone), [SLOT.CHIMNEY]: rgb(colours.chimney), [SLOT.ROAD]: rgb(colours.road),
  [SLOT.GARAGE]: rgb(colours.garage), [SLOT.RIB]: rgb(colours.rib), [SLOT.SIDEWALK]: rgb(colours.sidewalk), [SLOT.CURB]: rgb(colours.curb), [SLOT.LINE]: rgb(colours.line), [SLOT.WATER]: rgb(colours.water), [SLOT.LEAF]: rgb(colours.leaf),
  [SLOT.RAIL]: rgb(colours.beam), [SLOT.DARK]: rgb(colours.beam), [SLOT.PLANK]: rgb(colours.plank), [SLOT.SAND]: rgb(sand),
  [SLOT.SNOWCAP]: rgb(0xf2f7ff), [SLOT.BANKMIX]: rgb(colours.stone), [SLOT.BANKWET]: rgb(colours.stone).map((x) => x * 0.62) as RGB,
  [SLOT.STONE1]: rgb(colours.stones[0]!), [SLOT.STONE2]: rgb(colours.stones[1]!), [SLOT.STONE3]: rgb(colours.stones[2]!), [SLOT.STONE4]: rgb(colours.stones[3]!), [SLOT.STONE5]: rgb(colours.stones[4]!), [SLOT.MORTAR]: rgb(colours.mortar),
});

export const palette: Palette = {
  ...bp,
  ...colours,
  roofs: [...colours.roofs], stones: [...colours.stones], coats: [...colours.coats], pants: [...colours.pants], cars: [...colours.cars],
  wallFamilies, roofColours,
  // the dark roofs sit close in luma to the dark red walls: a lower bar than the Bay's 0.1
  colourExclusions: [], roofWallLuma: 0.03,
  paleChance: { tower: 0, tall: 0.1, other: 0.05 },
  districtWallShare: [0.62, 0.22],
  skyKeys, ground, sea, sand, wet, bed, grades,
  baked: {
    slots: slots(),
    mixTo: { [SLOT.MEADOW]: rgb(sand), [SLOT.BANKMIX]: rgb(sand), [SLOT.BANKWET]: rgb(wet) },
    stone: [colours.stone, ...colours.stones].map(rgb),
    wall: wallFamilies.map((f) => f.tones.map(rgb)),
    roof: roofColours.map((r) => rgb(r.rgb).map((x) => Math.min(1, x * 1.1)) as RGB),
  },
};
