import { buildingTemplate, groundTemplate } from '../../modules/build';
import { pierTemplate } from '../../modules/pier';
import { stiltTemplate } from '../../modules/stilts';
import type { Theme } from '../types';
import { palette } from './palette';

/** Today's cottage-town content behind the theme interface. */
export const defaultTheme: Theme = {
  id: 'default',
  palette,
  kit: { building: buildingTemplate, ground: groundTemplate, pier: pierTemplate, stilt: stiltTemplate },
};
