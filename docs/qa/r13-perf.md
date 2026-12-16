# Release 13 performance (all nine worlds)

Method: `WORLD=<id> QUICK=1 node e2e/r7-perf-review.mjs frames` (script passes `?world=<id>&worlds=all`), software GL (SwiftShader), 1400x880. Six views per world: summer, clear weather, hours 12 and 22, each far, mid and street. Budget: draw calls at most 160, triangles at most 1.0M. Frame times are SwiftShader numbers and only show relative cost; they are not device frame rates.

## Per-world maximum draw calls and triangles

| World | Max draw calls | Max triangles | Frame ms range (per view) | Note |
| --- | --- | --- | --- | --- |
| Porchlight Bay | 147 | 758,950 | 498 to 912 | unchanged from R12 (R12: 149 / 747k) |
| Hearthmoor | 158 | **1,012,390** | 569 to 893 | over triangle budget by 12k (R12: 158 / 995k) |
| Frostfjord | 158 | 703,198 | 663 to 838 | |
| Lantern Valley | 149 | 727,733 | 564 to 868 | |
| Palm Oasis | 131 | 770,256 | 471 to 691 | |
| Cloudrest | 140 | 866,916 | 548 to 678 | partial: 5 of 6 views (see below) |
| Red Dust Outpost | 141 | **1,010,046** | 512 to 655 | over triangle budget by 10k (R12: 141 / 999k) |
| Wildwood | 119 | 940,999 | 532 to 856 | |
| Kelp Hollow | 136 | 898,938 | 529 to 631 | |

Over budget: Hearthmoor (1,012,390 triangles, far and mid views at summer clear 22) and Red Dust Outpost (1,010,046 triangles, far view at summer clear 22). Both are within about 1% of the limit. No world is over the 160 draw-call budget.

Notes:
- Cloudrest: the run hit the 590 s timeout after the summer clear 22 mid view. The street view at summer clear 22 is missing. It was retried once after a first run produced no output.
- Wildwood and Kelp Hollow ran with the dev world flag (`worlds=all`) as the script already passes it. No edits were made.
- Red Dust Outpost's far-view triangle count rose slightly over R12 (999k to 1,010k). The R14 candidate from R12 (cheaper far-tier habitat domes) still applies.

## First-load JS (vite build, gzip, same method as R12)

Chunks loaded on first load: the entry `index` plus the eager modulepreloads `ferry`, `sheet`, `seageo` and `theme` (`seashared` is pulled in only by the lazy sea themes, so it is not counted).

| Chunk | gzip kB |
| --- | --- |
| index | 235.8 |
| ferry | 68.1 |
| sheet | 7.4 |
| seageo | 3.5 |
| theme | 0.2 |
| **Total first load** | **315.0** |

Measured with zlib default gzip level, sizes in KiB (1024 bytes). R12 recorded 315.9 kB. The total is flat (about -1 kB), but the split moved: index is 1.3 kB larger and ferry is 2 kB smaller than in R12's breakdown. R12 may have used a different gzip tool, so the split is only approximate. Lazy world chunks (not counted): bay, hearthmoor, frostfjord, lantern, oasis, reddust, cloud, wildwood, kelp, plus seashared 0.4.

## R14 candidates
- Hearthmoor and Red Dust Outpost sit just over 1.0M far-view triangles. A small trim (far-tier props or domes) would bring both back under budget.
- Cloudrest needs a full run (the street view at summer clear 22 is missing) before its budget is confirmed.
- First-load JS is unchanged. The eager `ferry` chunk (68 kB) is still the second largest on first load.
