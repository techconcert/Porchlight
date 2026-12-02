# R4.8 Roads, bridges and sidewalks on slopes (#55)

## What was wrong
- Ground templates (road, kerb, sidewalk, lane lines, bridge deck) were authored flat and offset in `Town.place` by the smooth ground field at each vertex. Their faces are big (one road quad per corner quadrant), so between vertices they cut the S-curve by up to 2.5 cm (5 cm on a 2-level quad), while the plinth under them follows the field on a 4 x 4 lattice. Result: lane lines hidden or sliver-thin (the line vertices sit on the field, the road face above it), kerb feet floating or sunk, road touching or poking through the plinth by up to 2.5 cm (road is 2 cm above ground).
- Flat-authored template normals made the road facet-shaded on a ramp.

## Fix (render/slope.ts, grid/terrain.ts `latticeField`, render/town.ts `place`)
- `latticeField(h0..h3, x, y)`: the plinth's own surface (the field sampled on the lattice, two triangles per lattice cell along the a-c diagonal).
- In `place`, a ground cell whose four corners are not at one height takes its template through `refineTemplate`: every triangle is cut along the lines where the plinth surface really creases (`creaseMask`: lattice lines and cell diagonals, only where the two plinth triangles across them are not coplanar; a plain ramp creases across its slope only). Every piece then lies in one plane of the plinth, and each vertex gets `Z + latticeField` (after the street bend moved it sideways, one Jacobian step back to cell coordinates). Roads, kerbs, sidewalks, lines and deck are exactly parallel to the plinth under them: 2 cm above it, kerb feet on it. Cached per template, frame (8 placements) and crease mask. The water sheet is not cut (KEEP_WHOLE).
- Up-facing road, kerb, sidewalk, line and meadow faces on a slope take the plinth's smooth normal (gradient of the ground field), so the cut pieces shade as one surface.
- `makeHeightAt` (road and walk graph heights: cars, people, zebra, bays) samples the same lattice surface, so everything rides the rendered road.
- Roads: `console.assert` in `buildRoadGraph` that every road edge steps at most `ROAD_STEP` levels (Occupancy rule R1 already guarantees it: any built vertex, road included, is within 1 level of every neighbour).
- Flat case: worlds with relief off, and flat quads in a hilly world, are unchanged (checksums of the ground geometry identical to HEAD, seeds 1 and 2, flat and relief).

## Cost
Generated town seed 1, far copies (perf test): 244.7k to 275.2k triangles (+30.5k, +12%) because sloped road cells get cut pieces. Without the crease filter it was +49k. Budget test limit unchanged (290k); the core/total ratio limit moved 0.9 to 0.92 (ground has no detail part).

## Not done / known
- Houses on slopes (foundation skirt, stoops, a hairline gap between a building's stone base and a sloped sidewalk beside it): #56.
- River water surface and waterfalls on slopes: #57. Water sheet of river cells is not cut.
- Contact shadow rings and props use the smooth field (`groundAt`), at most 1.5 cm off the lattice.

Screenshots: docs/qa/r4-8-street-step.png, r4-8-street-step-top.png, r4-8-junction.png, r4-8-bridge.png (script e2e/r4-8-shots.mjs, seed 1).
