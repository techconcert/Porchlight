# Release 14 results (2026-12-23)

## Draw calls and triangles

`WORLD=<id> node e2e/budget.mjs`: the generated town from far and mid distance at noon and 22:00. Limits: 160 draw calls and 1,000,000 triangles. The worst of the four views:

| World | Draw calls | Triangles |
|---|---|---|
| Porchlight Bay | 148 | 903,626 |
| Hearthmoor | 153 | 994,367 |
| Frostfjord | 148 | 849,625 |
| Lantern Valley | 147 | 999,380 |
| Palm Oasis | 92 | 957,717 |
| Cloudrest | 142 | 809,203 |
| Red Dust Outpost | 96 | 690,072 |
| Kelp Hollow | 131 | 915,433 |
| Wildwood | 121 | 981,675 |

Kelp Hollow with 30 tube cells and as many vents added by hand: 997,000 triangles.

Frame rate was not measured on a graphics card: the check machine renders in software. The limits stand in for it.

## Scores

Scored by Opus from the raw play and street views, by section 13 of the visual guide (1 to 5; 4 passes, Finish should be 5).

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

Frostfjord misses the Finish mark because of the dotted lines listed below.

## Load

All JavaScript is 666.5 kB gzipped against 531.6 kB in Release 13, and a town takes about 2 s longer to open in the software renderer. The growth is shared engine code (surface shader, one-piece roofs and walls, figures).

## Known leftovers

- Hair-thin dotted lines beside some Frostfjord bargeboards when seen from street distance.
- Vehicles overlap for a moment in about 0.1% of checks (2% in Cloudrest).
- Riders of Kelp Hollow's manta and cargo subs sit a little deep in the hull; a single tube cell on its own looks like a lollipop.
- Closed Red Dust craft show nobody inside.
- Wildwood has no light shafts at golden hour.
