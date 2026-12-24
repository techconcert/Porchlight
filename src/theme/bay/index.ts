import { buildingTemplate, groundTemplate } from './kit/build';
import { pierTemplate } from './kit/pier';
import { stiltTemplate } from './kit/stilts';
import type { Theme } from '../types';
import { palette } from './palette';
import { text } from './text';
import { decor } from './decor';
import { tradeKit } from './trades';
import { ambience } from './ambience';
import { finds } from './finds';
import { ferry } from './ferry';
import { events } from './events';
import { keeps } from './keeps';
import { rules } from './rules';
import { sites } from './sites';
import { bayStories } from './stories';
import { mobility, openSea, residents, sky, surround } from './parts';
import { tools } from './tools';
import { sound } from './sound';
import { COATS, TREE_SIZES, YARDS, barrel, bench, crate, fence, flowers, fountain, lamp, pathRound, pathStrip, pond, tree, vegBed } from './props';

/** Today's cottage-town content behind the theme interface. */
export const bayTheme: Theme = {
  id: 'bay',
  surfaces: { roof: ['scallop', 'slate', 'shake', 'thatch'], wall: 'plaster', stone: 'rubble', plank: 'planks', walk: 'paving', road: 'none', ground: 'grass' },
  palette,
  build: rules,
  sky,
  surround,
  openSea,
  mobility,
  residents, sites,
  sound,
  tools,
  props: { treeSizes: TREE_SIZES, treeVariants: 3, yard: YARDS, coats: COATS, tree, lamp, fence, barrel, crate, vegBed, flowers, bench, pathStrip, pathRound, pond, fountain, decor },
  trades: tradeKit,
  ambience,
  finds,
  ferry,
  events,
  text,
  keeps,
  kit: { building: buildingTemplate, ground: groundTemplate, pier: pierTemplate, stilt: stiltTemplate },
  stories: bayStories,
};
