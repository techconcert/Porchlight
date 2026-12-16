# R13 bugs: #185/#190 (banana roofs), #188 (tier shadows)

Status: #185/#190 fixed on r13-sites-3 (round 3, below); #188 not attempted. Findings only (2026-12-16, branch r13-sites-2).

## #185 / #190 Lantern banana roofs

Probe (removed in the R13 cleanup; see git history): `e2e/r13-banana.mjs <tag> --port=5183` (top, mid and low shots of seed 7 into /mnt/project-files/r13/bugs/; before-*.png is the baseline).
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

## Round 4 (r13-sites-4): #188 investigated, not fixed (source unchanged)

Probe (removed in the R13 cleanup; see git history): `e2e/r13-tiershadow.mjs <tag> --port=5183` (Frostfjord and Bay, mid/street/high views of seed 7; /mnt/project-files/r13/bugs/before-*.png, after-*.png = experiment).
Experiment (kept out of the tree): re-applied the reverted depth-collapse material (fa7a855) AND made the near meshes cast in texture mode (the far copy then casts only columns it shows). Result in Frostfjord street1: the thick arcs stay, plus a second set of thin arcs and ring outlines from the near meshes (after-frostfjord-street1.png). Toggling casters per mesh class (exp-frostfjord-near-casts-only.png, exp-frostfjord-far-casts-only.png): both the far copy alone and the near meshes alone produce the ring/arc shadows. So the arcs are not a tier-mismatch artifact: the building's own roof geometry (tier 0/1 and tier 2) casts a ring-shaped outline with a lit interior (only the rim of the roof casts; shadow pass renders BackSide, and the snow roofs/eaves have no closed underside to fill the shadow). Tier-aware casting cannot fix that; a fix belongs in the Frostfjord roof/wall geometry (closed underside, or shadowSide DoubleSide for the town material) and needs its own Bay parity run.
Grey panel: it exists only in the far copy (hiding far meshes removes it; hiding near meshes keeps it), so it is far-copy geometry that the tier collapse does not clip. A ray through the panel hit only a 4 cm ground-slot sliver (tq = ground slot, never clipped) and the wall of a tier 0 column (clipped in the shader, so not drawn), so the cause is not yet pinned. Next step: dump the far-copy triangles by tq id in the panel's screen rect with the tier texture applied, and check the Frostfjord shop-front template for a flat translucent sign/glass part that has no tier 2 split.
Bay audit not run: no source change to compare. Per-shot verdicts: none (no diffs). Tests not run (no source change).

## Round 5 (r13-sites-5): #188 shadow arcs fixed (Frostfjord), grey panel explained

Cause (arcs): the shadow pass renders back faces (three's default `shadowSide` for a FrontSide material). Frostfjord's snow roofs and eaves have no closed underside, so only the rim cast and the middle stayed lit: ring and arc outlines. Fix: in `patchTownMaterial` (src/render/town/shader.ts) the town materials get a `shadowSide` getter that is DoubleSide while the active theme is `frostfjord` and null (default) otherwise. Evidence: /mnt/project-files/r13/bugs/before-frostfjord-*.png vs after-frostfjord-*.png (solid roof shadows, no rings; street1 now shows the roof's full shadow).
Other worlds: shot hearthmoor, lantern, oasis, cloudrest, reddust with global DoubleSide vs default: none showed ring or arc shadows, only slight acne-like changes (Hearthmoor window and stone edges darker), so they are left on the default. Bay: with the gate, r5-audit r13b5 vs r13m4 is 30/30 byte-identical (r13b5 deleted).
Grey panel: not a bug in the shop front. Painting the ground-slot triangles red showed the panel is ground-slot terrain (tq = ground id, always in the far copy; the near meshes never hold ground): the kerb face of the snow bank beside the lane, seen at eye height because the probe camera (y 1.5) sits at the ground level there (ground y 1.1 to 1.36). From y 2.6 it reads as a normal grey bank edge. No change made.
Tests: tsc clean; vitest src/theme, src/town (timeouts under load re-run alone with longer timeouts: fields, generate, paint pass), src/render 17 files pass. Probe e2e/r13-tiershadow.mjs now takes WORLDS=a,b.
Remaining: none for #188 unless the user wants the bank face to look different at eye level.
