import { defaultTheme } from './default';
import type { Theme } from './types';

export type { Theme } from './types';

/** The theme in use. It is fixed at boot: call `setTheme` before anything reads it (main.ts), never at runtime. */
let current: Theme = defaultTheme;
export const theme = (): Theme => current;
export const setTheme = (t: Theme): void => { current = t; };
