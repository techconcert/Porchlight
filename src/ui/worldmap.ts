// The world map of the picker (R15 #218): the pictures and where each world is on them. Change a picture here and nowhere else. No DOM, so it is unit tested.
import type { WorldId } from '../theme/registry';

type Pt = readonly [number, number];
export interface Place {
  /** Centre of the name label, in picture pixels. */
  label: Pt;
  /** The land: a polygon (drawn as a soft closed curve) or an ellipse [cx, cy, rx, ry]. */
  area: readonly Pt[] | { ellipse: readonly [number, number, number, number] };
}

export interface Picture {
  /** The picture (public/) and its size. */
  src: string; w: number; h: number;
  /** A tiny blurred copy that shows while it loads. */
  tiny: string;
  /** The box [x0, y0, x1, y1] that stays in sight above the panel. */
  keep: readonly [number, number, number, number];
  places: Record<Exclude<WorldId, 'proof'>, Place>;
}

const LANDSCAPE: Picture = {
  src: 'art/map.webp', w: 1920, h: 1080, keep: [140, 90, 1780, 880],
  tiny: 'data:image/webp;base64,UklGRtAAAABXRUJQVlA4IMQAAABwBQCdASoYAA4APrVInkmnJCKhMAgA4BaJaACdMoMYLJnz9FkyleAML5ubYSduTIfd15oyAPjejsQumY37HT94FmDFmrH9wWMfyzG3KoxdBg6h7r0bICbb5l+oP585KD9/dTAQCDDFbbVKhRLyD5wV76aQrDYb3Sv2+5QZI/iJ7HNaT69H2VucQRm6SOAtPRmaOE3BHbZnA2TgX8uTLS5T54yaMJmr//eLx6zEHue4cSlDigZwDT1+dWvAOMym2gFyDAAA',
  places: {
    frostfjord: { label: [290, 430], area: [[0, 230], [200, 215], [420, 240], [620, 290], [600, 350], [480, 385], [300, 420], [60, 430], [0, 380]] },
    cloudrest: { label: [800, 290], area: [[645, 140], [720, 105], [900, 90], [1000, 100], [1190, 125], [1265, 200], [1240, 250], [1080, 250], [1060, 300], [980, 325], [900, 290], [880, 240], [730, 215], [650, 165]] },
    reddust: { label: [1533, 388], area: { ellipse: [1533, 236, 130, 130] } },
    lantern: { label: [330, 715], area: [[60, 560], [80, 440], [200, 420], [330, 400], [420, 450], [600, 460], [630, 560], [600, 690], [520, 700], [420, 670], [300, 730], [100, 700], [60, 620]] },
    hearthmoor: { label: [940, 525], area: [[660, 420], [740, 380], [900, 330], [1050, 350], [1200, 420], [1220, 520], [1180, 700], [1050, 740], [850, 740], [680, 690], [640, 560]] },
    oasis: { label: [1575, 690], area: [[1320, 470], [1420, 420], [1560, 415], [1700, 450], [1820, 480], [1830, 600], [1770, 640], [1650, 670], [1430, 670], [1340, 600]] },
    bay: { label: [235, 865], area: [[60, 800], [250, 770], [420, 780], [560, 810], [590, 880], [520, 870], [480, 830], [360, 860], [300, 920], [280, 1040], [100, 1050], [60, 960]] },
    kelp: { label: [960, 790], area: [[730, 880], [760, 800], [850, 760], [1050, 760], [1150, 830], [1200, 900], [1190, 1080], [680, 1080], [720, 960]] },
    wildwood: { label: [1580, 835], area: [[1180, 820], [1250, 700], [1450, 690], [1700, 700], [1880, 720], [1900, 980], [1750, 1050], [1300, 1040], [1220, 950]] },
  },
};

// (positions from the painter's designs/02p/places.json)
const PORTRAIT: Picture = {
  src: 'art/map-portrait.webp', w: 1080, h: 2160, keep: [60, 330, 1020, 1700],
  tiny: 'data:image/webp;base64,UklGRs4AAABXRUJQVlA4IMIAAACQBACdASoOABwAPrVInkmnJCKhMAgA4BaJbACdMoCGACFBnq/xdXUfn2MziZgAzh94c34cw5yDctLBzHaZQFY96ISAidfVOZfkln5jTq/f4kmpHoJhuvKlOoptXUyA8FRvwLnEYrkrnNt1oaODkBIAQlKJTJXy6y98wugfMAJ3nWntQXl15erDklO1Qeen7hpYDnizPVarBFi9l3vtbSxWwJuu1swX/JU0lJvh4DNMwzGw3Mvxmxx0mrdcXFXmsovAAA==',
  places: {
    frostfjord: { label: [230, 670], area: { ellipse: [250, 645, 240, 145] } },
    reddust: { label: [822, 570], area: { ellipse: [822, 437, 177, 177] } },
    cloudrest: { label: [762, 880], area: { ellipse: [780, 765, 275, 145] } },
    lantern: { label: [215, 1110], area: { ellipse: [245, 975, 225, 175] } },
    oasis: { label: [860, 1180], area: { ellipse: [820, 1055, 240, 135] } },
    hearthmoor: { label: [590, 1290], area: { ellipse: [570, 1185, 180, 135] } },
    bay: { label: [215, 1400], area: { ellipse: [250, 1337, 210, 137] } },
    wildwood: { label: [900, 1420], area: { ellipse: [865, 1350, 200, 130] } },
    kelp: { label: [540, 1630], area: { ellipse: [540, 1715, 540, 170] } },
  },
};

/** Add a picture here (a tablet's 1536 x 2048) and the closest shape picks it up. */
export const PICTURES: readonly Picture[] = [LANDSCAPE, PORTRAIT];

/** The picture whose shape is closest to a `vw` x `vh` window. */
export function pickPicture(vw: number, vh: number): Picture {
  const off = (p: Picture) => Math.abs(Math.log((p.w * vh) / (p.h * vw)));
  return PICTURES.reduce((a, b) => (off(b) < off(a) ? b : a));
}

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

export interface Fit { /** Screen pixels per picture pixel. */ s: number; /** Where the picture's corner sits on the screen. */ x: number; y: number }

/**
 * How a picture sits on a `vw` x `vh` screen whose bottom panel takes `panel` pixels: it covers the screen, scaled down only as far as needed to keep its `keep` box and every name label in
 * sight, above the panel and clear of the title (`head`, its right and bottom edge). `half` is each label's half width in GRID order.
 */
export function fitMap(p: Picture, vw: number, vh: number, panel: number, half: readonly number[], head: Pt): Fit {
  const free = vh - panel, [x0, y0, x1, y1] = p.keep, labels = GRID.map((id) => p.places[id].label);
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  for (let s = Math.max(vw / p.w, vh / p.h); ; s *= 0.99) {
    const left = Math.max(-x0 * s, ...labels.map(([x], i) => half[i]! + 4 - x * s));
    const right = Math.min(vw - x1 * s, ...labels.map(([x], i) => vw - 4 - half[i]! - x * s));
    const x = clamp((vw - p.w * s) / 2, left, right);
    const top = Math.max(-y0 * s, ...labels.map(([lx, y], i) => (x + lx * s - half[i]! < head[0] ? head[1] : 0) + 24 - y * s));
    const bottom = Math.min(free - y1 * s, ...labels.map(([, y]) => free - 24 - y * s));
    if ((left <= right && top <= bottom) || s < 0.05) return { s, x, y: clamp((vh - p.h * s) / 2, top, bottom) };
  }
}
