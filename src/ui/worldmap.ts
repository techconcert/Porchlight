// The world map of the picker (R15 #218): the picture and where each world is on it. Change the picture here and nowhere else. No DOM, so it is unit tested.
import type { WorldId } from '../theme/registry';

/** The picture (public/), its size, and a tiny blurred copy that shows while it loads. */
export const MAP = { src: 'art/map.webp', w: 1920, h: 1080, tiny: 'data:image/webp;base64,UklGRogCAABXRUJQVlA4WAoAAAAgAAAAFwAADQAASUNDUMgBAAAAAAHIAAAAAAQwAABtbnRyUkdCIFhZWiAH4AABAAEAAAAAAABhY3NwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAA9tYAAQAAAADTLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAlkZXNjAAAA8AAAACRyWFlaAAABFAAAABRnWFlaAAABKAAAABRiWFlaAAABPAAAABR3dHB0AAABUAAAABRyVFJDAAABZAAAAChnVFJDAAABZAAAAChiVFJDAAABZAAAAChjcHJ0AAABjAAAADxtbHVjAAAAAAAAAAEAAAAMZW5VUwAAAAgAAAAcAHMAUgBHAEJYWVogAAAAAAAAb6IAADj1AAADkFhZWiAAAAAAAABimQAAt4UAABjaWFlaIAAAAAAAACSgAAAPhAAAts9YWVogAAAAAAAA9tYAAQAAAADTLXBhcmEAAAAAAAQAAAACZmYAAPKnAAANWQAAE9AAAApbAAAAAAAAAABtbHVjAAAAAAAAAAEAAAAMZW5VUwAAACAAAAAcAEcAbwBvAGcAbABlACAASQBuAGMALgAgADIAMAAxADZWUDggmgAAALAEAJ0BKhgADgA+0VSjS6gkoyGwCAEAGglmAJ0yhHgt//ZNgDYt2iUTTlNBMAAA/gR3IE9SueGZB4yPBxJXgpyGYMvwS8vAlCzfmjglmFK3zhJvWphJndyfVkAZn/Z1rBXvuHOUpkQJU8ePLL/m6W2IIzt1tACaUI807sd5lH8BPgJXn+mKGDMi+05jTnqWeCi2peNfMq0tAAA=' };

type Pt = readonly [number, number];
export interface Place {
  /** Centre of the name label, in picture pixels. */
  label: Pt;
  /** The land: a polygon (drawn as a soft closed curve) or an ellipse [cx, cy, rx, ry]. */
  area: readonly Pt[] | { ellipse: readonly [number, number, number, number] };
}

export const PLACES: Record<Exclude<WorldId, 'proof'>, Place> = {
  frostfjord: { label: [388, 512], area: [[0, 385], [70, 362], [210, 342], [390, 362], [462, 440], [488, 520], [440, 570], [300, 592], [120, 590], [0, 570]] },
  cloudrest: { label: [965, 372], area: [[625, 195], [730, 165], [850, 100], [1080, 98], [1105, 205], [1240, 250], [1300, 285], [1270, 355], [1180, 385], [1040, 390], [890, 335], [760, 335], [680, 280]] },
  reddust: { label: [1665, 458], area: { ellipse: [1705, 268, 172, 172] } },
  lantern: { label: [640, 716], area: [[405, 640], [470, 545], [590, 470], [690, 395], [760, 395], [860, 465], [935, 530], [920, 640], [860, 690], [760, 735], [600, 730], [470, 705]] },
  hearthmoor: { label: [1110, 773], area: [[945, 580], [1040, 525], [1130, 505], [1145, 455], [1240, 455], [1265, 535], [1340, 560], [1395, 625], [1395, 735], [1260, 775], [1090, 760], [965, 715]] },
  oasis: { label: [1645, 668], area: [[1310, 555], [1430, 462], [1560, 435], [1730, 442], [1860, 425], [1920, 440], [1920, 665], [1780, 690], [1580, 702], [1420, 660]] },
  bay: { label: [268, 822], area: [[0, 650], [25, 545], [85, 545], [112, 640], [190, 612], [310, 620], [400, 665], [485, 720], [500, 845], [260, 862], [0, 852]] },
  kelp: { label: [610, 850], area: [[295, 900], [450, 875], [660, 885], [720, 825], [830, 805], [950, 840], [1070, 820], [1250, 850], [1295, 930], [1285, 1080], [285, 1080]] },
  wildwood: { label: [1668, 800], area: [[1350, 815], [1450, 735], [1580, 705], [1750, 690], [1920, 700], [1920, 1080], [1380, 1080], [1300, 905]] },
};

/** The worlds as they lie on the map, three rows of three: arrow keys move across and down this. */
export const GRID = ['frostfjord', 'cloudrest', 'reddust', 'lantern', 'hearthmoor', 'oasis', 'bay', 'kelp', 'wildwood'] as const;

/** The world an arrow (or Home, End) goes to from number `i` of GRID, or `i` itself at an edge. */
export function step(i: number, key: string): number {
  const to = key === 'ArrowLeft' ? i - 1 : key === 'ArrowRight' ? i + 1 : key === 'ArrowUp' ? i - 3 : key === 'ArrowDown' ? i + 3 : key === 'Home' ? 0 : key === 'End' ? GRID.length - 1 : i;
  return to >= 0 && to < GRID.length ? to : i;
}

/** The SVG path of a land. */
export function areaPath(a: Place['area']): string {
  if ('ellipse' in a) { const [x, y, rx, ry] = a.ellipse; return `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`; }
  const n = a.length, at = (i: number) => a[(i + n) % n]!, r = Math.round;
  return `M${a[0]![0]} ${a[0]![1]}` + a.map((p, i) => { const b = at(i - 1), c = at(i + 1), d = at(i + 2); return `C${r(p[0] + (c[0] - b[0]) / 6)} ${r(p[1] + (c[1] - b[1]) / 6)} ${r(c[0] - (d[0] - p[0]) / 6)} ${r(c[1] - (d[1] - p[1]) / 6)} ${c[0]} ${c[1]}`; }).join('') + 'Z';
}

/** The middle of a land (where the zoom goes). */
export function centre(a: Place['area']): Pt {
  if ('ellipse' in a) return [a.ellipse[0], a.ellipse[1]];
  const xs = a.map((p) => p[0]), ys = a.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}

export interface Fit { /** Screen pixels per picture pixel. */ s: number; /** Where the picture's corner sits in the view. */ x: number; y: number; /** Height of the view of the map. */ h: number; /** Held upright: the map swipes sideways. */ swipe: boolean }

/**
 * How the picture sits on a `vw` x `vh` screen whose bottom panel takes `panel` pixels. Held upright it fills the height above the panel and swipes sideways. Otherwise it covers the screen, scaled
 * down only as far as needed to keep every land in sight above the panel (picture x 140..1780, y 90..912).
 */
export function fitMap(vw: number, vh: number, panel: number): Fit {
  if (vh > vw) { const h = vh - panel, s = Math.max(h / MAP.h, vw / MAP.w); return { s, x: 0, y: 0, h, swipe: true }; }
  const free = vh - panel, s = Math.min(Math.max(vw / MAP.w, vh / MAP.h), vw / 1700, free / 822);
  return { s, x: (vw - MAP.w * s) / 2, y: Math.max(-90 * s, Math.min((vh - MAP.h * s) / 2, free - 912 * s)), h: vh, swipe: false };
}
