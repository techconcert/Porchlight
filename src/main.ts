import { YARD } from './theme/yard';
import { BatchedMesh, Raycaster, Vector2, Vector3, type Group, type InstancedMesh, type Mesh } from 'three';
import { locateQuad, locateVertex, quadParams, vertexNeighbors, type Grid } from './grid/grid';
import { makeWorldGrid } from './grid/worldgrid';
import { breakIsland, raiseIsland } from './town/islands';
import { bridgeShape, canBridge, gapOf, islandsOf, snapLanding, tieBridge } from './town/bridges';
import { createSkyBridges } from './render/skybridge';
import { createWorld } from './world';
import { levelOfHit, stackOnRay, vertexOfHit } from './grid/pick';
import { SEA } from './grid/occupancy';
import { liftTerrain } from './town/raise';
import { createScene } from './render/scene';
import { riverColour } from './render/daylight';
import { createArrival } from './render/arrival';
import { createQuality, minGap } from './render/quality';
import { attachPointer, buzz } from './input/pointer';
import { createToolbar } from './ui/tools';
import { trackToolbar } from './ui/layout';
import { createLevelPicker } from './ui/levels';
import { createTubeClearance, createTubeView } from './render/tubes';
import { warmDraw } from './render/standins';
import { createDomeView } from './render/domes';
import { BUDGET, PROP_RESTORE_UNDER, PROP_TRIM_OVER, createPeak } from './render/budget';
import { createShellView } from './render/shells';
import { clearGenerated, generateTown } from './town/generate';
import { createClockPanel } from './ui/clock';
import { createColourPicker } from './ui/colours';
import { createPropTray } from './ui/props';
import { StoryShow, clearStages, standY, type Standing } from './town/stories';
import { createStories } from './render/stories';
import { createPhoto } from './ui/photo';
import { Clock } from './sim/clock';
import { createCars, createPeds } from './render/figures';
import { createBubbles, createGlows } from './render/bubbles';
import { Bubbles, doingText, residentName } from './town/life';
import { createFollowCard, followStep } from './ui/follow';
import { createProps } from './render/props';
import { createPools } from './render/pools';
import { createSkyOcc } from './render/skyocc';
import { createWildlife } from './render/wildlife';
import { createOpenSea } from './render/opensea';
import { createSeaLife } from './render/sealife';
import { buildHabitat } from './town/wildlife';
import { canPlant, canopyRadius, clearYard, placeProps, prunePlanted } from './town/props';
import { buildSpots, gardenStand, gardenRoute } from './town/outdoors';
import { createBays, createCrossings, createDebug } from './render/overlays';
import { TownEvents } from './town/events';
import { createEventsView } from './render/events';
import { createVillageView } from './render/village';
import { createSitesView } from './render/sites';
import { fieldMarksAt, isSiteJob, jobWords, placeSites } from './town/sites';
import * as config from './config';
import { FLOOR_HEIGHT, GRID_SEED, START_HOUR } from './config';
import { theme } from './theme';
import { hasWater } from './theme/surround';
import { bootWorld, worldDetail } from './theme/boot';
import { WORLDS_ICON, pickerUrl } from './ui/worlds-flow';
import { started } from './start';
import { migrateLegacy } from './saves';
import { activeWorld } from './theme/registry';
import { createSoundscape } from './audio/soundscape';
// R7 #85 weather
import { createWeather } from './render/weather';
import { createSkyPanel } from './ui/ambience';
import { Days, weatherAt } from './town/weather';
// R7 #84 seasons
import { updateSeason } from './render/season';
import { seasonAt } from './town/season';
// R7 #81 beach finds
import { createBeach } from './beach';
// R7 #82 ferry
import { createFerry } from './render/ferry';
import { hideNote, showNote } from './ui/finds';
// R7 keepsakes (#74)
import { createTags } from './ui/tags';
import { pruneEntries } from './town/names';
import { createShare } from './ui/share';
import { createTowns } from './ui/towns';
import { createMenu, type MenuItem } from './ui/menu';
import { GENERATE_LABEL } from './ui/text';
import { createSpeed } from './ui/speed';
import { createBook } from './ui/book';
import { createIdeas } from './ui/ideas';
import { GEN_BITS, newSeed } from './town/islandcode';
import { closeSheet } from './ui/sheet';
import { readStore, writeStore } from './storage';

// The entry (entry.ts) has restored the app's saves and shown the world map; this waits for the player's choice.
const { native, intro } = await started;
// The theme is fixed at boot (src/theme/boot.ts): the world's loader is awaited and setTheme called here, before anything reads theme().
worldDetail.show = (id) => void import('./ui/picker').then((m) => m.showDetail(id)); // (an island code of a world that cannot be entered yet)
await bootWorld();
intro?.progress(); // (the world's code is here: the cover's fallback starts over)
migrateLegacy(); // (R9-TS-13) the Release 8 save, book, finds and ideas move into the Bay's slot
document.title = activeWorld().name;

