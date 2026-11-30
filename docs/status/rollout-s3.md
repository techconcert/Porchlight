# Rollout S3: walls (2026-11-30)

All behind STYLE_V2 (`?v2`); the old look and the light (LOD) copy are unchanged. Facade rules (doors toward sidewalks, garages toward streets, no windows on walls facing buildings), `lit` and `bid` (window glow) are untouched: the facade, glow and module tests are green with and without `VITE_STYLE_V2=1` (119 tests).

## What was built (walls.ts, V2 branches)
- Shell: every part of an arm is placed through `Pt`, which adds a bulge in the arm frame: 2 cm at the middle of the wall edge, zero at the corner posts, zero slope at the edge midpoint (the neighbouring cell's arm mirrors it), and zero at every floor line (sin over the floor height). Openings, frames, cobbles and braces follow it. Lean was left out: the wall builder knows one floor only, so a lean would step at the floor lines.
- Plaster: a grid (rows at most 0.25 m and 0.15 m apart) over the swollen surface with analytic smooth normals and baked occlusion under the eave; arch heads are subdivided the same way.
- Timber sweeps (`rollV2` with an outward axis): head beams, knee braces, window and door frames (jambs, head, sill, arch) as half-round sweeps; corner posts are 12-sided tapered tubes with a belly (`postV2`); the stone corner pillow has a low domed cap.
- Plinth: cobble domes now carry smooth normals (also on chimneys).
- Facade: deep reveals (glass 5 cm back instead of 3.5), stone surround round the door arch, shutters as broad leaves a few degrees off true, flower boxes (timber box, domed foliage, pink blooms, about half of the upper-floor windows by hash), a lantern beside every door (iron bracket and cap, glass body in the glass slot so it glows at night like the windows). New slot `SLOT.BLOOM`.
- Roof interplay: the head beam sits 2 cm lower and rounder so it no longer pokes through the roof slab at the eave.
- Known and inherent: a visible shading seam at the middle of a wall edge on bends, because the two arms really meet at an angle on the irregular grid (the old look has the same seam).

## Budgets (all 252 wall-bearing canonical cells x 3 variants x 3 seeds x door or not, ground floor)
| | old | V2 |
|---|---|---|
| wall triangles per cell | 582 | 1237 |
| roof triangles per cell | 325 | 750 |
| build time per whole cell | 0.37 ms | 1.42 ms |
Hero T0 allowance is 3.6k to 6.4k per floor cell including roof: met.

## Frame time and triangles (dense town, 120 walkers, 40 cars, 1400x880 at DPR 2, median of 5 x 90 frames, this Mac)
| Camera | Old ms | V2 ms (S2) | V2 ms (S3) | Calls old / S3 | Triangles old / S2 / S3 |
|---|---|---|---|---|---|
| far (default) | 9.08 | 10.84 | 11.34 | 128 / 130 | 237.7k / 257.2k / 257.2k |
| street | 9.30 | 11.70 | 13.77 | 108 / 102 | 465.7k / 492.7k / 856.2k |
The far camera shows the light copy (unchanged), so only the street camera pays for the detail. Street is 856k triangles against the 300k target: every building is T0 until S6 adds distance tiers; S2b (smaller roof tiles, about 2x tiles) and S3 (about 2x wall triangles) together add 363k there.
