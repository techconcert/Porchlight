2026-11-30 09:21:47 start: read spec/code; priority bug first (shop kind per cell, units); then stage 3
2026-11-30 09:22:21 bug fix committed: shop kind per cell, units, tests 95 green; starting stage 3
2026-11-30 09:26:19 stage 3: shingle styles (scallop/slate/shake) per district, ridge+edge per style, chimney gable-end/party/hip chance, one dormer per cell marks; typecheck ok; next shots + tests
2026-11-30 09:29:12 stage 3: tests 100 green, scenes shot (vis-s3-*), running dense perf (est 3-5 min, software GL, waits for 120 walkers)
2026-11-30 09:37:35 dense benchmark: shop cells are per cell now, so the dense scene uses all non-road vertices with every other vertex a shop (the old every-other-vertex layout cannot reach 120 walkers); numbers not comparable to earlier stages (denser town)
2026-11-30 09:38:05 stage 3 done: 3 shingle styles per district, ridge/edge per style, gable-end/party/hip chimneys, one dormer per cell with bargeboards; tests 100 green; dense far 237.6k tris 116 calls 8.15ms, street 513k 97 calls 8.2ms (software GL); committing
2026-11-30 09:43:53 stage 4: palette.ts (district-biased walls, slate family roofs, pale civic 25%, two-tone 17%, neighbour rule), config palettes, tests 106 green; shots vis-s4-*; running dense perf (est 1-2 min)
2026-11-30 09:44:52 stage 4 done: district-biased palettes, slate family roofs, pale civic, two-tone, neighbour rule; tests 106 green; dense far 237.6k tris 116 calls 6.4ms, street 513k 97 calls 9.2ms (software GL; street over 300k budget, known); committing
