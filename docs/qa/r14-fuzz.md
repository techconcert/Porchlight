# R14 fuzz report

Generated 2026-12-16 by e2e/r14-fuzz.mjs (reports and shots in /mnt/project-files/r14/fuzz/).

| world | builds | flagged | builds/min (one process) |
|---|---|---|---|
| bay | 25 | 0 | 3.5 |
| cloudrest | 15 | 1 | 0.8 |
| frostfjord | 25 | 0 | 3.8 |
| hearthmoor | 25 | 0 | 4.7 |
| kelp | 25 | 2 | 5.4 |
| lantern | 25 | 0 | 4.0 |
| oasis | 25 | 1 | 5.2 |
| reddust | 25 | 0 | 5.4 |
| wildwood | 10 | 1 | 4.4 |

## bay

No flags.

## cloudrest

| flag | builds | examples (index, detail, shot) |
|---|---|---|
| harness-error | 1 | 4: Error: timeout build  |

## frostfjord

No flags.

## hearthmoor

No flags.

## kelp

| flag | builds | examples (index, detail, shot) |
|---|---|---|
| perf-tris | 2 | 12: 1066669 kelp-12-perf-tris.png<br>17: 1007354 kelp-17-perf-tris.png |

## lantern

No flags.

## oasis

| flag | builds | examples (index, detail, shot) |
|---|---|---|
| img-uniform | 1 | 8: 142.9/0.9 oasis-8-img-uniform.png |

## reddust

No flags.

## wildwood

| flag | builds | examples (index, detail, shot) |
|---|---|---|
| perf-tris | 1 | 1: 1032388 wildwood-1-perf-tris.png |