const firstGrid = makeWorldGrid(GRID_SEED);
const view = createScene(document.body, firstGrid);
let w = createWorld(view.scene, GRID_SEED, START_HOUR, firstGrid, (q, on) => view.setHole(q, on));
view.setTerrain(undefined, (v) => w.occ.groundY(v)); // the plinth follows the terrain levels of the current world
const clock = new Clock();
/** Distant islets, the lighthouse and the boats (render/opensea.ts), seeded by the map seed; rebuilt on Reset map. */
const openSea = createOpenSea(view.scene);
openSea.set(w.seed, w.grid, view.controls.maxDistance);
/** Dolphins, a whale, fish and gulls over the open sea (render/sealife.ts), seeded by the map seed. */
const seaLife = createSeaLife(view.scene);
seaLife.set(w.seed, w.grid, openSea.plan);
/** Height of the walls' tops under a ground point: the terrain plus the bilinear stack height over the quad, for the camera target (see scene.ts `follow`). */
view.follow.surface = (x, z) => {
  const q = locateQuad(w.grid, x, -z);
  if (q < 0) return 0;
  const [u, v] = quadParams(w.grid, q, x, -z), h = [0, 1, 2, 3].map((i) => w.occ.floors(w.grid.quads[q * 4 + i]!) * FLOOR_HEIGHT);
  return w.groundAt(x, -z) + (1 - u) * (1 - v) * h[0]! + u * (1 - v) * h[1]! + u * v * h[2]! + (1 - u) * v * h[3]!;
};
const figures = createPeds(view.scene, view.camera, (key) => w.peds.siteJob(key));
const carMeshes = createCars(view.scene, view.camera);
let clearW: typeof w | null = null, clear: ReturnType<typeof createTubeClearance> | undefined;
const bubbleView = createBubbles(view.scene, view.camera);
const glows = createGlows(view.scene, view.camera);
/** Mood and greeting bubbles (town/life.ts). */
const bubbles = new Bubbles();
const props = createProps(view.scene);
const wild = createWildlife(view.scene, view.camera);
/** Warm light pools from lamps and windows at night (render/pools.ts). */
const pools = createPools();
/** How much sky each spot sees (render/skyocc.ts). */
const skyOcc = createSkyOcc();
let nbrs = vertexNeighbors(w.grid);
/** Market days and other occasions (town/events.ts), and what they put in the scene. */
const events = new TownEvents();
const eventsView = createEventsView(view.scene);
/** Mills with waterwheels and cobbled junctions (worlds with `Theme.village`). */
const village = createVillageView(view.scene);
/** Work sites on open land and the trodden paths to them (worlds with `Theme.sites`). */
const sitesView = createSitesView(view.scene);
/** Story props (R15 #220; worlds with `Theme.stories`). */
const newShow = () => { const k = theme().stories; return k ? new StoryShow(w.stories, k.props, { grid: w.grid, occ: w.occ, nbrs, planted: w.planted }) : null; };
let show = newShow();
const storyView = createStories(view.scene, (x, y) => w.groundAt(x, y), (name, x, y, z) => sound.story(name, x, y, z));
/** Set once the share panel exists (R8 #96). */
let autosave = () => {};
/** Trees, gardens and lamps from the current town (after any edit or reset); planted trees whose vertex got built on are forgotten. */
const refreshProps = () => {
  autosave(); // (R8 #96 autosave: every edit, reset, generate and load ends here)
  const set = placeProps(w.grid, w.occ, nbrs, w.data.buildings, w.planted, w.treeSeed, w.data.siteVerts);
  if (show) show.land.rocks = set.yard.filter((o) => o.kind === YARD.rock);
  show?.sync();
  set.yard = clearYard(set.yard, [...w.data.sites.flatMap((s) => s.spots), ...set.gardens.map(gardenStand)]);
  sitesView.set(w.data.sites, w.groundAt);
  prunePlanted(w.planted, set); // (before the stages are cleared: a tree under a prop's stage is only put away)
  clearStages(set, [...(show?.standing.values() ?? [])], { tall: theme().props.wild ? 1.5 : 0, crown: canopyRadius, small: theme().props.wild ? [YARD.flowers, YARD.tuft, YARD.fence] : [YARD.flowers, YARD.tuft], rock: YARD.rock });
  pruneEntries(w.occ, w.names); pruneEntries(w.occ, w.town.signs); // (#74)
  props.set(set);
  skyOcc.set({ grid: w.grid, occ: w.occ, trees: set.trees });
  eventsView.pave(w.grid, w.occ, set.plazas);
  village.set(w.grid, w.occ, nbrs, w.treeSeed);
  events.setTown({ grid: w.grid, occ: w.occ, nbrs, buildings: w.data.buildings, walks: w.data.walks, planted: w.planted, decor: set.decor, seed: w.treeSeed, lamps: set.lamps, strings: set.strings, obstacles: [...set.lamps, ...set.trades, ...set.yard.filter((o) => o.kind === YARD.bush)] });
  pools.set({ grid: w.grid, occ: w.occ, nbrs, buildings: w.data.buildings, props: set, occupied: () => w.peds.occupied });
  w.peds.outdoors.setSpots(buildSpots(w.grid, w.occ, w.data.buildings, set.gardens, (v) => w.town.roofPlan.terrace(v), nbrs, events.boxes, set.trees));
  w.peds.around.setTown(w.grid, w.occ, nbrs, w.data.buildings, set.trees, set.yard, set.gardens);
  w.peds.waterside = (x, y) => {
    const q = locateQuad(w.grid, x, y);
    return q >= 0 && [0, 1, 2, 3].some((i) => { const v = w.grid.quads[q * 4 + i]!; return [v, ...nbrs[v]!].some((u) => w.grid.terrain[u] !== 0 || w.occ.hasRiver(u)); });
  };
  w.peds.outdoors.router = (home, x, y) => gardenRoute(w.grid, w.occ, w.data.walks, home, x, y);
  if (theme().openSea.wildlife) w.wildlife.setHabitat(buildHabitat(w.grid, w.occ, nbrs, set, (v) => (w.town.roofPlan.terrace(v) ? null : w.town.roofPlan.roof(v))));
};
/** Kind of the next planted tree: round, conifer, blossom in turn. */
let nextTree: 0 | 1 | 2 = 0;
const treeAt = (v: number) => !show?.at(v) && canPlant(w.grid, w.occ, nbrs, props.items, v, w.data.siteVerts);
/** May the Field tool lay a strip field at v? Run the site placement with the new mark: it stands if the field is among the sites. */
const fieldAt = (v: number) => !w.fields.has(v) && !!theme().sites?.buildable && placeSites(w.grid, w.occ, nbrs, w.data.walks, w.data.buildings, w.treeSeed, new Set(w.planted.keys()), new Set([...w.fields, v])).some((s) => s.mark === v);
refreshProps();
// Top right: the time-of-day pill, then Reset map (one row, so the clock follows the reset pill as its label grows).
const topRight = document.createElement('div');
topRight.id = 'topright';
document.body.appendChild(topRight);
const refreshClock = createClockPanel(topRight, clock);
const drawBays = createBays(view.scene);
const drawCrossings = createCrossings(view.scene);
const debug = createDebug(view.scene, document.body);
window.addEventListener('keydown', (e) => {
  if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey && !e.altKey) debug.toggle(w.data);
});
let hovered = -1;
const colours = createColourPicker(document.body);
const tubeRules = theme().build.tubes;
/** Tubes (R13; worlds with `Theme.build.tubes`): the Road tool lays them at the level picked here. */
const tubesView = createTubeView(view.scene);
/** Glass bubble roofs (R13; worlds with `Theme.build.domes`). */
const domesView = theme().build.domes ? createDomeView(view.scene) : null;
/** Shell buildings (R14; worlds with `Theme.build.shells`). */
const shellsView = theme().build.shells ? createShellView(view.scene, () => w.town) : null;
const levels = createLevelPicker(document.body);
const propTray = createPropTray(document.body, () => { if (show) refreshHover(); });
const toolbar = createToolbar(document.body, (t) => { bridgeFrom = -1; propTray.show(t === 'props'); levels.show(!!tubeRules && t === 'road'); colours.show(t === 'house' || t === 'shop' || t === 'paint'); tags.tool(t === 'paint'); refreshHover(); });
trackToolbar();
// R7 #74: names and shop signs
const tags = createTags({ colours: document.querySelector<HTMLElement>('#colours')!, world: () => w, hour: () => clock.hour, changed: () => { sound.chime('paint'); share.changed(); } });

