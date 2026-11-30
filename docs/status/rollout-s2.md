# Rollout S2: roofs (2026-11-30)

All behind STYLE_V2 (`?v2`); the old look is unchanged. The roof plan (`town/roofs.ts`, terraces, row gables, shoulders, towers, dormer and chimney rules) is untouched.

## What was built
- **Smooth normals plumbing**: `Template.nrm` (3 per vertex, cell metric frame, zero = flat) and `Template.fade` (4 per vertex). The renderer maps a normal onto the real quad with the inverse transpose of the bilinear warp's Jacobian (`render/town.ts`). Only roof parts carry normals; everything else keeps face normals.
- **`modules/roof2.ts`**: analytic field normal from the height field (`fieldNormal`), slab patch (4 x 4 per quadrant, `slabV2`), rolled rim along free eaves (`rimV2`, half round of 3 cm radius, round end at hip corners). The fascia board is gone in the new look; the soffit remains.
- **Tiles (`roof.ts`)**: same layout and triangle count as before (all 3 shingle styles), now with per-vertex normals tilted down-slope and sideways at the lower edge and flanks (soft, rounded tiles), tone 16 percent lighter, baked occlusion spots round chimneys and dormers.
- **Seam-free border normals**: the slope across a border that touches another cell (cell edges, arms to another roof quadrant, valleys) fades to zero; the fade is applied in world space by the renderer (perpendicular to the border's world direction), because a fade in the canonical frame leaves sheared quads with different normals on the two sides (first attempt: 51 degrees worst case; second, canonical fade: 48 degrees; world-space fade: 0.02). Near a corner of the border grid the roof flattens (same factor from every cell). Rim normals are excluded from the test: the eave line itself kinks where two quads meet, so its normals legitimately differ.

## Exit criteria
- Border tests green: `ground.test.ts`, roof plan tests, all 119 tests green with and without `VITE_STYLE_V2=1`.
- New test `src/modules/roofborder.test.ts`: builds a town with the flag on, compares the normals of coincident slab vertices across the detail meshes: 142357 pairs, worst angle 0.02 degrees (limit 5). The `sm` vertex attribute (1 slab, 2 tile, 3 rim) exists only in the new look and is read by this test.
- T0 roof cost per cell (average over all 120 canonical roof cells, whole building cell including its walls): old 634 triangles, 0.36 ms to build; new 730 triangles (+15 percent), 0.64 ms. Per roof corner: 340 old, 391 new. `roofing.test.ts` needed a 60 s timeout for its 3000-template loop (4 s alone, slower in parallel).

## Frame time and triangles (this Mac, real GPU, dense town, 120 walkers, 40 cars, 1400x880 at DPR 2, median of 5 x 90 frames)
| Camera | Old ms | v2 ms | Calls old / v2 | Triangles old / v2 |
|---|---|---|---|---|
| far (default overview) | 9.42 | 10.84 | 128 / 130 | 237.7k / 257.2k |
| street | 9.25 | 11.70 | 108 / 102 | 465.7k / 492.7k |
The machine was slower than during S1 (old looked 6.8 then, 9.4 now), so only the deltas count: +1.4 ms far, +2.5 ms street. Roughly half of that is the 4096 shadow map with a blur radius (S1 was at +0.1 and +0.4); the rest is the 28k extra triangles of the roofs (all roofs are T0 until S6 adds tiers).

## Carry-overs from the S1 review
- Sky: from a high camera the horizon is at the top edge of the screen and the far sea is fogged out, so no sky was ever visible there: the cream band was fog. Fog, the dome's lower half and the clear colour now turn from the warm horizon cream to a soft sky blue with camera height (`skyHaze` in `scene.ts`); at eye level the warm horizon stays.
- Shadow stair-steps: `PCFShadowMap` with `shadow.radius = 5` and a 4096 map (PCFSoft ignores radius).
- Night grass: moonlit tint (blue-grey instead of saturated green; the soil edge keeps a warm tone).
- Bridge (#11): see below. Water: desaturated, softer blue, lighter shore highlight.

## Bridge (#11), honest status: improved, not closed
Done: chunky voussoir stones standing proud with bevels and a bigger crown stone (straight sides and bends/dead ends), fascia in masonry courses (tone alternates, lighter towards the deck), soffit shaded dark towards the middle, parapet raised to 0.1 with a swept rounded coping (lip, shoulder, crest). Not done: the arch is a flat segmental arch because the deck rise (0.18) is small against the span; dead-end bridges show a cusp where the quarter arch meets the straight arch next door (a pier is missing). "Closes #11" is therefore not in a commit.

## Known gaps (honest)
- Roofs are softer and rounder than before but the tile sculpt is modest next to the hero (no bent timber ridge, no segmented ridge blobs, ridge and hip caps still flat-shaded); tone is still deeper than the hero periwinkle in shade.
- Rim ends at gable ends are open (no cap); hip corners overlap the two rims slightly.
- LOD (light) copy is unchanged: flat quads.

## S2b roof fixes (2026-11-30, after Opus review of ro-s2-v2-roofs-close.png)
- Tiles (V2 only): 9 courses per quadrant side (course pitch 0.105 m, was 0.19), tiles about 0.14 m wide (colsF x 0.75), odd courses shifted by half a tile (clipped at the ends), a 10-point round pillow outline (round lower edge), 8 triangles per tile, no skirt and no dark front lip (the soft shade on the course below does that job). Per-tile tone range 0.9 to 1.32 (was 0.84 to 1.16 x 1.16).
- Tone: roof colours x1.16 and, for the blue family only, 20 percent towards periwinkle (`ROOF_LIFT`, `roofTones` in town.ts); slab shade 0.74 (was 0.62). Terracotta and moss are only lifted, not blended.
- Ridge and hip caps: `rollV2` (roof2.ts) rounded rolls with smooth normals, pinched every 0.18 m like the hero's ridge blobs; ridge = this quadrant's half (crest to its own side), hip = full roll tapering to a round end at the eave corner.
- Gable ends: the rake is finished by the same rolled rim as the eaves (`rimV2` on gable borders, rounded end at the eave); the old orange rake board is gone in V2. The old soffit board is gone in V2.
- Orange dashes along the eaves: they were the top-floor head beam poking 1 cm through the slab at the eave. In V2 that beam sits 3 cm lower (walls.ts), the slab 2 cm under the tile surface.
- Bridge: stone piers. Each arch springs from a pier 0.095 m wide (two meet at every edge midpoint, a corner/dead-end arch ends in the same pier), so the cusp at the water is gone (`PIER`, build.ts).
- `roofborder.test.ts` gets an explicit 60 s timeout (it hit the 5 s default under parallel load).
