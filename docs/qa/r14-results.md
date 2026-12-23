# Release 14 results (2026-12-23)

## Draw calls and triangles

`WORLD=<id> node e2e/budget.mjs`: the generated town from far and mid distance at noon and 22:00. Limits: 160 draw calls and 1,000,000 triangles. The worst of the four views:

| World | Draw calls | Triangles |
|---|---|---|
| Porchlight Bay | 148 | 900,618 |
| Hearthmoor | 153 | 994,367 |
| Frostfjord | 148 | 846,626 |
| Lantern Valley | 146 | 998,074 |
| Palm Oasis | 92 | 955,887 |
| Cloudrest | 142 | 786,217 |
| Red Dust Outpost | 96 | 690,072 |
| Kelp Hollow | 131 | 913,573 |
| Wildwood | 121 | 981,675 |

Kelp Hollow with 30 tube cells and as many vents added by hand: 997,000 triangles.

Frame rate was not measured on a graphics card: the check machine renders in software. The limits stand in for it.

## Load

All JavaScript is 666.5 kB gzipped against 531.6 kB in Release 13, and a town takes about 2 s longer to open in the software renderer. The growth is shared engine code (surface shader, one-piece roofs and walls, figures).

## Known leftovers

- Hair-thin dotted lines beside some Frostfjord bargeboards when seen from street distance.
- Vehicles overlap for a moment in about 0.1% of checks (2% in Cloudrest).
- Riders of Kelp Hollow's manta and cargo subs sit a little deep in the hull; a single tube cell on its own looks like a lollipop.
- Closed Red Dust craft show nobody inside.
