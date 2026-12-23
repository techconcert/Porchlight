// The proof theme (R9-TS-15, #118): a developer-only world that exercises every theme hook with the Bay's kit as the base: a recoloured palette (pastel lilac and teal walls, deep roofs, hue-turned sky and meadow), a plain surround (no water), no islets, boats, sea life
// or wildlife, one flying vehicle that never parks, one new resident act with a prop and a sentence, a sound recipe without sea, surf or gulls (and a new hum), no music, a hidden Pier tool and
// renamed weather and seasons. Reachable only with `?world=proof&worlds=all`; never in the picker (`dev` in the registry).
import { Color } from 'three';
import type { AmbienceKit } from '../ambience';
import { beam, blob, col, dome, inFrame, type RGB } from '../geo';
import type { MobilityKit, OpenSeaKit, ResidentsKit, SkyKit, SoundKit, SurroundKit, ToolsKit } from '../kits';
import type { Palette, Theme } from '../types';
import { bayTheme } from '../bay';
import { proofStories } from './stories';

// ---- palette: the Bay's, turned toward lilac and teal (hue rotated in linear RGB; light and dark stay)
const TURN = 0.22, hsl = { h: 0, s: 0, l: 0 };
const turn = (c: Color): Color => { c.getHSL(hsl); return c.setHSL((hsl.h + TURN) % 1, hsl.s, hsl.l); };
const hex = (n: number): number => turn(new Color(n)).getHex();
const PLAIN = 0xa99bd6;
/** The sky's horizon leans toward the plain ground so the two meet without a hard band. */
const horizon = (n: number): number => new Color(hex(n)).lerp(new Color(PLAIN), 0.6).getHex();
const bp = bayTheme.palette;
/** Pastel lilac, teal and mist wall families and a few deep roofs (hand-picked; a plain hue rotation of the Bay's cream and slate looks garish). */
const wallFamilies: Palette['wallFamilies'] = [
  { name: 'Lilac', tones: [0xd9c9ef, 0xcdbbe8, 0xe4d8f5], weight: 14 },
  { name: 'Mist', tones: [0xe8e2f2, 0xdcd5ea, 0xf3eff9], weight: 10, pale: true },
  { name: 'Teal wash', tones: [0x9fd6d0, 0x8cc9c3, 0xb4e2dc], weight: 12, cool: true },
  { name: 'Mint', tones: [0xbfe6cf, 0xaedcc0, 0xcdeedb], weight: 8, cool: true },
  { name: 'Peach cream', tones: [0xf6dcc4, 0xeccfb4, 0xfbe8d6], weight: 10 },
  { name: 'Orchid', tones: [0xc4a6e0, 0xb592d6, 0xd2bbe8], weight: 8 },
];
const roofColours: Palette['roofColours'] = [
  { name: 'Deep teal', rgb: 0x3f7f86, weight: 30 }, { name: 'Plum', rgb: 0x7a5a95, weight: 30 }, { name: 'Slate', rgb: 0x5d6890, weight: 25 }, { name: 'Rose', rgb: 0xb8678c, weight: 15 },
];
const palette: Palette = {
  ...bp,
  sky: hex(bp.sky), ground: { grass: hex(bp.ground.grass), warm: hex(bp.ground.warm), cool: hex(bp.ground.cool), gridLine: hex(bp.ground.gridLine) },
  wallFamilies, roofColours, colourExclusions: [], roofs: roofColours.map((r) => r.rgb),
  cars: bp.cars.map(hex), coats: bp.coats.map(hex),
  skyKeys: bp.skyKeys.map((k) => ({ ...k, horizon: horizon(k.horizon), top: hex(k.top), hemiSky: hex(k.hemiSky) })),
  baked: { ...bp.baked, wall: wallFamilies.map((f) => f.tones.map((t) => col(t))), roof: roofColours.map((r) => col(r.rgb).map((x) => Math.min(1, x * 1.12)) as RGB) },
};

const sky: SkyKit = { kind: 'dome', keys: palette.skyKeys };
const surround: SurroundKit = { ...bayTheme.surround, kind: 'plain', plain: PLAIN };
const openSea: OpenSeaKit = { islets: false, cottages: false, lighthouse: false, boats: false, seaLife: false, wildlife: false, ferry: false };

