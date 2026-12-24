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

Follow-up (2026-12-24). The far copy of a chunk now casts no shadow from its small parts past `TIERS.r0` (`render/town.ts`); `TIERS.r1` is back to 28 (27 saved under 2k at the mid view); the budget run places props so that no prop or cottage shuts another's way in, so the pie table plays.

| World | Triangles before (worst) | After, noon mid | After, 22h mid | 990k |
|---|---|---|---|---|
| hearthmoor | 1,002,943 (pie table missing) | 987,184 | 995,229 | NO at night (+5k) |
| lantern | 1,002,480 | 961,832 | 967,318 | yes |
| wildwood | 1,000,157 | 972,365 | 965,458 | yes |
| bay | 951,292 | 887,460 | 899,714 | yes |

(After figures were taken with the ring at 27.) Coarse shadows (scenes, standing props, town far copies) against full ones at the mid view, Lantern, Wildwood and Bay: no difference seen by eye. Red Dust close strips: meteor (dark rock, glowing cracks) and hatch (peek and flower) read; golf does not fully: the club shows at address and at the end, the swing itself is hidden or falls between frames. Play-view strips not judged. Pictures: `/mnt/project-files/r15/budget/`. Known failing test, not from this work: the toolbar case in `src/town/raise.test.ts`.
