# Porchlight

A small, cozy web town-builder, played in worlds. All nine worlds are playable: Porchlight Bay (a hilly island town), Red Dust Outpost (a metallic research outpost on a red planet), Kelp Hollow (a glass-bubble village under the sea), Lantern Valley (an Edo and Qing era valley village), Hearthmoor (a medieval village), Palm Oasis (a Saharan oasis town), Frostfjord (a Viking fjord settlement), Cloudrest (sky islands above the clouds) and Wildwood (a forest where animals live). Click or tap to build, and corner-matching (Wave Function Collapse style) picks the pieces that connect. The town comes alive: homes and shops, cars and pedestrians with daily routines, boats, birds and sea life, with weather, seasons and its own soundscape. Built with TypeScript, Three.js and Vite. Desktop browser first, touch-friendly.

![Porchlight Bay, a generated island town in the late afternoon](docs/pictures/hero.jpg)

## Worlds
![The world map: all nine worlds in one painting](docs/pictures/worlds.jpg)

The game opens with a short intro splash (a porch lamp warming up), then a painted map of all nine worlds. Point at, tap or arrow-key to a world to select it; the panel at the bottom shows its name, one sentence and Play (or Continue for the world you played last). A tap on the selected world plays too. The map comes down on that land while it loads, then lifts while the camera glides the last bit into the town. A click, tap, key or scroll ends the glide, and with reduced motion there is no zoom. The whole map is on screen at any size, with its own upright painting for a phone held upright. The Worlds entry in the menu returns to the map, and your town is saved first. Each world has its own autosave, memory book and beach finds. The picture and each world's place on it are in `src/ui/worldmap.ts`.

**The worlds** (all free, nothing is locked):
- **Porchlight Bay**: the island town described below.

  ![Porchlight Bay](docs/pictures/bay.jpg)

- **Hearthmoor**: a medieval village. One-storey wattle-and-daub cottages under thick thatch stand in their own yards along packed-earth lanes with cart ruts; windows are shuttered openings (no glass) and smoke drifts from ridge louvres instead of chimneys. Anything taller than one storey is stone: tower houses, and castle keeps with turrets and banners where tall cells cluster. Waterwheel mills turn on the rivers, junctions get cobbled squares, and torches and braziers light the night. Horse carts, hay wagons and riders on the lanes; clinker boats and a cog at sea, a barge ferry, a stone beacon tower, timber quays with jib cranes. Residents draw water, bake bread, herd geese, chop wood, hoe the strip fields and ring the curfew bell. Tools: Cottage, Workshop, Lane, Quay, Mill race, Oak, plus Field (key 0) to lay out strip fields.

  ![Hearthmoor](docs/pictures/hearthmoor.jpg)

- **Frostfjord**: a Viking fjord settlement. Long, low stave longhouses with bowed plank walls, big turf, shingle or thatch roofs under thick snow, crossed bargeboards with carved dragon heads and glowing smoke holes; taller buildings are tiered stave halls. Farmsteads sit in open yards with woodpiles and fish-drying racks, lanes are trodden snow with plank boardwalks. The shallow sea freezes into ice with fishing huts and melts in the short midnight-sun summer, rivers get ice rims, and the aurora lights clear nights. Dog sleds and reindeer sledges; longships with striped sails, a knarr ferry and a beacon fire on a stone cairn. Residents ice-fish, hang fish to dry, shovel snow, stack firewood, take a sauna and tend reindeer. Tools: House, Shop, Lane, Jetty, Stream, Fir.

  ![Frostfjord](docs/pictures/frostfjord.jpg)

- **Lantern Valley**: an Edo and Qing era valley village blending Chinese and Japanese motifs. Timber and plaster houses under curved tile roofs with upturned eaves, horse-head gable walls and pagodas, paper-lattice windows, shop noren, stone-flag lanes, canals, wooden jetties and pines. Palanquins, porters with shoulder poles, ox carts and wheelbarrows on the lanes; sampans, a junk and a punt ferry at sea, with a stone beacon. Residents sweep at dawn, hang lanterns at dusk, pick tea, feed silkworms and wash cloth. Work sites: tea rows, a rice paddy, a silk house, a paper yard and a canal bank. Seasons: Blossom, Rice green, Maples, Snow. Tools: House, Stall, Lane, Jetty, Canal, Pine.

  ![Lantern Valley](docs/pictures/lantern.jpg)

