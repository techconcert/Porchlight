# Porchlight

A small, cozy web town-builder on a hilly island. Click or tap to build, and corner-matching (Wave Function Collapse style) picks the pieces that connect. The town comes alive: homes and shops, cars and pedestrians with daily routines, boats, birds and sea life, with weather, seasons and its own soundscape. Built with TypeScript, Three.js and Vite. Desktop browser first, touch-friendly.

![A town on a postcard, saved from photo mode](docs/qa/r6-79-postcard-soft.png)

## Features
- **An island with a coastline**: an irregular, relaxed quad grid (not a square lattice) on hilly ground with five levels, a sandy beach, shallows and open sea. Reset map rolls a new island; Generate fills it with a town.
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
- **Island codes**: share your island as a short code or link (about 6 characters for an empty island, 10 for a generated one, longer as you hand-build), and load one someone sent you. Codes skip look-alike characters (0/O, 1/l/I) and ignore case and spaces. Older long codes still load.
- **Optional ideas**: at most three small, skippable suggestions each visit, which can be turned off.
- **Photo mode and postcards**: a tilt-shift view with colour looks, a time-of-day slider and a slow orbit. Save a PNG, plain or framed as a postcard with your caption and the island's name.
- **Ambient sound**: synthesized wind, sea, rivers, waterfalls, birds, gulls, crickets, rain and street murmur that follow the zoom, the view and the time of day, plus soft chimes as you build. A looping background track, "Noon By The Bay", plays alongside, with its own switch and volume. Both go quiet when the tab is in the background.
- **Nature**: tree groves, home and courtyard gardens, birds, ducks and fish. Out at sea there are dolphins, a whale, gulls, boats, distant islands and a lighthouse.
- **Day and night**: a short daily cycle with a golden dusk and a cool moonlit night, when lamps, light strings, porches and ground-floor windows throw warm pools of light.
- **Weather and seasons**: occasional showers with puddles and umbrellas, and morning sea fog. The year turns from summer to autumn, winter (with snow) and spring, and residents dress to match. Both are looks and sound only, and can be set by hand.
- **Colours**: the Paint tool and colour swatches choose wall colours.
- **World themes (foundation)**: palette, building kits, props and words come from a theme layer (`src/theme`), so future worlds can swap them. See [docs/specs/themes.md](docs/specs/themes.md).

## Run
Needs Node.js 20.19 or newer (22.12+ also works), npm, and a modern desktop browser with WebGL 2.
```
npm install
npm run dev          # Vite dev server, http://localhost:5173
npm test             # Vitest unit tests
npm run build        # typecheck, then production build to dist/
```
`npm run typecheck` runs the type check alone. `npm run shots` writes screenshots to `docs/screenshots/`; it also needs Google Chrome installed (driven through playwright-core).

## Controls
| Input | Action |
|---|---|
| Toolbar or number keys | House (1), Shop (2), Road (3), Pier (4), River (5), Tree (6), Raise (7), Lower (8), Paint (9), Demolish (X, Backspace or Delete) |
| Click or tap | Build with the current tool on the hovered vertex. Demolish removes the storey, road, river or planted tree there |
| Click or tap a resident | Follow them. Esc, the card's close button or a click elsewhere stops (that click does not build) |
| Right-click or long-press | Remove, whatever the tool |
| Hover (touch: finger down) | A soft glow previews the change: warm for building, red for Demolish |
| Colour swatches | Shown above the toolbar for House, Shop and Paint. Paint recolours the building you click |
| Tag button | At the end of the swatches with Paint selected. While on, tap a house to name it or a shop to pick its sign |
| Click or tap a beach find | Keep it |
| Drag | Orbit |
| Right-drag or two-finger drag | Pan |
| Scroll or pinch | Zoom |
| Clock (pause, 1x, 4x) | Top right; one game day is 240 s at 1x |
| G | Toggle the debug overlay (road and sidewalk graphs, parking spots, counts) |
| Menu (hamburger) | Top right. Drops down with: Weather and season (Weather: Auto, Clear, Rain / Snow, Sea Fog; Season: Auto, Spring, Summer, Autumn, Winter), Generate (tap twice to fill the island; again for a new seed), Reset map (tap twice to clear and roll a new island), Sound and Music on or off with a volume slider each, Photo, Beach finds, Memory book, Share this island, Load an island, Ideas on or off. Settings are remembered. Sound starts after your first click or key press |
| Photo (menu) or P | Photo mode: time pauses. Drag to frame, tap to set the focus, choose a look, orbit, postcard frame and caption, then Save. Esc, P or Done exits |

## How the living world starts
Place a few houses beside a road, then at least one shop. A house gets a door only on a wall facing a sidewalk. Residents are given the nearest reachable workplace, walk to it in the morning and home in the evening, and one household in three owns a car. Rivers need bridges to be crossed. Nothing ever blocks building: people and cars re-route around your edits.

## What is saved
The town is saved in the browser a moment after each change and comes back when you reload the page (a `#i=` link in the address bar wins over the saved town; Reset map starts a fresh save). Use Share this island to keep a copy or send it to someone (island codes have only been checked in Chrome). A code holds the island and what is built on it, including house names and shop signs, but not the time of day or the memory book. Sound, music and their volumes, weather, season, the ideas setting, memory book pages and beach finds are remembered in the browser.

## Project structure
```
src/
  config.ts   every tunable: scale, MAX_FLOORS, day length, budgets
  world.ts    one world per map: grid, occupancy, renderer, graphs, cars, walkers
  main.ts     wiring: scene, tools, input, animation loop
  beach.ts    wires up the beach finds
  theme/      palette, building kit, props, trades, events, finds, ferry, weather looks and text for the current world
  audio/      ambient soundscape and chimes (WebAudio, synthesized) and the background music player (track in public/audio/)
  grid/ modules/ render/ town/ input/ ui/ sim/
e2e/          browser screenshot scripts and the visual audit harness
docs/         design guidelines, backlog, specs, QA evidence and screenshots
```

## Art and design
The art and design are original, inspired by the genre and not copied from any game. Every building part is generated procedurally in code.

## More
- Releases and what changed in each: [GitHub releases](https://github.com/techconcert/Porchlight/releases)
- Art and UX rules: [docs/design-guidelines.md](docs/design-guidelines.md)
- Backlog and open work: [docs/BACKLOG.md](docs/BACKLOG.md) and GitHub issues
- Project decisions: [CLAUDE.md](CLAUDE.md)
