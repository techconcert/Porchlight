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

Later the same day, the three worlds that were over (target 990,000; not met):

| World | Draw calls | Triangles before | Triangles after | Under 1.0M |
|---|---|---|---|---|
| hearthmoor | 154 | 1,027,031 | 1,003,561 | NO |
| lantern | 147 | 1,017,678 | 1,002,850 | NO |
| wildwood | 120 | 1,050,147 | 999,989 | yes, barely |

Done: at mid distance the shadow pass draws coarse copies (`render/shadowlod.ts`); scene people and animals past 24 units are the far figures; Wildwood's props are `thinned()`; `TIERS.r1` 28 to 27 (not compared by eye; own commit). Only the Hearthmoor pie table was looked at (play view, far figures: reads). Lantern, Wildwood and the shadows are not compared.

`pietable` and `snowman` at 0 triangles: both play (6,780 and 12,814 triangles close up). In the budget run a cottage built for a later prop takes every entry of the pie table (`entry: null`), so the run leaves it out: its Hearthmoor figure is that much too low.

The other worlds were not measured again. Red Dust golf, meteor and hatch strips were not done.