// ---- a hovering lantern-drone that never parks
const body = col(0x8e7cc3), glass = col(0x7fe0d0), dark = col(0x3c3a48);
const drone: MobilityKit['vehicles'][number] = {
  id: 'drone', share: 100, speed: 1.2, travelHeight: 0.55, parks: false,
  build(b, g, x, z, yaw, lod, _seed, bodyCol) {
    inFrame([b, g], [x, 0, z], yaw, () => {
      const c = bodyCol ?? body, rows = lod === 0 ? 3 : 2, cols = lod === 0 ? 10 : 6;
      blob(b, [0, 0.07, 0], [0.26, 0.05, 0.16], () => c, { rows, cols });
      dome(b, [0, 0.085, 0], [0, 1, 0], [1, 0, 0], 0.09, 0.09, 0.07, (i) => (i === 0 ? glass : [glass[0] * 1.2, glass[1] * 1.2, glass[2] * 1.2]), 2, cols);
      if (lod === 2) return;
      beam(b, [-0.12, 0.1, 0], [-0.2, 0.15, 0], 0.014, 0.014, 0.004, () => dark);
      blob(g, [0.2, 0.065, 0], [0.025, 0.02, 0.04], () => col(0xfff2c4), { rows: 2, cols: 6 });
      blob(g, [0, 0.03, 0], [0.12, 0.014, 0.08], () => glass, { rows: 2, cols: 8 });
    });
  },
};
const mobility: MobilityKit = { vehicles: [drone] };

// ---- residents: the Bay's acts plus sketching (first in the list, so it wins a spot when its test passes)
const PAD = col(0xd9c8f4);
const DAYTIME = [[9.5, 16], [18.3, 19.3]] as const;
const residents: ResidentsKit = {
  ...bayTheme.residents,
  acts: [
    { id: 'sketch', hours: DAYTIME, mood: () => 'note', doing: 'Sketching the view', squash: 1, at: { terrace: (r) => r % 3 === 0, garden: (r) => r % 3 === 0 }, prop: (b) => { blob(b, [0, 0.12, 0.072], [0.03, 0.04, 0.006], () => PAD, { rows: 2, cols: 6 }); } },
    ...bayTheme.residents.acts,
  ],
};

// ---- sound: the Bay's land layers and events, no sea, surf or gulls, plus a low hum and a soft ping
const gone = new Set(['sea', 'surf', 'gull']);
const sound: SoundKit = {
  layers: [
    ...bayTheme.sound.layers.filter((l) => !gone.has(l.id)),
    { id: 'hum', gain: (r) => 0.08 * (0.4 + 0.6 * r.night) * (0.3 + 0.7 * r.near), voices: [{ osc: 110, stages: [{ wobble: [0.6, 0.3, 0.4] }, { gain: 0.5 }] }] },
  ],
  rates: [...bayTheme.sound.rates.filter((r) => !gone.has(r.id)), { id: 'ping', rate: (r) => 0.15 * r.town }],
  events: [
    ...bayTheme.sound.events.filter((e) => !gone.has(e.id)),
    { id: 'ping', rate: 'ping', synth: { tones: { type: 'triangle', notes: [{ at: 0, hz: 1320, dur: 0.5, vol: 0.03 }, { at: 0.12, hz: 1760, dur: 0.6, vol: 0.02 }] } } },
  ],
};

const tubes = typeof location !== 'undefined' && /[?&]tubes=1/.test(location.search);
const tools: ToolsKit = { ...bayTheme.tools, hidden: ['pier'], ...(tubes ? { tools: { ...bayTheme.tools.tools, road: { ...bayTheme.tools.tools.road, label: 'Tube', places: 'A walk-through tube at the chosen level' } } } : {}) };

const ambience: AmbienceKit = {
  ...bayTheme.ambience,
  weather: { ...bayTheme.ambience.weather, dress: { precip: 'flakes', fog: 'haze' } },
  text: {
    ...bayTheme.ambience.text,
    weathers: { auto: 'Auto', clear: 'Still', rain: 'Drift', fog: 'Haze' },
    seasons: { auto: 'Auto', spring: 'Bloom', summer: 'Glow', autumn: 'Ember', winter: 'Frost' },
  },
};

/** `?tubes=1` (developer only): the proof world lays tubes at three levels instead of roads (R13 e2e and unit tests). */
export const proofTheme: Theme = {
  ...bayTheme,
  id: 'proof',
  ...(tubes ? { build: { ...bayTheme.build, tubes: { maxLevel: 3, acrylic: 0xbfe9f0, steel: 0x5f6b73 } } } : {}),
  stories: proofStories,
  palette, sky, surround, openSea, mobility, residents, sound, tools, ambience,
  text: { ...bayTheme.text, photo: { ...bayTheme.text.photo, islandNames: { first: ['Lilac', 'Teal', 'Hush', 'Mauve'], last: ['Flat', 'Plain', 'Field'] } } },
};
