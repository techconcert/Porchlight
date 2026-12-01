# Porchlight

A small, cozy web town-builder. Click or tap to build; Wave Function Collapse-style corner matching picks the models that connect, and the town comes alive: homes, shops, cars and pedestrians with daily routines. Original art and design (TypeScript, Three.js, Vite). Desktop browser first, touch-friendly.

**The look**: hand-made cottages from a procedural kit (swollen plaster walls, orange timber, cobble plinths, pillow-shaped roof tiles in seven colour families chosen per district, chimneys, dormers, porches, cupolas, lanterns, shopfronts with awnings), golden-hour light with a short day and night cycle, trees, home gardens, street lamps, and a floating island on a calm sea. Buildings stack up to 10 storeys (`MAX_FLOORS` in `src/config.ts`). Detail follows the camera: buildings near it are fully modelled, farther ones simpler, so the town stays under 150 draw calls and about 300k triangles at street level.

## Requirements
Node.js 20.19 or newer (22.12+ also works; Vite 8 requirement), npm, and a modern desktop browser with WebGL 2. `npm run shots` and `npm run shots:style` also need Google Chrome installed (they drive it through playwright-core; no browser is downloaded).

## Run
```
npm install
npm run dev          # Vite dev server, http://localhost:5173
npm test             # Vitest unit tests
npm run build        # typecheck, then production build to dist/
npm run typecheck    # tsc --noEmit only
npm run shots        # browser run: builds a village, writes docs/screenshots/, prints renderer stats
npm run shots:style  # style screenshots: node e2e/style-shots.mjs <N> [dense]
node e2e/rollout-s7.mjs      # the final shot set (default, street, mid, night, roof colours, hover glow)
node e2e/rollout-perf.mjs    # frame time, draw calls and triangles of the dense town at three cameras
```

## Controls
| Input | Action |
|---|---|
| Toolbar or number keys | Icons above labels, in order House, Shop, Road, River, Tree, then (after a divider) Paint and Demolish. Number keys follow that order: House (1), Shop (2), Road (3), River (4), Tree (5), Paint (6); the key hints are not shown. Demolish has a fixed key, X (or Backspace / Delete) |
| Colour swatches | Above the toolbar, shown only for House, Shop and Paint: Auto (the default, district palettes) and one swatch per wall colour. New floors take the selected colour; the Paint tool (6) recolours every floor of the building you click with it (Auto puts it back to the district colours). The choice stays through edits; Reset map clears it |
| Hover (touch: finger down) | A soft glow shows what will change: warm for building or a valid tree spot (nothing where a tree cannot go), red for Demolish |
| Click or tap | Build with the current tool on the hovered vertex; Demolish removes the storey under the cursor (a middle storey leaves a gap: the floors above stay up on a dark timber frame of posts, beams and knee braces under a closed soffit; with the ground floor gone the ground is open underneath), or the road, road, river or planted tree there. Tree plants a tree (round, conifer, blossom in turn) on open green ground only: never on roads, water, buildings, sidewalks, gardens or bridges |
| Right-click or long-press | Remove (the storey under the cursor, road, river or planted tree), whatever the tool |
| Drag | Orbit |
| Right-drag, or two-finger drag | Pan |
| Scroll, or pinch | Zoom |
| Clock: pause, 1x, 4x | Top right, left of Reset map. Game speed; one game day is 240 s at 1x, the town starts at 10:00 |
| G | Debug overlay: road and sidewalk graphs, parking spots, counts of walkers and cars |
| Generate | Top right, left of Reset map; two taps like Reset (the first arms it). Fills the empty island with a seeded random town around your builds: a river or lake sometimes, streets that join yours, houses and shops in blocks beside them (taller towards the middle), street trees. Tap it again for a new seed: only what the generator placed is replaced; anything you place or edit (even on a generated cell) becomes yours and stays. Reset map clears everything |
| Reset map | Top right; the first tap asks "Sure? Tap again", a second tap within 3 s clears the town and builds a new random grid |

## How the living world starts
Place a few houses beside a road, then at least one shop (a building with any shop vertex is a workplace). A house gets a door only on a wall that faces a sidewalk (a road vertex across it); a building with no road frontage has no door and cannot be reached. Each home's residents are given the nearest reachable workplace with a free job. They leave home around 07:00 to 09:00 and leave work around 16:30 to 18:00 (staggered per person) and walk door to door on the sidewalks, crossing the street only at zebra crossings. One household in three owns a car (a home with a long enough straight road edge also gets a garage); it parks in marked curb bays or its garage. Without a reachable job, residents stay home. Rivers need bridges (a road on a river vertex) to be crossed. Nothing ever blocks building; people and cars re-route around edits.

