# World themes: authoring guide (R5 #65, rewritten R9-TS-16 #119)

A world is a registry entry, a theme folder and a lazy chunk. The engine (grid, WFC, sim, render pipeline) is shared; a world supplies data and geometry factories through one `Theme` object. Types are in `src/theme/types.ts` and `src/theme/kits.ts`; this guide says what to do with them.

## What a world is

1. **Registry entry** in `src/theme/registry.ts` (`WORLDS`): `id` (a `WorldId` union member), working `name`, `pitch` (one sentence, at most 60 characters), `status` (`playable` or `comingSoon`), `accent` colour, optional `music: { title, file }`, `load` (a dynamic import returning the `Theme`), and the optional flags `locked` and `dev`. A coming soon world has no `load`. Names, sentences and tracks are data: renaming is a one-line change, nothing else holds a literal.
2. **Theme folder** `src/theme/<id>/` with an `index.ts` exporting the `Theme`. The Bay is `src/theme/bay/` (`bayTheme`); the developer-only proof world is `src/theme/proof/`.
3. **Lazy chunk**: `load: () => import('./<id>').then((m) => m.<id>Theme)`. Each world is its own chunk, so the first load carries only the chosen world.

The theme is fixed for a page's lifetime: `bootWorld` calls `setTheme(...)` before anything reads `theme()`, and `theme()` throws if read earlier. Never read it at import time; use `theme().x` inside functions, or `themed((t) => ...)` (`src/theme/index.ts`) for derived tables.

## The sub-kits

| `Theme` field | What it controls | Engine-owned | Theme-owned | Bay file |
|---|---|---|---|---|
| `palette` | Named colours, wall and roof families, exclusions, district shares, sky keys, ground, sea and sand colours, photo grades, `baked` vertex colours (per SLOT) | How colours are picked and blended | All the values | `bay/palette.ts` |
| `sky` | `kind` (`dome`; `space`, `waterSurface` are stubs) and keyframes by hour | Dome, fog, sun and moon, light rig, hour blend (`render/daylight.ts`), weather tint | Kind and keys | `bay/parts.ts` |
| `surround` | What lies beyond the land: `kind` (`sea`, `plain`; `cloudSea`, `seaFloor` are stubs), water, shore and plain colours | Coastline mask, shore distance field, shallows band, sea mesh and shaders | Kind and colours | `bay/parts.ts` |
| `openSea` | Flags: islets, cottages, lighthouse, boats, seaLife, wildlife, ferry | Placement from the map seed, paths, animation | Which exist | `bay/parts.ts` |
| `kit` | `building`, `ground`, `pier`, `stilt` factories returning `Template` | WFC, tiers, slope refinement, merging, placement | The geometry | `bay/kit/` (build, ground, pier, stilts, roof, walls, terrace, stone, round) |
| `props` | Trees (`treeSizes`, `coats`), lamps, fences, benches, ponds, fountains, garden bits, street `decor` | Placement, levels of detail, instancing | The builders | `bay/props.ts`, `bay/decor.ts` |
| `build` | Roof rise, terrace, tower window columns, shingle, chimney, facade rules | Door, garage and window search (only `windowsOnOpenWallsOnly` is read so far) | The numbers and rules | `bay/rules.ts` |
| `mobility` | Vehicle kinds: builder, share, speed, `travelHeight`, `parks` | Road graph, A*, give-way, bays, car cap | The list and looks | `bay/parts.ts` |
| `residents` | Figure builder, outdoor acts (hours, mood, sentence, spots, prop), day shape, words for home and work | Households, routine timing, A* on the walk graph, bubbles, greetings, follow card | The list and looks | `bay/parts.ts` |
| `trades` | Shop trades, colours, sign and stand builders | Trade choice by surroundings | The data and builders | `bay/trades.ts` |
| `ambience` | Weather and season looks and words, `weather.dress` (`precip` `streaks`/`flakes`, `fog` `banks`/`haze`), umbrellas | Timing, wetness, visibility, overcast | Looks and words | `bay/ambience.ts` |
| `finds` | Beach finds and rare sightings | Washing up, saving | Items | `bay/finds.ts` |
| `ferry` | The ferry to the islets | Route (needs islets, water and the `ferry` flag) | Looks | `bay/ferry.ts` |
| `events` | Market stalls, window boxes, festival lanterns and poles | Calendar and placement | Builders | `bay/events.ts` |
| `sound` | Layers (gain from `Readings`, voices), rates and events | Audio graph, master chain, readings, sliders, mute (`audio/`) | The recipe | `bay/sound.ts` |
| `tools` | Per tool a label, icon (inline svg, 24 px grid) and `places` words; `hidden` tools | Ids, keys, order (`ui/tools.ts`) | Words and icons | `bay/tools.ts` |
| `text` | Reset label and Generate hint (the row is "Generate Town" in every world, `src/ui/text.ts`), photo mode words and island names, follow card words | UI layout | Words | `bay/text.ts` |
| `keeps` | Words of names, island codes, memory book, ideas | The features | Words | `bay/keeps.ts` |

