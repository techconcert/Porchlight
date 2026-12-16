# R13 bugs: #185/#190 (banana roofs), #188 (tier shadows)

Status: #185/#190 fixed on r13-sites-3 (round 3, below); #188 not attempted. Findings only (2026-12-16, branch r13-sites-2).

## #185 / #190 Lantern banana roofs

Probe: `e2e/r13-banana.mjs <tag> --port=5183` (top, mid and low shots of seed 7 into /mnt/project-files/r13/bugs/; before-*.png is the baseline).
Seed 7 Lantern island: 207 built vertices in groups of 1 (93), 2 (78), 3 (32), 4 (2). Most bowed roofs are one- or two-vertex footprints, so there is no row of built vertices to straighten.

Tried, all reverted (no visible change on the worst two-vertex roof, an east house near x -23, y -24):
1. Vertex pull (built vertex to the midpoint of its two built neighbours, two passes): no effect.
2. Row straightening (principal axis per group of 2 to 5 built vertices; built vertices onto the axis, free side vertices to each side's mean distance, capped at 0.45 edge; dirty marking over the whole row): the outline moved a few pixels only.
3. Same plus no `bendField` for building cells: roof still bows.

Conclusion: the bow sits in the footprint's cell-centre and edge-midpoint points, which are averages of free corners (street side, neighbours) that a row of built vertices cannot control. A working fix must straighten the footprint polygon itself per building (fit its corner points to a rectangle in world space and warp the template into that rectangle instead of the quad). That needs building-level placement, larger than this time box.

## #188 Near/far tier shadows

Not attempted (the time box went to #185). Plan in the issue stands: near meshes cast where the far copy collapses, depth collapse only on far copies; Bay parity shots (dense_centre_near) are the check. The grey shop-front panel is not investigated.

## Round 3 (r13-sites-3): #185/#190 fixed

Cause: `bendField` (src/render/bend.ts) bends each cell's two centre lines sideways to meet the neighbour along the bisector; made for continuous streets, it also bowed every building cell's ridge and eaves. Fix: in `place()` (src/render/town/place.ts) building cells (slot > 0) of the lantern theme skip `bendField` and keep the plain bilinear warp (straight edge midpoints and centre; shared edges unchanged, so joins stay watertight). Ground cells still bend. Evidence: /mnt/project-files/r13/bugs/banana-before-mid.png vs banana-after-mid.png (seed 7). Bay parity 30/30 identical vs r13m2; other themes untouched (gate is theme id 'lantern'). Remaining: footprints that are wedge-shaped because the quad corners themselves are irregular stay wedge-shaped.
