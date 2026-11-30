# Rollout S0: measurement spike (2026-11-30)

Scripts: `node e2e/rollout-s0.mjs [grid|build|batch|oldkit|shadow|tier]` (spike code `e2e/s0-spike.ts`, shared fixtures `e2e/fixtures.mjs`). Raw output: `docs/status/rollout-s0-raw.json`. Runs take about 2 minutes.

**Measurement environment, read first.** Headless Chrome 158 on this Mac. The GL is NOT software: `UNMASKED_RENDERER` is `ANGLE (Apple, ANGLE Metal Renderer: Apple A18 Pro)`. (Earlier status logs call the headless runs "software GL"; that was a wrong label, these are real-GPU numbers.) It is one tile-based Apple GPU: it says nothing about Intel or AMD integrated GPUs, and every GPU number below is marked "this GPU". CPU numbers (`performance.now`) are real for this machine (Apple silicon, faster than a typical mid-range laptop; scale up by 1.5 to 2.5 for budgeting). Frame times use a synchronous `readPixels` after each render at 1400x880 with deviceScaleFactor 2 (2800x1760 pixels). Scale bible v2 (QUAD 7.6 P = 1.9 world units) is in config for all numbers.

## 1. Grid edge lengths (real grid, seed 1, 632 quads, 1306 unique edges)

| | min | p5 | median | p95 | max |
|---|---|---|---|---|---|
| edge, world units | 0.975 | 1.285 | 1.915 | 2.553 | 3.170 |
| edge / QUAD (1.9) | 0.51 | 0.68 | 1.01 | 1.34 | 1.67 |
| interior edges only (not on the island rim) | 1.04 | 1.288 | 1.879 | 2.554 | 2.963 |
| quad aspect (longest / shortest edge) | 1.01 | 1.06 | 1.28 | 1.77 | 2.22 |
| quad twist (bilinear twist / mean edge; the town drops wall details above 0.65) | 0.01 | 0.04 | 0.24 | 0.65 | 0.81 |

Consequences for S3: wall edges span a factor 3.3 (0.98 to 3.17). With the plan's rule `floor((L - 0.5) / 0.7)` windows an edge shorter than 1.2 gets zero windows (about 2 to 3 percent of edges, min 0.975 gives 0), so the rule needs `max(1, ...)` and a centred single window; the longest edge gets 3. Wall rows every 0.5 or less means 2 to 7 rows per edge. Five percent of quads are at or over the twist limit (0.65), so S3 must keep the "drop attached details on twisted quads" rule. GO for the edge-frame wall plan; the ranges are narrow enough that no new extreme-case geometry is needed beyond the one-window floor.

## 2. Build time per building by tier (hero kit, CPU, Apple silicon)

Hero houses (2 to 6 floor cells), builder arrays only, then `BufferGeometry` creation, then the floor cost of "stamping" (copy with rotate, translate and colour multiply into a merged buffer, i.e. what S6 would do if parts were precomputed templates).

| House | Tier | Triangles | Build ms (mean, median) | Geometry ms | Stamp floor ms |
|---|---|---|---|---|---|
| cottage | T0 | 17,896 | 6.75, 5.8 (p95 12.8) | 1.05 | 0.106 |
| cottage | T1 | 2,341 | 0.58 | 0.24 | 0.014 |
| cottage | T2 | 436 | 0.14 | 0.08 | 0.002 |
| townhouse | T0 | 21,759 | 6.59 | 0.93 | 0.132 |
| townhouse | T1 | 2,229 | 0.58 | 0.14 | 0.015 |
| townhouse | T2 | 456 | 0.14 | 0.07 | 0.003 |
| hall | T0 | 12,800 | 3.36 | 0.52 | 0.071 |
| hall | T1 | 2,675 | 0.59 | 0.16 | 0.013 |
| hall | T2 | 534 | 0.16 | 0.08 | 0.003 |

The current (old) kit for comparison, same machine: `rebuildAll` of the dense town (632 cells) 213 ms (0.34 ms per cell); one edit with synchronous chunk rebuilds 38 ms mean (max 54) in the dense town, 15 ms (max 24) in the village, 8.5 ms on free ground.

Reading: building a T0 house with the prototype's procedural code costs 3.4 to 6.8 ms mean (up to 13 ms), which is 1.7 ms per floor cell against 0.34 ms per cell for the whole old kit. Four houses re-built on one edit would be about 27 ms of stall on this fast CPU, 40 to 70 ms on a mid-range laptop. Stamped parts cost 0.07 to 0.13 ms per T0 house, 50 to 60 times cheaper, because the arithmetic is the same but nothing is triangulated.
- **Stamped detail (plan 5.5): GO.** It is the only way T0 edits stay under a frame.
- **Edit latency plan (T2 now, T1 for pop-in, T0 from an idle queue of at most one building per frame): GO.** T1 (0.6 ms) and T2 (0.14 ms) are cheap enough to build on the click. Without stamping, T0 in the idle queue is 6 to 13 ms per frame on this CPU: acceptable on a desktop, too slow for phones, so S6 must stamp.

## 3. BatchedMesh versus InstancedMesh (this GPU)

Crowd: 310 instances (120 walkers, 40 cars, 150 trees), 24 geometries (8 kinds x 3 tiers), 160 moving, one shadow-casting sun, ~75.6k triangles per pass. Three runs, stable to 0.1 ms.