The Bay's `index.ts` shows the assembly: one object literal naming every field.

## What stays engine-owned

- The grid (irregular relaxed quad grid), occupancy, WFC module selection (`modules/select.ts`), terrain and its levels (raise and lower, slopes).
- A* on the road graph and the walk graph, including the `level` field on nodes, edges and junction boxes (0 today). Traffic rules: drive on the right, all-way stop and yield, park only in marked bays. Walkers use sidewalks and marked crossings.
- The ten tool ids and keys: House 1, Shop 2, Road 3, Pier 4, River 5, Tree 6, Raise 7, Lower 8, Paint 9, Demolish X. A theme names them, may hide some, never rebinds them.
- The scale bible and constants in `src/config.ts` (`QUAD`, `FLOOR_HEIGHT`, `P`, `MAX_FLOORS`, lane and sidewalk widths, terrain, tiers, sim numbers). A theme fits them.
- The rounded-edges rule: no sharp edges on corners, roofs, kerbs or junctions.
- Procedural only: no model files and no image textures. Shapes are built in code (`src/theme/geo.ts` helpers) and surface detail comes from the shared surface shader (docs/visual-guide.md, section 5).
- The `SLOT` enum and `Template` contract (`src/modules/kit.ts`). A theme needing a new colour slot adds an id to `SLOT` and a colour in its `palette.baked.slots`; there is no per-theme enum.
- The render pipeline (`render/town.ts` and `render/town/*`), sim, audio graph, UI shell, photo mode, island code format.

## Boot and switching

- `requestedWorld()` reads `?world=<id>`, else localStorage `porchlight.world`. `chooseWorld()` accepts it only if the id is known and `worldAccess(id)` is `playable`; otherwise `fallbackWorld` returns the Bay. `bootWorld()` awaits the loader, calls `setActiveWorld` and `setTheme`; if a non-Bay chunk fails to load it falls back to the Bay.
- `worldAccess(id, { all, worlds })` (`src/theme/access.ts`) returns `playable`, `comingSoon` or `locked`: no `load` or status `comingSoon` is coming soon; a `dev` world needs `?worlds=all`; a `locked` world is locked unless `?worlds=all`. Nothing sets `locked` in Release 9.
- The picker runs before boot (`src/ui/worlds-flow.ts` `introFor`): a cold load shows the splash then the picker; a playable `?world=`, a `#i=` link or an automated browser (`navigator.webdriver`) skips it; `?intro=1` forces it, `?picker=1` shows the picker alone (the Worlds menu entry); an unknown or coming soon `?world=` lands on the picker. The picker lists `PICKER_WORLDS` (the registry without `dev` worlds).
- Switching reloads the page: `switchWorld(id, hash)` stores the id, sets `?world=` and reloads. There is no hot swap.

## Saves, keepsakes and island codes

