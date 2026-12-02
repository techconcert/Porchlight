# R4 #47: painted low-relief stone walls

Status: final (Sonnet, 2026-12-02), variant A chosen by the user, one stone family per building. Pending user sign-off.

## History
v1 (bevelled boxy slabs) rejected as boring. Direction then: texture, little protrusion, many irregular shapes, like the roof shingles. Three variants shot (docs/qa/r4-47v2-{A,B,C}-*); user chose A with "less variation in tones in the same building, different buildings can be other tones".

## What changed
- `src/modules/stone.ts`: `stoneWall(K, opts)` (API kept; new optional `slot`) and `stoneDrum` (same painted look). Rounded superellipse stones, courses of uneven height, 85 to 90% fill, thin dark joints, relief at most 6 mm. One style, no switch.
- `src/modules/kit.ts`: `SLOT.STONEB` (41..44, +owner corner), `stoneFamily(r)`. `src/config.ts`: `PALETTE.mortar`, `PALETTE.stones`.
- `src/render/town.ts`: per-building stone colour (`stoneRgb` from the anchor hash, plus or minus 6% value), colour signature includes the family.
- `src/modules/walls.ts`: plinth, skirt, band, corner stone, steps, sills, arch, chimney all use `SLOT.STONEB + owner`; `chimney(K, ..., lod, k = 0)` takes the corner `k`.
- Stone smooth normals have length 3 (sm flag), otherwise `roofborder.test.ts` read them as roof slabs and failed (real regression, fixed).
- Docs: design-guidelines "Stone walls" rewritten. `e2e/r4-47-shots.mjs`: variant switch removed, row shot added.

## Pending (outside my files)
`src/modules/build.ts` line about 114: `chimney(K, x, y, ..., lod)` should pass `, k` so the chimney follows its own building's family. Until then chimneys use corner 0's building (usually the same building).

## Perf (exact triangles, 20 seeds, stone-slot triangles of `wallArm` ground floor, post none)
| Part | Tier | Old (budget) | Now |
| --- | --- | --- | --- |
| window arm | 0 | 127 | 106 |
| door arm | 0 | 173 | 172 |
| garage arm | 0 | 68 | 70 |
| corner stone (drum) | 0 | 84 | 66 |
| window / door / garage arm | 1 | 24 / n.a. | 22 / 57 / 22 |
| chimney stone tris | 0 / 1 | 565 / 413 | 560 / 252 |
Garage arm is 2 over the old figure (these counts include sill and step stones, so not strictly comparable to the earlier plinth-only 99/160/63).

## Screenshots (docs/qa)
`r4-47-after-{facade,street,chimney,closeup-plinth,row}.png`. Tests: tsc clean (apart from unrelated `process` errors), `src/modules` 41/41 pass.

## Known issues
- In the row shot the neighbouring families are only subtly different on this seed (mostly cool families by design).
- Chimney faces are narrow, so 1 to 2 stones per course.