/** Clear the whole town: dispose the old world, build a fresh grid with a new seed, reset the clock and overlays. */
function resetMap(seed?: number, grid?: Grid) {
  if (seed === undefined) towns.unlink(); // (#241: Reset map; a load names its seed)
  w.dispose();
  bridgeFrom = -1;
  w = createWorld(view.scene, typeof seed === 'number' ? seed : newSeed(), START_HOUR, grid, (q, on) => view.setHole(q, on));
  view.setGrid(w.grid); // (rebuilds the plinth on the new world's terrain)
  weather.setGrid(w.grid); days.clear(); // (#85)
  openSea.set(w.seed, w.grid, view.controls.maxDistance);
  seaLife.set(w.seed, w.grid, openSea.plan);
  nbrs = vertexNeighbors(w.grid);
  show = newShow(); storyView.clear();
  events.clear();
  nextTree = 0;
  colours.reset();
  clock.hour = START_HOUR;
  clock.speed = 1;
  bubbles.clear();
  stopFollow();
  tags.reset();
  book.restart(); // (#78)
  beachFinds.reset(); // (#81)
  hovered = -1;
  refreshHover();
  drawBays(w.data);
  drawCrossings(w.data);
  debug.update(w.data);
  refreshProps();
}
/** Floating islands (#203): raise or break land at v. The grid changes in place and the world's occupancy and graphs are made again over it, keeping everything that may still stand. */
function reland(v: number, up: boolean) {
  if (!(up ? raiseIsland(w.grid, v) : breakIsland(w.grid, v))) return;
  const old = w;
  old.dispose();
  const next = createWorld(view.scene, old.seed, clock.hour, old.grid, (q, on) => view.setHole(q, on));
  next.occ.copyFrom(old.occ);
  next.occ.prune();
  // a bridge whose landing fell, or whose two ends are now one island, comes down
  const isle = islandsOf(next.grid);
  next.occ.removeBridges((b) => isle[b.a] === -1 || isle[b.b] === -1 || isle[b.a] === isle[b.b] || !gapOf(next.grid, b.a, b.b) || !next.occ.hasRoad(b.a) || !next.occ.hasRoad(b.b));
  for (const [k, x] of old.planted) if (next.grid.terrain[k] === 0) next.planted.set(k, x);
  for (const [k, x] of old.names) next.names.set(k, x);
  for (const [k, x] of old.town.signs) next.town.signs.set(k, x);
  for (const [k, x] of old.stories) next.stories.set(k, x);
  next.treeSeed = old.treeSeed;
  next.genSeed = old.genSeed;
  w = next;
  nbrs = vertexNeighbors(w.grid);
  show = newShow(); storyView.clear();
  view.setGrid(w.grid);
  weather.setGrid(w.grid);
  events.clear();
  bubbles.clear();
  stopFollow();
  bridgeFrom = -1;
  w.town.rebuildAll();
  drawCrossings(w.data);
  refreshProps();
  sound.chime(up ? 'raise' : 'lower');
}
/** The first landing picked with the Bridge tool (-1: none). */
let bridgeFrom = -1;
const skyBridges = createSkyBridges(view.scene);
/** The bridge that would hang from the picked landing to the pointer. */
function previewBridge() {
  if (toolbar.tool !== 'bridge' || bridgeFrom < 0 || !w.grid.islands) return skyBridges.preview(w.grid, w.occ, -1, -1, false);
  const isle = islandsOf(w.grid), over = hovered >= 0 && isle[hovered]! >= 0 && isle[hovered] !== isle[bridgeFrom];
  const to = over ? snapLanding(w.grid, w.occ, isle, hovered, bridgeFrom) : -1;
  skyBridges.preview(w.grid, w.occ, bridgeFrom, over ? (to >= 0 ? to : hovered) : -1, to >= 0);
}
/** A tap with the Bridge tool: pick one island's edge, then another's. */
function bridgeTap(v: number) {
  const isle = islandsOf(w.grid);
  if (bridgeFrom >= w.grid.vertexCount || (bridgeFrom >= 0 && isle[bridgeFrom]! < 0)) bridgeFrom = -1;
  if (bridgeFrom >= 0 && isle[v]! >= 0 && isle[v] !== isle[bridgeFrom]) {
    hovered = v; // (a touch has no hover: a refused tap must still show its red preview)
    const to = snapLanding(w.grid, w.occ, isle, v, bridgeFrom);
    if (to >= 0 && canBridge(w.grid, w.occ, isle, bridgeFrom, to) && tieBridge(w.occ, nbrs, bridgeFrom, to)) {
      bridgeFrom = -1;
      w.town.rebuildAll();
      w.data.invalidate();
      sound.chime('road');
      share.changed();
    }
    return refreshHover();
  }
  bridgeFrom = snapLanding(w.grid, w.occ, isle, v);
  hovered = v;
  if (bridgeFrom >= 0) sound.chime('paint');
  refreshHover();
}
/** Generate: remove what the generator placed before (if anything) and fill the empty island with a new seeded town around the player's builds. */
function generate(seed = newSeed(GEN_BITS)) { // (short seeds make short island codes, R8 #99)
  towns.generating();
  clearGenerated(w.grid, w.occ, w.stories);
  show?.sync();
  generateTown(w.grid, w.occ, nbrs, seed, show?.reserved());
  w.treeSeed = seed;
  w.genSeed = seed;
  w.town.rebuildAll();
  refreshProps();
  if (show?.scatter(seed)) refreshProps(); // (again: trees and lawn things make room)
  hovered = -1;
  refreshHover();
}
// R7 #85: weather in the scene, its pill beside the clock, and the day count it goes by.
const weather = createWeather(view.scene);
weather.setGrid(w.grid);
view.weather.grade = weather.grade;
const sky = createSkyPanel(topRight);
const days = new Days();
const sound = createSoundscape({ camera: view.camera, target: view.controls.target, world: () => w, hour: () => clock.hour, rain: () => (seasonAt(sky.picks.season, days.day) === 'winter' ? 0 : weather.now.rain) });
const chime = sound.chime.bind(sound);
sound.chime = (kind) => { buzz(); chime(kind); }; // (every edit chimes, so a finger's edit also shakes)
const photo = createPhoto({ view, clock, seed: () => w.seed });

// R7 #81 beach finds
const beachFinds = createBeach({ scene: view.scene, camera: view.camera, dom: view.renderer.domElement, world: () => w, seaLife, found: () => sound.chime('tree') });

// R7 #82: the ferry to the islets follows the town
const ferry = createFerry(view.scene, openSea);
let ferryTown: unknown = null, ferryVersion = -1;