- **Palm Oasis**: a Saharan oasis town. Flat-roofed mudbrick and rammed-earth houses with palm-trunk beam ends, blue-green doors, corner towers and parapet horns, around foggara channels, date palms and acacias, with a busy souk and a sea of dunes beyond. Camels, camel strings and donkeys on packed-earth lanes. Residents nap in the shade, carry water jars, haggle, weave fronds, dry dates and open channel gates. Work sites: a palm garden, seguia gates, a shaduf well, a pottery yard and date mats. Seasons: Pollination, Long Heat, Date Harvest, Mild Winter. Tools: House, Stall, Lane, Foggara, Palm.

  ![Palm Oasis](docs/pictures/oasis.jpg)

- **Cloudrest**: many floating islands above a sea of clouds, joined by rope sky bridges. Raise new ground with Island (it joins an island it touches), cut an island in two with Break, and tie your own bridges with Bridge (key 0): tap the edge of one island, then another. Timber chalets on stone bases under steep roofs, wind-bent mountain pines, plank walks on brackets, streams that spill over the edge as waterfalls, a windmill and mast, and airships that moor at timber docks. Docks and houses that reach past an island's edge hang from brackets on the island and small striped balloons. Residents tend fog nets, keep bees, work terrace plots and twist rope. Tools: House, Shop, Walk, Dock, Stream, Pine, Bridge, Island, Break.

  ![Cloudrest](docs/pictures/cloudrest.jpg)

- **Red Dust Outpost**: a metallic research outpost on a red planet. Brushed-metal, round-windowed habitat modules half-buried in regolith, with domed roofs, labs, greenhouse pods and solar arrays on sintered tracks, with a landing pad, pipelines on trestles and a reactor, under a butterscotch sky with two tiny moons, dust storms and blue sunsets. Four- and six-wheeled rovers and crew carriers on the tracks; astronauts in suits walk between them. Residents tend solar arrays, mine water ice, print walls, read the weather mast, sample rock at the crater rim and watch the reactor gauges. Tools: Habitat, Lab, Track, Landing pad, Pipeline, Greenhouse.

  ![Red Dust Outpost](docs/pictures/reddust.jpg)

- **Kelp Hollow**: a reef village under the sea. Glass-bubble habitats with round viewports and reef growing on them, joined by multi-level walk-through acrylic tubes (pick a deck level 1 to 3 with [ and ]), moon pools with longline buoys, kelp forests, vents with rising bubbles, rippling surface light, caustics on the sand and glowing plankton at night. Pod subs and divers move through the village, with jellyfish, rays and turtles around it. Residents work reef sites: kelp lines, mussel nets, coral nurseries, urchin culling and reef surveys. Tools: Habitat, Workshop, Tube, Moon pool, Vent, Kelp.

  ![Kelp Hollow](docs/pictures/kelp.jpg)

- **Wildwood**: a forest with no humans and no buildings. Twelve animal species are the residents, each household one species with its own kind of den (setts, warrens, dreys, hollow trees, beaver lodges, rock outcrops) and its own day, from dusk foxes to night hedgehogs. They walk game trails trodden into the earth, drink at streams, work beaver dams and go to feeding spots (berries, acorn oaks, fishing pools, beehive trees, mushroom rings). Strong seasons with red autumn leaves and snow, and fireflies at night. Tools: Den, Feeding spot, Trail, Dam, Stream, Tree.

  ![Wildwood](docs/pictures/wildwood.jpg)

**Work sites**: in every world residents do real jobs at work sites on free land and walk there in working hours. Bay: lobster pots, nets, a smokehouse, allotments, laundry lines and kelp. Hearthmoor: strip fields you lay out yourself with the Field tool, a well, a bread oven and a sheep fold. Frostfjord: fish-drying racks, a woodpile, hay, a boat slip, fishing from jetties, and banks with rowing boats. Lantern Valley: tea rows, a rice paddy, a silk house, a paper yard and a canal bank. Palm Oasis: a palm garden, seguia gates, a shaduf well, a pottery yard and date mats. Cloudrest: fog nets, terrace plots, beehives, a rope-walk and a weather post. Kelp Hollow: kelp lines, mussel nets, coral nurseries, urchin culling and reef surveys. Red Dust: solar arrays, an ice pit, a print yard, a weather mast, the crater rim, the landing pad and the reactor.

