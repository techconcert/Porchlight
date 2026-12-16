# Release 13 performance (all nine worlds, after round 9)

These are the final R13 numbers, measured after round 9.

Method: `WORLD=<id> QUICK=1 PORT=5182 CHROME_PATH=/opt/pw-browsers/chromium node e2e/r7-perf-review.mjs frames` run once per world, one at a time (script passes `?world=<id>&worlds=all`), software GL (SwiftShader), 1400x880. Six views per world: summer, clear weather, hours 12 and 22, each far, mid and street. Budget: draw calls at most 160, triangles at most 1.0M. Frame times are SwiftShader numbers and only show relative cost; they are not device frame rates.

## Per-world maximum draw calls and triangles

| World | Max draw calls | Max triangles | Frame ms range (per view) | Budget |
| --- | --- | --- | --- | --- |
| Porchlight Bay | 147 | 759,436 | 532 to 933 | within |
| Hearthmoor | 158 | 900,962 | 627 to 896 | within |
| Frostfjord | 158 | 713,339 | 620 to 745 | within |
| Lantern Valley | 151 | 768,517 | 524 to 766 | within |
| Palm Oasis | 131 | 770,256 | 390 to 526 | within |
| Cloudrest | 141 | 867,508 | 473 to 672 | within |
| Red Dust Outpost | 141 | 913,786 | 499 to 633 | within |
| Wildwood | 116 | 995,135 | 520 to 790 | within, 0.5% under triangle limit |
| Kelp Hollow | 138 | 966,010 | 469 to 678 | within |

No world is over budget. Both limits hold for all nine worlds. Closest to the limits:
- Wildwood: 995,135 triangles (4,865 under the 1.0M limit).
- Kelp Hollow: 966,010 triangles.
- Hearthmoor and Frostfjord: 158 draw calls each (2 under the 160 limit).

Notes:
- Cloudrest completed all six views in this run. The earlier partial run (missing street view at summer clear 22) is resolved.
- Hearthmoor and Red Dust Outpost were over 1.0M triangles in the previous table. In this run they are at 900,962 and 913,786, so they are back within budget.
- The script passes `worlds=all`, so the dev world flag applies to every world. No edits were made to source for these runs.
- Every run finished with `errors []`.

## First-load JS (vite build, gzip, same method as before)

Chunks loaded on first load: the entry `index` plus the eager modulepreloads `ferry`, `sheet`, `seageo` and `theme` (`seashared` is pulled in only by the lazy sea themes, so it is not counted). Chunk list read from `dist/index.html`, sizes from zlib `gzipSync` default level, KiB (1024 bytes).

| Chunk | gzip kB |
| --- | --- |
| index | 239.0 |
| ferry | 68.1 |
| sheet | 7.4 |
| seageo | 3.5 |
| theme | 0.2 |
| **Total first load** | **318.1** |

Versus the previous table (315.0 kB): index grew by 3.2 kB, the other chunks are unchanged. Lazy world chunks (not counted): bay, hearthmoor, frostfjord, lantern, oasis, reddust, cloud, wildwood, kelp, plus seashared. The vite build warns that the raw index chunk is over 500 kB; the warning is unchanged and not a budget item here.

## R14 candidates
- Wildwood is 4.9k triangles under the limit. Any mid-view growth there will tip it over, so a trim (far-tier props or domes) is the first candidate.
- Kelp Hollow (966k) and Red Dust Outpost (914k) are the next closest on triangles.
- Hearthmoor and Frostfjord are at 158 draw calls, 2 under the cap. Re-check after any new props.
- First-load JS rose to 318.1 kB, driven by index. The eager `ferry` chunk (68 kB) is still the second largest on first load.
