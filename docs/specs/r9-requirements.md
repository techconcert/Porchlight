# Release 9 and the worlds: requirements

Agreed with the user on 2026-12-08. The narrative spec for each world (pitch, tasks, vehicles, buildings, terrain, sound, palette, light, weather) is the Claude Doc "Porchlight Release 9: Worlds spec" (https://claude.ai/artifact/RMXmkhQ4cRUKMKYuGND6Jm); this file is the buildable version, one heading per GitHub issue.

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

## Red Dust Outpost

### R9-RD-01: World data, sky and sound (#133)
Palette (regolith #C9714A, dust shadow #8E4B3A, habitat white #EDE6DA, panel teal #3E8C8A, porthole glow #FFC86B, sky #1C1A33, planet #F2B8A0); space sky with a ringed planet always on the horizon and stars; short day, night lit by portholes and runway lights; dust storms (rain behaviour, orange haze) and meteor showers on festival nights; orbit-phase seasons with frost on the plain. Sound: air-handler hum instead of wind, radio beeps and airlock hisses as town events, rover whine; no birds or gulls. Tools: Habitat, Lab, Track, Landing pad, Coolant line, Greenhouse.
- Acceptance: implements the space sky kind and the plain surround kind with a cratered plain fading to haze and a crater-rim beach.

### R9-RD-02: Habitat buildings and labs (#134)
Habitat modules with round portholes and ribbed panels; domes instead of pitched roofs; tall buildings as stacked modules with ladders; all edges rounded. Trades: lab, canteen, greenhouse, spare-parts depot, observatory, mail relay.
- Acceptance: every footprint size has at least two variants; passes the rounded-edges and facade rules.

### R9-RD-03: Terrain features (#135)
Rivers become glowing coolant channels; piers become landing pads and gantries over crater edges; trees become hydroponic domes and crystal clusters; Raise and Lower make mesas and craters; a supply shuttle lands on a pad a few times a day.

### R9-RD-04: Scientists and their tasks (#136)
Residents in suits walk between airlocks. Acts: take soil samples on the plain, tend hydroponic beds, polish solar panels, launch weather balloons, check the antenna dish at dusk, wave at the shuttle.

### R9-RD-05: Rovers (#137)
Six-wheeled rovers (common) and slow cargo crawlers (rare) on regolith tracks, parking in marked bays.

## Kelp Hollow

### R9-KH-01: World data, sky and sound (#138)
Palette (deep #0E3A5B, mid water #1F6F8B, sand #E8DCC0, coral #F08A6C, kelp #5E8C4A, shell pink #F5C6C0, glow #9FF2E0); water-surface sky with moving caustic beams by day; deep blue night with glowing jellyfish, anemones and windows; plankton blooms (fog) and storm surges (rain look, darker surface); migrations as seasons (whales in winter, turtles in summer). Sound: muffled deep hum, bubble pops instead of birds, far whale song instead of gulls, tube doors that whoosh. Tools: Shell house, Workshop, Tube, Tube jetty, Vent, Kelp.
- Acceptance: implements the water-surface sky kind and the sea-floor surround kind (white sand flats, darker trench beyond).

### R9-KH-02: Shell and coral buildings (#139)
Shell-and-coral homes with round doors, bulb windows and bubble skylights; domed shells and conch spires as roofs; built-in lift shafts for buildings that a tube reaches above level 1. Trades: pearl farm, kelp kitchen, sponge spa, shell smith, map maker, lantern-fish lamp shop.

### R9-KH-03: Multi-level walk network (#140)
New engine work. The walk graph gains layers, one per storey up to the floor cap, using the level field from R9-TS-14. A tube at level n links the level-n doors of the buildings it touches; lift shafts link a building's levels; A* searches across layers with a small cost per level change.
- Acceptance: a resident can walk from a level-1 home to a level-3 workplace using a level-3 tube and lifts; paths are deterministic; path cost stays within the sim budget at 200 residents.

### R9-KH-04: Level-aware Tube tool and tube rendering (#141)
The Road tool, in this world, lays tubes at a chosen level (a level picker on the toolbar, default 1). Tubes need a building or a support column at each end, clear the buildings beneath, and can cross each other at different levels. Glass tubes with rounded joints, soft caustic shading and residents visible inside.
- Acceptance: tubes at levels 1, 2 and 3 can be placed, removed by Demolish, saved and shared in island codes; no z-fighting where tubes cross or meet walls.

### R9-KH-05: Reef residents and their tasks (#142)
Acts: farm kelp in rows, harvest pearls from giant clams, feed and herd fish, scrub barnacles off portholes, ride the current lift to the surface buoy, read under a jellyfish lamp. Residents walk inside tubes, never on the open sea floor.

### R9-KH-06: Subs and terrain features (#143)
Pod subs (common) and cargo subs (rare) glide on the road graph at a travel height above level-1 tubes; sea scooters and seahorse riders for flavour. Rivers become warm vents with rising bubbles; piers become tube jetties to a kelp forest; trees become kelp stalks, sea fans and coral heads; Raise and Lower make reef shelves; raft shadows drift overhead.

## Lantern Valley

### R9-LV-01: World data, sky and sound (#144)
Palette (plaster #F1E8D6, dark wood #4A3528, roof tile #3F4B5A, lacquer red #C2412D, pine #3F6B4A, blossom #F4C3CF, lantern #FFB547); golden-hour light, warm lantern pools at night, floating river lanterns on festival nights; rain and river mist; strong seasons (spring blossom, autumn maples, snow on curved roofs). Sound: wind chimes instead of the bell, temple bell at dawn and dusk, frogs and cicadas instead of crickets, wooden clacks for doors. Tools: House, Stall, Lane, Jetty, Stream, Pine.

### R9-LV-02: Curved-roof buildings, the China and Japan blend (#145)
Timber frames with white plaster or dark wood, upturned eaves on tiled roofs, moon gates, engawa porches, thatched farmhouses, pagodas as tall buildings. Each district leans about 70 to 30 towards Chinese or Japanese motifs; the palette ties them together. Trades: teahouse, silk weaver, paper and fan shop, noodle stall, apothecary, pottery kiln.
- Acceptance: eave curves stay soft and rounded at every distance tier.

### R9-LV-03: Terrain features (#146)
Keeps sea, beach and rivers; piers become lantern jetties; bridges become arched stone or red-lacquer bridges; trees become pines, maples, cherry blossom and bamboo groves; stone lanterns and koi ponds in gardens; rice terraces on slopes with houses.

### R9-LV-04: Residents and their tasks (#147)
Acts: sweep courtyards at dawn, carry water in shoulder buckets, tend tea bushes on terraces, hang lanterns at dusk, tai chi or calligraphy in the square, feed koi.

### R9-LV-05: Rickshaws, ox carts and sampans (#148)
Pulled rickshaws (common) and ox carts (rare) on stone lanes; porters with shoulder poles; sampans on rivers.

## Hearthmoor

### R9-HM-01: World data, sky and sound (#149)
Palette (daub #EADBB8, timber #5A3E2B, thatch #C9A45C, stone #9C9486, moss #6E8A4E, banner red #A8322D, torch #FFAA4A); torchlit nights with fewer, warmer light pools; foggy mornings over the fields; harvest festival in autumn. Sound: hooves and cart wheels as traffic, blacksmith's hammer and church bell as town events, geese and roosters instead of gulls. Tools: Cottage, Workshop, Lane, Quay, Mill race, Oak.

### R9-HM-02: Half-timbered buildings and the castle (#150)
Jettied half-timbered houses with overhanging upper storeys, thatch and wood-shingle roofs, stone towers for tall buildings, a castle keep when four or more tall cells cluster. Trades: smithy, tavern, baker, weaver, chandler, apothecary; market day becomes a fair with jugglers.
- Acceptance: reads clearly different from the Bay at mid distance (thatch, jetties, stone towers).

### R9-HM-03: Terrain features (#151)
Keeps sea, rivers and trees; a waterwheel mill on river bends; piers become timber quays with cranes; trees become oaks and orchards; Raise and Lower make a castle hill. A town wall along the coast is a later option.

### R9-HM-04: Residents and their tasks (#152)
Acts: draw water at the well, bake bread in a shared oven, herd sheep and geese through the lanes, chop wood, tend strip fields, ring the curfew bell.

### R9-HM-05: Carts and riders (#153)
Horse carts (common), hay wagons (rare), an occasional mounted rider; packed-earth lanes with cobbled squares; river barges.

## Palm Oasis

### R9-PO-01: World data, sky and sound (#154)
Palette (adobe #D9A36A, adobe shade #B7794A, sand #EBCF98, door blue #2F6E9E, palm #4F7A3E, awning saffron #E8A33D, night indigo #23264A); hard bright noon, long orange sunset, star-filled night with oil-lamp pools; sandstorms (fog behaviour, ochre) and rare rain that makes the dunes bloom; mild winter and date harvest seasons. Sound: dry wind with sand hiss instead of surf, camel bells, a far market call, doves instead of gulls. Tools: House, Stall, Lane, Deck, Canal, Palm.
- Acceptance: implements the plain surround kind as rolling dunes into heat haze, with a salt-flat beach.

### R9-PO-02: Adobe buildings and the souk (#155)
Rounded adobe with flat roofs, rooftop terraces, wind towers, arched doorways and blue doors; tall buildings as towers with no religious markers. Trades: spice souk, potter, rug weaver, water seller, lamp maker, date stall.

### R9-PO-03: Terrain features (#156)
Rivers become stone-lined irrigation canals with steps; piers become shaded canal decks; trees become date palms and olive trees, placed only near water; Raise and Lower make mesas; a caravan crosses the dunes at intervals.

### R9-PO-04: Residents and their tasks (#157)
Acts: draw water at the canal steps, weave rugs on rooftops, dry dates on mats, lead camel strings, haggle at the souk, nap under awnings at noon.

### R9-PO-05: Camels and donkey carts (#158)
Camels (common) and donkey carts (rare) on sand lanes; shaded arcades for pedestrians.

## Frostfjord

### R9-FF-01: World data, sky and sound (#159)
Palette (barn red #A63A2E, ochre #D29A3A, timber white #EFEAE0, snow #F4F7FA, ice #BFD9E6, fir #2E5240, aurora #6EE7B7); short pale-gold day, long blue twilight, northern lights on clear nights; snow (rain behaviour, flakes) and sea fog; a short midnight-sun summer when the ice melts. Sound: crunchy footsteps, sled bells, wind over snow, cracking ice, ravens instead of gulls. Tools: House, Shop, Lane, Boathouse, Stream, Fir.

### R9-FF-02: Timber houses and shops (#160)
Tall timber houses in red, ochre and white with steep turf or snow-covered roofs and big chimneys; boathouses on stilts. Trades: smokehouse, sauna, knitting shop, ski maker, cardamom bakery, net mender.
- Acceptance: reads clearly different from the Bay (colour, roof pitch, snow load).

### R9-FF-03: Frozen sea band and terrain features (#161)
The shallow sea band freezes into walkable-looking ice with fishing huts and holes (melts in summer); rivers run with ice at the edges; piers become stilted boathouses and fish racks; trees become firs and birches; Raise and Lower make steep fjord walls.

### R9-FF-04: Residents and their tasks (#162)
Acts: ice-fish, hang fish on drying racks, shovel snow off roofs, stack firewood, sauna then roll in the snow, tend reindeer.

### R9-FF-05: Sleds (#163)
Dog sleds (common) and reindeer sledges (rare) on snow-packed lanes; kick sleds and skis for pedestrians; small fishing boats in open water.

## Cloudrest

### R9-CR-01: World data, sky and sound (#164)
Palette (canvas #F3EBDD, timber #8A5A3B, sky #9CC9E8, cloud #FFFFFF, sail red #D9533F, brass #C99A45, dusk violet #7C6BA8); bright sky above the clouds, pink cloud sea at sunset, starry nights with lantern pools; cloud banks rolling through town (fog) and rain from above. Sound: high wind, flapping canvas, creaking ropes, swifts instead of gulls, propeller hum. Tools: House, Shop, Walk, Dock, Stream, Pine.
- Acceptance: implements the cloud-sea surround kind with rocky island undersides and hanging roots at the coast.

### R9-CR-02: Canvas and timber buildings (#165)
Light timber and canvas houses with sail roofs, round windows and propeller weathervanes; mooring masts as tall buildings. Trades: kite maker, weather station, sailmaker, honey shop, map room, balloon shop.

### R9-CR-03: Terrain features (#166)
Rivers pour off the island edge in long waterfalls (reuse the waterfall code); piers become airship docks over the edge; trees become wind-bent pines and floating flower vines; rope bridges where a walk crosses a gap; Raise and Lower make hills.

### R9-CR-04: Residents and their tasks (#167)
Acts: fly kites to read the wind, catch rainwater in sails, tend rooftop hives, tune the weather vane station, wave off airships at the mast, net clouds.

### R9-CR-05: Airships and gondolas (#168)
Single-seat airships (common) and cargo gondolas on cables (rare), both on the road graph at a travel height; plank walks for pedestrians.

## Wildwood

### R9-WW-01: World data, sky and sound (#169)
Palette (moss #6F8F4E, earth #8A6A4A, rock #9A9488, bark #5C4632, fern #4E7A3C, berry #B8405A, firefly #E8F27A); dawn mist, dappled light, fireflies and moonlight at night with no window pools; weather as today; strong seasons (fawns in spring, red leaves in autumn, snow and tracks in winter, some animals hibernate). Sound: wind in leaves, a running stream, woodpeckers and songbirds by day, owls and crickets at night, rustles and soft hoots as town events; no bells or doors. Tools: Den, Feeding spot, Trail, Dam, Stream, Tree. No lamps, fences or street decor.

### R9-WW-02: Animal figure kit (#170)
A quadruped and small-animal figure kit for foxes, rabbits, badgers, hedgehogs, squirrels, deer, a moose or bison, a bear and bird flocks: procedural, rounded, three detail levels, own walk cycles and poses, readable at mid and far tiers. Plugs into the residents kit hook (R9-TS-08).

### R9-WW-03: Dens, rock outcrops and caves (#171)
The House tool grows dens: a mossy earth mound with a round burrow door at level 1, a rock outcrop with cave mouths at levels 2 to 3, a cliff or small mountain with stacked caves and ledges at 4 and above, and a giant hollow tree as the tower piece. Corner modules join into ridges so a row of dens reads as one hillside. Burrow mouths face trails (facade rule). Shops become feeding spots: berry patch, beehive tree, mushroom ring, watering hole, nut cache, sunning rock.
- Acceptance: passes the rounded-edges rule; no human doors, windows or garages anywhere.

### R9-WW-04: Animal residents and their tasks (#172)
Residents are animals with a home den and a feeding spot instead of home and work. Acts: forage, bury and dig up nuts, groom and play in clearings, sun on rocks at noon, fish at the river (a bear now and then), patch beaver dams, gather in a burrow at night.

### R9-WW-05: Herds on game trails and terrain features (#173)
Game trails replace roads; deer herds (common) and a moose or bison (rare) follow the trail graph with the same give-way rules and never park; flocks fly overhead. Keeps sea, beach and rivers; piers become beaver dams and fallen logs; bridges become fallen logs; denser forest with ferns and logs; Raise and Lower make hills and cliffs.
