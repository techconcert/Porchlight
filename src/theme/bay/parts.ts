// The Bay's fill of the newer sub-kits (R9-TS-03): sky, surround, open sea, mobility, residents, sound and tools. Mirrors what the engine code still reads from the older fields (see the TODO(R9-TS-xx) markers in src/theme/kits.ts).
import type { MobilityKit, OpenSeaKit, ResidentsKit, SkyKit, SoundKit, SurroundKit, ToolsKit } from '../kits';
import { palette } from './palette';
import { beam, blob, col } from '../geo';
import { car, person } from './props';

export const sky: SkyKit = { kind: 'dome', keys: palette.skyKeys };

export const surround: SurroundKit = {
  kind: 'sea',
  water: palette.sea,
  shore: { sand: palette.sand, wet: palette.wet, bed: palette.bed },
};

export const openSea: OpenSeaKit = { islets: true, lighthouse: true, boats: true, seaLife: true, wildlife: true, ferry: true };

/** Today's mix: one car in four is a van (town/traffic.ts). */
export const mobility: MobilityKit = {
  vehicles: [
    { id: 'hatch', build: (b, g, ...a) => car(b, g, 'hatch', ...a), share: 75, speed: 1, travelHeight: 0, parks: true },
    { id: 'van', build: (b, g, ...a) => car(b, g, 'van', ...a), share: 25, speed: 1, travelHeight: 0, parks: true },
  ],
};

const DAYTIME: readonly (readonly [number, number])[] = [[9.5, 16], [18.3, 19.3]];
const TIN = col(0x6f8fa8), COVER = col(0xc4543f);
/** Today's acts, with the hour windows of town/outdoors.ts and town/strolls.ts, the moods of `moodOf`, the spot picks (a terrace waters on an odd hash and reads on an even one; a garden waters on an even one and tends on an odd one; a window box waters) and the hand props. */
export const residents: ResidentsKit = {
  figure: person,
  words: { home: 'house', work: 'shop' },
  day: { leaveHome: [7, 9], leaveWork: [16.5, 18] },
  acts: [
    {
      id: 'water', hours: DAYTIME, mood: () => 'drop', doing: 'Watering the pots', squash: 1, at: { terrace: (r) => r % 2 === 1, garden: (r) => r % 2 === 0, box: () => true },
      prop: (b) => { blob(b, [0.078, 0.07, 0.045], [0.018, 0.016, 0.018], () => TIN, { rows: 3, cols: 7 }); beam(b, [0.078, 0.078, 0.06], [0.078, 0.1, 0.095], 0.006, 0.006, 0.002, () => TIN); },
    },
    { id: 'read', hours: DAYTIME, mood: () => 'book', doing: 'Reading outside', squash: 1, at: { terrace: () => true }, prop: (b) => { blob(b, [0, 0.12, 0.072], [0.034, 0.006, 0.025], () => COVER, { rows: 2, cols: 6 }); } },
    { id: 'tend', hours: DAYTIME, mood: () => 'flower', doing: 'Tending the garden', squash: 0.7, at: { garden: () => true }, first: [[9.5, 11], [18.3, 19.3]] },
    { id: 'stroll', hours: [[19.35, 20.5]], mood: (h) => (h < 21.5 ? 'note' : 'heart'), doing: 'Out for an evening stroll', squash: 1 },
    { id: 'chat', hours: [], mood: () => 'chat', doing: 'Stopping to chat with a neighbour', squash: 1 },
  ],
};

export const sound: SoundKit = {
  layers: [
    { id: 'wind', drivenBy: 'always' }, { id: 'sea', drivenBy: 'coast' }, { id: 'surf', drivenBy: 'coast' }, { id: 'burble', drivenBy: 'river' },
    { id: 'fall', drivenBy: 'fall' }, { id: 'murmur', drivenBy: 'walkers' }, { id: 'crickets', drivenBy: 'night' }, { id: 'rain', drivenBy: 'rain' },
  ],
  events: [{ id: 'bird', rate: 'bird' }, { id: 'gull', rate: 'gull' }, { id: 'door', rate: 'town' }, { id: 'bell', rate: 'town' }],
};

export const tools: ToolsKit = {
  hidden: [],
  places: { house: 'A house', shop: 'A shop', road: 'A road', pier: 'A pier over the shallows', river: 'A river', tree: 'A tree', raise: 'Land one level higher', lower: 'Land one level lower', paint: 'Colour of a building', demolish: 'Takes a build away' },
};
