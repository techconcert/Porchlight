# QA baselines

What later releases still compare against. The latest results are in [r17-results.md](r17-results.md) and, for phones and frame time, [r16-results.md](r16-results.md); the full Release 5, 7 and 14 reports and their scripts are in git (`git show fa496fa:docs/qa/<name>.md`).

## Scores (Release 14, 2026-12-23)

Scored by Opus from the raw play and street views, by section 13 of the [visual guide](../visual-guide.md) (1 to 5; 4 passes, Finish should be 5). Take the views with `e2e/views.mjs`.

| World | Form | Material | Light | Colour | Life | Finish |
|---|---|---|---|---|---|---|
| Porchlight Bay | 5 | 5 | 4 | 4 | 4 | 5 |
| Hearthmoor | 5 | 5 | 4 | 4 | 4 | 5 |
| Frostfjord | 5 | 4 | 4 | 5 | 4 | 4 |
| Lantern Valley | 5 | 5 | 4 | 4 | 4 | 5 |
| Palm Oasis | 4 | 4 | 4 | 4 | 4 | 5 |
| Cloudrest | 5 | 5 | 5 | 5 | 4 | 5 |
| Red Dust Outpost | 5 | 5 | 5 | 4 | 4 | 5 |
| Kelp Hollow | 5 | 5 | 4 | 5 | 5 | 5 |
| Wildwood | 5 | 4 | 4 | 4 | 4 | 5 |

Known leftovers from that review:
- Hair-thin dotted lines beside some Frostfjord bargeboards at street distance (why it misses Finish).
- Vehicles overlap for a moment in about 0.1% of checks (2% in Cloudrest).
- Riders of Kelp Hollow's manta and cargo subs sit a little deep in the hull; a single tube cell on its own looks like a lollipop.
- Closed Red Dust craft show nobody inside.
- Wildwood has no light shafts at golden hour.

## Performance

- Limits: 160 draw calls and 1,000,000 triangles (`e2e/budget.mjs`); the latest table of all nine worlds with story props is in the Release 16 results.
- Update time on the processor (Release 7, Porchlight Bay, headless Chrome, `resetMap(5)`, `generate(77)`, 1400x880): 1.2 to 1.5 ms a frame, 85 to 137 KB allocated a frame. Release 16 measured 1.10 ms on a MacBook Neo.
- Leaks (Release 7): 43 cycles of reset, generate, weather, festival, code round trip and memory book: none; geometries and textures level off. `e2e/soak.mjs` is the current check.
- The largest update cost at sea and the older per-frame garbage (walkers, distant boats, wildlife; together about 50 KB a frame) were left as they were.

## Visual audit harness notes

Compare two runs only with the animation time frozen. Judge the play view first (visual guide section 13).
