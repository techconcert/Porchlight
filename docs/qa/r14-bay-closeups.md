# R14 Bay close-up review (kit)

Baseline docs/qa/r5-audit/r14m1, after docs/qa/r5-audit/r14l2 (both gitignored).

## Defects found
1. Roof edge against a terrace or at a verge: eave course ends in scalloped tile lobes, ragged teeth with terrace showing between (dense_crossroads_near, dense_centre_roofs).
2. Edge tiles of each course could be pushed past the roof edge by width jitter (verge teeth).
3. Dormer roofs were flat untextured slabs (fixed in d22394a).
4. Stray orange stick on a grey roof, top right of dense_crossroads_near: located, it is the terracotta hip cap (slot CHIMNEY) of a grey slate roof, which reads as a loose stick. Fixed in r14l3: ridge and hip caps use the roof colour (eastern/Lantern keeps its dark caps).
5. Fine dark slivers inside roof surfaces at tile joins (dense_crossroads_near, centre). Open.

## Fixes
- roof.ts tile(): first and last tile of a course stop exactly at the roof edge (no jitter past it); the eave course gets a square-cornered lower edge instead of the scallop.

## Per-shot verdicts (17 of 30 changed, 13 identical)
All changed shots differ only in small roof-edge pixel areas (48 to 4500 px); compared before/after: equal or better, no regressions seen (dense_centre_roofs, dense_crossroads_near, dense_hillside_near checked at full size). The edge is tidier but not perfect: small teeth remain at terrace-meets-roof edges.

## r14l3 (baseline r14m2, shots in r14l3)
- roof.ts/roofparts.ts: the eave/rake rim is now a bead (radius 0.05, riding 0.03 above the tile tops, starting 0.015 inside the edge, slightly darker) so it covers the ends of the last course on every free eave and rake, on bent quads too; thatch and covered (sod/plank) roofs keep the old rim. A valley border against a terrace deck now also gets the rim.
- Verdicts (20 of 30 dry shots changed, 10 empty-scene identical): dense_centre_roofs and dense_centre_near: clean continuous roof borders and uniform-colour ridges, better. dense_crossroads_near: grey roof stick gone, red roof borders and ridge caps better. Hearthmoor, Frostfjord, Lantern, Oasis mid shots checked: no regressions.
- Perf (QUICK frames): bay max 145 calls / 759k tris, hearthmoor 145 / 852k.
- OPEN: along the long roof-meets-terrace edge in dense_crossroads_near the tile teeth with cream terrace showing between them remain (cause not found: the rim is drawn for every terrace-adjacent corner, yet a 0.15 radius test bead did not show on that edge; suspect the edge belongs to a different cell piece). Also flat grey slab flaps at gable ends of grey roofs (dense_centre_roofs, left roof) look like misplaced dormer roofs.

## r14l4 roof pass (kit fix 1 and 2)

- Underlay: every tiled roof corner now gets a dark double-sided under-layer 3 cm below the slab, reaching 5 cm past each border shared with another roof (thatch already had one; now shared code). Checker per-window ROOF0 hole/seethrough examples did not drop (11.1 per window at 300 windows before, 13.1 at 200 after; examples are capped per window, and the underlay adds its own hidden open edges), and focus shots of sampled ROOF0 hits show no visible sliver. Not proven closed.
- Dormers: pitch 0.14 to 0.20 and the baked plane darkened to match the main roof (r14l4 dense_centre_roofs_h12: dormers read as roofed boxes, no longer pale slabs). Still shallow flat-looking from straight above.
- Roof-meets-terrace teeth (dense_crossroads_near): not fixed. Instrumented valley eaves: 32 cases in a 1/3-filled town, all legitimate shared valleys inside a cell (neighbour a real roof), so the missing-rim-on-valley theory is ruled out. Cause open.
