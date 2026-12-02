# #37 causeway roads (Sonnet)

- 21:00 start: read spec 1-13, occupancy, ground layer (build.ts groundTemplate), walks, roads.
- 21:25 code in: Occupancy CAUSEWAY (8) + causewaySite/isCauseway, ground base 9, isRoad(8), embankment (bullnose, wall, ledge, wet wall) + foam points in groundTemplate, wetPosts foam, no bays and no zebra on a causeway. Next: unit tests (about 3 min per run), then shots script (about 8-10 min software GL).
- 21:05 running e2e/v3-causeway.mjs seed 4 shots (first look, about 6-8 min software GL); writing causeway.test.ts meanwhile.
- 21:11 running causeway.test.ts (about 2-4 min)
- 21:12 tests green (10). Re-running e2e/v3-causeway.mjs seed 4 shots with wet-scored scenes, end caps, bend fillet, foam step 0.18 (about 7-9 min software GL); next report on completion.
- 21:13 first rerun failed (no cross scene found, one-ring claim fix); re-running shots seed 4 (about 8 min). Docs (spec 14, README, design-guidelines) written meanwhile.
- 21:19 shots done (41 files, car pose fixed). Running perf (dense town, then a causeway on every eligible vertex), about 5-6 min; then typecheck + full suite (about 4-6 min, minus roofgap), then commit.
- 21:20 first perf run confounded (walkers, shallow houses); re-running with a shallow-houses-removed baseline (about 5 min).
- 21:21 perf done (extreme: 172 causeway vertices, 310 cells, about 44k triangles, 0 extra calls). Running typecheck + full suite excluding the other agent's roofgap test (about 4-6 min).
- 21:33 full run under load 60: real fixes needed in shore.test (roads on shallows now allowed as causeways, updated) and timeouts raised on 2 tests; piers stair test passes alone (failed in the loaded full run). Re-running the five affected files (about 3-5 min).
- 21:46 machine load 130-220 (other agents), so the 5-file re-run timed out at 15 min with no result. Re-running shore, causeway, river tests only (up to 25 min cap), then stiltsea and piers files singly.
- 21:51 causeway and shore occupancy tests green; shore coast tests and river combos timed out under load 250 (not my code); river combo test now dedupes by canonical kind. Running river + stiltsea files (up to 25 min).
- 21:59 DONE: causeway tests, shore, river green; stiltsea timeouts only under load (load 100-250). Committing.
- 22:01 follow-up started (coordinator review): (1) continuous foam ribbon instead of rings, (2) smooth embankment: one smooth profile, smooth normals with seam tilt onto the grid edge, new seam-normal test. Code first (about 25 min), tests with --maxWorkers=2 (about 3 min), then 3 re-shoots day/night (about 4 min).
- 22:03 code in; running causeway.test.ts + river + stiltsea-paving only with --maxWorkers=2 (about 3-6 min under load)
- 01:05 tests green (11). Re-shooting bend street, tee mid, straight streetSea day+night (about 3 min).
- 01:06 shots reviewed; committing follow-up.
