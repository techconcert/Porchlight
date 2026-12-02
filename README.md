# Porchlight

A small, cozy web town-builder. Click or tap to build; Wave Function Collapse-style corner matching picks the models that connect, and the town comes alive: homes, shops, cars, pedestrians with daily routines, birds, ducks and fish. Built with TypeScript, Three.js and Vite. Desktop browser first, touch-friendly.

![A stilted house on the island](docs/qa/v2-stilts-house-far.png)

## What's in Release 2
- **Rounder everything** (#28): walls, kerbs and river banks have soft, blobby outlines, with finer kerb arcs and softer eaves and ridges. The island is a round disc.
- **Stilts and bridges** (#30): demolish a middle storey and the floors above stay up on a dark timber post-and-beam frame (posts, a girder, knee braces) under a closed soffit. Bridges link houses.
- **Generate** (#31): one button grows a seeded town around your own builds. Tap it again to reroll everything the generator placed; what you built stays.
- **Toolbar icons** (#32): line icons above the labels, and the colour picker only appears for House, Shop and Paint.
- **Terrace edge fix**: the deck's mortar bed runs under a tall wall, closing a hairline gap to the meadow.
- **Earlier v2 polish**: roofs close over each other with no gaps and the camera follows the surface (#27); terrace detail at the roof tiers (#29).

![A generated town](docs/screenshots/v2-generate-b.png)

## Features
- An irregular, relaxed quad grid (not a square lattice) on a floating island.
- Houses and shops that stack up to 10 storeys (`MAX_FLOORS` in `src/config.ts`), with a roof variety that includes hub roofs (star, bell, lantern, courtyard garden, crossing gables).
- Roads with cars (drive on the right, stop and yield at intersections, park in marked bays or garages) and pedestrians who walk the sidewalks and cross at zebra crossings.
- Rivers and lakes, with bridges to cross them.
- Houses on timber stilts in the turquoise shallows, and piers (Pier tool): plank boardwalks on posts with a rail, for pedestrians. A pier joins a road's sidewalk flush, and a stilt house beside a pier gets a door with a short stair down to it.
- Roads over the shallows (Road tool): where the seabed is high enough (sandbars, spits) a road becomes a level stone-edged causeway, with sidewalks on both sides, foam along its foot, and cars and pedestrians using it like any street. Deep water stops roads.
- Trees you can plant, home gardens, and courtyard gardens where buildings enclose open ground.
- Wildlife: birds, ducks and fish. Residents sometimes step out onto terraces and into gardens.
- A short day and night cycle.
- The Paint tool and colour swatches to choose wall colours.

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
| Toolbar or number keys | House (1), Shop (2), Road (3), Pier (4), River (5), Tree (6), Paint (7), Demolish (X, Backspace or Delete) |
| Click or tap | Build with the current tool on the hovered vertex. Demolish removes the storey, road, river or planted tree there |
| Right-click or long-press | Remove, whatever the tool |
| Hover (touch: finger down) | A soft glow previews the change: warm for building, red for Demolish |
| Colour swatches | Shown above the toolbar for House, Shop and Paint. Paint recolours the building you click |
| Drag | Orbit |
| Right-drag or two-finger drag | Pan |
| Scroll or pinch | Zoom |
| Clock (pause, 1x, 4x) | Top right; one game day is 240 s at 1x |
| G | Toggle the debug overlay (road and sidewalk graphs, parking spots, counts) |
| Generate | Top right. Tap twice (the first tap arms it) to fill the island; again for a new seed |
| Reset map | Top right. Tap twice within 3 s to clear the town and start a new random grid |

## How the living world starts
Place a few houses beside a road, then at least one shop. A house gets a door only on a wall facing a sidewalk. Residents are given the nearest reachable workplace, walk to it in the morning and home in the evening, and one household in three owns a car. Rivers need bridges to be crossed. Nothing ever blocks building: people and cars re-route around your edits.

## Project structure
```
src/
  config.ts   every tunable: scale, palette, MAX_FLOORS, day length
  world.ts    one world per map: grid, occupancy, renderer, graphs, cars, walkers
  main.ts     wiring: scene, tools, input, animation loop
  grid/ modules/ hero/ render/ town/ input/ ui/ sim/
e2e/          browser screenshot scripts
docs/         design guidelines, backlog, specs, qa and screenshots
```

## Art and design
The art and design are original, inspired by the genre and not copied from any game. Every building part is generated procedurally in code.

## What's next
v3, "infinity island" (a coastline island), is planned next.

## More
- Art and UX rules: [docs/design-guidelines.md](docs/design-guidelines.md)
- Backlog and open work: [docs/BACKLOG.md](docs/BACKLOG.md)
- Project decisions and milestones: [CLAUDE.md](CLAUDE.md)
