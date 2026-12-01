# Rollout S7: finish (2026-11-30)

## Delivered
- Roof colours (#14): seven families (`ROOF_COLOURS`), dominant family per district (70 percent), hue bans plus a luma rule against the wall family (`excluded` in town/palette.ts), neighbours never identical; one `roofRgb` path, so T0, T1 and T2 agree. Test: shares follow the weights, determinism, no banned pair.
- Glow highlight (#10): `setHover(v, y0, y1)` in render/scene.ts draws a rim volume over the dual cell (top cap plus sides, vertex alpha, additive, depth tested, 10 percent wider than the cell so it clears the swollen walls). Build: the floor that will be added; demolish: the top floor with its roof (red); road, river, ground: a flat tile. Touch: shown while the finger is down (input/pointer.ts).
- Twisted quads keep TIMBER and IRON (shop frames, posts, awnings, lantern iron); only shutters, trim, ribs and steps are dropped. Probe of the dense town (e2e/rollout-s7-twist.mjs) shows frames intact on the three worst quads (twist 0.7 to 0.81, 33 of 632 quads are above 0.65).
- Tier 1: one course of cobbles (larger stones), round door arches (`rollV2` `fine` flag), full-detail lantern, terrace stays a solid rail (detail terrace cost 5k). Cost: +7k village, +3k dense at the street camera.
- Tree rings 12/48 -> 9/24 and people/cars 6,15/9,22 -> 5,12/8,18 (config PROP_RINGS): the village street camera went from 345k to about 290k; the trees (1900 triangles each at LOD 0, in both passes) were most of it.
- Old look removed: STYLE_V2 flag, `?v2`, old branches in walls, roof (old tile outline, deck, rake board, fascia, old hip and ridge caps, old dormer), build (bridge), ground, scene, meadow, daylight, town (chunk `rebuild`/`applyLod`, `LOD_DISTANCE`), render/peds.ts, cars.ts, blocks.ts, old sky keys, unused palette fields. `render/figures2.ts` is now `render/figures.ts`. The far copy (tier 2) keeps its flat branches in walls.ts (`near = !lod`).

## Numbers (dense town, 120 walkers, 40 cars, 1400x880 at DPR 2, median of 5 x 90 frames; two runs, noise about 0.5 ms)
| Camera | S6 ms / calls / triangles | S7 ms / calls / triangles |
|---|---|---|
| default (far) | 11.59 / 132 / 233k | 11.2 to 11.5 / 132 / 236k |
| mid | 13.30 / 120 / 261k | 11.9 to 12.6 / 116 / 270k |
| street | 12.63 / 124 / 286k | 11.5 to 12.3 / 120 / 293k |
Village, street camera: 290k and 82 calls (S6: 345k). Village default 125k, mid 312k.

## Limits
- Tier 0 ring is unchanged (10 units): widening it costs about 5.7k triangles per column, which the 300k street budget cannot take with the dense town (293k now). Tier 1 got cobbles and round arches instead; tile facets at 10 to 15 m remain (4 courses per quadrant, flat quads).
- The dense fixture also builds on island-edge boundary quads; these show stretched pieces at the rim (present before S7, not caused by it).
- Chunk size warning of the Vite build is three.js (unchanged).
- Shots: ro-s7-{default,default-night,street,night,mid,roof-colours,hover-build,hover-demolish} (`node e2e/rollout-s7.mjs`).
