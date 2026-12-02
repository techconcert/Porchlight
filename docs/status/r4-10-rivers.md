# R4.10 Rivers on levels: rapids and waterfalls (#57)

## What it does
- Water is at ground minus 0.14 at every level: river templates are ground-relative, so water, banks and meadow tops all ride the plinth lattice (`latticeField`) in `Town.place`. Mouths are level 1 and unchanged (a fall is never eligible in a quad with a non-land corner).
- Drops of 1 or 2 levels are **rapids**: the water follows the land. Foam comes from the slope: each water vertex carries the slope of the land under it in the blue vertex-colour channel (no new attribute), the river shader (`riverFxV`, town.ts) turns it into white water with `smoothstep(0.1, 0.45)`. Level-1 drops (20 percent) stay calm, 2 levels (39 percent) froth, a 3-level drop that is not eligible for a fall froths heavily.
- A drop of `WATERFALL_DROP` (3) or more between **plain river vertices** is a **waterfall** (`render/falls.ts`): `fallCode(u, w)` is 0, 1 (water runs u to w) or 2. Eligible when both ends are plain river (no bridge or road), the drop is at least 3, and every corner of both quads that hold the edge is free land or river (no road, house, pier or sea). Both quads read the same answer, so the water agrees along the edge. Not eligible = rapids.

## The fall profile (spiked first; it works, no fallback needed)
The spec's idea (water in a narrow band, bank walls follow the gentle terrain) does not work as written: with the bank on the gentle slope the water upstream of the lip would stand above its banks. What is built instead:
- The ground field of a fall quad gets the easing of the fall edge replaced by `fallEase` (smoothstep over `FALL_BAND` = 0.16 of the edge, about 0.3 world units, round the midpoint), weighted by the distance from that edge (`reach`: 1 up to the bank line, 0 by 0.85 of the cell). The fall edge itself follows the drop exactly (the two quads that share it agree), the other three edges are the plain field (no step to the neighbouring quads).
- `fallLift` = fall field minus ground field, in two classes: **water class** (water sheet, wall foot) takes the full lift; **bank class** (meadow tops, wall tops, ledge) takes only the positive part. Upstream the bank rises with the water (a soft grassy levee that fades into the land); downstream it stays on the gentle slope, so the wall between the low water and the bank is tall: the **stone cheek**. Bank wall vertices take the lift in proportion to their height between foot and ledge (`liftWeight`), so a wall is stretched between water and bank.
- The cheek's wet face is `stoneWall` (modules/stone.ts, 5 courses authored, stretched to the real height; the Kit is used with `z * FLOOR_HEIGHT` because ground templates keep Z in metres). Only the downstream quadrant's walls get it (`cheek` in `waterLayer`).
- Template side (`waterLayer(T, s, fall)`, `fall` = base-3 digits per canonical edge, in the ground key as `:f<code>`): the water sheet and the bank walls are cut finer through the band (6 segments), the plunge pool is the water below the band with a small depth value in the shade channel (the shader reads small depth as foam and, on a fall quad, as broken white churn).
- Shader on a fall quad: green and blue carry the direction the water runs (world x, z), so the steep face gets streaks that run down it; steepness there comes from the surface derivatives. Elsewhere green is 0 and blue the land slope (rapids).
- `place`: lift added in the sloped-ground vertex path; the meadow of a fall quad is subdivided twice (`subdivide`) and shades with the smooth normal of ground plus lift (`liftGrad`).

## Known limits
- The water rides the plinth lattice, so a "flat" stretch is flat to within the chord error of the lattice (about 3 cm on a 3-level drop), same as the rapids and the ground.
- A fall next to a house, road, pier or the coast is plain steep rapids (the ground change would meet them). Bridges over rapids are as before.
- Ground readers that use the smooth field (`groundAt`: wildlife on land, trees on meadow vertices) are exact at vertices and off by up to the lift (under 0.5) only inside the few fall quads. Ducks and fish already avoid fall edges.
- Generated worlds (Reset, Generate) have river drops of 1 at most (checked on seeds 1 to 12): waterfalls come from the player's Raise tool and River tool. The shots build one with Raise.
- Cheek courses fan (horizontal at the water, parallel to the bank top above): the stretch of an authored strip between two curves.

## Files
`src/config.ts` (FALL_BAND), `src/render/falls.ts` (new), `src/render/falls.test.ts` (new, 15 tests), `src/modules/ground.ts` (`waterLayer` fall param, cheek), `src/modules/build.ts` (passes `fall`), `src/render/town.ts` (shader, groundSpec key, place lift, normals, colours), `e2e/r4-10-shots.mjs`.

Screenshots: docs/qa/r4-10-*.png (`node e2e/r4-10-shots.mjs 1 after`).
