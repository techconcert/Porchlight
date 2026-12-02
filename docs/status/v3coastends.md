# v3 #38 coastline end pieces (status log)

- 01:15 read spec, occupancy, ground.ts waterLayer, build.ts road layer, sea.ts shore plane. Rivers are blocked on coastal vertices (Occupancy.coastal_), roads end with the normal rounded stop. Next: a scratch e2e (scenes: house at the coast, road end, river end) to see current behaviour before changing code (about 5 min, software GL).
- 01:55 river mouth plumbing in (Occupancy.mouthSea/riverNear, waterLayer open sea, Town.onMouth, sea.ts channel in shore+sea shaders). Next: shoot river scene (about 3 min), judge look.
- 03:10 river mouth looks right in plan and low views (banks taper to sand rims, sdf channel, smooth union). Fixing small artefacts then road ends. Road end plan: dead-end land road at the coast gets a turning head (roundel) or, facing a sea vertex that could carry a causeway, a short stone quay head (the template treats the sea vertex as a causeway end: existing embankment/foam/rounded end) by vertex hash.
- 03:35 road ends coded (Town.refreshEnds: turning head roundel or virtual quay head via causeway template), e2e/v3-coastends.mjs scenes. Looking at road + road2 explore shots (about 3 min).
- 03:55 mouth.ts (pure channel + sd), quay/head templates done. Running affected tests (occupancy, river, coast, causeway, piers, modules; about 2 min, --maxWorkers=2).
- 04:10 tests written (src/town/coastends.test.ts), running them (about 2 to 4 min, --maxWorkers=2).
- 04:30 coastends tests green (7). Running the wider related set (grid, town, generate, piers, stilts, causeway, render, modules; about 3 to 5 min, --maxWorkers=2), then shots.
- 04:45 all related tests green except one updated (shore.test river rule). Shooting all scenes seed 4 (day + night, 5 views; about 8 to 10 min software GL). Next report at 05:00.
- 05:00 first shots reviewed: river mouth good at street, sea side, mid; fixed a colour seam at the chord (fresh mix used the clipped distance); road-end street cameras moved inland. Re-shooting all (about 9 min). Next report 05:15.
- 05:40 docs written (spec section 15, design guidelines). Re-shooting river (3 min), then perf run (about 2 min) and the final typecheck/tests/commit.
- 05:50 running perf (e2e/v3-coast.mjs perf, about 2 min, software GL).
- 06:00 typecheck green, 22 files / 143 tests green, perf far 5.1 ms 24 calls 147k tris, street 4.9 ms 38 calls 219k (dense town, no life). Committing.
- 07:00 review fixes: town meadow/sand tops now multiply by the scene ground tint (shared Color, GROUND_LIT marker), per-vertex meadow colour; mouth channel start uses the river shader (riverFx at MOUTH_D) for a continuous colour. Test run (about 1 min) then shots: river street/mid/far day, dusk, night + inland river night (about 12 min).
- 07:30 mouth channel now starts on the V of the tile end (two half-planes), test green; re-shooting river (about 8 min).
- 07:50 overlap 0.3, sand rim widens to the full strip at the chord; reshoot river (8 min)
- 08:20 mouth V-shaped start, overlap 0.3, rim to full strip plus overlap past the edge midpoint, taper 0.3, river colour continuous. Final river shots (about 8 min), then tests and commit.
- 08:45 tests green (17 files, 101), typecheck green. Committing follow-up.