| Variant | Draw calls (both passes) | Render ms (this GPU) | JS update ms/frame |
|---|---|---|---|
| InstancedMesh x 24 | 49 | 6.65 | 0.015 |
| InstancedMesh x 16 (T1 and T2 only, the plan's fallback) | 33 | 6.26 | 0.012 |
| BatchedMesh x 1, `WEBGL_multi_draw` available (it is, in this Chrome) | 3 | 8.4 | 0.014 |
| BatchedMesh x 1, extension forced off (three falls back to one `drawElements` per instance, 570 GL calls) | 570 | 7.05 | 0.015 |

BatchedMesh saves 46 calls but costs 1.7 ms more (+26 percent) on this GPU, and the multi-draw path is slower than the per-instance fallback here (ANGLE/Metal emulates multi-draw). It also renders fewer triangles (138k versus 151k, per-instance culling).
- **BatchedMesh: NO-GO as the default for S5.** The call budget is the only thing it buys and S5 can meet it with fewer, shared geometries (one person geometry with per-instance colour as today, 2 cars, 3 trees, 3 tiers = about 18 meshes, 36 calls with shadows). Re-measure once at the end of S5 on the real town; adopt it only if the call count is over 150. Not measured: other browsers (Safari, Firefox) and discrete or Intel GPUs, where multi-draw may win.
- **InstancedMesh per kind and tier: GO.**

## 4. Tier texture (fetch plus discard in the town fragment shader)

Town material with one extra nearest `R8` texture fetch at `bid` and `if (tier > 0.5) discard`, dense town (225k triangles at the far camera, 438k at the street camera), `flagged` = share of buildings discarded.

| Camera | flagged | base ms | with fetch + discard ms | delta |
|---|---|---|---|---|
| far | 0 | 8.68 | 8.45 | -0.2 |
| far | 15% | 8.43 | 8.37 | -0.1 |
| far | 50% | 9.50 | 9.19 | -0.3 |
| street | 0 | 9.50 | 9.65 | +0.15 |
| street | 15% | 9.20 | 9.62 | +0.4 |
| street | 50% | 9.27 | 9.64 | +0.4 |

Within noise at the far camera, +0.15 to +0.4 ms (up to 4 percent) at the street camera, on this GPU. The shader already does the same fetch for window glow, so the added cost is the discard.
- **Tier texture: GO**, with the caveat that an immediate-mode integrated GPU (Intel, AMD) loses early-z on a material that can discard; re-measure there at S6 (not measured). The fallback that needs no discard is to toggle chunk-level geometry (the plan's 4-unit chunks near the camera).

## 5. Shadow frustum that follows the camera (STYLE_V2 implementation, this GPU)

Window = full-island fixed frustum (old) versus a window centred on the camera target with light-space texel snapping. Texel size at 2048 px. Triangles and calls count both passes.

| Camera | Window (units) | Texel cm | Frame ms | Calls | Triangles |
|---|---|---|---|---|---|
| far | 73 (whole island, old) | 3.6 | 10.1 | 128 | 225k |
| far | 40 | 1.95 | 8.6 | 127 | 225k |
| far | 24 | 1.17 | 8.2 | 103 | 194k |
| far | 16 | 0.78 | 7.9 | 87 | 156k |
| far | auto (67.5) | 3.3 | 8.3 | 128 | 225k |
| street | 73 (old) | 3.6 | 9.8 | 108 | 453k |
| street | 40 | 1.95 | 9.2 | 107 | 453k |
| street | 24 | 1.17 | 8.5 | 83 | 387k |
| street | 16 | 0.78 | 8.1 | 67 | 270k |
| street | auto (33.9) | 1.65 | 9.2 | 94 | 438k |

The old frustum gives 3.6 cm texels (a 0.1 m shingle is under 3 texels: mush). A 24-unit window costs nothing extra and is 1 cm; frame time drops 1.0 to 1.7 ms and calls 20 to 40 percent at street zoom because chunks outside the window skip the shadow pass. Auto sizing (0.9 x camera distance, clamped 9 to island size) gives 1.65 cm at the street camera used here; closer cameras get the minimum window of 18 units (0.9 cm).
- **Camera-following shadow: GO**, implemented in `src/render/scene.ts` (`fitShadow`, STYLE_V2 only). Cost: none measurable; it is cheaper than the old frustum.

## Go / no-go summary

| Item | Verdict | Note |
|---|---|---|
| Grid edge range for the edge-frame wall plan | GO | add a one-window floor for edges under 1.2 |
| Stamped detail (precomputed part templates) | GO | procedural T0 is 6.8 ms per house, stamp floor 0.1 ms |
| T0 idle queue plus T1 pop-in plus immediate T2 | GO | needs stamping at S6 to hold on slower CPUs |
| BatchedMesh | NO-GO as default | 1.7 ms slower on this GPU; use InstancedMesh per kind and tier |
| Tier texture with discard | GO (conditional) | +0.15 to +0.4 ms on this GPU; re-measure on an Intel/AMD GPU at S6 |
| Camera-following shadow | GO | shipped in S1 |

Not measured here (needs other hardware): any Intel or AMD integrated GPU, Safari and Firefox, a phone.
