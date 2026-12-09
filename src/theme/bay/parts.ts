// The Bay's fill of the newer sub-kits (R9-TS-03): sky, surround, open sea, mobility, residents, sound and tools. Mirrors what the engine code still reads from the older fields (see the TODO(R9-TS-xx) markers in src/theme/kits.ts).
import type { MobilityKit, OpenSeaKit, ResidentsKit, SkyKit, SoundKit, SurroundKit, ToolsKit } from '../kits';
import { palette } from './palette';

export const sky: SkyKit = { kind: 'dome', keys: palette.skyKeys };

export const surround: SurroundKit = {
  kind: 'sea',
  water: palette.sea,
  shore: { sand: palette.sand, wet: palette.wet, bed: palette.bed },
};

export const openSea: OpenSeaKit = { islets: true, cottages: true, lighthouse: true, boats: true, seaLife: true, wildlife: true, ferry: true };

/** Today's mix: one car in four is a van (town/traffic.ts). */
export const mobility: MobilityKit = {
  vehicles: [
    { id: 'hatch', share: 75, speed: 1, travelHeight: 0, parks: true },
    { id: 'van', share: 25, speed: 1, travelHeight: 0, parks: true },
  ],
};

const DAYTIME: readonly (readonly [number, number])[] = [[9.5, 16], [18.3, 19.3]];
/** Today's acts, with the hour windows of town/outdoors.ts and town/strolls.ts and the moods of `moodOf`. */
export const residents: ResidentsKit = {
  words: { home: 'home', work: 'shop' },
  acts: [
    { id: 'water', hours: DAYTIME, mood: () => 'drop', doing: 'Watering the pots', squash: 1 },
    { id: 'read', hours: DAYTIME, mood: () => 'book', doing: 'Reading outside', squash: 1 },
    { id: 'tend', hours: [[9.5, 11], [18.3, 19.3]], mood: () => 'flower', doing: 'Tending the garden', squash: 0.7 },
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