- Per world, in localStorage under `porchlight.<world>.<name>` (`slot(name)` in `src/saves.ts`): `town` (autosave), `book` (memory book), `ideas`, `finds.<seed>`. Global keys stay global: sound, music, volumes, weather, season, and `porchlight.world`.
- `migrateLegacy()` runs after boot and moves the Release 8 keys (`porchlight.town`, `.book`, `.ideas`, `.finds.<seed>`) into the Bay's slot: copy, read back, then remove the old key; a different existing value leaves the old key alone.
- Island codes (`src/town/islandcode.ts`): Bay codes carry no world tag and are byte-identical to Release 8. A code for any other world starts with an escape (5 bits `00100`) then a 4-bit index of the world in `WORLDS`, then the normal header. Old base32 and `PL1` codes load into the Bay. A code of another world reloads into that world if playable, else says it is coming soon.
- **The order of `WORLDS` is a contract: append only.** The index is baked into players' codes. Never reorder or delete an entry; `proof` is last for this reason.

## Work sites

Optional `Theme.sites: WorkSiteKit` (src/theme/sites.ts; R9-TS-18, shipped in R11 for Hearthmoor and Frostfjord; absent in the Bay: no sites, shop jobs only, byte-identical). A site is open-land work that residents walk to and do in the open: strip fields, a well, fish racks, a boat slip, and next the rice terraces, tea rows, foggara shafts, seguia gates and shaduf wells.

