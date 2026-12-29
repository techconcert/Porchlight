# Engine notes

How the shared engine behaves, for anyone changing it. What things should look like is in [visual-guide.md](visual-guide.md); how a world plugs in is in [specs/themes.md](specs/themes.md). Every number lives in `src/config.ts`. The specs of shipped releases (R3 to R10, art rollout, kit v2) were removed in Release 14: read them with `git show 6d60948:docs/specs/<name>.md`. The Release 9 requirements went after Release 16 (`git show fa496fa:docs/specs/r9-requirements.md`; the `R9-` numbers in comments point there and to the GitHub issues).

## Grid and modules
- The land is an irregular relaxed grid of quads. The player builds on vertices; a building cell is a vertex and a storey. Boundary vertices cannot be built on.
- A module is chosen per quad and storey from its four corner states (empty, roof level, wall continues). All 81 combinations are covered and tested, so every edit has a valid result. There is one ground module per quad.
- Choices that vary (window style, dormer, chimney, colour) come from a stable hash of the cell or of the building's anchor, never from neighbours or random numbers, so nothing flickers on an edit.
- Roof plan: `src/town/roofs.ts`. Heights at shared borders come from one function, so neighbours meet exactly.
- `MAX_FLOORS` is one config value. A removed middle storey leaves stilts.

## Terrain and water
- Five levels of 0.325. Neighbouring vertices differ by at most one level. A road rises at most one level per edge. Things on the ground follow the same height lattice as the plinth, so nothing floats.
- Rivers run downhill. A drop of three or more levels is a waterfall, less is rapids. Rivers end at a mouth in the beach.
- Piers stand on open water, causeways only where the seabed is shallow.

## Streets and people
- Cars drive on the right on road surface only, first come first served at junctions, and park only in marked bays or a garage. People walk on walkways and cross at marked crossings.
- Doors face a walkway. Garages face the street. No window faces a touching building. A building without a walkway has no door and nobody can reach it on foot.
- Paths are A* on a road graph and a walk graph (`src/town/graph.ts`, `walks.ts`), rebuilt at most once per frame after edits. Nothing ever blocks building: life re-routes.
- Homes hold residents, shops and work sites hold jobs. People take the nearest reachable job and follow a daily routine.

## Rendering
- The town is merged per chunk with vertex colours and one material. Three detail levels by camera distance (`TIERS`, `src/render/tiers.ts`). Props, people, animals and vehicles are instanced; boats and sea life are one mesh each with rigid parts posed in the vertex shader (`render/rigid.ts`). One sun shadow map follows the camera.
- `lit` marks what a vertex is (window glow, water, ground, roof, road, snow). Rain, snow and lamp pools are shader terms shared through `withWet`, `withSeason` and `withPools`.
- Lamp pools are one top-down map of the island (`src/render/pools.ts`), not real lights.
- Occlusion is one top-down height map of the island (`src/render/skyocc.ts`): ground, eave heights and tree crowns, repainted where an edit changed it. Lit materials darken their indirect light by it. The light rig every world shares (sun path, shadow fill, blue night) is in `daylight.ts`; the keys per world only colour it.
- Near detail loads over several frames after the camera moves. Wait for it before judging a screenshot.

## Interaction
- No fail states, scores or timers. Every action can be undone by its opposite. Right-click or long-press removes, whatever the tool.
- The hover tint shows exactly what a click will change. Reset and Generate need a second tap within three seconds.
- Building pops in within about 220 ms, removal takes 120 ms. Nothing blinks or loops loudly.

## Saves and codes
- Each world has its own save. Island codes hold the seed plus the differences and must always load, including codes from older releases. The order of `WORLDS` in the registry is part of the format: only append.
- My towns (`src/townsaves.ts`, `ui/towns.ts`): one key per save, `porchlight.save.<id>` (versioned JSON holding the island code, time, name and a 240x160 JPEG), and `porchlight.<world>.savelink` for the save the town on screen came from. The autosave is separate. As with island codes, the memory book and beach finds stay per world.

