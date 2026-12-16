# Porchlight

A small, cozy web town-builder: click/tap to build, Wave Function Collapse (WFC) picks connecting models, and the town is a simple living world (cars, pedestrians with daily routines, homes, shops). Original art and design inspired by the genre; never recreate Townscaper's art, look, or assets.

## Agent roles (mandatory)

1. **Opus = architect and orchestrator.** Plans, delegates, reviews, and is accountable for all work. Opus does not write code. Holds a strict production AA bar on quality, performance, and look-and-feel, especially for design work and 3D models. Requests a status report from every running subagent roughly every 15 minutes.
2. **Sonnet = all coding.** Every implementation task goes to a Sonnet agent.
3. **Sonnet owns the design guidelines** (art direction, palette, model specs, UX rules) and reports to Opus.
4. **Haiku = research and QA.** Reports findings back to the Sonnet and Opus agents that requested them.

## Working rules

- Before any long step (build, test, sim, research), state what runs, why it is slow, an estimate, and when the next update comes. Post an update if it overruns.
- Do not guess. Prefer simple, concise solutions; no over-engineering.
- File hygiene (user, 2026-12-10): delete old PNG screenshots and files deprecated by newer versions as you go, in the repo and in project files; do not keep them. Every release includes a file cleanup step (old screenshots, superseded audit folders, dead docs and scripts) before the merge to main. Keep only what the README or a current baseline uses (Bay parity baseline: docs/qa/r5-audit/<latest>, gitignored).
- Show the plan before writing large amounts of code; get user agreement on stack and milestones first.

## Decisions (agreed 2026-11-28)

1. Stack: TypeScript + Three.js + Vite. Mobile later via a web wrapper (e.g. Capacitor).
2. Grid: Townscaper-style irregular relaxed quad grid (hex region, triangulated, paired into quads, subdivided, relaxed), with corner/dual-grid WFC module selection. Floors capped at 3 for now but must be a single config value designed to scale to 10.
3. Pathfinding: lowest cost and overhead, i.e. A* on a road graph (cars) and a sidewalk graph (pedestrians).
4. Traffic v1: drive on the right, all-way stop and yield at intersections (first come first served), park only in marked curb spots. Lights later.
5. Platform and art: desktop browser first, touch-friendly input. Soft, rounded, cartoony procedural kit (docs/specs/art-direction.md; rolled out 2026-12-01, old flat look removed), original palette, short day/night cycle.

## Status and order of work (2026-12-08, Release 8 shipped)

