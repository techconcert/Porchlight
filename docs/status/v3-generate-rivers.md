# Generate: more water (rivers at least 10%)

- 2026-12-02 Done. Generate now lays 2 to 4 winding rivers (step 1 of `generateTown`, src/town/generate.ts), replacing the old "half the time a river or a lake blob".
- Rule: rivers are laid until they cover `RIVER_MIN` (10.5%) of the land vertices and no river runs past `RIVER_MAX` (12%). Each river starts at a river mouth on the coast (`Occupancy.mouthSea`), spread around the island by angle, and follows a noisy cheapest path through free inland vertices to a spring near the middle; rivers keep a one-cell gap from each other and from player rivers, and are at least 8 cells long. Player builds are never touched (only free vertices are used) and the coast is unchanged.
- Coverage: rivers count as used land in `coverage()`, so the 0.85 to 0.90 band is unchanged and includes the rivers (about 11% rivers, 74 to 79% buildings, roads, trees and gardens). Simplest consistent rule, no change to the top-up.
- Roads cross rivers on generated bridges (existing cost 9 per water cell); a river mouth cell takes no road (the deck would face open sea). Roads stay one network (existing test, 6 seeds).
- Measured: 10 island seeds 0.110 to 0.111 in tests; browser shots 0.119 (seeds 1 and 3), 2 and 3 bridges. Coverage 0.85 to 0.87.
- Tests (src/town/generate.test.ts): river share 0.10 to RIVER_MAX over 10 seeds, every river stretch at least 8 cells and reaching the coast, player build (road, house, river) kept. Shots: docs/qa/v3-generate-rivers-1.png, -3.png (e2e/v3-generate-rivers.mjs).
- Imperfect: coverage now sits close to the 0.85 floor (rivers fill part of the band, so the top-up stops once it is reached). River widths and mouth look belong to the other agent's mouth work.
- Side effect: rivers take meadow, so tree clusters drop (237 trees over 20 seeds in the props test, was above 300); thresholds in src/town/props.test.ts lowered (8 to 3 per seed, 300 to 200 total).
