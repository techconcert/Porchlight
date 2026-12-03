import { Color } from 'three';
import type { Grade } from '../theme/types';

/** Linear colour of a hex tint, as three numbers. */
const lin = (hex: number): [number, number, number] => { const c = new Color(hex); return [c.r, c.g, c.b]; };

/** Shader uniforms of a grade (tints are converted to the working linear space; the pass grades in display space, see render/photopass.ts). */
export function gradeParams(g: Grade) {
  return { tint: lin(g.tint), shadow: lin(g.shadow), sat: g.sat, contrast: g.contrast, lift: g.lift, vignette: g.vignette, mids: g.mids };
}

/** Deterministic island name from the map seed: one first word and one last word of the theme. */
export function islandName(seed: number, names: { first: readonly string[]; last: readonly string[] }): string {
  const h = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) >>> 0, h2 = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return `${names.first[h % names.first.length]} ${names.last[(h2 >>> 4) % names.last.length]}`;
}

export interface Rect { x: number; y: number; w: number; h: number }
export interface Line { text: string; x: number; y: number; size: number }
/** The postcard: output size, the photo's place in it, corner radii, and the text lines (centred at x, `y` is the baseline). */
export interface Postcard { width: number; height: number; photo: Rect; outerR: number; innerR: number; caption: Line | null; island: Line }

/** Longest prefix of `text` (plus an ellipsis) that fits `max` at `size`. */
export function fitText(text: string, size: number, max: number, measure: (t: string, size: number) => number): string {
  if (measure(text, size) <= max) return text;
  let lo = 0, hi = text.length;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (measure(text.slice(0, mid).trimEnd() + '…', size) <= max) lo = mid; else hi = mid - 1; }
  return text.slice(0, lo).trimEnd() + '…';
}

/**
 * Layout of a postcard around a photo of w x h: a cream border of b = 4.5% of the short side at the top and sides, a deeper strip below holding the
 * caption (when there is one) over the small island name, both centred. The caption shrinks to 70% of its size before it is cut with an ellipsis.
 * `measure(text, size)` is the text width in px.
 */
export function postcardLayout(w: number, h: number, caption: string, island: string, measure: (t: string, size: number) => number): Postcard {
  const b = Math.round(Math.min(w, h) * 0.045), strip = Math.round(b * 2.9);
  const width = w + 2 * b, height = h + b + strip, cx = width / 2, maxW = width - 4 * b;
  const text = caption.replace(/\s+/g, ' ').trim();
  const islandSize = Math.round(strip * (text ? 0.17 : 0.26));
  const island1: Line = { text: fitText(island, islandSize, maxW, measure), x: cx, y: 0, size: islandSize };
  let cap: Line | null = null;
  if (text) {
    let size = Math.round(strip * 0.31);
    while (measure(text, size) > maxW && size > strip * 0.31 * 0.7) size--;
    cap = { text: fitText(text, size, maxW, measure), x: cx, y: h + b + Math.round(strip * 0.42), size };
    island1.y = h + b + Math.round(strip * 0.78);
  } else island1.y = h + b + Math.round(strip * 0.58);
  return { width, height, photo: { x: b, y: b, w, h }, outerR: Math.round(b * 1.2), innerR: Math.round(b * 0.45), caption: cap, island: island1 };
}
