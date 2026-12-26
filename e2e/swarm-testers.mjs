// The 50 testers of e2e/swarm.mjs (#243) as data, and what varies from round to round. Everything random in a session comes from (tester, world, round).
// (the picks of the weather panel: src/town/weather.ts, season.ts)
const WEATHER_PICKS = ['auto', 'clear', 'rain', 'fog'], SEASON_PICKS = ['auto', 'spring', 'summer', 'autumn', 'winter'];

export const WORLDS = ['bay', 'hearthmoor', 'frostfjord', 'lantern', 'oasis', 'cloudrest', 'reddust', 'kelp', 'wildwood'];

/** What a group does when a tester says nothing else: actions a session, action weights, towns it starts from, whether its pictures are judged (high quality). */
export const GROUPS = {
  casual: { n: 9, quality: 'low', towns: ['empty', 'empty', 'generate'], mix: { build: 5, remove: 1, camera: 2, follow: 2, photo: 1, generate: 1, clock: 1, paint: 1, menu: 1 } },
  builder: { n: 18, quality: 'low', towns: ['empty', 'generate', 'village', 'river'], mix: { build: 6, stack: 3, street: 3, terrain: 2, water: 2, remove: 2, paint: 1, prop: 1, plant: 1, bridge: 1, camera: 1 } },
  breaker: { n: 16, quality: 'low', towns: ['generate', 'empty', 'village'], mix: { build: 2, fast: 3, remove: 1, fingers: 2, damaged: 2, doubletap: 2, oddname: 2, storage: 2, hidden: 1, context: 1, midreload: 2, resize: 1, zoomlimit: 1, worldswitch: 1 } },
  inspector: { n: 7, quality: 'high', towns: ['generate', 'dense', 'river', 'village'], mix: { camera: 3, zoomlimit: 1, resize: 1, menu: 2, build: 2, terrain: 1, weather: 2, photo: 1, sheets: 2 } },
  perf: { n: 7, quality: 'high', towns: ['dense', 'generate', 'dense'], mix: { camera: 4, build: 2, clock: 2, generate: 1, weather: 1 } },
  critic: { n: 16, quality: 'high', towns: ['empty', 'generate'], mix: { build: 5, street: 2, stack: 1, plant: 1, prop: 2, follow: 2, weather: 1, photo: 1, book: 1, camera: 2, paint: 1, name: 1, towns: 1 } },
};