// R7 #80: island codes, and the island menu
const share = createShare({ world: () => w, reset: resetMap, loaded: () => { view.setTerrain(); w.town.rebuildAll(); refreshProps(); }, taken: (code, ok) => towns.taken(code, ok) });
autosave = share.changed;
// #241: the save manager
const towns = createTowns({ share, draw: () => { view.setHover(-1, 0); view.renderer.render(view.scene, view.camera); return view.renderer.domElement; }, built: () => Array.from({ length: w.grid.vertexCount }, (_, v) => v).some((v) => w.occ.floors(v) > 0) });
const book = createBook({ world: () => w, canvas: view.renderer.domElement }); // (#78)
const ideas = createIdeas({ world: () => w, below: topRight, target: view.controls.target, hour: () => clock.hour, following: () => following >= 0, photo: () => photo.active }); // (#77)
const mk = theme().keeps.menu.icons;
const SPEED_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/></svg>';
const GRAPHICS_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="3"/><path d="M8 20h8M12 16v4"/></svg>';
createMenu(topRight, [
  { id: 'sky', label: () => theme().ambience.text.button, icon: mk.weather, run: () => sky.toggle() },
  { id: 'generate', label: () => GENERATE_LABEL, icon: mk.generate, run: () => generate(), confirm: true },
  { id: 'reset', label: () => theme().text.reset.label, icon: mk.reset, run: () => resetMap(), confirm: true },
  { id: 'sound', label: () => theme().keeps.menu.sound[sound.on ? 'on' : 'off'], icon: () => (sound.on ? mk.soundOn : mk.soundOff), run: () => sound.toggle(), keepOpen: true, slider: { label: () => theme().keeps.menu.volume.sound, get: () => sound.volume, set: (v) => { sound.volume = v; }, enabled: () => sound.on } },
  ...(sound.hasMusic ? [{ id: 'music', label: () => theme().keeps.menu.music[sound.musicOn ? 'on' : 'off'], icon: () => (sound.musicOn ? mk.musicOn : mk.musicOff), run: () => sound.toggleMusic(), keepOpen: true, slider: { label: () => theme().keeps.menu.volume.music, get: () => sound.musicVolume, set: (v) => { sound.musicVolume = v; }, enabled: () => sound.musicOn } }] as MenuItem[] : []),
  { id: 'photo', label: () => theme().text.photo.button.label, icon: theme().text.photo.button.icon, run: () => photo.enter() },
  ...(hasWater() ? [{ id: 'finds', label: () => theme().finds.text.button.hint, icon: theme().finds.text.button.icon, run: () => beachFinds.open() }] : []), // (no beach finds without water)
  { id: 'towns', label: () => theme().keeps.towns.item, icon: mk.towns, run: () => towns.open() },
  { id: 'book', label: () => theme().keeps.book.item, icon: mk.book, run: () => book.open() },
  { id: 'share', label: () => theme().keeps.share.item, icon: mk.share, run: () => share.openShare() },
  { id: 'load', label: () => theme().keeps.share.loadItem, icon: mk.load, run: () => share.openLoad() },
  { id: 'ideas', label: () => (ideas.off ? theme().keeps.ideas.off : theme().keeps.ideas.on), icon: mk.ideas, run: () => { ideas.toggle(); closeSheet(); } },
  { id: 'graphics', label: () => `Graphics: ${quality.choice[0]!.toUpperCase()}${quality.choice.slice(1)}`, icon: GRAPHICS_ICON, run: () => quality.cycle(), keepOpen: true },
  { id: 'speed', label: () => (speed.on ? 'Hide speed' : 'Show speed'), icon: SPEED_ICON, run: () => speed.toggle(), keepOpen: true },
  // R9-WP-05: save the town and go back to the picker (a fresh page, so the next world boots clean)
  { id: 'worlds', label: () => 'Worlds', icon: WORLDS_ICON, run: () => void share.flush().then(() => window.setTimeout(() => location.assign(pickerUrl(location.href)), 150)) }, // (after the menu's history entry is gone)
]);

// Quality and rest (#233). A phone draws at most 60 or 30 frames a second, as its level says.
const phone = matchMedia('(pointer: coarse)').matches;
const tiers = { r0: config.TIERS.r0, r1: config.TIERS.r1, cap0: config.TIERS.cap0, cap1: config.TIERS.cap1 };
const quality = createQuality((l) => {
  view.setQuality(l.ratio, l.shadow, l.shadowEvery, l.lite);
  for (const k of ['r0', 'r1', 'cap0', 'cap1'] as const) config.TIERS[k] = tiers[k] * l.detail; // (taken up at the next camera move or edit)
}, 1000 / 60);
const speed = createSpeed(() => ({ fps: quality.levers.fps ?? 60, step: quality.step, width: view.renderer.domElement.width, height: view.renderer.domElement.height }));
/** The first `crowd` share of a list of people; the one being followed always stays. */
function* some<T extends { key?: number }>(all: Iterable<T>, size: number): Iterable<T> {
  let left = Math.ceil(size * quality.levers.crowd);
  for (const p of all) if (left-- > 0 || (p.key !== undefined && p.key === following)) yield p;
}
let pointers = 0, lastInput = 0;
for (const [type, d] of [['pointerdown', 1], ['pointerup', -1], ['pointercancel', -1]] as const) window.addEventListener(type, () => { pointers = Math.max(0, pointers + d); }, true);
for (const type of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'keydown'] as const) window.addEventListener(type, () => { lastInput = performance.now(); }, { capture: true, passive: true });

const ray = new Raycaster();
const ndc = new Vector2();
const nudge = new Vector3();

/** Height of the last ray hit above its ground: Demolish and the right-click remove the storey at this height (see `storey`). */
let pickedY = 0;
/** Level of the last ray hit (see `levelOfHit`): a build there refills a demolished storey (a gap) instead of adding on top. */
let pickedLevel = 0;
const gapPicked = (v: number) => (w.occ.isGap(v, pickedLevel) && !w.occ.stilted(v, pickedLevel) ? pickedLevel : -1); // (the open stilt storey over water is never refilled: a click there adds a floor on top)
/** Storey of vertex v under the cursor: the occupied level at the picked height (a gap resolves to the floor above it, the roof to the top floor). */
const storey = (v: number) => w.occ.storeyAt(v, Math.floor(pickedY / FLOOR_HEIGHT));

/** Vertex under a screen point: raycast the ground and town. Building hits map to the stack that owns the face; ground hits to the dual cell. */
/** A landing of the sky bridge drawn within 16 px of the pointer, else -1. */
function bridgeAt(clientX: number, clientY: number): number {
  const p = new Vector3();
  for (const br of w.occ.bridges) for (const q of bridgeShape(w.grid, w.occ, br.a, br.b).pts) {
    if (!q.deck) continue;
    p.set(q.x, q.h, -q.y).project(view.camera);
    if (p.z < 1 && Math.hypot(((p.x + 1) / 2) * window.innerWidth - clientX, ((1 - p.y) / 2) * window.innerHeight - clientY) < 16) return br.a;
  }
  return -1;
}
function pick(clientX: number, clientY: number): number {
  const r = view.renderer.domElement.getBoundingClientRect();
  ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, view.camera);
  const { grid, occ } = w;
  if (toolbar.tool === 'demolish') { const br = bridgeAt(clientX, clientY); if (br >= 0) return br; } // (a tap on a bridge's deck takes the bridge down)
  const hit = ray.intersectObjects([view.ground, view.sea.shore, w.town.group, ...(shellsView ? [shellsView.pickMesh] : [])], true)[0];
  if (w.grid.islands && (toolbar.tool === 'raise' || (!hit && (toolbar.tool === 'bridge' || toolbar.tool === 'lower' || toolbar.tool === 'house' || toolbar.tool === 'shop' || toolbar.tool === 'pier')))) {
    // open sky: the point where the ray crosses the height of the island nearest to it
    let y = 0, v = -1;
    for (let i = 0; i < 3; i++) {
      const t = (y - ray.ray.origin.y) / ray.ray.direction.y;
      if (!(t > 0)) return -1;
      v = locateVertex(w.grid, ray.ray.origin.x + ray.ray.direction.x * t, -(ray.ray.origin.z + ray.ray.direction.z * t));
      if (v < 0) return -1;
      y = w.occ.groundY(v);
    }
    pickedY = 0; pickedLevel = 0;
    return w.grid.boundary[v] ? -1 : v;
  }
  // (Kelp's habitats are drawn outside these meshes: the ray finds them by their cells.)
  const stack = domesView ? stackOnRay(grid, occ, ray.ray.origin, ray.ray.direction, hit?.distance ?? Infinity) : null;
  if (stack) {
    pickedY = stack.roof ? occ.floors(stack.v) * FLOOR_HEIGHT : stack.y - occ.groundY(stack.v);
    pickedLevel = levelOfHit(pickedY, stack.roof ? 1 : 0);
    return occ.buildable(stack.v) || occ.shallow(stack.v) ? stack.v : -1;
  }
  if (!hit) return -1;
  // Building hit: a wall or roof standing more than 0.3 above the ground under it (a slope is not a building).
  const building = hit.object !== view.ground && hit.object !== view.sea.shore && !!hit.face && (hit.face.normal.y < 0.9 || hit.point.y - w.groundAt(hit.point.x, -hit.point.z) > 0.3);
  const p = building ? nudge.copy(hit.face!.normal).multiplyScalar(-0.05).add(hit.point) : hit.point;
  const v = vertexOfHit(grid, occ, p.x, -p.z, hit.point.y, building);
  if (v < 0) return -1;
  pickedY = hit.point.y - (building ? occ.groundY(v) : w.groundAt(hit.point.x, -hit.point.z)); // (heights count from the ground the stack stands on, so Demolish and gap filling work on a hill)
  pickedLevel = levelOfHit(pickedY, hit.face ? hit.face.normal.y : 1);
  return occ.buildable(v) || occ.shallow(v) || (!!grid.islands && (toolbar.tool === 'raise' || toolbar.tool === 'lower') && !grid.boundary[v]) ? v : -1;
}

