# R4 #47: flat stacked stone walls

Status: implemented (Sonnet, 2026-12-02). Replaces the domed grey cobbles with flat stacked stones of varied tone.

## What changed
- `src/modules/stone.ts` (new): `stoneWall(K, opts)`, the reusable course builder (any plane via `at(s, z, o)`; #56 skirt and #57 cheeks/banks reuse it), and `stoneDrum` (stacked round courses for corner stones).
- `src/modules/walls.ts`: plinth, tower band, ground corner stones and chimney faces use them. `dome` stays (windows, hero parts use it). Dead dome code in the far-copy chimney removed.
- `src/modules/kit.ts`: `SLOT.STONE1..5`, `STONE_SLOTS`, `stoneSlot(r)` (weighted palette pick). `src/config.ts`: `PALETTE.stones`. `src/render/town.ts`: the five colours in `FIXED`.
- `docs/design-guidelines.md`: new "Stone walls" section (palette, rule, builder), edge rule and wall/chimney text updated.
- `e2e/r4-47-shots.mjs`: before/after shots (generated island seed 11, one house with a chimney).

## Palette and rule
Per stone (seeded from wall seed, course and index): slate #94ADDA 34%, pale grey #A9B9D0 20%, deep slate #7E93C0 16%, grey-lilac #B0B4C4 12%, warm buff #C9BDA2 10%, ochre #BC9F7A 8%; plus baked shade 0.9 to 1.1. Courses about 0.07 m (0.8 to 1.25 of mean), stones 0.12 to 0.26 m, short alternating first stone, no joint within 2.5 cm of the course below.

## Perf
Exact per-part triangle counts (20 seeds averaged, `wallArm` ground floor, before = commit state at task start vs after; throwaway vitest, deleted):

| Part | Tier | Before | After |
| --- | --- | --- | --- |
| window arm, stone-slot tris (plinth) | 0 | 127 (with mortar/ledge) | 96 |
| corner stone (drum vs domed post) | 0 | 84 | 72 |
| door arm plinth | 0 | 173 | 154 |
| garage arm plinth | 0 | 68 | 57 |
| window arm plinth | 1 | 24 | 15 |
| corner stone | 1 | 18 | 18 (one toned post, same geometry) |
| chimney (stone tris, 0.4 to 0.8 m stack) | 0 | 565 | 444 |
| chimney | 1 | 413 | 217 |
| far copy (lod) arms | 2 | unchanged (same quad count, toned slots) | |

So tier-0 plinth cost is below today's everywhere. The tower band costs more (a 2-triangle-per-side beam becomes about 36 stone triangles per arm, tower cells only).

`e2e/v3-perf.mjs` before/after (main pass triangles, street view seeds 1/2): before 515,863 / 518,171, after 547,127 / 552,757. This delta is NOT from this change: the "before" run used a copy of the tree taken mid-task, and the parallel #55 agent kept editing the ground/road code (the growth is all in `town-chunks(far lod/ground)`, which my change leaves identical, see the lod row above). Frame ms in software GL is noise (10 to 17 ms either way).

## Screenshots (docs/qa)
`r4-47-{before,after}-{facade,street,chimney}.png`. Facade: plinth along a street with the door and a corner stone; street: whole house from street camera height; chimney: close-up of the stack.

## Known issues
- `tsc --noEmit` reports errors in `src/render/zz2.test.ts` (another agent's untracked file), none in this change.
- Chimney faces are narrow (about 8 cm flat), so stones there are 1 to 2 per course; corners of the tube stay dark mortar.
- The tower band stone course shows the plaster-coloured gaps only at tier 0; tier 1 uses 2-triangle quads.
