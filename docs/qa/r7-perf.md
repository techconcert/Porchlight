# Release 7 performance and memory review

Compared: tag `release-6`, Release 7 before this review (8956873, "before") and after its fixes ("after"). Script: `node e2e/r7-perf-review.mjs <frames|cpu|gen|parts|leak|load|shots> <checkout> [out dir]` (port 5340; the older checkouts were `git archive` exports). Town: `resetMap(5)`, `generate(77)`, 1400x880, device scale 1, headless Chrome.

## How it was measured, and the noise

| Measure | Method | Noise |
|---|---|---|
| Frame time | 20 renders with a 1 px readback, median of 3 | Headless, not the player's GPU. About ±1 ms when the machine is idle; single readings up to 2x when it is busy. Weak evidence. |
| Update CPU and allocations | `renderer.render` stubbed, 12 s of live frames, CDP CPU and allocation sampling | About ±0.2 ms and ±10 KB/frame between runs |
| Draws, triangles, geometries, textures, programs | `renderer.info` | Exact (triangles move a little with walkers) |
| Heap | CDP after a forced GC | About ±1 MB |
| Load | production build on `vite preview`, time to first frame, median of 7 | Varied 1.0 to 2.7 s with machine load; only interleaved pairs compare |
| Reset / Generate | median of 8 in a warm page | About ±10% |

## Before and after

| | release-6 | R7 before | R7 after |
|---|---|---|---|
| Update ms/frame, 8h / 12h | 1.49 / 1.65 | 1.59 / 1.62 | 1.25 / 1.50 |
| Update ms/frame, 18.5h / 22h | 1.26 / 1.24 | 1.34 / 1.19 | 1.32 / 1.23 |
| Update ms/frame, rain 12h / winter rain 22h | n/a | 1.25 / 1.34 | 1.24 / 1.21 |
| Allocated KB/frame, 8h / 12h | 124 / 97 | 151 / 127 | 137 / 108 |
| Allocated KB/frame, 18.5h / 22h | 89 / 74 | 115 / 99 | 100 / 91 |
| Allocated KB/frame, rain 12h / winter rain 22h with the heron | n/a | 108 / 159 | 92 / 85 |
| Frame ms noon, far / mid / street | 8.9 / 7.0 / 6.4 | 10.9 / 9.3 / n/a | 8.9 / 8.1 / 6.4 |
| Frame ms night, far / mid / street | 8.2 / 7.3 / 6.1 | 9.6 / 8.1 / n/a | 9.6 / 8.2 / 6.5 |
| Draw calls noon, far / mid / street | 134 / 126 / 117 | 138 / 134 / n/a | 139 / 134 / 127 |
| Triangles noon, far / mid | 743k / 803k | 748k / 814k | 748k / 814k |
| Geometries / textures / programs (noon far) | 166 / 10 / 27 | 176 / 10 / 37 | 176 / 10 / 37 |
| JS heap / array buffers MB (noon far) | 22 / 136 | 24 / 139 | 24 / 139 |
| Reset map / Generate ms | 464 / 194 | 471 / 220 | not re-measured idle (busy machine: 547 / 224 against before 537 / 249) |
| Load to first frame ms | 978; 1281 | 1098 | 1328 (paired with 1281) |
| Bundle kB (gzip) | 986.7 (291.3) | 1072.6 (321.9) | 1072.8 (322.0) |

(The street camera was changed during the review to stand over a road, so "before" has no comparable street figure.) Rain and winter, measured before the fixes on an idle machine: noon rain far / mid 9.1 / 8.3 ms with 143 / 139 calls; winter noon 9.3 / 8.1 ms with 140 / 135 calls. No view in any weather or season stands out from summer.

Release 7 costs over release-6: 5 to 10 draw calls, about 1% more triangles, 10 more shader programs, 2 MB heap, 86 kB bundle (31 kB gzip), roughly 50 to 120 ms of load, and about 25 ms of Generate. Update time per frame is unchanged.

## Leaks: none found

43 cycles of Reset map + Generate + night + rain, fog and winter + forced market and festival + island code round trip + memory book open and close. Same state measured each time (release-6 runs the parts of the cycle it has).

| | heap MB | buffers MB | geometries | textures | programs | DOM nodes | listeners |
|---|---|---|---|---|---|---|---|
| R7 after 3 cycles | 24.2 | 181 | 203 | 12 | 41 | 258 | 103 |
| after 23 | 26.3 | 181 | 226 | 14 | 43 | 261 | 103 |
| after 43 | 26.9 | 181 | 226 | 15 | 43 | 261 | 103 |
| release-6 after 3 / 23 / 43 | 22.9 / 24.0 / 24.4 | 179 | 179 / 198 / 198 | 10 / 12 / 12 | 28 / 29 / 29 | 187 / 189 / 189 | 81 |

Geometries and textures level off (things uploaded the first time they are seen, such as bubble icons). A heap snapshot diff over cycles 23 to 43 shows the growth is compiled code and the browser's own performance entries, not game objects.

## Parts checked

- Light pools: one repaint is 2.6 ms (1168 sources) and happens at most about once per 10 s with a still town. Fine.
- Ferry route search: 1.6 ms (8 piers) to 6 ms (30 piers), only when the town changes. Fine.
- Memory book: 12 pages are 348 KB of localStorage (29 KB each), one write of 0.3 ms per in-game week. Fine.
- DOM writes: only on change, except the idea card (position, once a second). No per-frame texture uploads added.
- Weather, season, bubbles, follow, events, audio sensing (4 Hz): nothing measurable.
- Hidden tab: the animation loop stops. Sound off suspends the audio context. No timers or intervals run on their own.
- Textures: nothing oversized added (pool map 512x512, bubble icons 96 px).

## Fixed

| What | Payoff |
|---|---|
| The crowd was copied into a new array twice a frame, plus a vector clone per hat, umbrella and lantern (`figures.ts`, `main.ts`) | about 15 to 20 KB/frame less garbage |
| The heron re-tested every beach spot each frame of a visit (`finds.ts`) | 0.044 to 0 ms and about 70 KB/frame during the 40 s visit |
| Square finding rebuilt each vertex's neighbours on every edit, twice (`plaza.ts`) | 0.42 to 0.05 ms (town), 0.94 to 0.09 ms (empty island) per call |
| Photo mode kept its full screen multisampled picture after closing (R6, `photopass.ts`, `photo.ts`) | two textures freed: about 60 MB of GPU memory at 1400x880, about four times that on a 2x screen (worked out from the sizes, not measured) |

No look or behaviour change: 7 screenshots at fixed seed and time, with frames stepped by hand (noon and night, far and street, winter snow, a festival crowd), are pixel identical before and after.

## Not done

- Sound keeps playing (and processing) in a background tab. Suspending it would be a behaviour change: a product call (since R6).
- Bundle over the 500 kB warning (1073 kB): mostly three.js. Splitting it out helps caching, not first load; the R7 panels are too small to be worth lazy loading.
- Older per-frame garbage, same in release-6: walkers update (~21 KB), distant boats (~22 KB, and their vertex rewrite is the largest update cost at about 0.5 ms), wildlife (~15 KB).
- Load and the 10 extra shader programs (pool, season and wet patches): would need merging shader variants.
- The light pool repaint allocates a 1 MB scratch buffer; too rare to matter.
- Not tested on a real phone or low-end GPU.
