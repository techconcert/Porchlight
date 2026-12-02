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
