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

## Phase 2 (branch r11-sites-p2)
- #181 done: Frostfjord Pier tool is 'Jetty' (label, hint, ideas, keepsake counts, icon, tests, r10 e2e).
- #182 done: `Tool` gains `'field'`; `ToolsKit.tools.field` is optional and `visibleTools` shows the Field button (key 0) only in a world that defines it (Hearthmoor; `sites.buildable: 'strip-field'`). The player's fields are `World.fields` (a Set of clicked vertices, like `planted`); `placeSites(..., fields)` places them first (each mark takes its first free neighbour in hash order, per-kind gap and `minHomes` waived, `Site.mark` set); `TownData.invalidate()` re-places on the next frame; marks whose site is built over are forgotten. Hover glows only where a field can stand; Demolish removes a player field with one click (auto fields are derived and stay). Island codes: a fifth list (field vertices) is written only when there are fields and read only in a world with `sites.buildable` and when a 1 bit remains (old codes end after the signs: identical text, still load). Generate keeps placing its own fields. Tests: src/town/fields.test.ts.
- #183 mostly done (Frostfjord): new engine rule `near: 'pier'` (site on the end vertex of a pier, trodden path not drawn) and `seaward` (back of a 'water' site faces the water). New kinds: `jetty-line` (two fishers with rods at the pier end, creel, mooring post, spare rod), `bank-line` (stone seat, rod rest, creel; rivers and shore), `faering` (clinker rowing boat drawn up on the shore, hand net spread on stakes, net mending). Tests in src/town/sites.test.ts.
- Not done in #183: boats that row out and back on the fjord with a fisher, and catches carried from the fishers to the drying racks (a crew stays at its spot; this needs a moving act or a boat actor).
- e2e: `node e2e/r11-sites.mjs hearthmoor frostfjord --p2 --port=5183` places two fields as the player would (marks), checks they are sites and that removing a mark removes the site; shows fishing sites. Shots /mnt/project-files/r11/sites/{hearthmoor,frostfjord}-p2-*.png.
- Bay parity: e2e/r5-audit.mjs --dry vs docs/qa/r5-audit/ws-base (r10final has no files): see the commit message.

## Phase 3 (branch r11-sites-p4): Bay jobs (#177)
- Bay opts in: src/theme/bay/sites.ts (share 0.25, minHomes 6). Kinds: pot-line (lobster pots and buoys at the end of a pier, near 'pier'), net-quay (nets drying on poles, shore), smokehouse (painted hut, slate roof, fish rack; by the road because shore land is scarce and competes with the quay), allotment (three raised beds, hoeing), laundry (line with pegged cloth, mornings), kelp (heaps of weed on the beach, early morning). Painted timber, rope, buoys; three LODs; budgets tested in src/town/sites.test.ts.
- Audit (r5-audit --dry vs r10final): 7 of 30 shots differ by 1 to 1,400 pixels each; only site props and workers (e.g. a kelp patch on the coast); no building or palette change. Island code tests pass (Bay codes unchanged).
- Not done: boats rowing out for inshore fishing and a boat slip (the Frostfjord rowing-boat actor is not in this branch state).
- Port 5183 was held by another worktree's server; e2e run with --port=5191. Shots: /mnt/project-files/r11/sites/bay-p3-*.png (`node e2e/r11-sites.mjs bay --p3`).
