// Small helpers shared across the game.

/** Smoothstep of x from a to b. */
export const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** A 0xrrggbb number as a CSS colour. */
export const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');

/** A 24 px line icon around the path data `d`. */
export const svg = (d: string) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
