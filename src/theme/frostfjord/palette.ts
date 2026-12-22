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
// Viking Age: natural wood and turf, no paint (falu red is 1700s). Colour is only in carvings, door frames and textiles.
const wallFamilies: readonly WallFamily[] = [
  { name: 'Tarred timber', tones: [0x4d3b2c, 0x45352a, 0x56432f], weight: 34 },
  { name: 'Silver-grey timber', tones: [0x8e8b81, 0x807e75, 0x9c988c], weight: 26 },
  { name: 'Dark oak', tones: [0x5f4a38, 0x543f30, 0x6a5440], weight: 18 },
  { name: 'Weathered brown', tones: [0x72604b, 0x66543f, 0x7e6b54], weight: 14 },
  { name: 'Peat and clay', tones: [0x6c5a44, 0x5e4e3a, 0x7a6850], weight: 5 },
  { name: 'Driftwood', tones: [0xa89d86, 0x9a8f79, 0xb5aa92], weight: 3 },
];
const roofColours: readonly RoofColour[] = [
  { name: 'Green turf', rgb: 0x4d6a36, weight: 30 },
  { name: 'Dark turf', rgb: 0x3d5130, weight: 16 },
  { name: 'Silver shingle', rgb: 0x7a776d, weight: 22 },
  { name: 'Tarred shingle', rgb: 0x5c4e44, weight: 14 },
  { name: 'Golden thatch', rgb: 0xc9a65e, weight: 18 },
];

// ---- named colour table
const colours = {
  sky: 0xb7cde0, water: 0x5f86a6, hover: 0xffd98a,
  roofs: roofColours.map((r) => r.rgb), timber: 0x3b2e24, beam: 0x3b2e24, plank: 0x8a7a66,
  stone: 0x8c8678, mortar: 0x4a463e, stones: [0x9a9486, 0x7a766c, 0xa39d8e, 0xb0a690, 0x8c8070],
  iron: 0x34333a, rib: 0x5a4632, trim: 0x3b2e24, glass: 0x2a2420, door: 0x4a3626, garage: 0x5a4532, shutter: 0x2e231c, chimney: 0x3a3a40, leaf: 0x2e5240, awning: 0x9c3f2b, bay: 0xb4adb0, lamp: 0xffb060, pool: 0xff9a40,
  // wool in natural dyes: undyed cream and grey, madder red, woad blue, weld yellow, lichen green, brown
  coats: [0xa5442f, 0x3e5a86, 0xd9ccb0, 0xc9a23c, 0x7d6a55, 0x5f7448, 0x8a8f94, 0x4a4036],
  pants: [0x2d3340, 0x4a3f3a, 0x38444f, 0x5a4a3e],
  cars: [0xa63a2e, 0xd29a3a, 0xefeae0, 0x2e5240, 0x35607a, 0x7a5238, 0xc9573a, 0x5d6b7a],
  // trodden snow and earth lanes with darker ruts (the lane line), a raised plank boardwalk with a dark log edge
  road: 0xd6d4cb, sidewalk: 0x8b6b49, curb: 0xdde2e1, line: 0xa39d90,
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
const NIGHT = { horizon: 0x1f2f55, top: 0x0c1633, sun: 0xb4c4e8, sunI: 1.25, hemiSky: 0x7d8fb8, hemiGround: 0x4a5568, hemiI: 1.25, water: 0x203858, exp: 1.02 };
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
  colourExclusions: [], roofWallLuma: 0.0,
  paleChance: { tower: 0, tall: 0, other: 0 },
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