## Residents outdoors
Now and then a resident who is at home steps out: onto the home's terrace to water the potted plants or read, or into its garden to water or tend a bed, then goes back in (grows out of and shrinks into the spot). Daytime only (09:30 to 16:00 and 18:20 to 19:20, clear of the commute peaks), only homes with a terrace deck or a garden, one resident per home, at most 4 at once. It is decoration over the schedule: it never touches occupancy, graphs or routes and cannot block building (`src/town/outdoors.ts`, props in `src/render/figures.ts`). Shots: `node e2e/b24-shots.mjs`.

## Generate
The generator (`src/town/generate.ts`) marks every cell it places as generated (`Occupancy.isGenerated`); player edits take the mark off. It writes only to empty vertices, so player cells are never touched, and a re-roll (`clearGenerated`, then `generateTown` with a new seed) removes only generated cells. Deterministic per seed and player layout. Shots and frame times: `node e2e/v2-generate.mjs`.

## Hub roofs
Where a building surrounds a vertex with 4 to 6 arms the roof is chosen per hub from a hash: the classic star of radial hips, a tall bell, a lantern with a cupola, a flat courtyard roof garden with the arms pitched around it, or crossing gables (two opposite arms keep the full ridge, the rest drop to low wings). Shots: `node e2e/b26-shots.mjs` (`src/town/roofs.ts`).

## Courtyards
Open ground fully enclosed by buildings (no road, river, water or island rim touching it, at most 12 vertices) becomes a garden courtyard: stone paths, a round of flagstones on each vertex, and per vertex a tree, a home-garden plot (bed with fence, or flowers with a bench) or a few bushes; about half of them get a pond or a fountain with the river's water look. Deterministic, recomputed after every edit, so building or removing a wall adds or takes away the garden. Paths, ponds and fountains are drawn only within 34 units of the camera; trees and gardens use the usual detail rings (`src/town/courtyards.ts`). Shots: `node e2e/b23-shots.mjs`.

## Wildlife
Calm ambient life that never blocks anything: up to 30 small birds that perch on tree tops and roof apexes, hop between them in gentle arcs, sometimes land at the water's edge to drink, scatter when something is built nearby and mostly roost at night; up to 20 ducks that paddle along rivers and lakes in small groups and now and then waddle onto a bank beside the water; up to 15 dark fish shadows that drift under the water and fade in and out. Ducks and fish exist only where there is water. Instanced (5 draw calls at most), drawn only near the camera, deterministic per map seed (`src/town/wildlife.ts`, `src/render/wildlife.ts`). Shots: `node e2e/world-shots.mjs [tree|wild|all]`.

## Project structure
```
src/
  config.ts        every tunable: scale bible, palette, MAX_FLOORS, day length
  world.ts         one world per map: grid, occupancy, renderer town, data graphs, cars, walkers
  main.ts          wiring: scene, tools, pointer input, animation loop
  grid/            irregular relaxed quad grid, occupancy, picking (no Three.js)
  modules/         procedural kit: corner-pattern selection, walls, roofs, terraces, ground, parts
  hero/            the hero parts (trees, people, cars, props) the render layer instances
  render/          scene, town (far chunks, near meshes, distance tiers), props, people and cars, daylight, overlays
  town/            buildings, road and sidewalk graphs, jobs, walkers, traffic, A*, props (trees, gardens, lamps), wildlife
  input/           pointer input (click, long-press, hover)
  ui/              toolbar, Reset button, clock panel
  sim/             game clock
e2e/               browser screenshot scripts
docs/              design-guidelines.md, BACKLOG.md, specs/, style-reference/, research/,
                   status/ (agent progress logs), qa/ and screenshots/ (generated images)
```

## More
- Art and UX rules: [docs/design-guidelines.md](docs/design-guidelines.md)
- House variation spec and Townscaper visual study: [docs/specs/house-variation.md](docs/specs/house-variation.md)
- Backlog and open work: [docs/BACKLOG.md](docs/BACKLOG.md), issues at https://github.com/techconcert/Porchlight/issues
- Project decisions and milestones: [CLAUDE.md](CLAUDE.md)
