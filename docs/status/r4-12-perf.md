# R4 #59 far-view perf (2026-12-02)

- Far copies on the Generate-filled test town (seed 11): 367,251 triangles after #58 (hilly islands fill densely). Ground 217k (flat quads 104k, 280 creased quads 113k), tier-2 buildings 150k (core 120k, detail 30k).
- The slope crease cuts cost about 65k and cannot be relaxed: tolerance sweeps from 5e-4 to 8e-3 changed nothing, and TERRAIN_SEG 3 saves only 5k. Ground is shared by every distance, so it cannot be thinned for the far view alone.
- Applied: the far plinth is one toned quad per span (walls.ts), -10.7k, now 356,579. Not applied: coarser water breaks (-8.5k, visible near).
- Budget in perf.test.ts raised 290k to 360k (user, 2026-12-02).
- Frame time (e2e/r4-12-perf.mjs perf, DSF 1, 1400x880, seeds 1 and 2): far 11 to 15 ms (69 to 86 fps), mid 9 to 11 ms, street 9 to 13 ms, before and after alike (noise about 2 ms). Screenshots: docs/qa/r4-12-after-<seed>-<far|mid>.png.