function refreshHover() {
  previewBridge();
  const { occ } = w;
  view.setHoverColor(toolbar.tool === 'demolish');
  if (hovered < 0) return view.setHover(-1, 0);
  const f = occ.floors(hovered), g = occ.groundY(hovered); // (a stack stands at its own ground height; flat tiles follow the slope)
  const gap = toolbar.tool === 'house' || toolbar.tool === 'shop' ? gapPicked(hovered) : -1;
  if (gap >= 0) return view.setHover(hovered, g + gap * FLOOR_HEIGHT, g + (gap + 1) * FLOOR_HEIGHT); // refills the gap under the cursor
  // Build tools glow only where the edit can happen (no glow above a house at the floor cap, on water or on a built road); Demolish shows exactly what will go (top floor, or the road / river tile).
  if (toolbar.tool === 'paint') return f > 0 ? view.setHover(hovered, g, g + f * FLOOR_HEIGHT) : view.setHover(-1, 0); // the whole stack glows: paint takes the building
  if (w.grid.islands && (toolbar.tool === 'raise' || toolbar.tool === 'lower' || toolbar.tool === 'bridge')) {
    if (toolbar.tool === 'lower' && w.grid.terrain[hovered] !== 0) return view.setHover(-1, 0);
    return view.setHover(hovered, g, g + 0.14);
  }
  if (toolbar.tool === 'props') return previewProp(hovered);
  if (toolbar.tool === 'demolish' && show?.at(hovered)) return view.setHover(hovered, 0, 0.12, true);
  if (toolbar.tool === 'field') return view.setHover(fieldAt(hovered) ? hovered : -1, 0, 0.12, true);
  if (toolbar.tool === 'tree') return view.setHover(treeAt(hovered) ? hovered : -1, 0, 0.12, true); // warm where a tree can go, nothing where it cannot
  if (toolbar.tool === 'raise' || toolbar.tool === 'lower') return view.setHover(toolbar.tool === 'raise' ? (occ.canRaise(hovered) ? hovered : -1) : (occ.canLower(hovered) ? hovered : -1), 0, 0.12, true);
  if (toolbar.tool === 'demolish' && fieldMarksAt(w.data.sites, hovered).length) return view.setHover(hovered, 0, 0.12, true);
  if (toolbar.tool === 'demolish' && w.planted.has(hovered)) return view.setHover(hovered, 0, 0.12, true);
  if (tubeRules && toolbar.tool === 'road') return view.setHover(occ.canAddTube(hovered, levels.level - 1, tubeRules.maxLevel) ? hovered : -1, (levels.level - 1) * FLOOR_HEIGHT, (levels.level - 1) * FLOOR_HEIGHT + 0.12, true);
  if (tubeRules && toolbar.tool === 'demolish' && occ.tubeMask(hovered)) return view.setHover(hovered, (31 - Math.clz32(occ.tubeMask(hovered))) * FLOOR_HEIGHT, (31 - Math.clz32(occ.tubeMask(hovered))) * FLOOR_HEIGHT + 0.12, true);
  if (toolbar.tool !== 'demolish' && !occ.canAdd(hovered, toolbar.tool === 'road' || toolbar.tool === 'river' || toolbar.tool === 'pier' ? toolbar.tool : 'house')) return view.setHover(-1, 0);
  if (toolbar.tool === 'demolish' && f === 0 && (occ.ground(hovered) === 0 || occ.ground(hovered) === SEA)) return view.setHover(-1, 0);
  // The floor (with its roof) that will change: the one a build adds, the storey under the cursor for a demolish (with the roof if it is the top one); a flat tile for roads, rivers and ground.
  const flat = toolbar.tool === 'road' || toolbar.tool === 'river' || toolbar.tool === 'pier' || (toolbar.tool === 'demolish' && f === 0);
  const top = toolbar.tool === 'demolish' ? storey(hovered) + 1 : f + 1;
  if (flat) view.setHover(hovered, 0, 0.12, true);
  // Adding tints the storey under the new one too: the roof alone was too little to see from the play view.
  else view.setHover(hovered, g + Math.max(0, top - (toolbar.tool === 'demolish' ? 1 : 2)) * FLOOR_HEIGHT, g + (top + (toolbar.tool === 'demolish' && top === f ? theme().build.roofRise : 0)) * FLOOR_HEIGHT);
}

/** Story props: the glow shows the plot the prop will go to (the one under the pointer, or one close by); red with the reason where it cannot. */
let refusal = '';
function previewProp(v: number) {
  if (!show || show.at(v)) return view.setHover(-1, 0); // (a standing prop is in sight by itself)
  const at = show.near(v, propTray.index);
  hideNote(refusal);
  refusal = '';
  if (at < 0) {
    show.canAdd(v, propTray.index, (reason) => { refusal = reason; });
    view.setHoverColor(true);
    showNote(refusal);
  }
  const u = at < 0 ? v : at, floors = w.occ.floors(u), g = w.occ.groundY(u);
  if (floors) view.setHover(u, g, g + floors * FLOOR_HEIGHT); // (a flat tile under a house would not be seen)
  else view.setHover(u, 0, 0.12, true);
}

/** Birds near an edit take off. */
const scatter = (v: number) => w.wildlife.scatter(w.grid.positions[v * 2]!, w.grid.positions[v * 2 + 1]!);
const remove = (v: number) => {
  if (show?.remove(v)) { sound.chime('demolish'); refreshProps(); return refreshHover(); } // a story prop goes first, its scene with it
  if (w.occ.removeBridges((b) => b.a === v || b.b === v)) { w.data.invalidate(); sound.chime('demolish'); share.changed(); return refreshHover(); } // a bridge goes at either of its ends
  const marks = fieldMarksAt(w.data.sites, v);
  if (marks.length) { for (const m of marks) w.fields.delete(m); w.data.invalidate(); sound.chime('demolish'); refreshProps(); return refreshHover(); } // a field the player laid out goes with one click
  if (w.occ.ground(v) === 0 && w.planted.delete(v)) { sound.chime('demolish'); refreshProps(); return refreshHover(); } // a planted tree goes only when nothing else stands there
  if (tubeRules && w.occ.tubeMask(v)) { if (w.town.edit(v, 'remove', () => w.occ.removeTube(v), performance.now())) { sound.chime('demolish'); share.changed(); } return refreshHover(); } // (a tube goes before what stands under it)
  const level = storey(v);
  if (w.town.edit(v, 'remove', () => w.occ.removeAt(v, level), performance.now())) { scatter(v); sound.chime('demolish'); share.changed(); }
  refreshHover();
};