First playable done (M0 to M5). Foundation done (#4 reset, #5 rivers, #9 demolish). Visual round and art rollout S0 to S7 done: terraces, roof variety, cartoony procedural kit, trees, gardens, people, cars, distance tiers, roof colours, glow hover; closed #1 #2 #3 #6 #7 #8 #10 #12 #14. Also done: QA round 2 fixes, #11 bridge and river polish, #13 art overhaul, #15 wildlife, #16 tree planting. Also done (2026-12-01): #17-#26 (wildlife polish, toolbar, placement flash, water, 10 storeys, colours/Paint tool, Demolish on X, courtyard gardens, residents outdoors, hub roof variants). Also done: #27-#32 (v2: roof gaps, rounder walls/kerbs/banks, terrace detail, stilts on timber frames, Generate world, toolbar icons); Release 2. Release 3 shipped 2026-12-02: v3 "Infinity island" #33-#46 done (coastline island with sea and beach, stilt houses, Pier tool key 4, causeways, river mouths and quay heads, distant islets, lighthouse and boats, sea life, tree clusters, Generate at 85 to 90%, perf pass). Release 4 shipped 2026-12-02: v4 "heights" #47 to #61 done (levels 1 to 5, Raise/Lower, hilly island, downhill rivers with rapids and waterfalls, roads and buildings on slopes, painted stone walls, river mouths into the beach, Generate on terrain, far-view budget 360k). Release 5 shipped 2026-12-03 (main at 49c73c5, tag release-5): #62-#66 and #87-#93 done: Opus visual audit (e2e/r5-audit.mjs, 372 shots per run, findings in docs/qa/r5-audit.md), banks read as one smooth kerb, plinth stones clean on bent walls, no magenta at dusk/night, calm roofs and shingle courses, sand-stone terrace paving, no meadow lattice, organic shallow sea band, theme foundation (src/theme, docs/specs/themes.md), 21 fun ideas filed as GitHub issues labelled fun (#67-#86, #92). Tools now: House 1, Shop 2, Road 3, Pier 4, River 5, Tree 6, Raise 7, Lower 8, Paint 9, Demolish X. Release 6 shipped 2026-12-07: #67 #68 #69 #70 #73 #75 #79 #83 done (follow a resident, mood bubbles, greetings, shop trades, porch and street decor, evening walkers, photo mode and postcards, ambient soundscape); #76 closed by the user as not planned. Release 7 shipped 2026-12-07: #71 #72 #74 #77 #78 #80 #81 #82 #84 #85 #86 #92 done (market day, window boxes, shop signs and house names, optional ideas, memory book, island codes, beach finds, ferry to the islets, seasons, weather, festivals, night light pools); #95 not reproducible; performance review in docs/qa/r7-perf.md. Release 8 shipped 2026-12-08: #96-#101 and #103 done (phone bottom bars span the width, town autosaves and restores on reload, no sound in a background tab, hamburger dropdown holds weather/Generate/Reset/Sound/Music/Photo/Beach finds and keepsakes, short base32 island codes as seed + Generate seed + bit-packed diff with old PL1 codes still loading, label tweaks, background music 'Noon By The Bay' in public/audio with separate Sound and Music sliders). Release 9 planned 2026-12-08 (worlds): theme system uplift, Porchlight Bay refactor (free world) and intro splash plus world picker ship in R9 (issues #104-#132, milestone Release 9); eight more worlds (Red Dust Outpost, Kelp Hollow, Lantern Valley, Hearthmoor, Palm Oasis, Frostfjord, Cloudrest, Wildwood; working names) are coming soon (#133-#173, milestone Future worlds). No IAP or locking yet. Requirements: docs/specs/r9-requirements.md. Release 9 shipped 2026-12-09. Release 10 (2026-12-09): Hearthmoor (#149-#153) and Frostfjord (#159-#163) playable, rebuilt to real medieval and Viking references at the user's direction (docs/specs/r10-references.md: no glass, paved roads, terraces or concrete; only stone is multi-storey in Hearthmoor; Viking construction in Frostfjord; vehicles and acts may bend, it is a game); reviews docs/qa/r10-design-review.md, perf docs/qa/r10-perf.md. Release 11 (2026-12-14): Lantern Valley (#144-#148) and Palm Oasis (#154-#158) playable (Chinese and Japanese valley village; Saharan mudbrick oasis with foggara channels and camels), residents work real jobs at work sites in Bay, Hearthmoor and Frostfjord (#176: pots, nets, smokehouse, allotments, laundry, kelp; Hearthmoor strip fields laid out with the new Field tool (key 0), well, oven, fold; Frostfjord racks, woodpile, hay, boat slip, fishing from the renamed Jetty, banks and rowing boats), status logs docs/status/r11-*.md. Release 12 (2026-12-16): Cloudrest (#164-#168) and Red Dust Outpost (#133-#137) playable and in the picker (canvas-and-timber sky-island town with cloud sea, waterfalls, rope bridges and airships; regolith habitats, rovers, landing pad and reactor under a space sky), Lantern Valley and Palm Oasis residents work real jobs at their own work sites (#176), fixes #187 #189 #191 #192 #193, perf docs/qa/r12-perf.md. Release 13 (2026-12-16): Wildwood (#169-#173) and Kelp Hollow (#138-#143, incl. multi-level walk-through tubes) playable and in the picker (all nine worlds are now released; only the proof world stays dev), with user-direction reworks (2026-12-16): Lantern Valley (curved tile roofs, timber, pagodas allowed in Lantern), Red Dust (metallic outpost with astronauts), Kelp (glass bubbles), Wildwood (12 animal species with their own dens, no buildings); bugs #185 #188 #190 #195 #196 #197; perf docs/qa/r13-perf.md; review docs/qa/r13-design-review.md. Further work only when the user says. Backlog: docs/BACKLOG.md and GitHub issues (labels foundation, visual).

## Key docs

- docs/specs/r9-requirements.md: Release 9 and the nine worlds, one heading per GitHub issue (labels by world).
- docs/specs/themes.md: how a world theme plugs in (src/theme), what stays engine-owned.
- docs/qa/r5-audit.md: visual audit harness and findings.
- docs/design-guidelines.md: palette, scale bible, facades, procedural kit, rounded-edges rule (Sonnet owns).
- docs/specs/house-variation.md: house variation spec (Townscaper study).
- docs/specs/art-direction.md and docs/specs/art-rollout.md: current art direction and how it was rolled out.
- docs/style-reference/: the user's quality targets (reference only, never copy).
- docs/status/: per-task progress logs from agents. docs/qa/: QA evidence.

## Street and facade rules (user, 2026-11-28)

- Cars drive only on dark asphalt; pedestrians walk only on clearly raised sidewalks and cross only at marked crossings, rarely.
- Doors face sidewalks only. Garage entrances face streets only. Windows only on walls facing open space (no windows on walls that face or touch another building).

## Design pillars

- Mini and simple: readable behavior, small scale, no deep simulation.
- Cozy: alive and calm to watch.
- Player-driven: layout is the player's; town life responds to it.
- Variation: multiple models per footprint (1x1, 2x1, 1x2, 2x2, ...).

## Style target (user, 2026-11-28)

Model quality and style target for all building modules and every polish milestone: docs/style-reference/ (README plus two reference images). Stylized hand-made cottages from a kit of parts: individual slate-blue shingles on gently sagging roofs, cobblestone plinths, cream plaster with orange timber framing, dormers, porches, soft bevelled forms, strong soft AO. Reference only, never copy. Building parts are generated procedurally in code (user, 2026-11-30).

Rounded edges everywhere (user, 2026-11-30): no sharp edges. Building corners and sides, roof edges, street bends, curbs and sidewalk corners at junctions are all rounded or filleted.