Each world has its own palette, buildings, vehicles, residents' tasks, sounds (geese, roosters, church bell and blacksmith in Hearthmoor; ravens, sled bells and cracking ice in Frostfjord), weather and season names, and island names.

## Generate Town
**Generate Town** in the menu (tap twice) fills the map with a town, in every world. It builds round what you have built yourself. Doing it again swaps the generated town for a new one and keeps your own building. Reset map clears everything.

## Story props
Every world has five story props of its own. Choose **Props** on the toolbar (or press O), pick one of the five in the tray, then click or tap a glowing spot. A tap takes the nearest spot close by that fits. Some need a certain place (water, a stream, the island's edge) or something near (a home, a street, a rock). A town holds up to 12, and Generate puts down one or two.

A prop plays a short scene, about half a minute. It starts by itself now and then, while the camera is near enough and the hour, season and weather suit it. A click or tap on the prop (with any tool but Props and Demolish) plays it at once, whatever the hour or weather. At most two scenes run together. Demolish, right-click or long-press removes a prop.

![Wildwood's campsite, zoomed in: a bear visits the picnic](docs/pictures/story-props.jpg)

| World | The five props | One scene |
|---|---|---|
| Porchlight Bay | Picnic blanket, Ice cream cart, Busker corner, Sandcastle, Kite spot | A dog makes off with the ice cream cone |
| Hearthmoor | Tilting post, Archery butts, Pie table, Maypole, Dragon cave | The sandbag swings round and knocks the knight into the hay |
| Frostfjord | Ice fishing, Snowman, Steaming pool, Feast table, Sledging slope | A seal comes up the fishing hole and takes the catch |
| Lantern Valley | Dumpling stall, Koi pond, Lion drum, Floating lanterns, Fireworks | The lion dozes off, and a drum boom sends its head flying |
| Palm Oasis | Goat tree, Camel race, Rug line, Storyteller's fire, Buried pot | The favourite camel stops for a snack and the slow one wins |
| Cloudrest | Rain cloud jar, Balloon basket, Cloud fishing pier, Pigeon post, Windsock | A sky whale rises to look at the fisher |
| Red Dust Outpost | Golf tee, Survey robot, Meteor watch, Supply drop, Odd little hatch | A little green visitor climbs out with a giant flower |
| Kelp Hollow | Treasure chest, Giant clam, Old shipwreck, Gramophone, Bubble ring vent | An octopus slams the chest, then offers one coin |
| Wildwood | Campsite, Honey tree, Mushroom ring, Acorn stash, Log bridge | A bear eats the campers' picnic while they hide in the tent |

## Porchlight Bay
- **An island with a coastline**: an irregular, relaxed quad grid (not a square lattice) on hilly ground with five levels, a sandy beach, shallows and open sea. Reset map rolls a new island; Generate Town fills it with a town.
- **Shape the land**: Raise and Lower build hills one level at a time. Roads, sidewalks, bridges and buildings sit on slopes, and buildings stand on stone foundations cut into the hillside.
- **Houses and shops** stack up to 10 storeys (`MAX_FLOORS` in `src/config.ts`). They are generated from a kit of soft, rounded parts: plaster walls, timber framing, stone plinths, shingle roofs in several colours, hub roofs (star, bell, lantern, courtyard garden, crossing gables), terraces with sand-stone paving, and timber stilts when you remove a middle storey.
- **Rivers run downhill** from the hills to the sea. Gentle drops become rapids, and bigger drops become waterfalls with plunge pools. The stone banks read as one smooth kerb, and each river ends in a rounded tongue of stone where the beach takes over.
- **Building on water**: stilt houses in the shallows, plank piers for pedestrians, and stone causeways where the seabed is shallow enough.
- **A living town**: cars drive on the right, stop and yield at junctions, and park in marked bays or garages. Pedestrians walk the sidewalks, cross at zebra crossings, go to work and come home, and sometimes step out onto terraces and into gardens.
- **Residents to watch**: little mood bubbles show what people are up to, neighbours wave or stop to chat when they meet, and at dusk some take a stroll with a dog or a lantern. Tap a resident to follow them, with a card showing their name, home, work and what they are doing.
- **Shops with trades**: each shop becomes a bakery, cafe, grocer, florist, bookshop or fishmonger, depending on what is around it (water, a busy junction, open green) and its neighbours. The trade sets the awning colour, and a level shopfront on a street also gets a hanging sign and a stand of goods by the door.
- **Names and signs**: name a house, and hovering it shows the name with a line about someone who lives there. Pick a shop's trade yourself, or leave it on Auto.
- **Market squares**: flat open ground enclosed by roads and buildings, mostly roads, is paved into a square. Some mornings stalls go up there and townsfolk walk in to browse.
- **Gardeners and window boxes**: window boxes under street-facing home windows grow from sprouts to blooms over a few days, and residents come out to tend gardens and water them.
- **Festivals**: once the town has grown, some evenings bring floating lanterns on the water, or bunting and lights over a square or shop street, with a crowd.
- **Porch and street decor**: planters, flower troughs, benches, door pots, chairs, post boxes and bikes appear along level street-facing walls, and some short shop streets are strung with bunting or lights.
- **Beach finds**: shells, driftwood and bottles wash up to be kept with a tap, and the first heron and whale you see are noted. The collection is saved for each island.
- **Ferry to the islets**: once a pier reaches the water with a clear way out, a ferry runs from it to a distant islet and back, and cottages and a jetty appear there. The islets are scenery: you cannot build on them.
- **Memory book**: each in-game week becomes a scrapbook page with a snapshot, who moved in, what was built and newly named houses. The last 12 pages are kept.
- **Island codes**: share your island as a short code or link (about 6 characters for an empty island, 10 for a generated one, longer as you hand-build), and load one someone sent you. Codes skip look-alike characters (0/O, 1/l/I) and ignore case and spaces. Older long codes still load. A code made in another world opens that world.
- **Optional ideas**: at most three small, skippable suggestions each visit, which can be turned off.
- **Photo mode and postcards**: a tilt-shift view with colour looks, a time-of-day slider and a slow orbit. Save a PNG, plain or framed as a postcard with your caption and the island's name.
- **Ambient sound**: synthesized wind, sea, rivers, waterfalls, birds, gulls, crickets, rain and street murmur that follow the zoom, the view and the time of day, plus soft chimes as you build. A looping background track, "Noon By The Bay", plays alongside, with its own switch and volume. Both go quiet when the tab is in the background.
- **Nature**: tree groves, home and courtyard gardens, birds, ducks and fish. Out at sea there are dolphins, a whale, gulls, boats, distant islands and a lighthouse.
- **Day and night**: a short daily cycle with a golden dusk and a cool moonlit night, when lamps, light strings, porches and ground-floor windows throw warm pools of light.
- **Weather and seasons**: occasional showers with puddles and umbrellas, and morning sea fog. The year turns from summer to autumn, winter (with snow) and spring, and residents dress to match. Both are looks and sound only, and can be set by hand.
- **Colours**: the Paint tool and colour swatches choose wall colours.
- **World themes**: palette, building kits, props, vehicles, residents' acts, sound and words come from a theme per world (`src/theme`), on one shared engine. See [docs/specs/themes.md](docs/specs/themes.md), which is also the guide to adding a world.

## Run
Needs Node.js 20.19 or newer (22.12+ also works), npm, and a modern desktop browser with WebGL 2.
```
npm install
npm run dev          # Vite dev server, http://localhost:5173
                     # add ?world=<id> to the address to open a world directly, skipping the intro
npm test             # Vitest unit tests
npm run build        # typecheck, then production build to dist/
```
`npm run typecheck` runs the type check alone.

## Testing
- `npm test` (`npx vitest run`) runs the unit tests (over 100 files, the slow Bay suites build whole towns, so a full run takes several minutes). `npm run typecheck` runs `tsc --noEmit`.
- Browser scripts in `e2e/` drive the running game through playwright-core. Set `CHROME_PATH` to a Chromium (software GL, so each takes minutes) and see the header of each script for its arguments and output folder. Shared helpers are in `e2e/fixtures.mjs` (launch, ready-made towns) and `e2e/pagekit.mjs` (page-side checks).
  - `swarm.mjs`: 50 scripted testers play every world by real mouse, touch and key input (testers in `swarm-testers.mjs`). `swarm.mjs report` sums up a run, `swarm.mjs sheet` makes contact sheets (with `contact-sheet.py`), `swarm.mjs selftest` proves its checks can fire.
  - `views.mjs` (`WORLD=<id>`): the fixed views of the visual guide section 13 for one world, a contact sheet and the saturation and value numbers of the noon and night views (written to `/tmp/views/<world>/`).
  - `holes.mjs`: gaps and holes in the built town. `standing.mjs`: nobody stands inside or above something. `outside.mjs`: how many residents are out by the hour.
  - `budget.mjs`: draw calls and triangles (`PROPS=1` adds all five story props). `phone-probe.mjs`: frame cost at phone size, to run on a real graphics card.
  - `characters.mjs`: turnaround sheets of people, animals and vehicles. `stories.mjs` (`WORLD=<id>`): story prop strips.
  - `layouts.mjs`: every screen at phone and tablet sizes. `picker.mjs`: the world picker at nine window sizes. `saves.mjs [outDir]`: the save manager, with pictures of its sheet.
  - `touch-gestures.mjs`: a phone by touch alone. `touch-aim.mjs`: aimed taps with a wobbling finger, and camera gestures that must build nothing.
  - `soak.mjs`: a long session over several worlds, checked for leaks. `battery.mjs`: frame caps, rest and a hidden page.
- Latest results: [docs/qa/r17-results.md](docs/qa/r17-results.md) (the tester swarm); phone and frame time measurements: [docs/qa/r16-results.md](docs/qa/r16-results.md); older baselines still compared against: [docs/qa/baselines.md](docs/qa/baselines.md).

## Controls
Everything a player does has a control on screen, so no keyboard is needed; the keys are shortcuts.

| Input | Action |
|---|---|
| Toolbar or keys | (names change per world) House (1), Shop (2), Road (3), Pier (4), River (5), Tree (6), Props (O), Field (0, Hearthmoor only), Bridge (0, Cloudrest only), Raise (7), Lower (8), Paint (9), Demolish (X, Backspace or Delete) |
| Click or tap | Build with the current tool on the hovered vertex. Demolish removes the storey, road, river, planted tree or story prop there |
| Click or tap a story prop | Play its scene (not with the Props or Demolish tool) |
| Click or tap a resident | Follow them. Esc, the card's close button or a click elsewhere stops (that click does not build) |
| Right-click or long-press | Remove, whatever the tool (with Raise or Lower: the opposite). A ring fills round a held finger first |
| Hover (touch: finger down) | A see-through tint and a line on the ground preview the change: amber for building, red for Demolish |
| Colour swatches | Shown above the toolbar for House, Shop and Paint. Paint recolours the building you click |
| Props tray | Shown with the Props tool: the world's five story props |
| Level buttons or [ and ] | Kelp Hollow, Road tool: the deck level of a tube |
| Tag button | At the end of the swatches with Paint selected. While on, tap a house to name it or a shop to pick its sign |
| Click or tap a beach find | Keep it |
| Drag (one finger) | Orbit |
| Right-drag or two-finger drag | Pan |
| Scroll or pinch | Zoom |
| Two-finger twist | Turn the view |
| Clock (pause, 1x, 4x) | Top right; one game day is 240 s at 1x |
| Menu (hamburger) | Top right. Weather and season (Weather: Auto, Clear, Rain / Snow, Sea Fog; Season: Auto, Spring, Summer, Autumn, Winter), Generate Town (tap twice to fill the island; again for a new seed), Reset map (tap twice to clear and roll a new island), Sound and Music on or off with a volume slider each, Graphics quality, Show speed (a small frame-rate line), Photo, Beach finds, Memory book, My towns (the save manager), Share this island, Load an island, Ideas on or off, Worlds (back to the picker). Settings are remembered. Sound starts after your first click or key press |
| Photo (menu) or P | Photo mode: time pauses. Drag to frame, tap to set the focus, choose a look, orbit, postcard frame and caption, then Save. Done, Esc or P exits |
| Android back | Closes the top open layer |
| G (developers) | Toggle the debug overlay (road and sidewalk graphs, parking spots, counts) |

## Phones and the app
The game plays by touch in both orientations. Held upright, the tools are a grid at the bottom and panels slide up from below. On its side, the tools are on the left, the trays on the right and panels open at the side. A phone starts zoomed in closer. Graphics on Auto aims for 60 frames a second there with slightly simpler shading, and settles at a steady 30 when the phone cannot keep that up or gets warm. The world map appears after about 17 kB of code; the game loads behind it. Tested in an emulated phone browser, the iPhone simulator and an Android emulator, not yet on real phones.

An iPhone and Android app (a Capacitor shell round the same web game, working offline) is in `ios/` and `android/`. The iPhone app runs in the iOS simulator and the Android app on an emulator; no real phone has been tried yet. See [docs/mobile-app.md](docs/mobile-app.md).

## How the living world starts
Place a few houses beside a road, then at least one shop. A house gets a door only on a wall facing a sidewalk. Residents are given the nearest reachable workplace, walk to it in the morning and home in the evening, and one household in three owns a car. Rivers need bridges to be crossed. Nothing ever blocks building: people and cars re-route around your edits.

## What is saved
The town is saved in the browser a moment after each change and comes back when you reload the page (a `#i=` link in the address bar wins over the saved town; Reset map starts a fresh save). Every world keeps its own save. Story props are saved with the town and travel in its island code. Use Share this island to keep a copy or send it to someone (island codes have only been checked in Chrome). A code holds the island and what is built on it, including house names and shop signs, but not the time of day or the memory book. Sound, music and their volumes, weather, season, the ideas setting, memory book pages and beach finds are remembered in the browser.

**My towns** (in the menu) keeps as many towns as the browser has room for, from every world, newest first, each with a picture, the world, the date and time and a name if you give it one. Save this town needs no name; a town loaded or saved there can be Updated or saved as new until the map is reset, generated from empty or replaced by a code. Loading a town replaces the current town of its world (going to that world first if need be); you are asked first when the town about to be replaced is not one of your saves. Delete asks twice. The saves stay on this device.

![The My towns sheet with four saved towns from four worlds, each with a picture, a name and Load, Rename and Delete](docs/pictures/towns.jpg)

## Project structure
```
src/
  config.ts   every tunable: scale, MAX_FLOORS, day length, budgets
  world.ts    one world per map: grid, occupancy, renderer, graphs, cars, walkers
  entry.ts    the start: splash and world map, then loads the game
  start.ts    what entry.ts hands to the game
  saves.ts    the autosaved towns, one slot per world
  storage.ts  browser storage that may be blocked or full
  townsaves.ts  the save manager's store (the sheet is ui/towns.ts)
  main.ts     the game's wiring: scene, tools, input, animation loop
  beach.ts    wires up the beach finds
  util.ts     small shared helpers
  theme/      the world registry and one folder per world (bay/, hearthmoor/, frostfjord/, lantern/, oasis/, cloud/, reddust/, kelp/, wildwood/): palette, building kit, props, vehicles, residents, sound, tools and text
  audio/      ambient soundscape and chimes (WebAudio, synthesized) and the background music player (track in public/audio/)
  grid/ modules/ render/ town/ input/ ui/ sim/   (ui/ holds the splash, world map, speed line and load-failed screen; render/ the quality levels, cheaper phone shading and rigid sea parts)
  native/     what only the iPhone and Android app needs
  qa/         checks on the built meshes
ios/ android/ the native app projects (Capacitor, capacitor.config.ts)
scripts/      app icon and world map pictures
e2e/          browser check scripts and the visual audit harness (see Testing)
docs/         visual guide, engine notes, specs, QA results and style references
```

## Art and design
The art and design are original, inspired by the genre and not copied from any game. Every building part is generated procedurally in code.

## More
- Releases and what changed in each: [GitHub releases](https://github.com/techconcert/Porchlight/releases)
- Visual guide: [docs/visual-guide.md](docs/visual-guide.md)
- Engine notes: [docs/engine-notes.md](docs/engine-notes.md)
- Latest results: [docs/qa/r17-results.md](docs/qa/r17-results.md); visual scores by world: [docs/qa/baselines.md](docs/qa/baselines.md)
- Open work: [GitHub issues](https://github.com/techconcert/Porchlight/issues)
- Project decisions: [CLAUDE.md](CLAUDE.md)