/** Raise or Lower the terrain at v (the whole house block when it holds one): rebuild the plinth around it and re-seat the props. */
const lift = (v: number, up: boolean) => {
  if (w.grid.islands) { reland(v, up); share.changed(); return refreshHover(); }
  const qs = liftTerrain(w, nbrs, v, up, performance.now());
  if (qs) { view.setTerrain(qs); refreshProps(); scatter(v); sound.chime(up ? 'raise' : 'lower'); }
  refreshHover();
};

/** A new floor takes the colour selected in the picker (Auto = district palette). */
const addFloor = (v: number, shop: boolean) => {
  const gap = gapPicked(v);
  if (gap >= 0) {
    const ok = w.occ.fillGap(v, gap, shop);
    if (ok) w.occ.setPaint(v, gap, colours.family);
    return ok;
  }
  const ok = w.occ.addHouse(v, shop);
  if (ok) w.occ.setPaint(v, w.occ.floors(v) - 1, colours.family);
  return ok;
};

/** The resident the camera follows (#67), seconds since it began, and the card. */
let following = -1, followT = 0;
const stopFollow = () => { following = -1; followCard.hide(); };
const followCard = createFollowCard(document.body, stopFollow);
const startFollow = (key: number) => {
  const r = w.peds.walkers.get(key);
  if (!r) return;
  const L = theme().text.life, W = theme().residents.words, floors = (id: number) => w.data.buildings.find((b) => b.id === id)?.floors ?? 1;
  following = key; followT = 0;
  followCard.show(residentName(key, r.home), [L.home.replace('{n}', String(floors(r.home))).replace('{place}', W.home), r.work >= 0 ? (isSiteJob(r.work) ? jobWords(w.data.sites, r.work) : L.work.replace('{n}', String(floors(r.work))).replace('{place}', W.work)) : L.noWork]);
};
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && following >= 0) stopFollow(); });
/** The resident whose figure is within FOLLOW_PICK px of a screen point (nearest on screen), or -1. */
const FOLLOW_PICK = 30, FOLLOW_TOUCH = 36;
function residentAt(clientX: number, clientY: number, radius = FOLLOW_PICK): number {
  const r = view.renderer.domElement.getBoundingClientRect(), p = new Vector3();
  let best = -1, bd = radius;
  for (const a of w.peds.actors()) {
    p.set(a.x, 0.07 + a.z + 0.14, -a.y).project(view.camera);
    if (p.z > 1) continue;
    const d = Math.hypot(((p.x + 1) / 2) * r.width + r.left - clientX, ((1 - p.y) / 2) * r.height + r.top - clientY);
    if (d < bd) { bd = d; best = a.key; }
  }
  return best;
}

/** The standing story prop drawn within 36 px of a screen point. */
function propAt(clientX: number, clientY: number): Standing | undefined {
  const r = view.renderer.domElement.getBoundingClientRect(), p = new Vector3();
  let best: Standing | undefined, bd = 36;
  for (const s of show?.standing.values() ?? []) {
    p.set(s.spot.x, standY(show!.land, s.spot.x, s.spot.z, w.groundAt) + 0.25, s.spot.z).project(view.camera);
    const d = Math.hypot(((p.x + 1) / 2) * r.width + r.left - clientX, ((1 - p.y) / 2) * r.height + r.top - clientY);
    if (p.z < 1 && d < bd) { bd = d; best = s; }
  }
  return best;
}

attachPointer({
  dom: view.renderer.domElement,
  pick,
  ...view.gestures,
  holds: () => !photo.active,
  tap(x, y, touch) {
    if (!photo.active && beachFinds.tap(x, y)) return true; // (#81)
    const prop = !photo.active && toolbar.tool !== 'demolish' && toolbar.tool !== 'props' ? propAt(x, y) : undefined;
    if (prop) { show!.play(prop.v); return true; } // (R15: a tap plays its scene; nothing more while it runs)
    const k = residentAt(x, y, touch ? FOLLOW_TOUCH : FOLLOW_PICK);
    if (k >= 0) { startFollow(k); return true; }
    if (following < 0) return false;
    stopFollow(); // (clicking empty ground stops following and does not build)
    return true;
  },
  onHover(v) {
    if (photo.active) return;
    hovered = v;
    refreshHover();
    tags.hover(v);
  },
  onAdd(v) {
    if (photo.active) return;
    if (toolbar.tool === 'demolish') return remove(v);
    if (toolbar.tool === 'raise' || toolbar.tool === 'lower') return lift(v, toolbar.tool === 'raise');
    if (toolbar.tool === 'bridge') return bridgeTap(v);
    const { occ } = w;
    const tool = toolbar.tool;
    if (tool === 'paint' && tags.active) return tags.edit(v);
    if (tool === 'paint') { if (occ.floors(v) > 0) { w.town.paintBuilding(v, colours.family); sound.chime('paint'); share.changed(); } return refreshHover(); }
    if (tool === 'props') {
      const at = show?.near(v, propTray.index) ?? -1;
      if (at >= 0 && show!.add(at, propTray.index)) { sound.chime('tree'); refreshProps(); }
      else hovered = v; // (a touch has no hover: a refused tap still shows its red plot and reason)
      return refreshHover();
    }
    if (tool === 'field') {
      if (fieldAt(v)) { w.fields.add(v); w.data.invalidate(); refreshProps(); sound.chime('field'); }
      return refreshHover();
    }
    if (tool === 'tree') {
      if (treeAt(v)) { w.planted.set(v, theme().props.plantKind ?? nextTree); nextTree = ((nextTree + 1) % 3) as 0 | 1 | 2; refreshProps(); sound.chime('tree'); }
      return refreshHover();
    }
    if (tubeRules && tool === 'road') {
      if (w.town.edit(v, 'add', () => occ.addTube(v, levels.level - 1, tubeRules.maxLevel), performance.now())) { sound.chime('road'); share.changed(); }
      return refreshHover();
    }
    if (w.town.edit(v, 'add', () => (tool === 'road' ? occ.addRoad(v) : tool === 'river' ? occ.addRiver(v) : tool === 'pier' ? occ.addPier(v) : addFloor(v, tool === 'shop')), performance.now())) { scatter(v); sound.chime(tool); share.changed(); } // (at once, not at the next frame: the page may be closed before it)
    refreshHover();
  },
  onRemove: (v) => photo.active || (toolbar.tool === 'raise' || toolbar.tool === 'lower' ? lift(v, toolbar.tool === 'lower') : remove(v)), // (right-click or long-press: the inverse of the tool)
});

