# Release 10 performance: Hearthmoor and Frostfjord against Porchlight Bay

Method: `e2e/r7-perf-review.mjs frames` (docs/qa/r7-perf.md) with `QUICK=1` (summer clear, noon and 22h) and the new `WORLD=<id>` switch, town `resetMap(5)` + `generate(77)`, 1400x880, headless Chromium with SwiftShader in the cloud container (`CHROME_PATH=/opt/pw-browsers/chromium`). Software GL makes absolute frame times about 100x a real GPU, so compare between worlds only; draw calls and triangles are exact.

| Noon | Bay far / mid / street | Hearthmoor | Frostfjord |
|---|---|---|---|
| Frame ms (SwiftShader) | 858 / 707 / 478 | 827 / 752 / 580 | 736 / 644 / 533 |
| Draw calls | 137 / 131 / 115 | 141 / 138 / 119 | 130 / 131 / 100 |
| Triangles | 747k / 726k / 523k | 999k / 1003k / 858k | 686k / 692k / 555k |
| Programs | 37 / 38 / 38 | 38 / 40 / 40 | 37 / 38 / 38 |
| JS heap MB | 24 / 25 / 27 | 24 / 26 / 25 | 22 / 23 / 25 |
| Generate ms | 406 | 323 | 117 |

Night (22h) is within a few percent of noon in every world. No console errors in any run.

Reading: Frostfjord is lighter than the Bay on every measure. Hearthmoor has the same draw calls and frame times within the Bay's range at far and mid (street +20% in software), with about a third more triangles from the thick thatch slabs, cobbled junction patches and props; on a GPU that is well inside the ~30 fps target, since draw calls, not triangles, dominate this renderer. A later triangle pass on the thatch slab (fewer segments on the mid tier) is the lever if a low-end device struggles.

First-load bundle (gzip): 291.7 kB against 283.5 kB for Release 9 (+2.9%): the theme hooks in the engine and the shared sea geometry module. Each new world is its own lazy chunk (Hearthmoor 18.6 kB, Frostfjord 12.9 kB gzip) and adds nothing to another world's first load. Picker art totals 294 kB (budget 600 kB).

Porchlight Bay parity: `e2e/r5-audit.mjs --dry` byte-identical (30 of 30 shots) against the pre-Release 10 baseline after every merge.
