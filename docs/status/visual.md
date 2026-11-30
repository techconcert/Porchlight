2026-11-30 08:43:47 start: read spec, code; plan: scene script (A-G) first for a before shot of D, then stage 1 terraces
2026-11-30 08:50:26 stage 1: terraces (terrace.ts, step rule via vertex terrace mask, symmetric rise param), tests green (81); inspecting scenes A-G
2026-11-30 08:51:19 stage 1: scenes look right; running dense perf (est 2-4 min, software GL; waits for 120 walkers)
2026-11-30 08:52:55 stage 1 done: terraces (cobble deck, coping, iron rail, props), symmetric rise param, tests 81 green, dense far 233.7k tris 112 calls 8.9ms (software GL); committing
2026-11-30 08:58:11 stage 1b: terrace limited to the strip against the wall (small annexes of <=2 vertices stay full deck), pitched remainder ends in a gable facing the deck; src/town/roofs.ts (roof plan), 2-ring dirty marking; tests 83 green; shots vis-s1b-*
2026-11-30 09:04:43 stage 2: roof plan (town/roofs.ts: row gables w/ valleys+party chimneys, shoulders, tower cones+finial, gable/ridge/hip, per-vertex rise) rendering OK in scenes R/T/A; next tower bands, tests, perf, then wide hall
2026-11-30 09:08:17 stage 1c: deck plan per building (extent strip 50/wing 35/large 15 seeded by anchor; merge short pitched runs, no pits), memoised roof plan with reset on edits; tests 85 green; shots vis-s1c-{pocket,D,E}
2026-11-30 09:13:09 stage 1d: hard rule highest level never deck, deck cap 60% beyond strip, unreachable decks pitched, rows never end on a deck, irregular lone vertices vary; roof plan tests (89 green); shots vis-s1d-{D,E,pocket}
2026-11-30 09:15:59 stage 2: twist limit 0.65 (timber continuous along curved rows), crown on plateau cells, T reframed; running dense perf (est 3-5 min, software GL)
2026-11-30 09:18:02 stage 2 done: shoulders 1 in 3 (3 in 4 street-facing), stacked-terrace test, tower window-column hook, crown, twist limit 0.65; tests 92 green; dense far 259k tris 112 calls 8.1ms, street 527k 94 calls 9.0ms (software GL); committing
