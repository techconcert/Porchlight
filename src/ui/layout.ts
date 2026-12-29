// Where the bars sit on each screen (R15 #232): the rules are in layout.css; this passes it the one size CSS cannot know.
import './layout.css';

/** `--above`: how far from the bottom the trays sit, clear of the toolbar however many rows it has. */
export function trackToolbar(): void {
  const tools = document.getElementById('tools')!;
  const set = () => document.documentElement.style.setProperty('--above', `${Math.round(innerHeight - tools.getBoundingClientRect().top + 8)}px`);
  new ResizeObserver(set).observe(tools);
  addEventListener('resize', set);
}

/** The bars and cards: a label or a note never lies over one of these. */
const PANELS = '#tools, #colours, #levels, #proptray, #topright, #clock, #morebtn, #follow, #idea';
const GAP = 8;

interface Label {
  el: HTMLElement;
  /** Is it meant to be on screen now? */
  up: () => boolean;
  /** Where it would go with nothing in the way (its top left corner). */
  home: () => [number, number];
  move: (x: number, y: number) => void;
}
/** The passing labels (the note, the name label), the first to arrive first. */
const labels: Label[] = [];

const rectOf = (e: Element): Box | null => {
  const s = getComputedStyle(e), r = e.getBoundingClientRect();
  return s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0 && r.height > 0 ? r : null;
};

/** Each label keeps clear of the panels and of the ones that came before it; the latest gives way, hidden while there is no room. */
function placeAll(): void {
  const taken = [...document.querySelectorAll(PANELS)].filter((e) => +getComputedStyle(e).opacity > 0.1).map(rectOf).filter((r) => r !== null) as Box[];
  for (const l of labels) {
    if (!l.up()) continue;
    l.el.style.visibility = '';
    const [x, y] = l.home(), r = l.el.getBoundingClientRect();
    if (!r.width) continue;
    const spot = nearestClear(x, y, r.width, r.height, taken, innerWidth, innerHeight);
    if (!spot) { l.el.style.visibility = 'hidden'; continue; }
    l.move(...spot);
    taken.push(l.el.getBoundingClientRect());
  }
}

let watching = false;
/** A card may open, grow or move while a label is up: the labels are placed again then, before the picture is drawn. */
function watch(): void {
  if (watching) return;
  watching = true;
  const again = () => { if (labels.some((l) => l.up())) placeAll(); };
  new MutationObserver((changes) => { if (changes.some((c) => !labels.some((l) => l.el.contains(c.target)))) again(); })
    .observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style', 'class', 'hidden'] });
  for (const type of ['resize', 'transitionend', 'animationend']) addEventListener(type, again);
}

/** Register a label once; call what it returns each time it is shown (`fresh`: it was not already there, so it is the latest). */
export function floating(label: Label): (fresh: boolean) => void {
  return (fresh) => {
    watch();
    const i = labels.indexOf(label);
    if (i < 0 || fresh) { if (i >= 0) labels.splice(i, 1); labels.push(label); }
    placeAll();
  };
}

export interface Box { left: number; top: number; right: number; bottom: number }
/** The spot for a w x h label nearest to (x, y) that is on screen and clear of every box, or null when there is none. */
export function nearestClear(x: number, y: number, w: number, h: number, boxes: Box[], vw: number, vh: number): [number, number] | null {
  const fitX = (v: number) => Math.max(GAP, Math.min(v, vw - w - GAP)), fitY = (v: number) => Math.max(GAP, Math.min(v, vh - h - GAP));
  const xs = [x, 0, vw, ...boxes.flatMap((b) => [b.right + GAP, b.left - w - GAP])].map(fitX), ys = [y, 0, vh, ...boxes.flatMap((b) => [b.bottom + GAP, b.top - h - GAP])].map(fitY);
  let best: [number, number] | null = null, least = Infinity;
  for (const u of xs) for (const v of ys) {
    const d = Math.hypot(u - x, v - y);
    if (d < least && boxes.every((b) => u + w <= b.left || u >= b.right || v + h <= b.top || v >= b.bottom)) { best = [u, v]; least = d; }
  }
  return best;
}
