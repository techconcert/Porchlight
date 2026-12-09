import type { Theme } from './types';

export type { Theme } from './types';

/** The theme in use. It is fixed at boot: `bootWorld` (boot.ts) loads it and calls `setTheme` before anything reads it, never at runtime. */
let current: Theme | undefined;
export const theme = (): Theme => {
  if (!current) throw new Error('theme() read before setTheme: boot the world first (src/theme/boot.ts)');
  return current;
};
export const setTheme = (t: Theme): void => { current = t; };

/** Something derived from the theme (colour objects, lookup tables), built on first use and again if the theme changes: module-level code must not read the theme at import time. */
export function themed<T>(make: (t: Theme) => T): () => T {
  let built: Theme | undefined, value!: T;
  return () => { const t = theme(); if (t !== built) { built = t; value = make(t); } return value; };
}