/** [group, one line, extra weights (added to the group's), overrides]. */
const T = [
  ['casual', 'Never read a word: taps the ground and sees what grows', { build: 5 }],
  ['casual', 'Drags the view about before building anything', { camera: 6 }],
  ['casual', 'Follows residents home', { follow: 6 }],
  ['casual', 'Takes photos of everything', { photo: 5 }],
  ['casual', 'Presses Generate and admires it', { generate: 4, follow: 1 }, { towns: ['generate'] }],
  ['casual', 'Opens every menu entry out of curiosity', { menu: 5, sheets: 3 }],
  ['casual', 'Builds by mistake and takes it back', { remove: 4 }],
  ['casual', 'Plays with the clock and the weather', { clock: 3, weather: 4 }],
  ['casual', 'Likes colours and paints each house', { paint: 5, stack: 1 }],
  ['casual', 'Turns the phone over and over', { resize: 4 }],
  ['casual', 'Visits the map and hops to another world', { worldswitch: 2, generate: 1 }],
  ['casual', 'Saves the first town to show a friend', { towns: 3, share: 2, name: 1 }],
  ['builder', 'Dense blocks with shops on every corner', { build: 6, stack: 2 }, { shop: 0.5 }],
  ['builder', 'Towers to the floor limit', { stack: 8 }],
  ['builder', 'Sprawl: long streets to the shore', { street: 8, camera: 2 }],
  ['builder', 'Hill shaper: every terrain height', { terrain: 9 }],
  ['builder', 'Rivers, piers and bridges', { water: 7, bridge: 4 }],
  ['builder', 'Every junction: crossings, forks, loops and dead ends', { street: 8, remove: 1 }],
  ['builder', 'Stages every story prop', { prop: 8 }],
  ['builder', 'Every tool in turn', { build: 1, terrain: 2, water: 2, prop: 2, plant: 3, paint: 2, name: 2, bridge: 2 }],
  ['builder', 'Odd shapes: builds, punches holes, fills them', { remove: 6, stack: 3 }],
  ['builder', 'Keeps several towns in My towns', { towns: 5, generate: 1 }],
  ['breaker', 'Hammers buttons and keys faster than the game draws', { fast: 8 }],
  ['breaker', 'Two fingers while building', { fingers: 8 }, { touch: true }],
  ['breaker', 'Pastes damaged island codes and breaks saves', { damaged: 8 }],
  ['breaker', 'Plays with storage full', { storage: 7, towns: 2 }],
  ['breaker', 'Plays with storage blocked by the browser', { storage: 2 }, { blocked: true }],
  ['breaker', 'Reloads in the middle of everything', { midreload: 7 }],
  ['breaker', 'Switches away, loses the graphics, comes back', { hidden: 4, context: 4 }],
  ['breaker', 'Double taps every "sure?" button', { doubletap: 8 }],
  ['breaker', 'Very long and odd names', { oddname: 8, towns: 1 }],
  ['breaker', 'Jumps between worlds mid-build', { worldswitch: 5, midreload: 1 }],
  ['inspector', 'Play view first, then close-ups round the town', { camera: 4 }],
  ['inspector', 'Zooms to both limits', { zoomlimit: 5 }],
  ['inspector', 'Every weather and season', { weather: 6 }],
  ['inspector', 'Shores, rivers and slopes', { water: 3, terrain: 3 }, { towns: ['river', 'generate'] }],
  ['inspector', 'Text and panels at every size', { resize: 5, sheets: 4 }],
  ['inspector', 'Night windows and lamps', { weather: 2 }, { night: true }],
  ['inspector', 'Builds against what stands and looks at the seams', { build: 4, remove: 3, stack: 3 }],
  ['inspector', 'Roofs and tall blocks', { stack: 4 }, { towns: ['dense', 'generate'] }],
  ['perf', 'Dense town, orbiting', { camera: 4 }],
  ['perf', 'Rebuilds the same town again and again (growth)', { cycle: 1 }, { cycle: true }],
  ['perf', 'Heavy town at 4x in rain', { clock: 3 }, { towns: ['dense'] }],
  ['perf', 'Edits a heavy town', { build: 4, remove: 3 }, { towns: ['dense'] }],
  ['perf', 'Menus and sheets over a heavy town', { menu: 3, sheets: 2, photo: 2 }, { towns: ['dense'] }],
  ['perf', 'Changes world and comes back (growth)', { worldswitch: 2 }, { cycle: true }],
  ['critic', 'First minute: does it invite you to build?', {}, { towns: ['empty'] }],
  ['critic', 'Watches the life of the town', { follow: 6, clock: 1 }, { towns: ['generate'] }],
  ['critic', 'Looks for surprises: finds, ferry, scenes', { prop: 4, book: 2, water: 2 }],
  ['critic', 'Calm evening: slow building, photos and the memory book', { photo: 3, book: 2, weather: 2 }, { night: true }],
];
export const TESTERS = T.map(([group, about, extra, more], i) => ({ id: i + 1, group, about, ...GROUPS[group], mix: { ...GROUPS[group].mix, ...extra }, ...more }));

/** The order sessions are taken in: groups interleaved, so any prefix of the queue covers every group and world. */
export const ORDER = (() => {
  const left = Object.keys(GROUPS).map((g) => TESTERS.filter((t) => t.group === g)), out = [];
  while (left.some((l) => l.length)) for (const l of left) if (l.length) out.push(l.shift());
  return out;
})();

const SCREENS = [[1400, 880, false], [390, 844, true], [844, 390, true], [1024, 768, false], [360, 640, true], [1920, 1080, false], [768, 1024, true], [667, 375, true], [1280, 720, false], [1180, 820, true]];

export const rngOf = (text) => {
  let a = 2166136261;
  for (const c of text) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = (n) => Math.floor(f() * n);
  f.of = (l) => l[f.int(l.length)];
  return f;
};

/** How round `round` of this tester in this world is set up: the ten rounds differ in screen, town, hour, weather and season. */
export function setupOf(tester, world, round) {
  const rng = rngOf(`${tester.id}|${world}|${round}`), k = tester.id + WORLDS.indexOf(world) + round;
  let [width, height, touch] = SCREENS[k % SCREENS.length];
  if (tester.touch && !touch) [width, height, touch] = SCREENS[[1, 2, 4, 6][k % 4]];
  const hour = tester.night ? [20, 22, 23.5, 2, 5][round % 5] : [9, 12, 15, 18, 21, 7, 0, 13, 17, 6][(round + tester.id) % 10];
  return { seed: 1 + rng.int(1_000_000), town: tester.towns[(round - 1 + tester.id) % tester.towns.length], hour, weather: WEATHER_PICKS[(round + tester.id) % 4], season: SEASON_PICKS[(round + tester.id + WORLDS.indexOf(world)) % 5], width, height, touch, quality: tester.quality, blocked: !!tester.blocked };
}
