# R4.4 Terrain rendering (#51)

Done: `groundAt`, subdivided plinth (`TERRAIN_SEG` 4, src/render/plinth.ts), grid lines on the slope, `view.setTerrain`, `Town.place` ground offset, building base, contact shadows, `qHalf`.

## Approach
- `makeGroundAt(grid, occ)` / `makeSampler` (grid/terrain.ts): locateQuad + quadParams + groundField; 0 when `!occ.relief`, constant when the 4 corners are equal. Exposed as `world.groundAt`. `locateQuad` now accepts a point exactly on a shared edge (tolerance 1e-9; it returned -1 before).
- `Plinth` (render/plinth.ts, no WebGL): per quad a slot of `6 * SEG^2` vertices, per grid edge `2 * SEG` line vertices; y = groundField, normals from the world-space slope by central differences (identical on both sides of a shared edge, so no shading seams), lines at G + 0.01. `setHole` collapses a slot (kept across `setTerrain`). `view.setTerrain(quads?, groundOf?)` rewrites slots (all when `quads` is omitted); main.ts binds `(v) => w.occ.groundY(v)` once, `setGrid` rebuilds on the new world.
- `Town.place`: slot 0 (ground) adds `groundField` of the quad's 4 corner heights at the template's (X, Y) (constant when equal); slot >= 1 adds the constant `groundY` of the cell's level (`sv ?? fv ?? vid[0]`), so buildings stand flat. No cache key change. Contact rings sit on `groundAt + 0.004`; `qHalf` adds the mean corner height.
- Flat world (relief false): town ground and tier-2 geometry checksums identical to HEAD (seeds 1, 2, generated: 2309886 and 2092572 floats, sums -11650692.103975 and -2795811.183823).

## Perf (e2e/v3-perf.mjs, seeds 1 and 2, software GL, frame ms is noisy)
| seed view | before ms / tris / main-pass tris | after ms / tris / main-pass tris |
|---|---|---|
| 1 far | 16.14 / 572598 / 333606 | 14.54 / 622536 / 383544 |
| 1 mid | 14.86 / 597232 / 458498 | 10.35 / 647332 / 508598 |
| 1 street | 12.11 / 615639 / 465955 | 12.41 / 665739 / 516055 |
| 2 far | 14.49 / 511932 / 301016 | 11.08 / 561642 / 350726 |
| 2 mid | 8.93 / 591480 / 452014 | 14.33 / 640813 / 501347 |
| 2 street | 10.99 / 619457 / 468243 | 12.41 / 669517 / 518303 |

Plinth adds about +50k triangles (+8 to 10%): all quads including sea quads whose slot is collapsed. Draw calls unchanged. Fallback if needed: `TERRAIN_SEG` 3 (config) is a one-number change.

## Known, left for later issues
- Houses float or sink slightly on slopes (foundation skirt, #56); doors/stoops (#56); waterfalls and river surface on slopes (#57: river water follows G but normals/foam are flat).
- Props, trees, cars, people, bays/crossings overlays at y = 0 (#54); bird perches ignore building base (perch.test.ts runs on a flat world until #54).
- Picking and hover (#53), `follow.surface`, stiltFeet/wetPosts y.
- Template-authored smooth normals and lane lines are flat-authored: on steep slopes lane lines show thin slivers.

Screenshots: docs/qa/r4-4-island.png, r4-4-mid-hill.png, r4-4-street-ramp.png (script e2e/r4-4-shots.mjs).
