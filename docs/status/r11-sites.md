# R11 work sites and jobs (#176)

Branch r11-sites (worktree wt-sites). Engine feature plus theme data; Hearthmoor and Frostfjord opt in, the Bay is untouched (`Theme.sites` absent).

## What shipped
- Theme API `WorkSiteKit` (src/theme/sites.ts, documented in docs/specs/themes.md "Work sites"): kinds with cells, placement rule, spots (= jobs), acts (ActDef plus seasons, per-spot, pace), builder (instanced, season and three LODs), `share`, `minHomes`, `path` colour.
- Engine (src/town/sites.ts): `placeSites` (pure function of town, tree seed, theme; hash order; free land only; sidewalk node within reach and a clear line; avoids planted trees), `attachSites` (a walk-graph node per spot linked to the sidewalk by a short trodden edge), job slots (`slotId`, `SITE_ID`), `SiteCrew` (residents at work in the open, drawn like outings with the act's prop, pacing along the strip), `allActs`.
- Jobs (town/jobs.ts): `share` of residents prefer a slot; others and anyone with no free slot keep a shop; a removed site sends its workers to a shop on the next rebuild. Site workers do not drive.
- Walkers: `Walker.open` (no shrink into a door at a site, no grow at departure), crew in `act`, `actor(s)`, `where`; `peds.season` set by the loop.
- Render (render/sites.ts): instanced per (kind, lod, variant), geometry per season built on demand; trodden path ribbon; figures.ts draws the crew list and sizes prop meshes for crews.
- Props: `placeProps(..., reserved)` and `canPlant(..., reserved)` keep trees, gardens and the Tree tool off site vertices (default empty: Bay identical).
- Hearthmoor: strip fields (ploughing with an ox team and plough prop in spring, sowing, scythe and rake mowing then sickle reaping in summer, gleaning in autumn, dunging in winter; crops, stooks, frost), village well (windlass, thatched cap, trough), communal bake oven (clay dome, lean-to, woodstack), wattle hurdle fold (sheep or pigs).
- Frostfjord: stockfish racks (hjell) on the shore (hang cod in winter and spring, lashings otherwise), woodpile with chopping block (chop, stack), hay meadow with hesje wires and haycocks (scythe and rake in summer, fork onto wires in autumn, fork out for the sheep in winter and spring), boat slip with a clinker hull in progress (adze, mallet).

## Tests and checks
- src/town/sites.test.ts: determinism, free land, reachability, build-over removal, job share and fallback, crew presence day and night, builders and props within budget, act coverage of the year, Bay has no sites.
- e2e/r11-sites.mjs (both worlds, port arg `--port=`): sites exist, residents walk to and arrive at sites, crews at work 10 to 15 h, workers beside their spots, no console errors; screenshots of each kind in each season (high and 3/4 view) in /mnt/project-files/r11/sites/.
- Bay parity: e2e/r5-audit.mjs --dry, 30 of 30 shots byte-identical to the baseline taken before any edit.
- Cost: scripts/r11-sites-bench.test.ts (BENCH=1): crew update 0.009 ms per frame at 481 residents (budget 0.3 ms at 200); placement plus graph attach about 12 ms per town change (not per frame). Renderer per frame: one distance per site (about 10), matrix writes only when a site changes LOD or the season turns.

## Known gaps
- Sites do not tilt on slopes (`ground: 'any'` seats the prop at the centre height); both worlds use 'flat'.
- Walkers snap from the pacing position to the spot when they leave (at most 0.85 units).
- Site props do not glow at night (no light pools); no sound.
- e2e/r10-frostfjord.mjs last assertion (`?world=frostfjord` alone shows the picker) fails on the unmodified R10 commit too (the game boots); not caused by this work.
- src/town/perch.test.ts exceeds its 60 s limit when run alongside an e2e; passes alone.
