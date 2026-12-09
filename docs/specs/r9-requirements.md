# Release 9 and the worlds: requirements

Agreed with the user on 2026-12-08. The narrative spec for each world (pitch, tasks, vehicles, buildings, terrain, sound, palette, light, weather) is the Claude Doc "Porchlight Release 9: Worlds spec" (https://claude.ai/artifact/RMXmkhQ4cRUKMKYuGND6Jm); this file is the buildable version, one heading per GitHub issue. Real-world references for every world (era, construction, tech, jobs, a never list, sources): docs/specs/world-references.md (added 2026-12-09 at the user's request; it supersedes looks in the Claude Doc where they differ). It is a game: construction and technology must fit the era, while vehicles, trades and acts may bend for fun.

## Decisions

- Nine worlds on one engine. Porchlight Bay (today's town) is free. The other eight will later unlock together with one one-time purchase; nothing is locked or sold in Release 9.
- Release 9 ships: the uplifted theme system, Porchlight Bay refactored onto it with no visible or audible change, and the intro splash and world picker. The other eight worlds show in the picker as Coming soon and are built in later releases.
- Worlds: Porchlight Bay, Red Dust Outpost (space), Kelp Hollow (under the sea), Lantern Valley (a China and Japan blend), Hearthmoor (medieval), Palm Oasis (desert), Frostfjord (winter fjord), Cloudrest (sky islands), Wildwood (nature, animals instead of people).
- All world names are working names. Final names and one music track per world come from the user later; names and tracks are data, and a world without a track plays no music.
- Kelp Hollow tubes are fully walkable and multi-level: a tube at level 3 joins buildings at level 3, a tube at level 1 joins them at level 1. The engine has no multi-level road or walk network today; that is new work.
- Engine invariants kept by every world: grid, WFC module selection, terrain levels, A* road and sidewalk graphs, traffic rules, the ten tool ids, the scale bible, the rounded-edges rule, procedural geometry only.

## How this file maps to GitHub

Each `##` group below is one label; each `###` heading is one issue in that label. Release 9 groups (Theme system, World picker, Porchlight Bay) are in the Release 9 milestone with label v9. World groups are in the Future worlds milestone. IDs (R9-TS-01 and so on) are stable references.

## Theme system

### R9-TS-01: World registry (#104)
One module lists every world: id, working name, one-line pitch, three highlights, status (playable or coming soon), card art path, accent colour, optional music track, and a lazy loader for its `Theme`.
- Acceptance: the nine worlds are listed; renaming a world or adding its track is a one-line data change with no other code change.
- Acceptance: the registry is the only source of world names in the UI, page title, follow card, photo captions and island-code prompts.

### R9-TS-02: Boot-time world choice and switching (#105)
The theme stays fixed for a page's lifetime. Choosing a world stores its id (localStorage and a `?world=` URL parameter) and reloads; boot reads it and calls `setTheme` before anything reads `theme()`.
- Acceptance: switching between two playable worlds (use the proof theme) reloads into the chosen world with its own town.
- Acceptance: an unknown or non-playable world id falls back to the picker, never to a broken boot.
- Acceptance: the template cache key includes the theme id.

### R9-TS-03: Theme contract restructure (#106)
Split `Theme` into clearly owned sub-kits (palette and light, sky, surround, open sea and wildlife, kit, props, mobility, residents, trades, ambience, events, sound, tools, text, keeps), each a typed interface with a doc comment saying what is engine-owned and what is theme-owned. Each world's code lives under `src/theme/<world>/` and is loaded with a dynamic import so worlds do not grow the first-load bundle.
- Acceptance: `npx tsc --noEmit` passes; the default theme fills every sub-kit; no module outside `src/theme` imports from `src/theme/default/` directly.
- Acceptance: first-load bundle size does not grow by more than 5% over Release 8; each world is its own chunk.

### R9-TS-04: Surround kinds behind the theme (#107)
Move the endless sea, beach, wet sand, seabed and coast shaping (render/sea.ts and its callers) behind the theme as a surround with four kinds: sea (today), plain (space regolith, desert dunes), cloud sea (sky islands) and sea floor (underwater trench). Only `sea` is implemented in Release 9; the other three are typed stubs with a short design note each.
- Acceptance: the Bay renders through the surround interface with no visual change (R9-PB-02).
- Acceptance: the proof theme can turn the sea into a flat plain colour with no water, surf or sea sounds, and nothing crashes in code that assumed water (piers, river mouths, ferry, finds).

### R9-TS-05: Sky kinds behind the theme (#108)
The sky dome, fog, sun and moon, and sky keys by hour come from the theme as a sky with kinds dome (today), space (black-violet sky with a planet and stars) and water surface (rippling surface seen from below with caustics). Only `dome` is implemented in Release 9; the others are typed stubs.
- Acceptance: the Bay's sky, fog and light are unchanged at all hours and in rain and fog.

### R9-TS-06: Open sea, islets and wildlife behind the theme (#109)
Lighthouse, islet cottages, boats, ferry route, birds, ducks, fish, whales and the other sea life (render/opensea.ts, wildlife.ts, sealife.ts, ferry) are theme-provided, and each can be absent.
- Acceptance: a theme can declare no islets, no boats and no sea life, and the scene still builds; the Bay keeps all of them unchanged.

### R9-TS-07: Mobility kit (#110)
Replace the fixed `CarKind = 'hatch' | 'van'` with a per-theme list of vehicle kinds: builder, share, speed factor, travel height above the road (for airships and subs), whether it parks, and its headlight and sound hooks. Traffic rules and the road graph are unchanged.
- Acceptance: the Bay defines hatch and van with today's shares and looks; the proof theme defines one flying kind at a travel height and no parking, and traffic still yields at junctions.

### R9-TS-08: Residents kit (#111)
Residents come from the theme: a figure builder hook that can be non-human later (Wildwood), the words for home and work, the day schedule shape, and a list of outdoor acts, each with a prop, a pose, an eligible hour range, a mood and a follow-card sentence. Today's acts (water, read, tend, stroll, chat) become the Bay's list.
- Acceptance: the `Act` union and `doing` text are theme data, not a fixed engine union; the Bay's residents behave and read exactly as in Release 8.
- Acceptance: the proof theme adds one new act with its own prop and sentence, and residents perform it.

### R9-TS-09: Sound recipe per theme (#112)
The soundscape's layers (today wind, sea, surf, burble, fall, murmur, crickets, rain) and events (bird, gull, door, bell) are declared by the theme: which exist, their synthesis parameters and what drives each. Music is an optional track from the registry; with none, the music slider is hidden or disabled and nothing plays.
- Acceptance: the Bay sounds the same as Release 8 (R9-PB-03).
- Acceptance: the proof theme drops gulls and surf and adds one new layer, and has no music.

### R9-TS-10: Tool map per theme (#113)
The ten tool ids and keys stay engine-owned. Each theme gives, per tool, its label, icon and what it places (for example Pier becomes a landing pad, River a canal), and can hide Pier, River or Tree.
- Acceptance: hidden tools disappear from the toolbar and their keys do nothing; the Bay shows all ten as today.

### R9-TS-11: Building rules and tunables into the theme (#114)
Move cottage tunables (`ROOF_RISE`, `TERRACE_*`, `SHINGLE_*`, `CHIMNEY_*` and similar) from config.ts into the Bay theme. Facade rules (doors face sidewalks, garages face streets, windows only on open walls) become theme data so Wildwood can say burrow mouths face trails.
- Acceptance: config.ts holds only engine scale, grid, terrain, tier and sim numbers; the Bay's buildings are unchanged.

### R9-TS-12: Weather and seasons dressed per theme (#115)
Rain and fog keep their engine behaviour (timing, wetness, visibility); each theme names and dresses them (rain can render as snow, dust or a storm surge; fog as a sandstorm, plankton bloom or cloud bank) and names its seasons.
- Acceptance: weather and season menu labels come from the theme; the Bay is unchanged.

### R9-TS-13: Saves, keepsakes and island codes per world (#116)
Each world has its own autosave slot and its own memory book, beach finds and ideas state. Today's single keys migrate into the Bay's slot on first load. New island codes carry the world id; existing base32 codes and old PL1 codes load into the Bay.
- Acceptance: a Release 8 save and keepsakes appear in the Bay after upgrading; a Bay code made in Release 8 still loads; a code with another world's id opens that world, or its detail sheet if it is not playable.

### R9-TS-14: Level-ready network data (#117)
Prepare for Kelp Hollow's multi-level tubes without building them: road and sidewalk graph nodes, edges and occupancy entries carry a level field (always ground today), and the A* functions accept it.
- Acceptance: no behaviour change; tests cover graphs with the level field set.

### R9-TS-15: Proof theme (developer only) (#118)
A small test world, reachable only with `?world=proof` and `?worlds=all`, that changes every hook above: palette, plain surround, no sea life, one flying vehicle, one new act, one new sound layer, one hidden tool, renamed weather. It ships in the repo but never in the picker.
- Acceptance: it boots, builds, runs traffic and residents for 10 minutes of game time with no console errors, and an e2e check screenshots it.

### R9-TS-16: Theme authoring guide (#119)
Rewrite docs/specs/themes.md for the new contract: the sub-kits, what is engine-owned, how to add a world end to end (registry entry, folder, lazy load, checks), and the per-world checklist used by the later world milestones.
- Acceptance: a reader can add a recolour world by following the guide alone.

### R9-TS-17: No performance regression (#120)
The uplift must not slow the Bay.
- Acceptance: frame time, draw calls, triangle counts at the r5-audit camera positions and memory after 10 minutes are within 3% of Release 8 (method of docs/qa/r7-perf.md); results recorded in docs/qa/.

### R9-TS-18: Work sites and jobs (#176)
User request (2026-12-09): residents need real work beyond walking into shops. The theme declares work-site kinds (a strip field, a well, a canal gate, a fish rack, a kelp line, a solar array) with a footprint, a placement rule (open land near town, by water, on slopes) and the acts done there (prop, pose, hours, season). The engine places work sites on open land around the town as it grows, gives some residents a job at one instead of a shop, and walks them there on the sidewalk graph; acts at the site use the existing act system (R9-TS-08). No new tool id: the ten tools stay.
- Acceptance: a theme with two work-site kinds shows residents walking to and working at them during working hours; sites never block building, roads or rivers and are removed when the player builds over them; deterministic for island codes; no frame-time cost above 0.3 ms at 200 residents.
- Acceptance: the Bay keeps today's behaviour until R9-PB-06 opts it in.

## World picker

### R9-WP-01: Intro splash (#121)
About 2 seconds, tap or key to skip: the Porchlight wordmark over a porch lamp that warms up, on the UI's cream paper colour. The first tap also unlocks audio (browser autoplay rules).
- Acceptance: shows on every cold load; skips on tap, click or any key; respects reduced motion (no lamp flicker); no layout shift on phones at 360 and 390 px wide.

### R9-WP-02: World picker cards (#122)
Nine cards, Porchlight Bay first. Desktop: grid; phone: one large card with horizontal swipe and dots. Each card: art, working name, pitch, a small vehicle icon, and a state ribbon (Free, Coming soon). Cream paper cards, rounded corners, soft shadows, matching the toolbar and menu.
- Acceptance: all nine render from the registry; the Bay card plays; the others open their detail sheet; touch targets at least 44 px; arrow keys and Enter work.

### R9-WP-03: Detail sheet for coming soon worlds (#123)
Tapping a Coming soon card opens a sheet: larger art, pitch, three highlights, a Coming soon label, and Close. No play button.
- Acceptance: opens and closes by tap, Escape and back gesture; content comes from the registry.

### R9-WP-04: Access stub for the later purchase (#124)
`worldAccess(id)` returns playable, comingSoon or locked and is the only place the game asks. Release 9: Bay playable, all others comingSoon, nothing locked. `?worlds=all` makes every implemented world playable for testing. The Locked card state, padlock badge, Look around mode and Unlock all worlds sheet are designed in the spec but not built.
- Acceptance: a unit test covers the three states and the developer flag; no purchase code or price text ships.

### R9-WP-05: Continue and the Worlds menu entry (#125)
A returning player sees their last world highlighted with a Continue button. The hamburger menu gains Worlds, which autosaves the current town and returns to the picker.
- Acceptance: Continue restores the town exactly; Worlds then Continue round-trips with no loss.

### R9-WP-06: Card art (#126)
The Bay card uses a golden-grade postcard from photo mode. Each coming soon world uses a placeholder painted procedurally in its palette (from the spec) with its name, until real art exists.
- Acceptance: nine cards with art at 1x and 2x; total picker art under 600 kB.

### R9-WP-07: Music preview hook (#127)
Selecting a card plays a few seconds of its world's track at low volume when the registry has one, respecting the Music toggle and slider. In Release 9 the Bay has its track and the others have none.
- Acceptance: no sound for worlds without a track; preview stops when the card loses focus or the picker closes.

## Porchlight Bay

### R9-PB-01: Move the Bay onto the uplifted theme (#128)
Everything Bay-specific moves under `src/theme/bay/` (renamed from default): kit modules from src/modules, open sea, wildlife, sea life, ferry, tunables, sound recipe, resident acts, tool map, weather and season dressing, and its registry entry (working name Porchlight Bay, music Noon By The Bay).
- Acceptance: no Bay-specific constant or builder remains outside its theme folder; all existing unit tests pass.

### R9-PB-02: Visual parity check (#129)
Run the r5 visual audit (e2e/r5-audit.mjs) on Release 8 and on the refactor and compare.
- Acceptance: no visible difference at any audited camera, hour, weather or season; any pixel difference is explained and accepted by Opus review.

### R9-PB-03: Audio parity check (#130)
- Acceptance: the mix values from the soundscape tick match Release 8 for the same camera paths (unit test on mix.ts inputs and outputs); music behaves as in Release 8.

### R9-PB-04: Save and code compatibility (#131)
- Acceptance: a Release 8 autosave, memory book, beach finds and ideas state load into the Bay; Release 8 base32 codes and PL1 codes load identically.

### R9-PB-05: README snapshot for Release 9 (#132)
Per the release rule, the README becomes a current snapshot: the picker, the Bay as the free world, and the eight coming worlds by working name.
- Acceptance: README updated in the release PR.

### R9-PB-06: Real jobs for the Bay (#177)
Opt the Bay into work sites (R9-TS-18) with no change to its look: inshore fishing from the harbour, lobster and crab pots off the pier, net mending on the quay, fish racks and a smokehouse, boat building on a slip, allotments behind cottages, laundry lines, kelp gathering at low tide.
- Acceptance: Bay buildings, palette and sound unchanged; the r5 audit differs only where residents and work-site props stand.

## Red Dust Outpost

References for every world in this file: docs/specs/world-references.md (real places, eras, jobs, a "never" list and sources per world). Each world's issues must pass its never list.

### R9-RD-01: World data, sky and sound (#133)
A near-future Mars research outpost (NASA CHAPEA / Mars Dune Alpha, MDRS). Palette (printed regolith #B8A58C, regolith #9C6B4E, dust red #7E3F2B, hab white #EDEBE6, aluminium #C9CED3, solar panel #2B3A55, safety orange #C0583A, greenhouse glow #D8E8E0, sky #C9A27E). Mars sky: butterscotch-tan by day, a blue glow around the sun at sunset, near-black night with two tiny moons (Phobos crossing fast, Deimos slow) and stars; small sun. Night lit by viewports, greenhouse glow and pad lights. Dust storms (rain behaviour: orange haze, dimmer light, dust on panels); seasons as Mars seasons with CO2 frost on the plain in winter. Sound: air-handler hum inside, thin wind outside, radio beeps and airlock hisses as town events, rover motor whine; no birds. Tools: Habitat, Lab, Track, Landing pad, Pipeline, Greenhouse.
- Acceptance: implements the space-style sky kind (Mars variant, no ringed planet) and the plain surround kind with a cratered plain fading to haze.

### R9-RD-02: Regolith habitats and labs (#134)
Low, bunkered 3D-printed regolith habitats with layered print lines, domes and short cylinders, regolith heaped over them for shielding, few small viewports, deep airlock porches with suit ports. Tall buildings are stacked two-deck cylinders with a comms mast; never a skyline. Trades: lab, canteen, greenhouse, ISRU oxygen plant, rover garage, clinic.
- Acceptance: every footprint size has at least two variants; rounded-edges and facade rules hold; no big glass domes.

### R9-RD-03: Terrain features (#135)
No open water exists on Mars: the River tool lays an insulated water pipeline on low trestles from the ice pit to the plant; piers become sintered landing pads with blast berms over crater edges; trees become sealed greenhouse pods and solar arrays; Raise and Lower make mesas and craters; a fenced fission reactor sits outside town with a buried cable; a supply lander touches down a few times a year (festival).

### R9-RD-04: Crew, jobs and work sites (#136)
Residents wear suits outside and never go out without one. Jobs at work sites (R9-TS-18): EVA geology at the crater rim, brushing dust off solar arrays at dawn and after storms, tending hydroponic racks, running the oxygen and propellant plant, mining water ice and hauling it, printing and bagging regolith on new buildings, rover maintenance, comms at the mast in the evening relay window, reading the weather mast, clinic duty.

### R9-RD-05: Rovers (#137)
Unpressurised four- or six-wheeled rovers (common) and slow pressurised crew rovers (rare) on sintered tracks, parking in marked bays at the garage.

## Kelp Hollow

### R9-KH-01: World data, sky and sound (#138)
A shallow reef habitat village (Aquarius Reef Base, Conshelf II), shallow enough for sunlight. Palette (hull pale #E8F4F6, hull teal #2E7D7A, steel #5F6B73, brass #B5893A, coral #E8837A, kelp #4E7D3A, sand #E8DCC0, deep #0B3C5D, bioluminescence #9FF2E0). Water-surface sky with caustics rippling on the sand by day; colours shift blue-green with depth (reds fade first, warm colour only near lamps); night is dark blue with habitat glow, divers' torches and bioluminescent plankton and jellyfish. Plankton blooms (fog) and storm surges (rain look, darker surface); migrations as seasons. Sound: muffled hum, regulator bubbles, far whale song, hatch clunks. Tools: Habitat, Workshop, Tube, Moon pool, Vent, Kelp.
- Acceptance: implements the water-surface sky kind and the sea-floor surround kind (sand flats, darker trench beyond with no sunlight shafts).

### R9-KH-02: Pressure-hull habitats grown over with reef (#139)
Homes are pressure hulls: short cylinders and spheres on legs or ballast pads, small thick round acrylic viewports, a wet porch with an open moon pool underneath. Corals, sponges and kelp grow on the hulls (artificial-reef look) for the cosy shell-like read. Stacked hulls with internal ladders and lift shafts for buildings that a tube reaches above level 1; a surface buoy mast as the tall piece. Trades: kelp kitchen, pearl and mussel farm shed, dive locker, coral nursery lab, map maker, lamp shop.
- Acceptance: no single giant glass dome; viewports small; rounded-edges rule holds.

### R9-KH-03: Multi-level walk network (#140)
New engine work. The walk graph gains layers, one per storey up to the floor cap, using the level field from R9-TS-14. A tube at level n links the level-n doors of the buildings it touches; lift shafts link a building's levels; A* searches across layers with a small cost per level change.
- Acceptance: a resident can walk from a level-1 home to a level-3 workplace using a level-3 tube and lifts; paths are deterministic; path cost stays within the sim budget at 200 residents.

### R9-KH-04: Level-aware Tube tool and tube rendering (#141)
The Road tool, in this world, lays tubes at a chosen level (a level picker on the toolbar, default 1). Tubes need a building or a support column at each end, clear the buildings beneath, and can cross each other at different levels. Tubes are acrylic walk-through arches on steel ribs (as in real aquarium tunnels) with rounded joints, soft caustic shading and residents visible inside.
- Acceptance: tubes at levels 1, 2 and 3 can be placed, removed by Demolish, saved and shared in island codes; no z-fighting where tubes cross or meet walls.

### R9-KH-05: Reef residents, jobs and work sites (#142)
Residents walk inside tubes and habitats; outside they are divers in gear. Jobs at work sites (R9-TS-18): kelp longline farming under surface buoys (harvest in spring), mussel and pearl-oyster nets, coral nursery trees (hang and replant fragments), culling urchins to protect the kelp, reef surveys along a transect tape with a slate, hull and viewport scrubbing, moon-pool dock handling, tank refills, dawn fish counts.

### R9-KH-06: Subs and terrain features (#143)
Small submersibles (common) and diver propulsion scooters (rare) glide on the road graph at a travel height above level-1 tubes. Rivers become streams of bubbles from shallow volcanic vents (as at Champagne Reef, Dominica); piers become moon-pool docks and longline buoys; trees become kelp stalks, sea fans and coral heads; Raise and Lower make reef shelves; boat shadows drift overhead.

## Lantern Valley

### R9-LV-01: World data, sky and sound (#144)
Rural China and Japan, about 1600-1850 (Huizhou villages, Jiangnan water towns, Longji terraces, Edo post towns, Shirakawa-go). Palette (plaster #EFEBE0, black tile #2B2F33, grey tile #5C6266, timber #6B4A2E, thatch #C9A86A, lantern red #C84A2E, lacquer #7A2420, pine #3F6B4A, blossom #F4C3CF, water #6B8F94). Golden-hour light, paper lantern and andon pools at night, floating river lanterns on festival nights; rain and river mist; strong seasons (spring blossom, rice green in summer, autumn maples and gold terraces, snow on curved roofs). Sound: wind chimes, the gate-tower drum and a watchman's wooden clappers keep the hours, frogs and cicadas, wooden door clacks; no temple bells. Tools: House, Stall, Lane, Jetty, Canal, Pine.

### R9-LV-02: Huizhou and Edo buildings (#145)
Chinese-leaning districts: two-storey courtyard houses in white lime plaster with grey-black tile roofs, softly upturned eaves, stepped horse-head fire walls on the gables, small high carved-lattice windows, stone-framed gates. Japanese-leaning districts: dark timber lattice fronts, shoji and noren, tile or stone-weighted shingle roofs; steep thatched gassho farmhouses on the edge. Paper and lattice windows only, never glass. Tall pieces are civic: a castle-style keep on a stone base, a drum or gate tower, a tall gassho farmhouse; no pagodas, temples or torii. Trades: teahouse, silk house, paper maker, noodle stall, apothecary, potter.
- Acceptance: eave curves and horse-head walls stay soft and rounded at every distance tier; districts lean about 70:30 and share one palette.

### R9-LV-03: Terrain features (#146)
Keeps sea, beach and rivers; lanes get a stone water channel alongside (Hongcun); the River tool can lay narrow canals with stone banks; piers become lantern jetties; bridges become stone arch bridges; trees become pines, maples, cherry, mulberry and bamboo groves; rice terraces on slopes, flooded in spring, gold in autumn; a water wheel where a canal meets a terrace.

### R9-LV-04: Residents, jobs and work sites (#147)
Jobs at work sites (R9-TS-18): transplanting rice on flooded terraces (early summer), harvest and threshing in the yard (autumn), working a treadle pump or water wheel, picking tea on hillside rows (spring), feeding silkworms mulberry leaves and reeling silk, making paper at a riverside vat (winter), firing a hillside kiln, washing and dyeing cloth at the stream steps, carrying loads on shoulder poles, ferrying, a whole-village re-thatching party. Plus the cosy acts: sweeping courtyards at dawn, hanging lanterns at dusk.

### R9-LV-05: Palanquins, porters and sampans (#148)
Palanquins (kago) carried by two bearers (common) and porters with shoulder poles on stone lanes; ox carts and Chinese wheelbarrows (rare); sampans and punts on canals and rivers. No rickshaws (invented about 1869) and no bicycles.

## Hearthmoor

Building in Release 10. Building rules: docs/specs/r10-references.md (wins for this world).

### R9-HM-01: World data, sky and sound (#149)
A medieval English village, about 1200-1400. Palette (daub #EADBB8, timber #5A3E2B, thatch #C9A45C, stone #9C9486, moss #6E8A4E, banner red #A8322D, torch #FFAA4A); torchlit nights with firelight leaking from shutters and smoke louvres, no street lamps; foggy mornings over the fields; harvest festival in autumn. Sound: hooves and cart wheels, blacksmith's hammer, the curfew bell, geese and roosters. Tools: Cottage, Workshop, Lane, Quay, Mill race, Oak.

### R9-HM-02: Cottages, stone keeps and the castle (#150)
One-storey wattle-and-daub cottages under thick steep thatch on a low rubble footing, plank doors, wooden shutters (no glass), a smoke louvre on the ridge (no chimneys), tofts behind wattle hurdles. Anything above one storey is stone: tower house, small keep, castle keep when four or more tall cells cluster. No jetties of stacked timber storeys, no terraces, flat decks or concrete. Trades: smithy, alehouse, bakehouse, weaver, chandler, carpenter; market day becomes a fair.
- Acceptance: reads clearly different from the Bay at mid distance (thatch, single storeys, stone towers).

### R9-HM-03: Terrain features (#151)
Keeps sea, rivers and trees; a manor watermill on river bends; piers become timber quays with a treadwheel crane; trees become oaks and orchards; open strip fields, a hay meadow and common pasture around the village; Raise and Lower make a castle hill. Lanes are packed earth with ruts; only the market square is cobbled.

### R9-HM-04: Villagers, jobs and work sites (#152)
Jobs at work sites (R9-TS-18), by season: ploughing strips with a shared ox team, sowing by hand, haymaking with scythe and rake (June), reaping with sickles (July-August), threshing with flails on the barn floor and winnowing, shepherding and shearing, driving pigs to the woods for acorns (autumn), drawing water at the well, baking at the shared oven, brewing ale, milling, smithing, hedging and hurdle making (winter), re-thatching, skeps of bees, spinning at the door; the curfew bell at dusk.

### R9-HM-05: Carts and riders (#153)
Two-wheeled horse carts and ox carts (common), four-wheeled hay wagons (rare), an occasional mounted rider, packhorses; river barges. Hitching posts and troughs instead of painted parking bays.

## Palm Oasis

### R9-PO-01: World data, sky and sound (#154)
A North African Saharan oasis town, about 1200-1900 (Ghadames, Siwa's Shali, M'zab, Draa ksour, Aït Benhaddou, Touat foggaras). Palette (whitewash #F2EBDD, mudbrick #C89A6A, earth shadow #8A5A3C, palm wood #B98A4E, palm frond #6F7B4A, salt crust #E4DED0, door blue-green #2F4A5A, sand #EBCF98, night indigo #23264A); hard white noon, long orange evening, star-filled night with oil-lamp glows in doorways; sandstorms (fog behaviour, ochre) and rare rain; date harvest and pollination as seasons. Sound: dry wind with sand hiss, camel grumbles and bells, water trickling in channels, doves, a far market crowd. Tools: House, Stall, Lane, Well, Foggara, Palm.
- Acceptance: implements the plain surround kind as rolling dunes into heat haze, with a salt-flat edge (Siwa).

### R9-PO-02: Mudbrick houses, kasbah and souk (#155)
Thick rounded mudbrick and rammed-earth houses, whitewashed in the core or earth-ochre in the ksar, 2-4 storeys stepped and joined into one block; flat roofs of palm trunks and fronds under mud, used as terraces with low parapets and linked by rooftop walkways (Ghadames); small deep openings with shutters or carved screens, never glass; heavy palm-wood doors. Tall pieces: a kasbah with tapering crenellated corner towers, town wall and gates, a fortified granary on the hill. No Persian wind towers, no mosques or minarets. Trades: spice souk, potter, weaver, water seller, lamp maker, date stall.

### R9-PO-03: Water, gardens and terrain (#156)
The River tool lays foggaras: an underground channel shown as a line of round shaft mounds that surfaces into open seguia channels with small gates; the Pier tool becomes shaded channel steps and a well with a shaduf. Date palms only within reach of water, with fruit trees and vegetable plots beneath them (the three-layer oasis garden). Raise and Lower make mesas; a caravan crosses the dunes at intervals.

### R9-PO-04: Residents, jobs and work sites (#157)
Jobs at work sites (R9-TS-18): digging and clearing foggara shafts (windlass and baskets), the water measurer opening channel gates in turn, lifting water with a shaduf or a donkey-drawn well rope, hoeing the three-layer gardens, climbing palms to pollinate (spring) and harvest (autumn), drying dates on the roofs, carrying water jars by donkey, baking at the communal oven, keeping the hilltop granary, replastering walls after rain, loading caravans at the gate, trading in the souk, weaving palm-frond baskets. Plus the noon nap in the shade.

### R9-PO-05: Camels and donkeys (#158)
Camel strings (common) and donkeys with panniers (rare) on narrow earth lanes that are shaded or covered for walkers; no carts as normal traffic.

## Frostfjord

Building in Release 10. Building rules: docs/specs/r10-references.md (wins for this world).

### R9-FF-01: World data, sky and sound (#159)
A Viking Age fjord settlement, about 800-1050. Colour from natural materials: tarred brown and silver-grey timber, green turf, grey stone, golden thatch, snow #F4F7FA, ice #BFD9E6, fir #2E5240, aurora #6EE7B7; red ochre, black and yellow only on carvings and shields (falu-red walls are 1700s and are dropped, pending the user's word in the Release 10 thread). Short pale-gold day, long blue twilight, northern lights on clear nights; snow and sea fog; a short summer when the shallows thaw. Sound: crunchy footsteps, wind over snow, cracking ice, ravens, a far horn. Tools: House, Shop, Lane, Boathouse, Stream, Fir.

### R9-FF-02: Longhouses and halls (#160)
Long, low longhouses with gently bowed plank, wattle or turf walls on a stone footing, buttress posts, huge turf, shingle or thatch roofs with snow caps, smoke holes (no chimneys), crossed dragon-head bargeboards, almost no windows (no glass), carved doors. Stacked floors become a timber great hall or tiered stave hall, never stone. Trades: smokehouse, sauna, weaver, smithy, boatwright, ski maker, net mender, bakery (flavour trades may be loosely historical; the buildings stay Viking).
- Acceptance: reads clearly different from the Bay (silhouette, roof mass, no windows or white trim).

### R9-FF-03: Frozen shallows and terrain features (#161)
The shallow band freezes into ice with fishing holes (melts in summer; a cosy stylisation, since open Norwegian fjords rarely freeze); rivers run with ice at the edges; piers become naust boathouses half dug into the shore with longships drawn up, and fish racks; trees become firs and birches; Raise and Lower make steep fjord walls; a beacon fire on the headland.

### R9-FF-04: Residents, jobs and work sites (#162)
Jobs at work sites (R9-TS-18): haymaking in summer for winter fodder, cattle in the longhouse byre in winter, the summer shieling up the valley, fishing and hanging cod on racks for stockfish, tar burning in a forest pit, smelting bog iron and smithing, charcoal burning, building clinker boats on the beach, weaving sail cloth on an upright loom, ice fishing on sheltered water, trading at the harbour in summer. Plus shovelling snow and stacking firewood.

### R9-FF-05: Sleds (#163)
Dog sleds (common) and reindeer sledges (rare) on snow lanes, as built in Release 10; horse-drawn sledges, kick sleds and skis welcome; longships and small boats in open water.

## Cloudrest

### R9-CR-01: World data, sky and sound (#164)
Sky islands in the airship age, about 1890-1930. Palette (canvas #E9DCC0, timber #7A5230, brass #B5893A, riveted steel #4E5A63, rope #C9A66B, slate #4A5561, cream plaster #F4EEDC, moss #6E8B4E, sky #9CC9E8); crisp high-altitude sun, pink and gold cloud sea at sunset, starry cold nights with oil and gas lamps at the docks; cloud banks rolling through town (fog) and rain. Sound: high wind, flapping canvas, creaking ropes, swifts, engine drone of airships, mast winch clanks. Tools: House, Shop, Walk, Dock, Stream, Pine.
- Acceptance: implements the cloud-sea surround kind with rocky island undersides and hanging roots at the coast.

### R9-CR-02: Chalets, cliff houses and mooring masts (#165)
Alpine-style timber chalets on stone bases with steep slate or shingle roofs, deep eaves, small-paned glass windows with shutters (glass is right for this era), canvas awnings and brass fittings, stepping down cliffs on stilts and brackets. Tall pieces: a riveted steel-girder mooring mast with a winch house, a timber windmill or weather tower. Never modern glass towers or terminals. Trades: sail loft, weather station, rope maker, honey shop, map room, balloon shop.

### R9-CR-03: Terrain features (#166)
Rivers pour off the island edge in long waterfalls (reuse the waterfall code); piers become airship docks over the edge; trees become wind-bent pines; plank walks on brackets along cliffs and woven rope bridges where a walk crosses a gap; fog nets on windward ridges; terraced plots on slopes; Raise and Lower make hills.

### R9-CR-04: Residents, jobs and work sites (#167)
Jobs at work sites (R9-TS-18): emptying fog-net troughs at dawn, mooring crews hauling an airship to the mast winch, the yearly rope-bridge renewal as a work party, terrace farming, reading the wind at the weather tower, beekeeping, sewing canvas in the sail loft, balloon crews at the launch field, cable-car operators, keeping the rainwater cisterns.

### R9-CR-05: Airships and gondolas (#168)
Small airships (common) moored at masts and cargo gondolas on cables (rare), both on the road graph at a travel height; hot-air balloons on festival days; plank walks for pedestrians. No planes.

## Wildwood

### R9-WW-01: World data, sky and sound (#169)
A real northern temperate forest. Palette (moss #6F8F4E, earth #8A6A4A, rock #9A9488, bark #5C4632, fern #4E7A3C, berry #B8405A, firefly #E8F27A); dawn mist, dappled light, fireflies and moonlight at night with no window pools; weather as today; strong seasons (fawns in spring, deer rut in October, red leaves in autumn, snow and tracks in winter, hedgehogs and bears hibernate). Sound: wind in leaves, a running stream, woodpeckers and songbirds by day, owls and crickets at night, a beaver's tail slap, a stag's roar in autumn; no bells or doors. Tools: Den, Feeding spot, Trail, Dam, Stream, Tree. No lamps, fences or street decor.

### R9-WW-02: Animal figure kit (#170)
A quadruped and small-animal figure kit for foxes, rabbits, badgers, hedgehogs, squirrels, beavers, deer, a moose or bison, a bear and bird flocks: procedural, rounded, three detail levels, own walk cycles and poses, readable at mid and far tiers. Plugs into the residents kit hook (R9-TS-08).

### R9-WW-03: Real animal homes (#171)
The House tool grows the home each species really builds: a badger sett in a bank with several entrances and spoil heaps, a fox earth, a rabbit warren, a squirrel drey high in a tree, a hedgehog leaf nest under a log pile at level 1; a rock outcrop with crevice dens at levels 2 to 3; a cliff with ledges at 4 and above; a giant hollow tree as the tower piece (a bear den in winter). Beaver lodges of sticks and mud stand in ponds made by the Dam tool. Corner modules join into ridges so a row of dens reads as one hillside. Entrances face trails (facade rule). Shops become feeding spots: berry bushes, an acorn oak, a fishing pool, a beehive tree, a mushroom ring, a sunning rock.
- Acceptance: passes the rounded-edges rule; no human doors, windows or garages anywhere.

### R9-WW-04: Animal residents and their work (#172)
Residents are animals with a home and a feeding spot instead of home and work, each on its real rhythm (badgers, foxes and beavers out at dusk, squirrels by day, hedgehogs at night). Work acts: beavers cut saplings, drag branches and patch the dam at night and stock a winter food pile; badgers dig and drag in bedding; squirrels bury nuts in autumn; hedgehogs feed hard before hibernating; a bear fishes at the river pool; deer graze and bed in thickets.

### R9-WW-05: Herds on game trails and terrain features (#173)
Game trails replace roads; deer herds (common) and a moose or bison (rare) follow the trail graph with the same give-way rules and never park; flocks fly overhead. Keeps sea, beach and rivers; the Pier tool makes beaver dams and ponds; bridges become fallen logs; denser forest with ferns and logs; Raise and Lower make hills and cliffs.
