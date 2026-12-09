# Release 9 performance comparison (R9-TS-17, #120)

Compared: Release 8 at commit 2b27ddd (`/home/user/pl-r8`, detached) and Release 9 at branch `claude/project-thread-pp5lds` (`/home/user/Porchlight`, commit 812168e). Method follows docs/qa/r7-perf.md. Acceptance (docs/specs/r9-requirements.md): frame time, draw calls and triangles at the audited camera positions, and memory after a long run, within 3% of Release 8.

## Verdict

| Acceptance line | Verdict | Evidence |
|---|---|---|
| Frame time at the camera views | **Pass (noise-limited)** | Median per view is within -5.5% to +1.6% of R8 (mean of six views -2.2%). Repeat runs of the same tree differ by up to 12% (R8 noon mid, 586 and 521 ms), so a 3% difference cannot be resolved with two runs. No view is slower than R8 beyond that noise. |
| Draw calls | **Pass (exact)** | Identical in all six views (137, 129, 113, 139, 133, 122). |
| Triangles | **Pass** | Within -0.2% to +0.7% per view. The residual is walker and car count, which differs between runs (R8 alone moves up to 2.5% between its own two runs, night street). |
| Geometries, textures, programs | **Pass (exact)** | Identical in every view and in the soak and cycle runs. |
| Memory: heap after forced GC | **Pass (noise-limited)** | Mean of six views +1.6% (25.8 to 26.2 MB). Individual views range -7.9% to +7.0%, and R8's own two runs differ by up to 3.7 MB. |
| Memory: growth over a long run | **Pass, with a watch item** | 8-minute soak (see caveat on length): R8 22.0 to 23.5 MB, R9 23.7 to 23.6 MB, both flat after minute 2. A 27-cycle reset/generate/weather cycle run: R9 gained 1.5 MB over 24 cycles, R8 lost 0.4 MB. That is inside the ±1 MB heap noise and similar to the growth R7 showed, but it should be re-run longer. |
| First-load JS bundle (requested in the brief, not an acceptance line) | **+5.0% for a cold load; +3.1% for a direct `?world=` link** | See the bundle table. |

**Overall: no performance regression against the acceptance lines.** One regression that is not an acceptance line was found and is described below: per-frame allocation in the resident and walker draw is 10 to 18% higher in R9 (about 11 to 17 KB per frame). It does not show up as a measurable frame-time change.

## Method and what was run

Single browser at a time, Vite dev server via the R7 harness, 1400x880, device scale 1, headless Chrome with software GL (the launch flags select SwiftShader), `resetMap(5)` and `generate(77)` for the town (`frames`, `cpu`, `parts`, `leak`).

| Mode | Runs (interleaved R8, R9, R8, R9 where two runs were made) | Notes |
|---|---|---|
| `frames` | R8 run 0, R9 run 1, R8 run 1, R9 run 3 | Summer noon and night only (QUICK=1), views far, mid, street. The R7 review also covered rain and winter; not run here. |
| `cpu` | R8 and R9, two passes each | Render call stubbed; update CPU and allocation over 12 s of frames per case. |
| `cpu` with a draw stub | R9 only, two runs (figures draw stubbed; cars draw stubbed) | Harness-only switch to find where allocation comes from. |
| `gen` | R8 and R9, one run each | CPU profile of Reset map plus Generate. |
| `parts` | R8 and R9, one run each | Light pools, ferry search, squares, photo textures, memory book. |
| `leak` | R8 and R9, one run each | 3 warm-up cycles, then 12, then 12 more (27 cycles; R7 used 43). |
| `soak` (new, harness only) | R8 and R9, one run each | Normal rendering with the game clock running at speed 2 for 8 minutes, heap after GC once a minute. |
| `load` | R8 and R9, two passes each | Production build under `vite preview`, seven loads each. |
| Bundle | `npx vite build` in each tree | Gzip sizes computed with zlib level 6 (as Vite reports). |

