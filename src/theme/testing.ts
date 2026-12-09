// Test helpers: the active theme's kit factories as plain functions (tests outside src/theme never import a world's folder).
import { theme } from './index';
import type { Kit } from './types';

export const buildingTemplate: Kit['building'] = (...a) => theme().kit.building(...a);
export const groundTemplate: Kit['ground'] = (...a) => theme().kit.ground(...a);
export const pierTemplate: Kit['pier'] = (...a) => theme().kit.pier(...a);
export const stiltTemplate: Kit['stilt'] = (...a) => theme().kit.stilt(...a);
