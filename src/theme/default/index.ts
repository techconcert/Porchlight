import { buildingTemplate, groundTemplate } from '../../modules/build';
import { pierTemplate } from '../../modules/pier';
import { stiltTemplate } from '../../modules/stilts';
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
import { COATS, TREE_SIZES, barrel, bench, car, crate, fence, flowers, fountain, lamp, pathRound, pathStrip, person, pond, tree, vegBed } from './props';

/** Today's cottage-town content behind the theme interface. */
export const defaultTheme: Theme = {
  id: 'default',
  palette,
  props: { treeSizes: TREE_SIZES, coats: COATS, tree, person, car, lamp, fence, barrel, crate, vegBed, flowers, bench, pathStrip, pathRound, pond, fountain, decor },
  trades: tradeKit,
  ambience,
  finds,
  ferry,
  events,
  text,
  keeps,
  kit: { building: buildingTemplate, ground: groundTemplate, pier: pierTemplate, stilt: stiltTemplate },
};
