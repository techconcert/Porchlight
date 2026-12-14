# Release 11 performance

Measured with `WORLD=<id> QUICK=1 node e2e/r7-perf-review.mjs frames` (SwiftShader in the cloud, so frame ms are not real-GPU numbers; draw calls and triangles are the budget). Noon, far view, generated island.

| World | Draw calls | Triangles | R10 |
|---|---|---|---|
| Porchlight Bay | 149 | 747k | 137 / 747k |
| Hearthmoor | 158 | 995k | 141 / 999k |
| Frostfjord | 154 | 687k | 130 / 686k |
| Lantern Valley | 151 | 698k | new |
| Palm Oasis | 127 | 770k | new |

- Work sites add about 12 to 24 draw calls (instanced per kind and LOD) and no meaningful triangles. Crew update is 0.009 ms per frame at 481 residents (scripts/r11-sites-bench.test.ts).
- First-load JS (entry chunks, gzip): 309.5 kB vs 291.7 kB in R10 (+6%), mostly the work-sites engine and the shared kit hooks. World chunks load lazily: lantern 17.0 kB, oasis 13.4 kB.
- R14 candidates (not bugs): merge site kinds into fewer instanced meshes; trim first-load JS; Hearthmoor thatch slab triangles.
