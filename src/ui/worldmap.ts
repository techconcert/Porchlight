// The world map of the picker (R15 #218): the pictures and where each world is on them. Change a picture here and nowhere else. No DOM, so it is unit tested.
import type { WorldId } from '../theme/registry';

type Pt = readonly [number, number];
export interface Place {
  /** Centre of the name label, in core pixels. */
  label: Pt;
  /** The land: a polygon round it, drawn as a soft closed curve. */
  area: readonly Pt[];
}

export interface Picture {
  /** The picture (public/, made by scripts/worldmap/export.mjs). */
  src: string;
  /** Its core, which holds all the worlds; every position is in core pixels. */
  w: number; h: number;
  /** The whole painting, bleed included, and where the core starts in it. The bleed only fills the window. */
  full: Pt; off: Pt;
  /** The box [x0, y0, x1, y1] of the core that stays in sight above the panel; y0 is above the highest land. */
  keep: readonly [number, number, number, number];
  places: Record<Exclude<WorldId, 'proof'>, Place>;
}

// (both traced on the final paintings of scripts/worldmap/; names keep off houses and landmarks)
const LANDSCAPE: Picture = {
  src: 'art/map.webp', w: 1920, h: 1080, full: [2340, 1440], off: [210, 180], keep: [120, 60, 1800, 880],
  places: {
    frostfjord: { label: [370, 336], area: [[0, 240], [50, 215], [180, 240], [320, 235], [370, 225], [400, 260], [490, 285], [530, 320], [585, 340], [545, 390], [460, 385], [400, 405], [260, 410], [130, 420], [70, 400], [25, 385], [0, 330]] },
    cloudrest: { label: [1040, 300], area: [[645, 135], [700, 122], [790, 110], [860, 135], [900, 102], [960, 96], [1000, 120], [990, 150], [1040, 160], [1095, 120], [1125, 92], [1185, 165], [1140, 215], [1100, 245], [1060, 240], [1050, 282], [990, 315], [945, 318], [895, 265], [800, 278], [760, 220], [715, 185], [650, 160]] },
    reddust: { label: [1534, 350], area: [[1410, 215], [1420, 150], [1430, 108], [1470, 95], [1505, 66], [1565, 66], [1600, 90], [1643, 108], [1648, 135], [1655, 170], [1652, 245], [1630, 285], [1590, 318], [1535, 328], [1478, 318], [1438, 288], [1415, 250]] },
    lantern: { label: [250, 730], area: [[75, 520], [110, 455], [215, 450], [290, 440], [340, 440], [360, 490], [410, 510], [420, 560], [480, 550], [560, 540], [610, 575], [595, 640], [560, 665], [480, 660], [400, 640], [330, 650], [240, 690], [110, 690], [85, 640], [55, 590]] },
    hearthmoor: { label: [935, 575], area: [[640, 450], [690, 405], [790, 400], [900, 385], [990, 385], [1100, 420], [1200, 430], [1215, 500], [1180, 560], [1140, 590], [1210, 635], [1195, 690], [1120, 700], [1040, 730], [930, 735], [800, 735], [680, 695], [665, 640], [720, 600], [700, 540], [640, 510]] },
    oasis: { label: [1540, 686], area: [[1315, 480], [1350, 445], [1460, 450], [1540, 430], [1620, 440], [1710, 430], [1760, 440], [1830, 490], [1845, 570], [1790, 600], [1780, 645], [1650, 665], [1500, 665], [1380, 650], [1330, 600], [1310, 540]] },
    bay: { label: [417, 880], area: [[60, 830], [110, 805], [240, 790], [330, 785], [420, 775], [430, 815], [500, 805], [545, 835], [590, 870], [595, 950], [555, 975], [540, 1050], [300, 1055], [290, 1040], [100, 1030], [65, 980], [55, 900]] },
    kelp: { label: [968, 772], area: [[662, 792], [705, 760], [790, 738], [900, 740], [1000, 734], [1120, 740], [1200, 760], [1262, 790], [1232, 860], [1225, 940], [1222, 1080], [660, 1080], [648, 960], [650, 860]] },
    wildwood: { label: [1500, 846], area: [[1260, 780], [1275, 720], [1380, 710], [1420, 690], [1620, 700], [1650, 750], [1690, 725], [1800, 715], [1860, 760], [1880, 880], [1900, 980], [1840, 1050], [1700, 1055], [1500, 1035], [1300, 1045], [1235, 990], [1228, 880]] },
  },
};

