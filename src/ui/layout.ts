// Where the bars sit on each screen (R15 #232): the rules are in layout.css; this passes it the one size CSS cannot know.
import './layout.css';

/** `--above`: how far from the bottom the trays sit, clear of the toolbar however many rows it has. */
export function trackToolbar(): void {
  const tools = document.getElementById('tools')!;
  const set = () => document.documentElement.style.setProperty('--above', `${Math.round(innerHeight - tools.getBoundingClientRect().top + 8)}px`);
  new ResizeObserver(set).observe(tools);
  addEventListener('resize', set);
}

/** What a label or a note must not lie over: the bars and cards, and each other. */
const PANELS = '#tools, #colours, #levels, #proptray, #clock, #morebtn, #follow, #idea, #note, #tagtip';
const GAP = 8;

/**
 * Where the label `self`, w x h, goes: at (x, y) if that is on screen and clear of every panel, else the free spot nearest to it
 * (between the side columns of a phone held sideways). With no free spot at all it stays on screen at (x, y).
 */
export function clearSpot(self: Element, x: number, y: number, w: number, h: number): [number, number] {
  const boxes = [...document.querySelectorAll<HTMLElement>(PANELS)].filter((e) => { if (e === self) return false; const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.1; })
    .map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0 && r.height > 0);
  return nearestClear(x, y, w, h, boxes, innerWidth, innerHeight);
}

export interface Box { left: number; top: number; right: number; bottom: number }
export function nearestClear(x: number, y: number, w: number, h: number, boxes: Box[], vw: number, vh: number): [number, number] {
  const fitX = (v: number) => Math.max(GAP, Math.min(v, vw - w - GAP)), fitY = (v: number) => Math.max(GAP, Math.min(v, vh - h - GAP));
  const xs = [x, ...boxes.flatMap((b) => [b.right + GAP, b.left - w - GAP])].map(fitX), ys = [y, ...boxes.flatMap((b) => [b.bottom + GAP, b.top - h - GAP])].map(fitY);
  let best: [number, number] = [fitX(x), fitY(y)], least = Infinity;
  for (const u of xs) for (const v of ys) {
    const d = Math.hypot(u - x, v - y);
    if (d < least && boxes.every((b) => u + w <= b.left || u >= b.right || v + h <= b.top || v >= b.bottom)) { best = [u, v]; least = d; }
  }
  return best;
}
