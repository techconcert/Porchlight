# Engine notes

How the shared engine behaves, for anyone changing it. What things should look like is in [visual-guide.md](visual-guide.md); how a world plugs in is in [specs/themes.md](specs/themes.md). Every number lives in `src/config.ts`. The specs of shipped releases (R3 to R10, art rollout, kit v2) were removed in Release 14: read them with `git show 6d60948:docs/specs/<name>.md`.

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
- The town is merged per chunk with vertex colours and one material. Three detail levels by camera distance (`TIERS`, `src/render/tiers.ts`). Props, people, animals and vehicles are instanced. One sun shadow map follows the camera.
- `lit` marks what a vertex is (window glow, water, ground, roof, road, snow). Rain, snow and lamp pools are shader terms shared through `withWet`, `withSeason` and `withPools`.
- Lamp pools are one top-down map of the island (`src/render/pools.ts`), not real lights.
- Occlusion is one top-down height map of the island (`src/render/skyocc.ts`): ground, eave heights and tree crowns, repainted where an edit changed it. Lit materials darken their indirect light by it. The light rig every world shares (sun path, shadow fill, blue night) is in `daylight.ts`; the keys per world only colour it.
- Near detail loads over several frames after the camera moves. Wait for it before judging a screenshot.

## Interaction
- No fail states, scores or timers. Every action can be undone by its opposite. Right-click or long-press removes, whatever the tool.
- The hover glow shows exactly what a click will change. Reset and Generate need a second tap within three seconds.
- Building pops in within about 220 ms, removal takes 120 ms. Nothing blinks or loops loudly.

## Saves and codes
- Each world has its own save. Island codes hold the seed plus the differences and must always load, including codes from older releases. The order of `WORLDS` in the registry is part of the format: only append.

## Floating islands (Cloudrest, `Theme.islands`)
- The grid covers the whole disc; land is a mask the player edits (`src/town/islands.ts`). Each island floats at its own height (`grid.lift`), and ground that joins up takes one height.
- A land edit changes the grid in place, then makes the world's occupancy and graphs again over it, pruning what may no longer stand. Sky bridges are pairs of landing vertices (`src/town/bridges.ts`).
- Codes and saves made before the islands load onto the old single island.
