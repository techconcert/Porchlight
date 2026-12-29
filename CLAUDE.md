# Porchlight

A small, cozy web town-builder: click/tap to build, Wave Function Collapse (WFC) picks connecting models, and the town is a simple living world (cars, pedestrians with daily routines, homes, shops). Original art and design inspired by the genre; never recreate Townscaper's art, look, or assets.

## Agent roles (mandatory)

1. **Opus = architect and orchestrator.** Plans, delegates, reviews, owns the visual guide (user, 2026-12-21), and is accountable for all work. Opus does not write code. Holds a strict production AA bar on quality, performance, and look-and-feel, especially for design work and 3D models. Requests a status report from every running subagent roughly every 15 minutes.
2. **Sonnet = all coding.** Every implementation task goes to a Sonnet agent.
3. **Sonnet builds to the visual guide** and proposes changes to it.
4. **Haiku = research and QA.** Reports findings back to the Sonnet and Opus agents that requested them.

## Working rules

- Before any long step (build, test, sim, research), state what runs, why it is slow, an estimate, and when the next update comes. Post an update if it overruns.
- Do not guess. Prefer simple, concise solutions; no over-engineering.
- File hygiene (user, 2026-12-10): delete old PNG screenshots and files deprecated by newer versions as you go, in the repo and in project files; do not keep them. Keep only what the README or a current baseline uses.
- Purge after each release (user, 2026-12-29): once a new release is out, everything old from before it can be deleted without asking, in the repo, in project files and on the Mac: old assets such as screenshots, old QA items, old audits, old docs and deprecated code. Look at what a folder holds before you delete it, and list what went in the release reply. Not old: what the README, the game, a script or a current baseline uses, the latest results page, results with checks still open, the user's own uploads, and code that opens players' saved towns.
- Show the plan before writing large amounts of code; get user agreement on stack and milestones first.

## Decisions (agreed 2026-11-28)

1. Stack: TypeScript + Three.js + Vite. Mobile later via a web wrapper (e.g. Capacitor).
2. Grid: Townscaper-style irregular relaxed quad grid (hex region, triangulated, paired into quads, subdivided, relaxed), with corner/dual-grid WFC module selection. Floors capped at 3 for now but must be a single config value designed to scale to 10.
3. Pathfinding: lowest cost and overhead, i.e. A* on a road graph (cars) and a sidewalk graph (pedestrians).
4. Traffic v1: drive on the right, all-way stop and yield at intersections (first come first served), park only in marked curb spots. Lights later.
5. Platform and art: desktop browser first, touch-friendly input. Soft, rounded, cartoony procedural kit (docs/visual-guide.md), original palette, short day/night cycle.

## Status (2026-12-29)

Releases 1 to 17 are shipped: nine playable worlds (Porchlight Bay, Hearthmoor, Frostfjord, Lantern Valley, Palm Oasis, Cloudrest, Red Dust Outpost, Kelp Hollow, Wildwood; only `proof` stays dev). What each release held is on the GitHub releases page and in git. Release 15 brought the painted world map, five story props per world, full play by touch in both orientations and the iPhone and Android app shell (docs/mobile-app.md; the iPhone app runs in the simulator, the Android app on an emulator, no real phone tried yet). Lantern Valley and Hearthmoor are within 1% of the triangle limit: anything added there must take something away.

Release 16 brought phone performance; its checks on real phones are still open (#230, #233, #234, docs/qa/r16-results.md). Release 17 brought Generate Town in every world, My towns (local saves), the zoom into a town and a deep test run of 4500 sessions (docs/qa/r17-results.md).

World direction from the user, which wins over older specs: Hearthmoor truly medieval (no glass, paved roads, terraces or concrete; only stone is multi-storey). Frostfjord Viking construction. Lantern Valley 18th century Japan and China, curved tile roofs, timber, pagodas (allowed here only). Red Dust metallic and futuristic with astronauts at work. Kelp Hollow all habitats under round see-through glass with life inside. Wildwood no people and no buildings, at least 10 to 12 species with their own dens. It is a game: vehicles and acts may bend, construction may not.

## Key docs

- docs/visual-guide.md: the bar, rules, materials, world sheets and how we score. The only art document (Opus owns). Read it before any visual work.
- docs/engine-notes.md: how the shared engine behaves.
- docs/specs/themes.md: how a world plugs in.
- docs/specs/world-references.md: real-world references and never-lists per world.
- docs/style-reference/: the user's quality targets (reference only, never copy).
- docs/specs/world_map_creation_spec.md: how the world map was painted and how to add a world to it.
- docs/specs/story-props.md: the props and their scenes.
- docs/qa/: how we test and the latest results.

## Street and facade rules (user, 2026-11-28)

- Cars drive only on dark asphalt; pedestrians walk only on clearly raised sidewalks and cross only at marked crossings, rarely.
- Doors face sidewalks only. Garage entrances face streets only. Windows only on walls facing open space (no windows on walls that face or touch another building).

## Design pillars

- Mini and simple: readable behavior, small scale, no deep simulation.
- Cozy: alive and calm to watch.
- Player-driven: layout is the player's; town life responds to it.
- Variation: multiple models per footprint (1x1, 2x1, 1x2, 2x2, ...).

## Style target (user, 2026-11-28, raised 2026-12-16 and 2026-12-21)

docs/style-reference/ is the bar for models, and Townscaper is the bar for finish, at every distance: no gaps, holes, misplaced shapes or bare slabs, and transparency that works. Judge the normal play view before close-ups. Building parts are generated procedurally in code. Rounded edges everywhere (user, 2026-11-30).
