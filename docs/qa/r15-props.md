# Release 15: story props against the budget

Limits: 160 draw calls, 1.0M triangles. `PROPS=1 WORLD=<id> node e2e/budget.mjs` (2026-12-23): a generated town, all five props standing, the two heaviest scenes held at half time. Worst of noon and 22h, far and mid cameras.

| World | Draw calls | Triangles | Triangles without props (mid) | Pass |
|---|---|---|---|---|
| bay | 146 | 951,292 | | yes |
| hearthmoor | 154 | 1,027,031 | 992,585 | NO (+27k) |
| frostfjord | 154 | 874,033 | | yes |
| lantern | 147 | 1,017,678 | 996,863 | NO (+18k) |
| oasis | 93 | 943,417 | | yes |
| cloudrest | 139 | 833,401 | | yes |
| reddust | 95 | 693,244 | | yes |
| kelp | 136 | 942,353 | | yes |
| wildwood | 120 | 1,050,147 | 972,465 | NO (+50k) |

The three over are within 1 to 3.5% of the limit before any prop stands. Tried: `thinned()` on their props (moving parts and carried things too). Lantern and Hearthmoor gained under 3k (their weight is people and animals, which `thinned` does not reach). Wildwood gained 20k (still +30k); not kept, as it was not checked by eye. Passing needs cuts in the towns themselves or in how the engine draws scenes (their shadow pass counts them twice).
