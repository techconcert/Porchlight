import { COLOUR_EXCLUSIONS, DISTRICT_ROOF_SHARE, DISTRICT_WALL_SHARE, GROUND, PALE_CHANCE, PALETTE, ROOF_COLOURS, ROOF_WALL_LUMA, SKY_KEYS, TWO_TONE_CHANCE, WALL_FAMILIES } from '../../config';
import type { Palette } from '../types';

export const palette: Palette = {
  ...PALETTE,
  wallFamilies: WALL_FAMILIES,
  roofColours: ROOF_COLOURS,
  colourExclusions: COLOUR_EXCLUSIONS,
  roofWallLuma: ROOF_WALL_LUMA,
  paleChance: PALE_CHANCE,
  twoToneChance: TWO_TONE_CHANCE,
  districtWallShare: DISTRICT_WALL_SHARE,
  districtRoofShare: DISTRICT_ROOF_SHARE,
  skyKeys: SKY_KEYS,
  ground: GROUND,
};