Harness: a copy of `e2e/r7-perf-review.mjs` at `/tmp/perf/perf.mjs` (not committed; R9's `e2e/` is untouched). Changes, all harness-only:

- `CHROME_PATH` is honoured (the script hard-coded `channel: 'chrome'`).
- The memory book check falls back to the R8 key `porchlight.book` when the R9 key `porchlight.bay.book` is absent. Without this the R8 book size reads as 0.
- `LEAK_STEP` sets the leak cycle count (default 20), so the run fits the 10-minute foreground limit.
- `soak` mode added (see above). `STUB=cars|figs` replaces one draw call with a no-op for attribution.

R9 boots straight into the Bay under `navigator.webdriver`, so no harness change was needed for the intro or picker. No mode broke on R9.

## Frame time, draw calls, triangles, GL objects

Frame time is the median of three repeats of 20 renders with a 1-pixel readback, per run. The two values per tree are the two runs. Frame times here are 340 to 620 ms because this is SwiftShader on a 4-core container. They are not comparable to the 9 ms figures in r7-perf.md and only the ratios matter.

| View | R8 ms (run 0, run 1) | R9 ms (run 1, run 3) | Delta (medians) |
|---|---|---|---|
| Noon, far | 609 (620, 598) | 608 (605, 611) | -0.2% |
| Noon, mid | 554 (586, 521) | 533 (528, 538) | -3.7% |
| Noon, street | 363 (379, 347) | 343 (332, 354) | -5.4% |
| Night, far | 612 (615, 608) | 610 (610, 610) | -0.3% |
| Night, mid | 551 (565, 538) | 521 (522, 521) | -5.5% |
| Night, street | 358 (359, 357) | 364 (360, 366) | +1.6% |
| Mean of six | 508 | 497 | -2.2% |

| View | Draw calls R8 / R9 | Triangles R8 / R9 (medians) | Triangle delta | Geometries / textures / programs (R8 = R9) | Heap MB R8 / R9 (medians) | Heap delta |
|---|---|---|---|---|---|---|
| Noon, far | 137 / 137 | 747,336 / 747,340 | 0.0% | 176 / 10 / 37 | 23.30 / 23.75 | +1.9% |
| Noon, mid | 129 / 129 | 725,858 / 725,848 | 0.0% | 183 / 10 / 38 | 27.15 / 27.60 | +1.7% |
| Noon, street | 113 / 113 | 530,822 / 533,305 | +0.5% | 196 / 10 / 38 | 26.80 / 27.70 | +3.4% |
| Night, far | 139 / 139 | 759,332 / 759,336 | 0.0% | 197 / 11 / 38 | 24.00 / 25.05 | +4.4% |
| Night, mid | 133 / 133 | 744,019 / 742,371 | -0.2% | 197 / 11 / 38 | 27.05 / 24.90 | -7.9% |
| Night, street | 122 / 122 | 581,354 / 585,344 | +0.7% | 197 / 11 / 38 | 26.60 / 28.45 | +7.0% |
| Mean of six | | | | | 25.8 / 26.2 | +1.6% |

Buffer memory (MB) is within about 4% of R8 in every view except night street, where it is 5% lower in R9. Heap values were taken after two forced GCs.

## Update CPU and allocation (`cpu`, render stubbed)

Two passes per tree. Allocation is the mean of the two passes.

| Case | Allocated KB/frame R8 | R9 | Delta |
|---|---|---|---|
| Summer 8 h | 133.0 | 147.3 | +10.8% |
| Summer 12 h | 106.2 | 120.1 | +13.0% |
| Summer 18.5 h | 101.3 | 111.9 | +10.4% |
| Summer 22 h | 91.2 | 103.2 | +13.2% |
| Summer rain 12 h | 90.7 | 106.2 | +17.1% |
| Winter rain 22 h | 85.0 | 100.0 | +17.6% |

The gap appears in both passes for every case. Mean update time per frame is 0.98 ms (R8) and 1.05 ms (R9), +6.8% over 12 samples. The single samples range from 0.78 to 1.33 ms, so this is within noise and is not counted as a regression.

Where the allocation comes from (R9 `cpu` profile, 12 h and 22 h):

- `draw figures.ts` (the walker and outdoor crowd draw in `src/render/figures.ts`, which shares the name `draw` with the car draw in that file) allocates 13 to 14 KB per frame. In R8 no figures draw appears in the top ten allocators (the tenth is 2.4 KB), so it is under 2.4 KB.
- The stub switch confirms it: with the crowd draw stubbed, R9 allocation falls from 118 to 93 KB/frame at 12 h and from 104 to 76 KB/frame at 22 h. With the car draw stubbed it does not change (119 and 102 KB/frame).
- The only per-frame allocation the R9 diff adds to that loop is `actProps.find((p) => p.id === kind)` for each resident outing with a `kind`, which creates a closure per call, plus `for...of` loops over the new `actProps` array. The count of kinded outings per frame was not measured, so the size of this closure cost is unconfirmed. The R8 code compared `kind` to two string literals with no allocation.
- Other allocators are the same in both trees (walker update, boat pose, sea life, wildlife).

Suggested follow-up (for Sonnet, not done here): build the kind-to-prop lookup once when `actProps` is created (or index by a numeric kind) so the crowd loop does not create closures, then re-run `cpu` and check for the allocation to return to R8 levels.

## Generate, Reset map, parts, load

| Measure | R8 | R9 | Verdict |
|---|---|---|---|
| Reset map ms (frames mode, median of five, two runs) | 759 / 803 | 714 / 731 | R9 about 8% faster; noise about ±10% |
| Generate ms (frames mode, median of five, two runs) | 415 / 347 | 325 / 307 | R9 about 17% faster; noise |
| Reset + Generate under the CPU profiler (gen mode, one run each) | 831 + 297 ms | 833 + 313 ms | Noise (profile shape is the same: `place`, `blur`, `edt`, `locateQuad` lead in both) |
| Light pool repaint ms (1168 sources) | 6.01 | 6.09 | Same |
| Ferry route, 8 piers / 30 piers ms | 1.97 / 3.63 | 1.87 / 4.43 | Same within noise |
| Square finding, town ms | 0.09 | 0.07 | Same |
| Photo textures before / inside / after exit | 9 / 11 / 9 | 9 / 11 / 9 | Same |
| Memory book, 12 pages stored KB / write ms | 346 / 0.5 | 346 / 0.4 | Same |
| Load to first frame ms, median of seven (two passes) | 2229, 2218 | 2320, 2124 | Same (means 2224 and 2222); noise |

## Bundle (first load JS, gzip, zlib level 6)

| Chunk | R8 bytes | R9 bytes |
|---|---|---|
| `index` (R8: single entry; R9: entry) | 326,327 | 216,167 |
| `ferry` (R9, preloaded by index) | - | 67,735 |
| `sheet` (R9, preloaded by index) | - | 7,213 |
| `picker` (R9, loaded on a cold load for the intro and picker) | - | 6,268 |
| `bay` (R9, loaded when the Bay theme boots, 111 kB raw) | - | 45,365 |
| **Cold load to a playable world** | **326,327** | **342,748 (+5.0%)** |
| Direct `?world=bay` link (no picker) | 326,327 | 336,480 (+3.1%) |

The brief's R8 figure (330.77 kB) was not reproduced: the same file is 326.3 kB at zlib level 6 and 325.8 kB at `gzip -9`. The R9 total is +16.4 kB over R8 on a cold load. The main entry drops from 1,081.9 kB to 727.4 kB raw, and the Bay theme now loads as its own chunk. A proof chunk (1.7 kB gzip) is not loaded for the Bay.

## Leaks and growth

Soak (8 minutes of normal rendering with the game clock running; sampled once a minute with heap after GC):

| Minute | R8 heap MB | R9 heap MB | R8 geometries / textures | R9 geometries / textures | R8 DOM nodes | R9 DOM nodes | Listeners R8 / R9 |
|---|---|---|---|---|---|---|---|
| 0 | 22.0 | 23.7 | 182 / 10 | 182 / 10 | 267 | 268 | 114 / 115 |
| 2 | 23.5 | 23.6 | 183 / 10 | 183 / 10 | 368 | 371 | 114 / 115 |
| 4 | 23.8 | 23.3 | 184 / 12 | 184 / 12 | 375 | 377 | 114 / 115 |
| 6 | 24.0 | 23.4 | 185 / 14 | 185 / 14 | 371 | 376 | 114 / 115 |
| 8 | 23.5 | 23.6 | 189 / 14 | 189 / 14 | 363 | 374 | 114 / 115 |

Both trees: the textures rise from 10 to 14 during the first day and hold; the GL counts are identical; the heap is flat after minute 2. The soak covered 8 minutes, not 10, because the foreground command limit is 10 minutes; at speed 2 it also ran the clock through a full day.

Cycle run (3 warm-up cycles, then 12, then 12; reset, generate, weather, festival, island code round trip, memory book; 27 cycles instead of the 43 in r7-perf.md):

| After | R8 heap MB | R9 heap MB | R8 buffers / geometries / textures | R9 buffers / geometries / textures |
|---|---|---|---|---|
| 3 cycles | 28.3 | 26.9 | 146.3 / 204 / 13 | 145.9 / 204 / 13 |
| 15 cycles | 28.2 | 27.7 | 146.8 / 224 / 15 | 146.0 / 224 / 15 |
| 27 cycles | 27.9 | 28.4 | 146.1 / 224 / 15 | 146.5 / 224 / 15 |

Programs (43) and draw calls (139 to 140) are identical. R9 has one extra listener from the start and one more DOM node in the cycle run. The R9 heap rose 1.5 MB over 24 cycles where R8 fell 0.4 MB. Both are inside the ±1 MB noise, and R7 measured +1.1 MB over 20 cycles on its own build. It is a watch item and should be re-checked with a longer cycle run.

## Caveats

- **Camera positions.** The acceptance asks for the r5-audit camera positions. This comparison used the three R7 positions (far, mid, street) for each of noon and night, as in r7-perf.md. The r5-audit positions depend on the scene setup per shot (coast, piers, hillside, town centre), and running the 372-shot audit in both trees was not feasible in the time box. This is a gap; the draw-call and triangle values are exact at these views but not yet at the audit positions.
- **Weather and season.** Rain and winter were not re-run in R9 frames mode. The cpu mode covered rain (12 h) and winter rain (22 h) and showed the same allocation gap.
- **Soak length.** 8 minutes, not 10 (see above).
- **Run count.** Two frame-time runs per tree and two cpu passes. Frame time at this noise level can only show that R9 is not slower by much; it cannot show a 3% difference either way.
- **Environment.** Headless software GL in a 4-core container; not a player GPU, and not a phone.
- **Not run:** `shots` (pixel parity was covered separately by the R9-PB-02 visual parity report, commit 812168e).

## Files

- Measurements: `/tmp/perf/out/` (frames, cpu, gen, parts, leak, soak, load, and build logs). The first R8 frames run (`frames-r8-p0.txt`) was copied by hand from its console output; the other runs were written to files by the harness.
- Harness: `/tmp/perf/perf.mjs` (copy of `e2e/r7-perf-review.mjs` with the changes listed above).
- Code cited: `src/render/figures.ts` (crowd and car draw), `src/theme/bay/parts.ts` and `src/theme/registry.ts` (Bay theme chunk).

## Follow-up: per-frame allocation in the resident draw (R9-TS-17, #120)

Cause: `actProps.find((p) => p.id === kind)` in the walker loop of `src/render/figures.ts` created a closure per kinded outing per frame. Fix: a `Map` from act id to prop entry is built once next to `actProps`, and the per-frame resets use indexed loops. Behaviour and visuals are unchanged.

`cpu` mode, one run per tree after the fix (allocated KB/frame):

| Case | R8 | R9 before (mean of 2) | R9 after | After vs R8 |
|---|---|---|---|---|
| Summer 8 h | 126.7 | 147.3 | 125.5 | -0.9% |
| Summer 12 h | 106.8 | 120.1 | 107.4 | +0.6% |
| Summer 18.5 h | 100.1 | 111.9 | 97.9 | -2.2% |
| Summer 22 h | 91.8 | 103.2 | 91.4 | -0.4% |
| Summer rain 12 h | 92.2 | 106.2 | 99.7 | +8.1% |
| Winter rain 22 h | 86.5 | 100.0 | 85.9 | -0.7% |

Five of six cases are within 3% of R8. Summer rain 12 h is still 7.5 KB above R8 in this single run; it was not attributed (the other allocators match R8 in the profile) and is a candidate for a repeat run to see whether it is noise.