const PORTRAIT: Picture = {
  src: 'art/map-portrait.webp', w: 1080, h: 2160, full: [1620, 2160], off: [270, 0], keep: [40, 190, 1040, 1790],
  places: {
    frostfjord: { label: [230, 822], area: [[0, 540], [70, 545], [140, 560], [210, 540], [285, 525], [340, 575], [420, 540], [490, 610], [500, 660], [470, 710], [450, 750], [420, 790], [330, 780], [200, 790], [60, 785], [20, 720], [0, 660]] },
    cloudrest: { label: [797, 798], area: [[515, 672], [540, 590], [605, 565], [660, 585], [700, 645], [800, 640], [890, 605], [945, 545], [1035, 550], [1025, 610], [1050, 660], [1055, 720], [995, 755], [945, 810], [910, 820], [860, 760], [790, 745], [720, 760], [660, 800], [625, 805], [590, 745], [520, 720]] },
    reddust: { label: [822, 515], area: [[668, 400], [680, 320], [715, 265], [750, 228], [825, 210], [895, 235], [950, 265], [975, 285], [965, 310], [985, 390], [965, 475], [905, 535], [825, 550], [740, 545], [680, 490]] },
    lantern: { label: [200, 1150], area: [[55, 900], [110, 860], [200, 850], [270, 840], [340, 860], [360, 930], [480, 940], [495, 990], [410, 1040], [440, 1120], [400, 1165], [300, 1165], [220, 1140], [140, 1115], [45, 1120], [35, 1040], [45, 960]] },
    hearthmoor: { label: [556, 1340], area: [[405, 1180], [430, 1140], [510, 1130], [530, 1090], [630, 1055], [700, 1130], [790, 1140], [800, 1200], [775, 1250], [780, 1330], [770, 1400], [790, 1450], [700, 1465], [560, 1455], [450, 1455], [420, 1390], [430, 1300], [400, 1240]] },
    oasis: { label: [825, 1075], area: [[560, 900], [640, 875], [740, 875], [850, 860], [950, 880], [1055, 915], [1060, 980], [1045, 1040], [1050, 1110], [980, 1120], [900, 1100], [760, 1110], [690, 1080], [620, 1040], [560, 960]] },
    bay: { label: [205, 1352], area: [[30, 1200], [120, 1190], [230, 1195], [330, 1200], [370, 1260], [365, 1330], [375, 1400], [395, 1440], [395, 1520], [340, 1540], [90, 1535], [20, 1510], [30, 1440], [55, 1400], [45, 1300]] },
    kelp: { label: [500, 1590], area: [[0, 1560], [300, 1555], [600, 1558], [900, 1553], [1080, 1558], [1080, 1800], [1000, 1830], [700, 1825], [400, 1830], [100, 1825], [0, 1800]] },
    wildwood: { label: [912, 1475], area: [[800, 1150], [840, 1115], [950, 1110], [1030, 1125], [1075, 1180], [1075, 1270], [1070, 1350], [1080, 1450], [1020, 1470], [900, 1455], [800, 1470], [765, 1420], [790, 1360], [770, 1270], [790, 1220]] },
  },
};

export const PICTURES: readonly Picture[] = [LANDSCAPE, PORTRAIT];

/** The picture for a `vw` x `vh` window: the upright one up to about square, where the wide one's names no longer fit side by side. */
export function pickPicture(vw: number, vh: number): Picture {
  return vw <= vh * 1.05 ? PORTRAIT : LANDSCAPE;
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
  const n = a.length, at = (i: number) => a[(i + n) % n]!, r = Math.round;
  return `M${a[0]![0]} ${a[0]![1]}` + a.map((p, i) => { const b = at(i - 1), c = at(i + 1), d = at(i + 2); return `C${r(p[0] + (c[0] - b[0]) / 6)} ${r(p[1] + (c[1] - b[1]) / 6)} ${r(c[0] - (d[0] - p[0]) / 6)} ${r(c[1] - (d[1] - p[1]) / 6)} ${c[0]} ${c[1]}`; }).join('') + 'Z';
}

/** The middle of a land (where the zoom goes). */
export function centre(a: Place['area']): Pt {
  const xs = a.map((p) => p[0]), ys = a.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}

export interface Fit { /** Screen pixels per picture pixel. */ s: number; /** Where the core's corner sits on the screen. */ x: number; y: number }

/**
 * How a picture sits on a `vw` x `vh` screen whose bottom panel takes `panel` pixels. The painting always fills the screen. The core covers it too, scaled down only as far as needed to keep the
 * `keep` box and every name label in sight, above the panel and clear of the title (`head`, its right and bottom edge); the bleed shows around it. On the wide picture it also goes on down
 * until the core's bottom edge is in the window, so the lands beside the panel are whole (phones held sideways), where the bleed is wide enough for that. `half` is each label's half width in GRID order.
 */
export function fitMap(p: Picture, vw: number, vh: number, panel: number, half: readonly number[], head: Pt): Fit {
  const free = vh - panel, [x0, y0, x1, y1] = p.keep, labels = GRID.map((id) => p.places[id].label);
  const [W, H] = p.full, [ox, oy] = p.off, least = Math.max(vw / W, vh / H);
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const largest = Math.max(vw / p.w, vh / p.h, least);
  const place = (s: number, keep: boolean, whole = false) => {
    const left = Math.max(vw - (W - ox) * s, keep ? -x0 * s : -Infinity, ...labels.map(([x], i) => half[i]! + 4 - x * s));
    const right = Math.min(ox * s, keep ? vw - x1 * s : Infinity, ...labels.map(([x], i) => vw - 4 - half[i]! - x * s));
    const x = clamp(clamp((vw - p.w * s) / 2, left, right), vw - (W - ox) * s, ox * s);
    const top = Math.max(vh - (H - oy) * s, keep ? -y0 * s : -Infinity, ...labels.map(([lx, y], i) => (x + lx * s - half[i]! < head[0] ? head[1] : 0) + 24 - y * s));
    const bottom = Math.min(oy * s, keep ? free - y1 * s : Infinity, whole ? vh - p.h * s : Infinity, ...labels.map(([, y]) => free - 24 - y * s));
    return { fits: left <= right + 0.5 && top <= bottom + 0.5, fit: { s, x, y: clamp(clamp((vh - p.h * s) / 2, top, bottom), vh - (H - oy) * s, oy * s) } };
  };
  if (p.w > p.h) for (let s = largest; s > least; s *= 0.99) { const a = place(s, true, true); if (a.fits) return a.fit; }
  // the largest scale at which the whole `keep` box and the names fit; where none does, the smallest at which the names do (it shows the most)
  for (let s = largest; s > least; s *= 0.99) { const a = place(s, true); if (a.fits) return a.fit; }
  for (let s = least; s < largest; s *= 1.01) { const a = place(s, false); if (a.fits) return a.fit; }
  return place(least, false).fit;
}