Declare per kind (`SiteKind`):
- `id`, `job` (the follow-card sentence, e.g. "Works the strip fields"), `variants` (looks of the kind, picked per site by hash).
- `cells` 1 or 2: footprint in grid vertices (a grid cell is about 1.9 units across). 1 centres on a free vertex; 2 on the midpoint of two neighbouring free vertices with local x along the pair.
- `rule`: `near` ('town', 'road' or 'water'), `ground` ('flat' default, or 'any'), `per` (one site per this many homes, the first at `per` homes), `max`, `gap` (minimum distance between two of the kind), `reach` (default 2.6, the longest trodden path to a sidewalk node).
- `spots`: where the workers stand, one per job (at most 8), in the site's local frame (x along the long side, z toward the front which faces the sidewalk, origin on the ground, y up; one entry is `{ x, z, fx, fz }`, the last two the facing).
- `acts`: `SiteAct`s, which are `ActDef`s (id, `hours`, `mood`, `doing` sentence, `squash`, hand `prop` in the person's frame) plus `seasons`, `spots` (only these workers do it, so one ploughs while two sow) and `pace` (walk to and fro along the facing this far each way). At an hour, season and spot the first act that fits is done; with none the worker is indoors (so cover the working day in every season, a unit test checks it).
- `build(b, { lod, season, variant })`: the site's props, instanced (built once per kind, season, level of detail and variant; never per site). lod 0 near detail, 1 mid, 2 far (a few triangles, flat colour). Seasons change the look (crops, snow). Rounded edges and sitting on the ground (y = 0) as everywhere.

And once per theme (`WorkSiteKit`): `kinds`, `share` (the share of residents, 0..1, who prefer a site job when a slot is free; the rest, and anyone with no slot free, keep shop jobs), `minHomes`, `path` (colour of the trodden path).

Engine rules (town/sites.ts, jobs.ts, walkers.ts, render/sites.ts), nothing for a theme to do: sites are a pure function of the town, the map seed (the tree seed) and the theme, recomputed on every town change and never saved, so island codes reproduce them. They stand only on free land (no building, road, river, pier, planted tree; not a courtyard) with a sidewalk node within `reach` and open ground to it; their vertices keep trees and gardens away and the Tree tool refuses them; building, paving or planting over a site removes it and its workers fall back to a shop job. Each spot is a job slot (`slotId`, ids at or above `SITE_ID`), a node on the sidewalk graph linked to the nearest sidewalk node by a short trodden path (drawn as a ribbon), so residents walk there by A* in working hours and stand at the spot, visible, doing the act (`SiteCrew`, drawn by the figure renderer with the act's prop). Site workers do not drive. `allActs()` (town/sites.ts) is the list that resolves an act id for moods, the card and props.

## Tubes and levels

Engine feature for stacked walkways (R13; Kelp Hollow uses it, #140 #141). It is off unless the theme sets `build.tubes`; the Bay and every other world are byte-identical (no extra nodes, no extra bits in island codes).

- Theme flag: `Theme.build.tubes: { maxLevel, acrylic, steel, levelLabel? }` (`TubeRules`, src/theme/kits.ts). `maxLevel` is at most MAX_FLOORS. In such a world the Road tool lays tubes instead of roads (relabel it in `tools.road`, e.g. "Tube"). Developer test: `?world=proof&worlds=all&tubes=1`.
- Levels: picker level n (1-based) is storey n - 1 (`s`); level 1 is the ground storey. Graph node `level` = storey, and `Graph.lift[n]` is the height above the ground (storey * FLOOR_HEIGHT).
- Occupancy (src/grid/occupancy.ts): per vertex a bit mask of storeys, `tubeMask`, `hasTube(v, s)`, `canAddTube(v, s, max)`, `addTube`, `removeTube(v)` (highest storey first), `tubeList`, `setTubes`, `tubesSound(max)`, `tubeVersion`. Rules: land or shallows; the ground storey needs free ground (and then no road, river or pier may be added there); a higher storey may pass over anything short, and touches a building that has a solid cell at that storey (never a gap). Different storeys cross freely. Columns are derived, not stored.
- Walk graph (src/town/walks.ts `addTubes`): a node per (tube vertex, storey) at `level = storey`, an edge per grid edge with a tube at the same storey at both ends. A building touched by a tube gets a lift shaft: a lobby node (level 0, linked to its sidewalk door, or registered as its door when it has none) and a landing per touched storey, with lift edges between neighbouring levels; the tube node links to the landing. `WalkGraph.levelCost` (LEVEL_COST 0.4) is passed to `astar({ levelCost })` by the walkers, so A* searches across layers and pays per level change. Buildings carry `cellIds` only in a tube world. Deterministic (indices in order).
- Routes: `smoothRoute` adds `Graph.lift` to the route heights, so a resident stands on the tube floor (figures draw at `z`).
- Rendering (src/render/tubes.ts): three draw calls (acrylic glass with a fresnel edge shader and a warm inner glow at night, steel ribs, floor plates), rounded sphere joints, steel columns where a tube above storey 0 has no building to land on, nothing for storey 0.
- UI: src/ui/levels.ts, a level picker over the toolbar with the Road tool (buttons, keys `[` and `]`). Demolish removes the highest tube at a vertex before anything under it.
- Island codes: a sixth list (vertex gap, storey mask of `maxLevel` bits) after the fields list, only in a tube world and only when tubes exist; with sites the fields list is then written even if empty. Old codes and codes of worlds without tubes load and write unchanged.

## Adding a world, step by step

Start with a recolour (this is what `src/theme/proof/index.ts` does, on top of the Bay).

1. **Registry**: add the id to `WorldId`, append an entry to `WORLDS` (fill the data; set `status: 'playable'` and a `load`; add `dev: true` while testing so it needs `?worlds=all` and stays out of the picker). Give it a place on the world map (`places` of both pictures and `GRID` in `src/ui/worldmap.ts`, and on `public/art/map.webp` and `map-portrait.webp`: [world_map_creation_spec.md](world_map_creation_spec.md)).
2. **Folder**: create `src/theme/<id>/index.ts` that imports `bayTheme` and exports `{ ...bayTheme, id: '<id>', palette, ... }`. Every field you do not override is the Bay's.
3. **Recolour**: build a `Palette` from `bayTheme.palette`: new `wallFamilies`, `roofColours` (and `roofs`), `skyKeys` (reflected in `sky: { kind: 'dome', keys }`), `ground`, `cars`, `coats`, and `baked` (`wall` and `roof` arrays must match the family counts; hue-turning the Bay's values looks garish, hand-pick). Set `colourExclusions` to match your names.
4. **Props and words**: override `props` (keep `treeSizes` and the kinds), `text`, `keeps`, `tools` (labels, icons, `hidden`), `ambience.text`, `trades`. Add a `mobility` list and `residents.acts` with hours, a mood, a sentence and an optional hand prop. Write a `sound` recipe (filter the Bay's layers, add your own).
5. **Surround and open sea**: choose `surround.kind` (`sea` or `plain`) and set the `openSea` flags. With `plain` (no water) set every flag false; the engine then builds no sea, surf, finds, boats, ferry or piers, and Generate places no piers or stilt houses. Hide Pier in `tools.hidden`.
6. **Kit factories** (new buildings, ground): provide `kit.building`, `ground`, `pier`, `stilt` with the signatures in `Kit` (`src/theme/types.ts`). They receive corner states and options and return a `Template`; the engine does the rest. Expect real work per building family; keep the rounded-edges rule and the facade rules.
7. **Sky and surround kinds still stubbed**: `space`, `waterSurface` (sky) and `cloudSea`, `seaFloor` (surround) are typed but not built; `createScene` and `createSurround` throw on them. Implementing one means: add the branch in `render/scene.ts` or `render/surround.ts`, build the mesh and shaders there, keep the interface the engine already calls (for a surround: the water and river-mouth hooks as no-ops or real), update `hasWater`/`hasOpenSea` if it has no waterline, and replace the stub-throw test in `src/render/surround.test.ts`. The design notes are in the doc comments of `SkyKit` and `SurroundKit` in `kits.ts`.
8. **Keep in mind**: a vehicle with `parks: false` is hidden at its bay and drives like any car; `PropKit.treeSizes` is placement data; template cache keys are prefixed with the theme id, so themes never share cached geometry.

Acceptance for a recolour world: steps 1 to 3 with `?world=<id>&worlds=all` boot and play with no console errors.

## Checks

- `npx tsc --noEmit` and `npx vitest run` (vitest sets the Bay via `src/theme/testsetup.ts`; test a world's data with `src/theme/testing.ts` wrappers or a stub theme as `src/render/surround.test.ts` does). Registry and access tests are in `src/theme/registry.test.ts`.
- `node e2e/r9-proof.mjs` (needs `CHROME_PATH`; about 3 to 5 minutes at software GL): the pattern for a world smoke test: boots `?world=<id>&worlds=all`, runs a game day at speed, checks vehicles, acts and no console errors, screenshots day and night, then switches worlds and checks each keeps its own town.
- `node e2e/r5-audit.mjs [tag] [--only=subject/zoom] [--scenes=...] [--hours=...] [--port=N]`: the visual audit. Animation time is frozen (one fixed timestamp per frame), so two runs of the same code give the same shots and a diff is meaningful; compare against the previous tag in `docs/qa/r5-audit/`. Use `--dry` for 10 shots.
- Performance: compare against the Release 7 method in `docs/qa/r7-perf.md` (frame time, update CPU and allocations, `renderer.info`, heap, load time, Generate time) and the first-load bundle (`npx vite build`, gzip per chunk; the Release 9 limit was 5 percent over Release 8's first load). A world is its own chunk, so it adds nothing to the first load of another.

## Per-world checklist

Copy into the world's milestone and tick each:

- [ ] Registry data: id, name, sentence, status, accent, `load`, appended last; its place on the world map
- [ ] Palette and light: wall and roof families, exclusions, ground, `baked`, sky keys by hour, photo grades
- [ ] Sky kind (`dome`, or implement a stub)
- [ ] Surround kind (`sea`, `plain`, or implement a stub) and colours
- [ ] Open sea and wildlife flags (islets, cottages, lighthouse, boats, seaLife, wildlife, ferry)
- [ ] Buildings: `kit` factories, `build` rules, facade rules, trades
- [ ] Props: trees, lamps, decor, street furniture, events
- [ ] Mobility kinds (looks, share, speed, height, parks)
- [ ] Residents: figure, acts with hours and sentences, day shape, words
- [ ] Sound recipe (layers, rates, events; no sea layers without water)
- [ ] Tools map (labels, icons, hidden tools)
- [ ] Weather and season dressing (`dress`, words, umbrellas)
- [ ] Music track in the registry (or none)
- [ ] Words: `text`, `keeps`, island names
- [ ] Saves and codes: a code round trip, its own autosave slot
- [ ] Checks: tsc, vitest, a world e2e like `r9-proof.mjs`, audit run compared with the last tag, perf and bundle against the budget