## Floating islands (Cloudrest, `Theme.islands`)
- The grid covers the whole disc; land is a mask the player edits (`src/town/islands.ts`). Each island floats at its own height (`grid.lift`), and ground that joins up takes one height.
- A land edit changes the grid in place, then makes the world's occupancy and graphs again over it, pruning what may no longer stand. Sky bridges are pairs of landing vertices (`src/town/bridges.ts`).
- Codes and saves made before the islands load onto the old single island.

## Story props
- Rules, contract and draw cost: [specs/story-props.md](specs/story-props.md). Placement and the scene clock are `src/town/stories.ts` (no three.js), drawing is `src/render/stories.ts`, a world's five are `Theme.stories`.
- A scene is a pure function of time, so tests and screenshots can jump to any second.

## Buildings in pieces (Kelp Hollow, Red Dust, Palm Oasis)
- A block of touching houses is one shape, but it is built in pieces (`render/chunks.ts`): what a region has inside a square of the plan (4 units for habitats, 12 for shells), one level of detail at a time, all in one mesh per material. An edit rebuilds only the squares whose hash changed (`render/squares.ts`), a few per frame; the old piece shows until then. The finest level exists only near the camera.
- A level of a shell or hull wall is straight steps (up to 1.8 units long at the far one), not the true curve: whatever sits on a wall is placed with `onWall` (`render/shellparts.ts`) on the wall as that level draws it (`render/openings.test.ts`).
- A builder must give the same triangles whether it builds a window or the whole: anything placed by a choice over the whole region has to make that choice in every window (`chunks.test.ts`).
- `porchlight.building()` is above zero while pieces for the view are missing: wait for it before judging a screenshot.
- A picture is steered under 950k triangles (`render/budget.ts`): the pieces may take what the rest of the last frames leaves, and their rings pull in only that far. On an empty map every far level is built at once with the near middle ones, so a town just made is never drawn all at the middle level (#247). Measure while it builds, not only once `building()` is zero.

## Shadow copies
- `withShadowCopy` (`src/render/shadowlod.ts`) keeps a coarse copy in the same geometry: the colour pass draws the full one, the shadow pass the coarse one, still one draw call each. Story props use it at mid distance, for standing props and running scenes.
- A town chunk's far copy casts no shadow from its small parts past `TIERS.r0` (`render/town.ts`).

## Quality levels
- `src/render/quality.ts`: High, Medium, Low or Auto (default), one saved choice for all worlds; `?quality=` overrides it. The levers are resolution, shadow map size and update rate, cheaper shading (`render/lite.ts`, one uniform), detail distance, and how many people and animals are drawn.
- Auto starts from a guess about the device and follows the measured frame time one step at a time, never while a finger or button is down. It does not climb back past a step that proved too slow. An automated browser stays on High.
- Phones (coarse pointer) aim for 60 frames a second, never under pixel ratio 1.25; if that does not hold (or in Low Power Mode) they stay at a steady 30 with a better-looking step. Paused and untouched for 10 s: 10 a second and the shadow map is left alone; nothing while hidden.
- Menu, Show speed: fps, worst frame, target, step, canvas size and minutes, for testing on a phone.
- A lost WebGL context saves and reloads into the same world and camera.

## Touch and phones
- `src/input/pointer.ts` and `gesture.ts`. A finger shows the glow while it is down and acts where it landed; a 500 ms hold removes, with a ring filling round the finger. A move of more than 12 px (mouse 6) is a drag and turns the camera. A second finger makes the whole gesture a camera one: pinch, pan, twist.
- A phone starts close enough that a cell is 42 px wide, and turning it keeps things the same size (`render/scene.ts`).
- The system Back action closes the topmost open layer (`src/ui/back.ts`). Where the bars sit is `src/ui/layout.css`.

## World picker
- One painting, two compositions (wide and tall) with bleed, chosen by the window's shape; only that one is loaded and nothing scrolls. Positions, land outlines and the fitting are in `src/ui/worldmap.ts` (no DOM, unit tested), the screen in `src/ui/picker.ts`.
- How to remake or extend the painting: [specs/world_map_creation_spec.md](specs/world_map_creation_spec.md).
- Choosing a world comes down on its land (`src/ui/arrival.ts`, all the timings): a transform-only animation the compositor carries through the town's build, then a slow creep. The map lifts no earlier than the end of the move, and the game camera settles from further out into the opening view (`src/render/arrival.ts`, any input ends it). Reduced motion only fades.