// Lock, call or app switch in the app: stop the picture, the sound and the music, and save.
native?.attach({
  pause: () => { void sound.engine?.ctx.suspend(); sound.engine?.track?.pause(); void share.flush(); },
  resume: () => { document.dispatchEvent(new Event('visibilitychange')); }, // (the sound's own way back)
});
/** The picker stays over the game until the town's first frame is drawn (R9-WP-05): until then there are only buttons on an empty page. */
let uncover = intro?.done;
/** The camera's settle into the town as the map lifts (#239); none without the map's zoom. Set up at the end, once the opening view stands. */
let arrival: ReturnType<typeof createArrival> | null = null;
intro?.progress(); // (the town is built)
let propRings = 1, leanTrees = false;
/** (#247) Highest of the last frames: the whole picture, and what in it the buildings' pieces cannot give up. */
const totalPeak = createPeak(), restPeak = createPeak();
let lastNow = 0, ringTown: unknown = null, ringVersion = -1, warm = 0; // 0 shaders not asked for, 1 compiling, 2 ready
/** The town whose building shaders have been asked for, and its stand-ins until the frame that warm-draws them and the whole scene (a new map brings a new town). */
let warmTown: typeof w.town | null = null, standIns: Group | null = null;
/** Take the stand-ins out of the scene: they are drawn only while warming up. A town replaced while the shaders still compile (a new map, a loaded one) leaves a set behind otherwise, drawn every frame from then on. */
function dropStandIns(): void {
  if (!standIns) return;
  view.scene.remove(standIns); standIns.traverse((o) => (o instanceof BatchedMesh ? o.dispose() : (o as Mesh).geometry?.dispose())); standIns = null;
}
view.renderer.setAnimationLoop((now) => {
  if (document.hidden || native?.held) return;
  // Paused and untouched: 10 frames a second are enough for the water. (Not in an automated browser, which stops the clock for pictures.)
  const resting = !navigator.webdriver && clock.speed === 0 && pointers === 0 && now - lastInput > 10_000;
  const gap = now - lastNow;
  if (gap < (resting ? 95 : phone && !navigator.webdriver ? minGap(quality.levers.fps ?? 60) : 0)) return;
  if (!resting) quality.frame(gap, pointers > 0);
  speed.frame(now);
  const dtMs = Math.min(now - lastNow, 100);
  clock.update(dtMs);
  sound.update(now);
  lastNow = now;
  const light = view.setTime(clock.hour);
  w.town.setNight(light.home, light.shop);
  const river = riverColour(light, clock.hour);
  w.town.setWater(river);
  props.setWater(river, now / 1000);
  view.sea.update(light.water, now / 1000, light.horizon, river);
  openSea.update(now / 1000);
  openSea.setLight(light);
  seaLife.update(now / 1000, 1 - light.night, view.camera.position);
  refreshClock();
  view.controls.update();
  arrival?.step(dtMs);
  view.followCamera(resting);
  // (#84) the season colours the town and dresses its people; lying snow turns showers into snowfall
  const season = seasonAt(sky.picks.season, days.tick(clock.hour));
  const snow = updateSeason(season, dtMs / 1000);
  figures.setSeason(season);
  if (theme().surround.ice) { view.sea.setIce(snow); view.sea.setHuts(snow > 0.8); } // (Frostfjord: the shallows freeze with the snow)
  weather.update(weatherAt(sky.picks.weather, w.seed, days.tick(clock.hour), clock.hour), dtMs / 1000, now / 1000, view.camera, view.controls.target, view.weather.fog, snow); // (#85)
  figures.setRain(weather.now.rain * (1 - snow));
  w.town.setCamera(view.camera.position.x, view.camera.position.y, view.camera.position.z);
  w.town.update(now);
  if (ringTown !== w.town || ringVersion !== w.town.version) { ringTown = w.town; ringVersion = w.town.version; view.sea.setPosts(w.town.wetPosts()); view.sea.setFoam(w.town.foamLines()); } // foam rings at the stilt posts, after any edit
  // Graphs rebuild once per frame at most, after any edits.
  if (w.data.update()) {
    if (w.fields.size) { const live = new Set(w.data.sites.map((s) => s.mark)); for (const m of [...w.fields]) if (!live.has(m)) w.fields.delete(m); } // (a field built over is forgotten, like a planted tree)
    drawBays(w.data);
    drawCrossings(w.data);
    debug.update(w.data);
    w.peds.rebuild(clock.hour);
    w.town.setGarages(w.peds.garageHomes);
    refreshProps();
    beachFinds.prune(); // (#81)
  }
  w.peds.season = season;
  w.peds.around.keep = show?.keepOut() ?? [];
  w.peds.update(clock.hour, (dtMs / 1000) * clock.speed);
  w.traffic.update((dtMs / 1000) * clock.speed);
  book.update((dtMs / 1000) * clock.speed); // (#78)
  ideas.update(dtMs / 1000); // (#77)
  events.update(clock.hour, (dtMs / 1000) * clock.speed);
  eventsView.update(events, view.camera.position, now / 1000, light.home);
  tubesView.sync(w.grid, w.occ, w.town.version);
  tubesView.setLight(1 - light.night);
  skyBridges.sync(w.grid, w.occ, w.town.version);
  skyBridges.setNight(light.home);
  // (#247) the last picture, read before the pieces are chosen again
  const drawn = view.renderer.info.render.triangles, total = totalPeak(drawn);
  const allow = BUDGET - restPeak(drawn - (domesView?.triangles ?? 0) - (shellsView?.triangles ?? 0));
  if (domesView) { domesView.sync(w.grid, w.occ, w.town.version); domesView.update(view.camera, allow); }
  if (shellsView) { shellsView.sync(w.grid, w.occ); shellsView.update(view.camera, light.home, allow); }
  village.update(view.camera.position, now / 1000, { town: w.town, hour: clock.hour, season });
  sitesView.update(view.camera.position, season, clock.hour, snow);
  if (quality.levers.crowd === 1) figures.draw(w.peds.walkers.values(), w.peds.outdoors.outings, w.peds.strolls.walkers, events.guests, w.peds.crew.workers, w.peds.around.list);
  else figures.draw(some(w.peds.walkers.values(), w.peds.walkers.size), w.peds.outdoors.outings, w.peds.strolls.walkers, [...some(events.guests, events.guests.length)], w.peds.crew.workers, [...some(w.peds.around.list, w.peds.around.list.length)]);
  glows.set(figures.mesh.lanterns, light.home);
  for (const e of w.peds.greet.events.splice(0)) { const a = w.peds.actor(e.key); if (a) bubbles.add(a, e.icon, e.dur); }
  for (const e of events.takeBubbles()) { const a = events.actor(e.key); if (a) bubbles.add(a, e.icon, e.dur); }
  bubbles.update((dtMs / 1000) * clock.speed, clock.hour, (k) => (k < 0 ? events.actor(k) : w.peds.actor(k)), () => w.peds.actors(), [view.controls.target.x, -view.controls.target.z]);
  bubbleView.draw(storyView.bubbles.length ? [...storyView.bubbles, ...bubbles.list] : bubbles.list);
  if (following >= 0) {
    const p = w.peds.where(following);
    if (!p) stopFollow();
    else { followT += dtMs / 1000; followStep(view.controls, view.camera, p.x, -p.y, dtMs / 1000, followT); followCard.setDoing(doingText(p.act)); }
  }
  carMeshes.draw(w.traffic.cars.values(), tubeRules ? (clearW === w ? clear! : (clearW = w, clear = createTubeClearance(w.grid, w.occ))) : undefined);
  carMeshes.setNight(light.home);
  w.wildlife.update(Math.min(dtMs / 1000, 0.1) * clock.speed, clock.hour);
  wild.draw(w.wildlife);
  if (quality.levers.crowd < 1) for (const m of wild.group.children as InstancedMesh[]) m.count = Math.ceil(m.count * quality.levers.crowd);
  // (#247) a picture near the triangle limit draws its trees and yards in less detail from a little closer; back to full once there is room again
  // (the peak: a frame that skips the shadow pass is not room)
  if (drawn > PROP_TRIM_OVER) { leanTrees = propRings === 0.5; propRings = propRings === 1 ? 0.7 : 0.5; } else if (total < PROP_RESTORE_UNDER) { propRings = 1; leanTrees = false; }
  props.update(view.camera.position.x, view.camera.position.y, view.camera.position.z, propRings, leanTrees);
  props.setNight(light.home);
  beachFinds.update(dtMs / 1000, now / 1000); // (#81)
  if (show) { // (R15: the scene clock pauses with the game clock but keeps its own speed)
    const dt = clock.speed > 0 ? dtMs / 1000 : 0, cam = view.camera.position;
    const wet = weather.now.rain > 0.2, kind = wet ? (snow > 0.5 ? 'snow' : 'rain') : 'clear'; // (the game has no wind of its own: a clear sky counts as windy too)
    show.update(dt, { hour: clock.hour, season, weather: kind, near: (s) => Math.hypot(cam.x - s.x, cam.y, cam.z - s.z) < 60 });
    storyView.update(show, season, cam, dt);
  }
  if (ferryTown !== w.town || ferryVersion !== w.town.version) { ferryTown = w.town; ferryVersion = w.town.version; if (ferry.refresh(w.grid, w.occ)) showNote(theme().ferry.note); } // (#82)
  ferry.update((dtMs / 1000) * clock.speed, now / 1000); // (#82)
  if (w.peds.occupiedChanged) { w.peds.occupiedChanged = false; w.town.setHomeOccupied(w.peds.occupied); pools.touch(); }
  pools.update(light.home, light.shop);
  debug.frame(w.peds, w.traffic);
  if (warmTown !== w.town) { dropStandIns(); warmTown = w.town; standIns = warmTown.standIns(); standIns.add(...props.standIns(), ...drawBays.standIns(), ...drawCrossings.standIns(), ...(tubeRules ? tubesView.standIns() : []), ...(domesView?.standIns() ?? []), ...(shellsView?.standIns() ?? []), ...(view.sea.standIns?.() ?? [])); view.scene.add(standIns); }
  // The first frame only asks for the shaders, so the driver can build them side by side instead of one at a time as the first draw meets them.
  if (!warm) { warm = 1; void view.renderer.compileAsync(view.scene, view.camera).finally(() => { warm = 2; intro?.progress(); }); }
  if (warm < 2) return;
  if (standIns) { // (#233: draw everything once, the picture is drawn over at once)
    view.renderer.shadowMap.needsUpdate = true;
    warmDraw(view.scene, () => view.renderer.render(view.scene, view.camera));
    view.renderer.shadowMap.needsUpdate = true;
    sound.prime(); // (and the audio graph, not at the first touch)
    dropStandIns();
  }
  if (!photo.render()) { view.renderer.render(view.scene, view.camera); book.afterRender(); } // (#78)
  if (uncover) { const done = uncover; requestAnimationFrame(() => done(arrival?.begin)); uncover = undefined; } // (one frame on, when that picture is on the screen)
});

