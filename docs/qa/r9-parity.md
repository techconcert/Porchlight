# R9-PB-02 (#129): Porchlight Bay visual parity, Release 8 vs Release 9

## Method

Deterministic harness `e2e/r5-audit.mjs` (same file in both trees; R8 runs it as `e2e/r5-audit-fixed.mjs`):

- `requestAnimationFrame` is wrapped to pass one frozen timestamp, so water, sway, clouds, figures, cars and wildlife do not depend on wall-clock time.
- The camera is converged (follow off, controls updated) before each shot.
- `town.flush()` builds every distance tier before the shot (the idle budget is per frame, so it is frame-rate dependent otherwise).
- Each manifest entry records the tier of every quad column (shown, wanted, hash) for the shot.
- Compared with `/tmp/qa/diff.py` (per-pixel max channel difference, share of pixels over 8).

## Results

- R8 vs R8 determinism: a 40-shot subset rendered twice in R8 was 40/40 pixel-identical.
- First full run (372 shots, R8 from `r8-det`/`/tmp/qa/r8`, R9 from `/tmp/qa/r9`): 369 identical. The 3 that differed were the far island overviews `s3_`, `s11_`, `s27_island_overview_h12` (every building at the far tier, tiers [0,0,1670]); the R8 images show orange timber lines on some far buildings, R9 does not.
- Re-run of the same shots with the same harness, fresh browser each time:

| Run (hour 12, R8 vs R9) | Shots | Identical |
| --- | --- | --- |
| s11 overview alone, s27 overview alone | 2 | 2 |
| empty + dense + s3 overview | 3 | 3 |
| s3 + s11 overviews in one run | 2 | 2 |
| dense + s3 full scenes | 84 | 84 |
| s11 full scene | 50 | 50 |
| s12 + s27 full scenes | 100 | 100 |

  All three overviews are identical (max pixel difference 0). Fresh R9 output also equals the earlier R9 images byte for byte (md5 equal), so R9 is stable across runs.
- Conclusion: no R9 code path differs from R8 for these shots. The three differing images were R8 images from earlier R8 runs (`r8-det`, `sub8a`, `sub8b`, md5 identical to each other); every R8 run made later, with the same R8 commit (2b27ddd), the same harness and the same tier record, reproduces the R9 image (md5 `cc72b33d...`). The cause of the older R8 timber-line variant could not be reproduced (tried: single shot, scene sequences, CPU load, parallel launch); it is not an R9 change.

## Root cause and fix

No R9 defect was found, so no source change was made. The suspects were checked by diffing R8 and R9 sources: the moved kit files (`src/modules/*.ts` to `src/theme/bay/kit/*.ts`) differ only in imports and in reading tunables via `rules` (same values), the template cache keys differ only by the theme id prefix (keys stay unique per tier, the cache is per Town), and `windowsOnOpenWallsOnly` is true for Porchlight Bay. The far-tier (`lod`) path is unchanged.

Guard: `/tmp/qa/diff.py` against a fresh R8 run of the same scene is the parity check; re-run `node e2e/r5-audit.mjs <tag> --scenes=s11 --only=island/overview --hours=12` in both trees and compare.
