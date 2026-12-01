# Rollout S6: distance tiers (2026-11-30)

Behind STYLE_V2; the old look keeps its chunk copies (`rebuild`/`applyLod`). Tests: 152 (+6 skipped) without the flag, 158 with it (`src/render/tiers.test.ts`: rings, hysteresis, caps).

## Design
- Tier per quad column (a quad and its floors): `assignTiers` (render/tiers.ts) from the distance camera to the column (half height), rings TIERS.r0 10 / r1 28 with 12 percent hysteresis, caps in building cells (36 at tier 0, 300 at tier 1), nearest first. Config: `TIERS`, `PROP_RINGS` (trees, gardens, people, cars use the same camera-distance rule; values unchanged from S5).
- T2 = the old light copy (default camera is pixel-identical to S5: all T2). T0 = full V2. T1 = new `Kit.mid` build: same parts, rolls with 2 profile steps and every 3rd point, 4x4 flat tile quads (2 per tile), no cobbles, mullions or braces, 6-sided posts. Whole dense town: T0 2.17M, T1 0.34M, T2 0.10M triangles.
- Per quad cached geometry (ground, T2, T0/T1 while near). Far chunk meshes are merged from the cached T2 parts and carry a `tq` quad id; the tier texture (R8, one texel per quad) is read in the VERTEX shader and collapses the triangles of columns shown at a finer tier (no fragment discard, so no early-z loss). Near meshes (one T0, one T1, preallocated buffers) are published every 4th frame, at once after an edit.
- Shadows: far copy casts everywhere (cheapest silhouette), near meshes do not (this removed 46k of 352k triangles at the street camera). No acne or dark glass seen in street, mid, facade shots.
- Idle queue: columns that need T1 or T0 are built nearest first within 3 ms per frame (at least one); a new near column pops in at T1 and refines to T0. Stamping here = the existing per-cell template cache plus the warp copy; T0 template misses (about 1.4 ms per cell) only happen in the queue.
- Edits: pop animation uses the T1 build; the edited quads rebuild at T1 in the frame after the click; the rest of the block refreshes (old geometry stays shown until the new one is ready).
- Fallback: `?tiers=chunk` (TIER_MODE): a chunk with any finer column hides its far copy and the near meshes carry the rest (no texture, no vertex lookup). Loads without errors; not benchmarked.
- Picking: far chunk meshes raycast as before, near meshes do not.
- Debug: `town.tierDebug(true)` tints T0 red, T1 yellow, T2 blue; `town.pinTier(n)`, `town.flush()` for tests and shots.

## Numbers (dense town, 120 walkers, 40 cars, 1400x880 at DPR 2, median of 5 x 90 frames, Apple A18 Pro GPU; run-to-run noise about 0.5 ms)
| Camera | S5 ms / calls / triangles | S6 ms / calls / triangles |
|---|---|---|
| default (far) | 11.55 / 132 / 233k | 11.59 / 132 / 233k |
| mid | 15.08 / 118 / 929k | 13.30 / 120 / 261k |
| street | 14.70 / 122 / 977k | 12.63 / 124 / 286k |
(S5 street measured 13.8 ms in the S5 notes; 14.7 on the day of this run.)

Edit latency (dense town, block 3 units from the street camera, `e2e/rollout-s6-edit.mjs`): click 36 ms remove / 18 ms add (building graph refresh plus the T1 pop mesh), first frame after 12 to 16 ms, tiers settled (T0 refined) within 5 to 6 frames, 27 to 34 ms of build work in total. The result is on screen in the first frame (at T1); the one-frame stall is about 50 ms on this fast CPU.

## Honest limits
- GPU measurement is one Apple GPU only. The tier texture is read in the vertex stage (a fetch per far vertex, 100k vertices); not measured on Intel or AMD. The chunk fallback exists for that case.
- Triangle counter still includes the clipped far triangles under near columns (about 17k per pass).
- The village scene at the street camera shows 345k triangles (more built columns near the camera than the cap of the dense test); the exit criterion is the dense town.
- Props rings were not changed (S5 values), only centralised.
- Fly-through (dense town, far to street, 9 frames `ro-s6-fly-N`): 4, 59, 22, 18, 26, 14 columns change tier per step; T1 to T0 shows as the tile relief appearing, no seams seen; T2 to T1 shows windows and frames appearing. Not a pixel-measured pop test.
- Shots: ro-s6-v2-{default,street,mid,night}, ro-s6-tiers, ro-s6-tiers-street (`node e2e/rollout-shots.mjs v2 ro-s6`, `node e2e/rollout-s6.mjs`).