/** Screen position (CSS px) of a vertex at height y; used by the browser verification script. */
const project = (v: number, y = 0): [number, number] => {
  const p = new Vector3(w.grid.positions[v * 2]!, y, -w.grid.positions[v * 2 + 1]!).project(view.camera);
  const r = view.renderer.domElement.getBoundingClientRect();
  return [((p.x + 1) / 2) * r.width + r.left, ((1 - p.y) / 2) * r.height + r.top];
};

if (import.meta.env.DEV) {
  const stories = {
    get list() { return [...(show?.standing.values() ?? [])].map((s) => ({ v: s.v, i: s.i, id: s.prop.id, length: s.prop.length, t: s.t, x: s.spot.x, z: s.spot.z, yaw: s.spot.yaw, entry: s.spot.entry, y: standY(show!.land, s.spot.x, s.spot.z, w.groundAt) })); },
    props: () => theme().stories?.props.map((p) => ({ id: p.id, length: p.length, where: p.where })) ?? [],
    add: (v: number, i: number) => { const ok = !!show?.add(v, i); if (ok) refreshProps(); return ok; },
    /** Put prop i near the middle, in open sight and apart from the others (`StoryShow.find`); returns the vertex or -1. */
    place: (i: number) => {
      const p = w.grid.positions, far = (v: number) => Math.hypot(p[v * 2]!, p[v * 2 + 1]!);
      const v = show?.find(Array.from({ length: w.grid.vertexCount }, (_, k) => k).sort((a, b) => far(a) - far(b)), i) ?? -1;
      return v >= 0 && stories.add(v, i) ? v : -1;
    },
    play: (v: number) => !!show?.play(v),
    hold: (v: number, t: number) => !!show?.hold(v, t),
    remove,
    triangles: () => storyView.triangles(),
  };
  const handle = { shells: shellsView, stories, weather, sky, days, events, eventsView, village, sitesView, tags, share, book, ideas, sound, photo, bubbles, follow: { start: startFollow, stop: stopFollow, get key() { return following; }, residentAt }, openSea, seaLife, colours, config, wild, ray, V3: Vector3, figures, carMeshes, props, debug, view, toolbar, renderer: view.renderer, project, pick, resetMap, generate, edit: (v: number, mode: 'add' | 'remove', fn: () => boolean) => w.town.edit(v, mode, fn, performance.now()), clock };
  for (const k of ['grid', 'occ', 'town', 'data', 'peds', 'traffic', 'planted', 'fields', 'wildlife', 'seed', 'genSeed', 'treeSeed', 'names'] as const) Object.defineProperty(handle, k, { get: () => w[k], enumerable: true });
  Object.assign(window, { porchlight: handle });
  Object.assign(handle, { beachFinds }); // (#81)
  Object.assign(handle, { ferry }); // (#82)
}

// A phone may take the graphics memory away (#233). Restoring every buffer in place is not worth trusting: save, and reload into the same world and view.
const CAM_KEY = 'porchlight.camera';
const kept = readStore(CAM_KEY, 'session');
if (kept) {
  writeStore(CAM_KEY, null, 'session');
  const [p, t] = JSON.parse(kept) as [number[], number[]];
  view.camera.position.fromArray(p);
  view.controls.target.fromArray(t);
  view.controls.update();
}
if (intro?.zoom && !kept) arrival = createArrival(view.camera, view.controls, window); // (a view kept over a lost context is shown as it was)
view.renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  arrival?.end(true);
  view.renderer.setAnimationLoop(null);
  writeStore(CAM_KEY, JSON.stringify([view.camera.position.toArray(), view.controls.target.toArray()]), 'session');
  const url = new URL(location.href);
  url.searchParams.set('world', activeWorld().id);
  url.hash = '';
  void share.flush().finally(() => location.replace(url));
});
