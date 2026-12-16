# R14 Bay close-up review (kit)

Baseline docs/qa/r5-audit/r14m1, after docs/qa/r5-audit/r14l2 (both gitignored).

## Defects found
1. Roof edge against a terrace or at a verge: eave course ends in scalloped tile lobes, ragged teeth with terrace showing between (dense_crossroads_near, dense_centre_roofs).
2. Edge tiles of each course could be pushed past the roof edge by width jitter (verge teeth).
3. Dormer roofs were flat untextured slabs (fixed in d22394a).
4. Stray orange stick on a grey roof, top right of dense_crossroads_near (not located; likely a chimney or finial beam on a roof corner). Open.
5. Fine dark slivers inside roof surfaces at tile joins (dense_crossroads_near, centre). Open.

## Fixes
- roof.ts tile(): first and last tile of a course stop exactly at the roof edge (no jitter past it); the eave course gets a square-cornered lower edge instead of the scallop.

## Per-shot verdicts (17 of 30 changed, 13 identical)
All changed shots differ only in small roof-edge pixel areas (48 to 4500 px); compared before/after: equal or better, no regressions seen (dense_centre_roofs, dense_crossroads_near, dense_hillside_near checked at full size). The edge is tidier but not perfect: small teeth remain at terrace-meets-roof edges.
