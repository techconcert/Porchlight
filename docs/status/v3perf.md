# v3perf (#46): bring the larger island back under budget

Script: `node e2e/v3-perf.mjs [shots] [tag]` (generated seed 1 and 2 towns: resetMap(s), generate(s + 10); far/mid/street; calls, triangles, frame ms, per-system breakdown of main and shadow pass by hooking renderBufferDirect). About 1 to 3 minutes in software GL.

- 2026-12-02 start. Running the baseline measurement (about 1 to 3 min), next entry when it is in.
- 2026-12-02 baseline in (run: 20 s to 3 min). Generated towns (resetMap(s), generate(s + 10), noon, DSF 1, software GL via Chrome SwiftShader). Counts include the sun shadow pass (renderer.info over the whole render); "main" is the camera pass alone.

## Baseline (before any change)

| seed / view | calls | triangles | main-pass calls / tris | frame ms |
|---|---|---|---|---|
| 1 far | 222 | 599,896 | 126 / 367,166 | 12.1 |
| 1 mid | 148 | 587,366 | 101 / 453,654 | 10.4 |
| 1 street | 157 | 617,093 | 102 / 460,893 | 10.6 |
| 2 far | 206 | 597,948 | 118 / 361,970 | 13.5 |
| 2 mid | 137 | 611,965 | 91 / 456,175 | 9.4 |
| 2 street | 153 | 683,231 | 97 / 483,899 | 12.8 |

(Frame ms is noisy: software GL, 20 frames; use as "no worse", not as a precise number.)

Breakdown, seed 1 far (calls / triangles): far-copy chunk meshes (ground + tier 2 buildings, 119 chunks, 94 drawn) main 94 / 236k, same meshes again in the shadow pass 93 / 223k; props (gardens 75 at about 750 triangles each = 57k, trees 114 of 102 triangles, 85 lamps) about 12 calls / 100k; seabed 1 / 14k; opensea about 6 / 30k; sealife and misc small.
Seed 1 street: near meshes (tier 0 and 1 merged) 2 / 163k main; chunks 54 / 152k main and 45 / 138k shadow; props about 13 / 90k.
Tier 2 geometry on seed 1: 1395 quads, 899 built columns, 2850 cells, tier 2 buildings 177k triangles (about 62 per cell), ground 46k; roofs are a small part (LOD_CELLS 3 to 1 saves only 13k), plinths, openings, timber, posts are the rest.

Findings that drive the plan: (1) the shadow pass redraws every far-copy chunk (40 percent of calls and triangles at far); (2) the chunks are 7 units wide, so there are about 94 draws per pass; (3) gardens use a 750 triangle copy at any distance beyond 10 units.
- 2026-12-02 step 1: garden far copy (ring 30 units, about 120 triangles). Next: chunk size, then re-measure (each run 1 to 3 min).
- 2026-12-02 steps 1 to 3 done (run times 20 s to 3 min each), committed f6f83ef (chunks 7 to 10 units, garden far copy at 30 units, far-copy window walls 3 quads instead of 9) and the final commit (far copy leaves out small parts beyond 50 units; perf smoke test).

## What changed

1. `CHUNK_SIZE` 7 to 10: 119 to 63 chunks, so far draws fall from 94 to 51 per pass (main and shadow). Costs about 2 to 4 percent more triangles at street (coarser culling).
2. Garden far copy (`PROP_RINGS.gardenFar` 30 units): about 750 triangles to about 200 each (rail instead of posts, fewer flowers, seat only, 5-sided barrel, 2 x 4 vegetable blobs).
3. Far building copy (`modules/walls.ts`, `ovl`): a window wall is one wall quad with the frame and the glass laid 0.6 and 1.2 cm over it (3 quads, was 9); plinth stone bands 0.35 m instead of 0.2 m; door arch 2 segments instead of 4. Tier 2 buildings 177k to 130k triangles on seed 1.
4. Far copy "small parts" cut (`DETAIL_SLOTS`, `TIERS.detail` = 50): triangles of timber, rails, shutters, trim, iron, steps, lanterns, blooms, foliage are stored after the rest in each chunk's buffer; a chunk farther than 50 units from the camera draws only the first part (`setDrawRange`). Also shortens its shadow pass. No new geometry, no new draw call.
5. `e2e/v3-perf.mjs` (this measurement), `src/render/perf.test.ts` (no-GPU triangle and chunk bound of a generated town).

## After (seed 1 is the target town; software GL, frame ms noisy)

| seed / view | calls (base) | triangles (base) | main pass tris |
|---|---|---|---|
| 1 far | 135 (222) | 415,926 (599,896) | 254,546 (367,166) |
| 1 mid | 111 (148) | 530,736 (587,366) | 418,102 (453,654) |
| 1 street | 118 (157) | 563,361 (617,093) | 425,109 (460,893) |
| 2 far | 126 (206) | 451,478 (597,948) | 270,026 (361,970) |
| 2 mid | 107 (137) | 583,520 (611,965) | 432,387 (456,175) |
| 2 street | 119 (153) | 652,338 (683,231) | 460,173 (483,899) |

Targets (seed 1): far 150 calls / 400k: calls met, triangles 416k (4 percent over). Street 150 / 350k: calls met, triangles 563k (not met).

## Why the rest is not reachable cleanly

- Street: 163k is the two near meshes (tier 0 cap 36 cells at about 3.2k, tier 1 cap 300 cells), which are the hero detail; far copies add 137k main + 120k shadow; props, sea, open sea, figures about 100k. Reaching 350k needs lower caps or rings (visible at street and mid) or a separate non-casting ground mesh and shadow proxies (a new system).
- Far: the remaining 416k is 165k + 152k far-copy chunks (main + shadow; ground and sidewalks are 46k of each, SIDEWALK is 28k of the ground triangles and cannot go lower at street), 14k seabed, 28k open sea, 15k gardens, 17k trees (main + shadow), 8k lamps. Lowering `TIERS.detail` to 40 gave only another 5k (nearest chunks dominate).
- The window-wall change removes the window recess in the far copy (beyond 28 units): background windows are a little flatter (compare docs/qa/v3-perf-before-1-street.png and after).
