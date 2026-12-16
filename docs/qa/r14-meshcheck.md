# R14 mesh-integrity check

Generated 2026-12-16 by scripts/meshcheck.mjs (checker src/qa/meshcheck.ts, towns src/qa/session.ts). Findings: /tmp/meshcheck/<world>.jsonl; focus shots: `node e2e/r14-focus.mjs <jsonl> <line,...>` (e2e/r14-focus.mjs).

A sample is one window: a centre quad column and every quad touching it, built at tiers near (0), mid (1) and far (2) from a Generate town, a random edit session (house, shop, road, pier, river, raise, lower, demolish, tubes in Kelp) or a session topped up by Generate. Counts are per 1000 windows (all three tiers together unless stated); structural = walls, roofs, stone bodies, ground layers; detail = relief parts (beams, shutters, rails, stone relief) whose open edges are by design.

**Honest reading (r14 first run):** the raw counts are dominated by false positives. Structural open edges (hole/open-edge on STONEB, WALL0, ROOF0, PLANK) are mostly module boundaries and rounded-edge undersides that are hidden in the game; the 200-window runs for the table below were made before the "closed beyond the edge" filter was added (it removes about 25% of structural open edges; bay: 167 to 126 per window at near). inverted/outer-face-into-solid (about 60 per window) is mostly wall and roof triangles that meet the back of another part of the same cell (thick-shell modules) and is not a visible defect. Real, visible classes seen in focus shots: plinth stone corner wedges at bent walls (bay q224), poke TIMBER/WALL/ROOF at tier 2, detached far-tier parts. A fixed focus shot of floating-frame findings (bay win 835 ROOF0) did not reproduce the building, so treat it as unconfirmed.

| world | windows | windows/s (3 tiers) | est. min for 5000 (one process) |
|---|---|---|---|
| bay | 200 | 0.332 | 251 |
| reddust | 200 | 0.42 | 198 |
| kelp | 200 | 0.331 | 252 |
| lantern | 200 | 0.604 | 138 |
| hearthmoor | 200 | 0.416 | 200 |
| oasis | 200 | 1.078 | 77 |
| frostfjord | 200 | 0.693 | 120 |
| cloudrest | 200 | 0.687 | 121 |
| wildwood | 200 | 1.354 | 62 |

## Totals per 1000 windows by check and class (all tiers, before the per-window example cap, from the totals in each world's meta line)

| class | bay | reddust | kelp | lantern | hearthmoor | oasis | frostfjord | cloudrest | wildwood |
|---|---|---|---|---|---|---|---|---|---|
| crackgap-thin | 7805 | 69325 | 10870 | 3585 | 42380 | 2170 | 30595 | 2545 | 210 |
| crackgap-thin-detail | 1420 | 6280 | 630 | 3465 | 2655 | 265 | 2555 | 4195 | 5 |
| crackgap-wide | 25645 | 96610 | 54855 | 11570 | 38360 | 3805 | 51710 | 8225 | 4660 |
| crackgap-wide-detail | 11085 | 32465 | 5700 | 9320 | 7965 | 1220 | 5595 | 15885 | 2300 |
| degeneratenormal-flipped-vs-winding | 15 | 15 | 15 | 0 | 15 | 0 | 0 | 0 | 0 |
| degeneratezero-area | 75 | 1575 | 195 | 405 | 390 | 465 | 120 | 35 | 405 |
| floatingdetached-part | 1870 | 2225 | 1595 | 940 | 305 | 260 | 265 | 445 | 1275 |
| holeopen-edge | 286500 | 254795 | 100255 | 297500 | 231700 | 92660 | 168735 | 276475 | 116700 |
| holeopen-edge-detail | 187950 | 214655 | 191355 | 154690 | 91470 | 34235 | 57425 | 92310 | 74235 |
| holeopen-edge-facing-down | 6150 | 6520 | 13775 | 3655 | 5060 | 3415 | 3890 | 1025 | 255 |
| holeopen-edge-facing-down-detail | 17570 | 16670 | 10305 | 21400 | 10490 | 1545 | 5335 | 14075 | 6745 |
| invertedouter-face-into-solid | 59965 | 53750 | 35215 | 37705 | 54155 | 14975 | 50645 | 31000 | 6245 |
| pokeCHIMNEY>>CHIMNEY | 220 | 0 | 0 | 780 | 205 | 0 | 220 | 335 | 0 |
| pokeCHIMNEY>>ROOF0 | 0 | 0 | 0 | 95 | 0 | 0 | 0 | 0 | 0 |
| pokeCHIMNEY>>ROOF1 | 0 | 0 | 0 | 35 | 15 | 0 | 0 | 15 | 0 |
| pokeCHIMNEY>>TIMBER | 0 | 0 | 0 | 0 | 0 | 0 | 150 | 0 | 0 |
| pokeCHIMNEY>>WALL0 | 10 | 0 | 0 | 110 | 40 | 0 | 0 | 0 | 0 |
| pokeMORTAR>>ROOF0 | 0 | 0 | 0 | 0 | 205 | 0 | 0 | 0 | 0 |
| pokeMORTAR>>ROOF1 | 0 | 0 | 0 | 0 | 95 | 0 | 0 | 0 | 0 |
| pokeMORTAR>>ROOF2 | 0 | 0 | 0 | 0 | 60 | 0 | 0 | 0 | 0 |
| pokeMORTAR>>TIMBER | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeROOF0>>CHIMNEY | 0 | 0 | 0 | 200 | 0 | 0 | 0 | 0 | 0 |
| pokeROOF0>>MORTAR | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeROOF0>>ROOF0 | 285 | 0 | 0 | 30 | 1425 | 0 | 150 | 95 | 0 |
| pokeROOF0>>ROOF1 | 20 | 0 | 0 | 30 | 370 | 0 | 50 | 20 | 0 |
| pokeROOF0>>ROOF2 | 50 | 0 | 0 | 20 | 140 | 0 | 0 | 0 | 0 |
| pokeROOF0>>ROOF3 | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeROOF0>>STONEB0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeROOF0>>TIMBER | 20 | 0 | 0 | 855 | 730 | 0 | 290 | 10 | 0 |
| pokeROOF0>>TRIM | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 |
| pokeROOF0>>WALL0 | 25 | 0 | 0 | 80 | 990 | 0 | 40 | 0 | 0 |
| pokeROOF0>>WALL1 | 0 | 0 | 0 | 5 | 120 | 0 | 10 | 0 | 0 |
| pokeROOF0>>WALL2 | 0 | 0 | 0 | 0 | 70 | 0 | 0 | 0 | 0 |
| pokeROOF1>>CHIMNEY | 0 | 0 | 0 | 20 | 10 | 0 | 20 | 25 | 0 |
| pokeROOF1>>MORTAR | 0 | 0 | 0 | 0 | 30 | 0 | 0 | 0 | 0 |
| pokeROOF1>>ROOF0 | 5 | 0 | 0 | 0 | 300 | 0 | 65 | 40 | 0 |
| pokeROOF1>>ROOF1 | 5 | 0 | 0 | 0 | 150 | 0 | 20 | 0 | 0 |
| pokeROOF1>>ROOF2 | 0 | 0 | 0 | 0 | 20 | 0 | 0 | 0 | 0 |
| pokeROOF1>>STONEB0 | 0 | 0 | 0 | 0 | 30 | 0 | 0 | 0 | 0 |
| pokeROOF1>>TIMBER | 0 | 0 | 0 | 100 | 100 | 0 | 70 | 10 | 0 |
| pokeROOF1>>WALL0 | 0 | 0 | 0 | 20 | 130 | 0 | 20 | 0 | 0 |
| pokeROOF2>>CHIMNEY | 0 | 0 | 0 | 5 | 0 | 0 | 10 | 0 | 0 |
| pokeROOF2>>MORTAR | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeROOF2>>ROOF0 | 20 | 0 | 0 | 0 | 220 | 0 | 20 | 0 | 0 |
| pokeROOF2>>ROOF1 | 10 | 0 | 0 | 0 | 30 | 0 | 15 | 0 | 0 |
| pokeROOF2>>ROOF2 | 10 | 0 | 0 | 15 | 10 | 0 | 20 | 0 | 0 |
| pokeROOF2>>STONEB0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeROOF2>>TIMBER | 0 | 0 | 0 | 20 | 90 | 0 | 30 | 0 | 0 |
| pokeROOF2>>WALL0 | 0 | 0 | 0 | 0 | 130 | 0 | 10 | 0 | 0 |
| pokeROOF2>>WALL2 | 0 | 0 | 0 | 0 | 10 | 0 | 10 | 0 | 0 |
| pokeSTONE1>>STONE | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 10 |
| pokeSTONE1>>STONE1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 45 |
| pokeSTONE2>>STONE2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 5 |
| pokeSTONE>>STONE1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 30 |
| pokeSTONEB0>>ROOF0 | 0 | 0 | 0 | 0 | 255 | 0 | 0 | 0 | 0 |
| pokeSTONEB0>>ROOF1 | 0 | 0 | 0 | 0 | 60 | 0 | 0 | 0 | 0 |
| pokeSTONEB0>>ROOF2 | 0 | 0 | 0 | 0 | 65 | 0 | 0 | 0 | 0 |
| pokeSTONEB0>>TIMBER | 0 | 0 | 0 | 0 | 70 | 0 | 0 | 0 | 0 |
| pokeSTONEB0>>WALL0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeSTONEB1>>ROOF0 | 0 | 0 | 0 | 0 | 20 | 0 | 0 | 0 | 0 |
| pokeSTONEB1>>ROOF1 | 0 | 0 | 0 | 0 | 45 | 0 | 0 | 0 | 0 |
| pokeSTONEB1>>TIMBER | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeSTONEB2>>ROOF0 | 0 | 0 | 0 | 0 | 25 | 0 | 0 | 0 | 0 |
| pokeSTONEB2>>ROOF1 | 0 | 0 | 0 | 0 | 20 | 0 | 0 | 0 | 0 |
| pokeSTONEB2>>ROOF2 | 0 | 0 | 0 | 0 | 75 | 0 | 0 | 0 | 0 |
| pokeTIMBER>>CHIMNEY | 0 | 0 | 0 | 0 | 0 | 0 | 80 | 0 | 0 |
| pokeTIMBER>>ROOF0 | 750 | 0 | 0 | 1080 | 1480 | 0 | 980 | 560 | 0 |
| pokeTIMBER>>ROOF1 | 80 | 0 | 0 | 215 | 275 | 0 | 225 | 265 | 0 |
| pokeTIMBER>>ROOF2 | 85 | 0 | 0 | 110 | 165 | 0 | 120 | 75 | 0 |
| pokeTIMBER>>TIMBER | 670 | 0 | 0 | 1350 | 645 | 0 | 1130 | 600 | 1695 |
| pokeTIMBER>>TRIM | 0 | 0 | 0 | 25 | 0 | 0 | 0 | 0 | 0 |
| pokeTIMBER>>WALL0 | 30 | 0 | 0 | 115 | 0 | 0 | 145 | 15 | 0 |
| pokeTIMBER>>WALL1 | 0 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 0 |
| pokeTIMBER>>WALL2 | 0 | 0 | 0 | 0 | 20 | 0 | 10 | 0 | 0 |
| pokeTRIM>>CHIMNEY | 0 | 0 | 0 | 200 | 0 | 0 | 0 | 0 | 0 |
| pokeTRIM>>ROOF0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL0>>CHIMNEY | 0 | 0 | 0 | 10 | 10 | 0 | 0 | 0 | 0 |
| pokeWALL0>>ROOF0 | 420 | 0 | 0 | 270 | 1630 | 430 | 675 | 405 | 0 |
| pokeWALL0>>ROOF1 | 105 | 0 | 0 | 85 | 260 | 115 | 20 | 80 | 0 |
| pokeWALL0>>ROOF2 | 95 | 0 | 0 | 35 | 165 | 125 | 90 | 30 | 0 |
| pokeWALL0>>TIMBER | 30 | 0 | 0 | 480 | 10 | 0 | 55 | 30 | 0 |
| pokeWALL0>>WALL0 | 0 | 0 | 1665 | 0 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL0>>WALL1 | 0 | 0 | 240 | 0 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL0>>WALL2 | 0 | 0 | 150 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeWALL1>>ROOF0 | 45 | 0 | 0 | 0 | 230 | 5 | 20 | 0 | 0 |
| pokeWALL1>>ROOF1 | 220 | 0 | 0 | 210 | 135 | 145 | 130 | 110 | 0 |
| pokeWALL1>>TIMBER | 10 | 0 | 0 | 35 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL1>>WALL0 | 0 | 0 | 225 | 0 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL2>>ROOF0 | 55 | 0 | 0 | 10 | 185 | 10 | 65 | 15 | 0 |
| pokeWALL2>>ROOF1 | 0 | 0 | 0 | 0 | 10 | 45 | 0 | 0 | 0 |
| pokeWALL2>>ROOF2 | 125 | 0 | 0 | 40 | 90 | 215 | 65 | 20 | 0 |
| pokeWALL2>>TIMBER | 0 | 0 | 0 | 25 | 40 | 0 | 20 | 0 | 0 |
| pokeWALL2>>WALL0 | 0 | 0 | 195 | 0 | 0 | 10 | 5 | 0 | 0 |
| pokeWALL2>>WALL2 | 0 | 0 | 15 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightCHIMNEY~SNOWCAP | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 0 | 0 |
| zfightDARK~GLASS | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightGLASS~DARK | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightRAIL~TRIM | 0 | 0 | 0 | 390 | 0 | 0 | 0 | 0 | 0 |
| zfightROAD~SKIRT | 25 | 20 | 20 | 0 | 0 | 0 | 0 | 15 | 0 |
| zfightROAD~STONEB0 | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightROAD~STONEB1 | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightROOF0~ROOF1 | 0 | 0 | 60 | 0 | 10 | 0 | 0 | 0 | 0 |
| zfightROOF0~ROOF2 | 0 | 0 | 0 | 0 | 10 | 5 | 0 | 0 | 0 |
| zfightROOF0~ROOF3 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightROOF1~ROOF2 | 0 | 0 | 10 | 0 | 0 | 10 | 0 | 0 | 0 |
| zfightROOF2~ROOF0 | 0 | 0 | 0 | 0 | 5 | 0 | 0 | 0 | 0 |
| zfightROOF2~ROOF3 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightSHUTTER~RAIL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 65 | 0 |
| zfightSTONEB0~STEP | 20 | 0 | 0 | 0 | 10 | 0 | 5 | 0 | 0 |
| zfightSTONEB0~WALL0 | 490 | 0 | 0 | 0 | 0 | 0 | 0 | 160 | 0 |
| zfightSTONEB1~STEP | 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightSTONEB1~STONEB0 | 25 | 0 | 0 | 10 | 5 | 0 | 10 | 20 | 0 |
| zfightSTONEB1~WALL1 | 80 | 0 | 0 | 0 | 0 | 0 | 0 | 50 | 0 |
| zfightSTONEB2~STONEB0 | 60 | 0 | 0 | 0 | 10 | 50 | 15 | 0 | 0 |
| zfightSTONEB2~WALL2 | 70 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 |
| zfightSTONE~WALL0 | 0 | 25 | 0 | 0 | 5 | 0 | 0 | 0 | 0 |
| zfightSTONE~WALL1 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightTIMBER~RAIL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 55 | 0 |
| zfightTIMBER~ROOF0 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 |
| zfightTIMBER~TRIM | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 |
| zfightWALL0~GLASS | 0 | 0 | 15 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL0~WALL1 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL0~WALL2 | 0 | 0 | 0 | 0 | 0 | 25 | 0 | 0 | 0 |
| zfightWALL1~DARK | 0 | 0 | 0 | 120 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL1~GLASS | 0 | 0 | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| zfightWALL1~WALL0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL2~DARK | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 |
| zfightWALL2~GLASS | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | 0 |

## Worst examples per world (10 per check class, structural first; line = line in the jsonl for e2e/r14-focus.mjs)

### bay

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-thin | ground:DARK | near | 1 | 938 | 1497 | -38.753, 0.188, 8.672 | 0.001 | width 6.8 mm |
| crack | gap-thin | ground:DARK | near | 1 | 938 | 1499 | -38.753, 0.172, 8.672 | 0.001 | width 6.8 mm |
| crack | gap-thin | ground:DARK | near | 1 | 938 | 1500 | -38.752, 0.188, 8.672 | 0.001 | width 6.8 mm |
| crack | gap-wide | cell:WALL0 | mid | 26 | 56 | 22984 | 18.898, 0.65, 16.952 | 0.006 | width 40.8 mm |
| crack | gap-wide | cell:ROOF0 | near | 3 | 835 | 3318 | 19.589, 6.889, -21.075 | 0.00596 | width 40.5 mm |
| crack | gap-wide | cell:ROOF0 | near | 3 | 835 | 3319 | 19.583, 6.889, -21.074 | 0.00596 | width 40.5 mm |
| degenerate | normal-flipped-vs-winding | cell:STONEB0 | near | 39 | 1018 | 32778 | -32.046, 0.202, -9.533 | -0.31732 |  |
| degenerate | normal-flipped-vs-winding | cell:STONEB0 | near | 9 | 877 | 8244 | 17.819, 0.13, -22.92 | -0.55274 |  |
| degenerate | normal-flipped-vs-winding | cell:STONEB0 | near | 9 | 877 | 8245 | 17.318, 0.174, -22.856 | -0.59003 |  |
| degenerate | zero-area | ground:ROAD | near | 11 | 1044 | 10218 | 29.122, 0.091, 18.404 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 11 | 1044 | 10219 | 28.941, 0.113, 18.352 | 0 |  |
| degenerate | zero-area | ground:ROAD | mid | 11 | 1044 | 10369 | 29.122, 0.091, 18.404 | 0 |  |
| floating | detached-part | cell:ROOF0 | far | 28 | 593 | 25847 | -17.428, 2.573, -29.761 | 0.05683 | 192 tris, gap 386 mm |
| floating | detached-part | cell:TIMBER | far | 7 | 15 | 7029 | -10.184, 1.992, 1.683 | 0.04946 | 2 tris, gap 336 mm |
| floating | detached-part | cell:TIMBER | far | 7 | 15 | 7032 | -10.184, 2.643, 1.683 | 0.04946 | 2 tris, gap 336 mm |
| hole | open-edge | cell:ROOF1 | far | 47 | 501 | 38524 | 15.189, 1.33, 14.183 | 1.53978 |  |
| hole | open-edge | cell:ROOF1 | far | 47 | 501 | 38523 | 15.147, 1.33, 14.225 | 1.52867 |  |
| hole | open-edge | cell:PLANK | far | 26 | 627 | 22508 | -3.589, 2.263, 9.978 | 1.48429 |  |
| hole | open-edge-facing-down | ground:STONE | near | 19 | 37 | 17340 | 9.708, 1.43, -7.087 | 1.02383 |  |
| hole | open-edge-facing-down | ground:STONE | mid | 19 | 37 | 17409 | 9.708, 1.43, -7.087 | 1.02383 |  |
| hole | open-edge-facing-down | ground:STONE | far | 19 | 37 | 17478 | 9.708, 1.43, -7.087 | 1.02383 |  |
| inverted | outer-face-into-solid | cell:WALL0 | mid | 28 | 593 | 25737 | -18.721, 1.95, -29.418 | 0.59102 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 4 | 96 | 4378 | -30.467, 0.131, 0.675 | 0.5863 | meets back of cell:MORTAR |
| inverted | outer-face-into-solid | cell:STONEB0 | mid | 37 | 1401 | 31520 | -5.418, 1.439, -14.422 | 0.58344 | meets back of cell:MORTAR |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | near | 1 | 449 | 1913 | -7.712, 4.375, 7.551 | 0.02546 | crosses cellq735s6 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | near | 27 | 885 | 23588 | -10.369, 2.043, 24.005 | 0.02479 | crosses cellq827s3 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | near | 17 | 1207 | 16274 | -1.545, 3.603, 1.955 | 0.02406 | crosses cellq1563s4 CHIMNEY |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 17 | 1207 | 16479 | -1.57, 3.544, 1.723 | 0.01444 | crosses cellq614s4 WALL0 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | near | 17 | 1207 | 16272 | -1.546, 3.583, 1.905 | 0.01107 | crosses cellq614s4 WALL0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 15 | 992 | 14302 | 8.686, 2.445, -14.608 | 0.04875 | crosses cellq1342s3 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 16 | 1460 | 15120 | -22.229, 2.8, -7.138 | 0.04444 | crosses cellq1459s4 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 16 | 1460 | 15121 | -22.247, 2.786, -7.173 | 0.04196 | crosses cellq1461s4 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 47 | 501 | 38443 | 13.638, 2.278, 13.728 | 0.02865 | crosses cellq1555s3 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 47 | 501 | 38285 | 13.539, 2.316, 13.75 | 0.02193 | crosses cellq1555s3 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 16 | 645 | 15370 | -20.239, 1.538, -14.871 | 0.00774 | crosses cellq644s2 ROOF1 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 14 | 1590 | 12943 | 21.881, 1.726, 3.68 | 0.0228 | crosses cellq379s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 10 | 774 | 9908 | 28.206, 2.838, 17.915 | 0.0168 | crosses cellq894s4 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 30 | 514 | 27435 | -18.06, 2.278, -3.992 | 0.01312 | crosses cellq513s3 ROOF2 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | far | 15 | 774 | 13627 | -14.652, 2.143, -36.27 | 0.01257 | crosses cellq773s3 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | mid | 15 | 774 | 13563 | -14.455, 2.358, -36.276 | 0.00975 | crosses cellq773s3 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 15 | 774 | 13384 | -14.357, 2.475, -36.28 | 0.00825 | crosses cellq773s3 TIMBER |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 18 | 1608 | 17233 | -4.846, 2.333, -14.111 | 0.01464 | crosses cellq768s3 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 15 | 992 | 14301 | 8.737, 2.381, -14.682 | 0.0115 | crosses cellq300s3 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 15 | 992 | 14031 | 8.693, 2.442, -14.556 | 0.00816 | crosses cellq300s3 WALL0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | near | 28 | 1829 | 24755 | -13.978, 1.152, -31.817 | 0.01044 | crosses cellq1830s2 ROOF0 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | near | 36 | 415 | 31051 | -16.61, 3.306, 6.37 | 0.01704 | crosses cellq568s3 ROOF1 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 39 | 753 | 32664 | 23.197, 1.979, -9.337 | 0.01745 | crosses cellq1110s3 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 14 | 1590 | 13119 | 21.818, 1.696, 3.622 | 0.01611 | crosses cellq61s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | near | 14 | 1590 | 12939 | 21.881, 1.744, 3.675 | 0.01543 | crosses cellq61s2 ROOF0 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | mid | 39 | 753 | 32665 | 23.139, 1.96, -9.304 | 0.01939 | crosses cellq752s3 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | near | 39 | 753 | 32468 | 23.174, 2.004, -9.235 | 0.01 | crosses cellq752s3 ROOF1 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | near | 14 | 1590 | 12938 | 21.892, 1.701, 3.573 | 0.01807 | crosses cellq379s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 14 | 1590 | 13118 | 21.742, 1.656, 3.476 | 0.01632 | crosses cellq379s2 ROOF2 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 49 | 642 | 40271 | 15.641, 1.913, 15.191 | 0.15226 | crosses cellq642s3 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 25 | 51 | 22132 | 10.145, 1.607, 4.629 | 0.15097 | crosses cellq51s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 9 | 326 | 8995 | 9.457, 1.932, -13.596 | 0.04508 | crosses cellq326s3 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 28 | 1829 | 24949 | -14.358, 0.632, -31.057 | 0.08388 | crosses cellq1829s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 9 | 326 | 8994 | 8.963, 1.932, -13.898 | 0.05832 | crosses cellq326s3 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 25 | 51 | 22130 | 10.806, 1.607, 4.869 | 0.03472 | crosses cellq51s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 49 | 14 | 39857 | 14.754, 2.582, -3.096 | 0.15446 | crosses cellq14s3 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 1 | 1408 | 1315 | 21.856, 1.282, 5.576 | 0.09949 | crosses cellq1408s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 37 | 812 | 32260 | -25.354, 1.607, 10.41 | 0.09528 | crosses cellq812s3 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 1 | 1408 | 935 | 22.146, 1.466, 4.517 | 0.10845 | crosses cellq1409s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 1 | 1186 | 2396 | 10.685, 1.387, 11.16 | 0.1008 | crosses cellq1150s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 46 | 540 | 37547 | -3.538, 3.332, -2.876 | 0.09207 | crosses cellq1038s4 TIMBER |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 4 | 96 | 4359 | -30.408, 1.201, 0.595 | 0.01514 | crosses cellq96s3 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 11 | 69 | 10692 | -28.462, 1.526, -11.773 | 0.01512 | crosses cellq69s3 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 29 | 725 | 25955 | -19.996, 0.898, -18.344 | 0.01481 | crosses cellq725s2 WALL0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 7 | 463 | 6469 | -23.771, 0.825, -21.009 | 0.13609 | crosses cellq463s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | near | 7 | 463 | 6202 | -23.771, 0.925, -21.01 | 0.12508 | crosses cellq463s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 22 | 1314 | 18983 | -24.812, 0.5, -17.425 | 0.1024 | crosses cellq1314s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 49 | 642 | 40272 | 16.772, 1.733, 14.757 | 0.04293 | crosses cellq642s3 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 49 | 642 | 40164 | 16.639, 1.733, 14.802 | 0.02671 | crosses cellq642s3 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 9 | 690 | 9345 | 4.753, 1.573, -27.416 | 0.01016 | crosses cellq690s3 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 1 | 1408 | 1314 | 21.857, 1.15, 5.575 | 0.11036 | crosses cellq1408s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 41 | 597 | 35947 | 5, 1.083, -33.466 | 0.09275 | crosses cellq597s3 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 41 | 597 | 35829 | 4.532, 1.192, -33.562 | 0.05499 | crosses cellq597s3 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 22 | 1314 | 18986 | -24.665, 0.918, -18.251 | 0.15497 | crosses cellq172s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 22 | 1314 | 18833 | -24.665, 0.918, -18.251 | 0.12049 | crosses cellq172s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 46 | 540 | 37546 | -3.59, 3.489, -2.915 | 0.042 | crosses cellq1038s4 TIMBER |
| poke | WALL1>>ROOF0 | cell:WALL1 | far | 49 | 642 | 40270 | 16.064, 1.733, 14.972 | 0.24036 | crosses cellq642s3 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | mid | 49 | 642 | 40162 | 16.157, 1.733, 14.975 | 0.06971 | crosses cellq642s3 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 49 | 642 | 40001 | 16.089, 1.863, 15.02 | 0.06582 | crosses cellq642s3 ROOF0 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 28 | 1829 | 24891 | -14.298, 0.5, -30.902 | 0.17522 | crosses cellq1829s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 25 | 51 | 22070 | 10.501, 1.475, 4.769 | 0.09037 | crosses cellq51s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 28 | 1829 | 24948 | -14.356, 0.5, -31.059 | 0.05806 | crosses cellq1829s2 ROOF1 |
| poke | WALL1>>TIMBER | cell:WALL1 | mid | 13 | 1068 | 11894 | -31.435, 0.5, -19.925 | 0.01549 | crosses cellq1068s2 TIMBER |
| poke | WALL1>>TIMBER | cell:WALL1 | near | 13 | 1068 | 11755 | -31.386, 0.6, -19.94 | 0.00537 | crosses cellq1068s2 TIMBER |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 36 | 415 | 31221 | -15.533, 2.492, 7.477 | 0.03834 | crosses cellq415s3 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 37 | 812 | 32161 | -25.396, 1.517, 10.249 | 0.02844 | crosses cellq812s3 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 36 | 415 | 31317 | -15.524, 2.383, 7.687 | 0.01737 | crosses cellq415s3 ROOF0 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 49 | 14 | 39856 | 14.754, 2.383, -3.094 | 0.15253 | crosses cellq14s3 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | near | 41 | 597 | 35633 | 4.68, 1.257, -33.328 | 0.11513 | crosses cellq597s3 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 37 | 812 | 32258 | -25.355, 1.408, 10.41 | 0.09437 | crosses cellq812s3 ROOF2 |
| zfight | ROAD~SKIRT | ground:ROAD | far | 9 | 877 | 8534 | 17.881, 0.14, -23.085 | 0.0467 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | near | 45 | 963 | 36764 | -26.335, 0.302, 22.863 | 0.02326 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | mid | 45 | 963 | 36934 | -26.335, 0.302, 22.863 | 0.02326 | cell:SKIRT |
| zfight | ROAD~STONEB0 | ground:ROAD | near | 25 | 51 | 21847 | 10.058, 1.175, 4.174 | 0.01852 | cell:STONEB0 |
| zfight | ROAD~STONEB0 | ground:ROAD | mid | 25 | 51 | 22069 | 10.058, 1.175, 4.174 | 0.01852 | cell:STONEB0 |
| zfight | ROAD~STONEB0 | ground:ROAD | far | 25 | 51 | 22129 | 10.058, 1.175, 4.174 | 0.01852 | cell:STONEB0 |
| zfight | ROAD~STONEB1 | ground:ROAD | far | 25 | 51 | 22128 | 11.284, 1.175, 4.732 | 0.01763 | cell:STONEB1 |
| zfight | ROAD~STONEB1 | ground:ROAD | near | 25 | 51 | 21845 | 11.284, 1.175, 4.732 | 0.01761 | cell:STONEB1 |
| zfight | ROAD~STONEB1 | ground:ROAD | mid | 25 | 51 | 22068 | 11.284, 1.175, 4.732 | 0.01761 | cell:STONEB1 |
| zfight | STONEB0~STEP | cell:STONEB0 | mid | 21 | 954 | 18655 | -0.08, 0.792, -14.166 | 0.00018 | cell:STEP |
| zfight | STONEB0~STEP | cell:STONEB0 | mid | 39 | 1018 | 33124 | -32.041, 0.204, -9.531 | 0.00009 | cell:STEP |
| zfight | STONEB0~STEP | cell:STONEB0 | near | 21 | 954 | 18471 | -0.089, 0.792, -14.162 | 0.00004 | cell:STEP |
| zfight | STONEB0~WALL0 | cell:STONEB0 | near | 47 | 501 | 38281 | 14.433, 0.85, 12.882 | 0.01196 | cell:WALL0 |
| zfight | STONEB0~WALL0 | cell:STONEB0 | mid | 47 | 501 | 38438 | 14.433, 0.85, 12.882 | 0.01196 | cell:WALL0 |
| zfight | STONEB0~WALL0 | cell:STONEB0 | near | 40 | 1275 | 34731 | -4.989, 0.525, 29.027 | 0.00871 | cell:WALL0 |
| zfight | STONEB1~STEP | cell:STONEB1 | mid | 23 | 347 | 20769 | -29.287, 0.135, 2.413 | 0.00014 | cell:STEP |
| zfight | STONEB1~STEP | cell:STONEB1 | mid | 40 | 1275 | 34959 | -5.474, 0.195, 29.617 | 0.00007 | cell:STEP |
| zfight | STONEB1~STEP | cell:STONEB1 | near | 23 | 347 | 20535 | -29.374, 0.13, 2.915 | 0.00005 | cell:STEP |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 23 | 347 | 20536 | -29.428, 0.126, 3.174 | 0.00005 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 3 | 519 | 2822 | 16.559, 0.386, 19.102 | 0.00001 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 13 | 1068 | 11754 | -31.276, 0.15, -19.962 | 0.00001 | cell:STONEB0 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | near | 22 | 974 | 19234 | -6.246, 1.5, -9.649 | 0.0147 | cell:WALL1 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | mid | 22 | 974 | 19490 | -6.246, 1.5, -9.649 | 0.0147 | cell:WALL1 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | near | 30 | 8 | 26734 | -6.765, 1.175, -3.52 | 0.01305 | cell:WALL1 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 26 | 627 | 22262 | -4.4, 1.175, 10.098 | 0.00027 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 49 | 642 | 39998 | 16.502, 0.85, 14.749 | 0.00025 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 40 | 694 | 34197 | 5.509, 0.2, -30.425 | 0.00023 | cell:STONEB0 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | mid | 49 | 642 | 40159 | 16.772, 0.85, 14.815 | 0.00201 | cell:WALL2 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | mid | 40 | 694 | 34403 | 5.554, 0.2, -30.139 | 0.00176 | cell:WALL2 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | mid | 28 | 593 | 25716 | -19.531, 0.525, -28.682 | 0.00145 | cell:WALL2 |
| zfight | STONE~WALL1 | ground:STONE | near | 25 | 51 | 21846 | 10.485, 1.169, 4.764 | 0.00444 | cell:WALL1 |

### reddust

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-thin | cell:ROOF1 | near | 4 | 1066 | 4208 | 6.828, 1.009, -24.93 | 0.001 | width 6.8 mm |
| crack | gap-thin | cell:ROOF0 | mid | 5 | 465 | 5847 | -18.322, 2.043, 16.395 | 0.001 | width 6.8 mm |
| crack | gap-thin | cell:ROOF0 | mid | 5 | 561 | 6401 | -1.757, 3.781, -7.452 | 0.001 | width 6.8 mm |
| crack | gap-wide | cell:DARK | near | 30 | 212 | 34560 | -23.636, 0.364, -22.633 | 0.0059 | width 40.1 mm |
| crack | gap-wide | ground:ROAD | far | 47 | 1369 | 53882 | -11.337, 1.324, 2.613 | 0.0059 | width 40.2 mm |
| crack | gap-wide | ground:ROAD | far | 47 | 1369 | 53883 | -11.299, 1.324, 2.647 | 0.0059 | width 40.2 mm |
| degenerate | normal-flipped-vs-winding | ground:STONE | near | 12 | 889 | 13171 | -9.685, 0.991, -19.173 | -0.99975 |  |
| degenerate | normal-flipped-vs-winding | ground:STONE | mid | 12 | 889 | 13403 | -9.685, 0.991, -19.173 | -0.99975 |  |
| degenerate | normal-flipped-vs-winding | ground:STONE | far | 12 | 889 | 13635 | -9.685, 0.991, -19.173 | -0.99975 |  |
| degenerate | zero-area | ground:STONE | near | 2 | 238 | 1876 | 3.564, 0.991, 10.271 | 0 |  |
| degenerate | zero-area | ground:STONE | near | 2 | 238 | 1877 | 3.411, 0.975, 10.357 | 0 |  |
| degenerate | zero-area | ground:STONE | near | 2 | 238 | 1878 | 3.411, 0.975, 10.357 | 0 |  |
| floating | detached-part | cell:RIB | near | 24 | 973 | 29279 | 9.253, 4.802, 32.977 | 0.39243 | 10 tris, gap 2669 mm |
| floating | detached-part | cell:AWNING | near | 45 | 1340 | 52254 | 16.347, 1.195, 34.022 | 0.37129 | 24 tris, gap 2525 mm |
| floating | detached-part | cell:AWNING | near | 0 | 1386 | 98 | -23.453, 1.195, -21.456 | 0.36955 | 24 tris, gap 2513 mm |
| hole | open-edge | cell:ROOF2 | far | 36 | 863 | 42494 | 22.36, 1.304, 35.034 | 1.68694 |  |
| hole | open-edge | cell:ROOF2 | far | 36 | 863 | 42493 | 22.087, 1.304, 34.485 | 1.58119 |  |
| hole | open-edge | ground:ROAD | near | 25 | 567 | 29684 | 3.378, 0.02, -34.327 | 1.28104 |  |
| hole | open-edge-facing-down | stilt:DARK | mid | 36 | 863 | 42229 | 21.46, 0.646, 34.714 | 1.18857 |  |
| hole | open-edge-facing-down | stilt:DARK | near | 36 | 863 | 41973 | 22.345, 0.646, 34.402 | 1.11785 |  |
| hole | open-edge-facing-down | stilt:DARK | mid | 36 | 863 | 42230 | 22.345, 0.646, 34.402 | 1.11785 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | far | 18 | 1230 | 23272 | 19.479, 0.655, -2.597 | 0.59546 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:WALL0 | mid | 18 | 1676 | 22508 | 8.669, 0.98, -17.157 | 0.59536 | meets back of cell:TIMBER |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 19 | 1464 | 24102 | 12.346, 0.784, -12.48 | 0.59141 | meets back of cell:WALL0 |
| zfight | DARK~GLASS | cell:DARK | near | 7 | 1477 | 9427 | -12.407, 1.644, -10.08 | 0.00547 | cell:GLASS |
| zfight | DARK~GLASS | cell:DARK | mid | 7 | 1477 | 9637 | -12.407, 1.644, -10.08 | 0.00547 | cell:GLASS |
| zfight | GLASS~DARK | cell:GLASS | near | 31 | 236 | 36171 | 8.423, 1.326, -0.126 | 0.0005 | cell:DARK |
| zfight | GLASS~DARK | cell:GLASS | mid | 31 | 236 | 36410 | 8.423, 1.326, -0.126 | 0.0005 | cell:DARK |
| zfight | ROAD~SKIRT | ground:ROAD | near | 34 | 955 | 39060 | -20.256, 0.663, 17.089 | 0.00841 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | mid | 34 | 955 | 39269 | -20.256, 0.663, 17.089 | 0.00841 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | far | 14 | 245 | 16522 | 15.352, 0.865, -9.686 | 0.00616 | cell:SKIRT |
| zfight | STONE~WALL0 | ground:STONE | near | 21 | 551 | 25435 | 11.061, 0.35, -26.711 | 0.00209 | cell:WALL0 |
| zfight | STONE~WALL0 | ground:STONE | mid | 21 | 551 | 25686 | 11.095, 0.322, -26.57 | 0.00134 | cell:WALL0 |
| zfight | STONE~WALL0 | ground:STONE | mid | 44 | 62 | 50036 | 21.912, 0.333, 14.986 | 0.00126 | cell:WALL0 |

### kelp

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-thin | cell:WALL0 | near | 8 | 296 | 5997 | 31.16, 0.45, -18.251 | 0.001 | width 6.8 mm |
| crack | gap-thin | cell:WALL0 | near | 12 | 1523 | 8965 | -11.208, 1.775, 4.743 | 0.001 | width 6.8 mm |
| crack | gap-thin | cell:WALL0 | near | 12 | 88 | 9253 | -13.599, 0.95, 20.821 | 0.001 | width 6.8 mm |
| crack | gap-wide | cell:WALL1 | near | 14 | 746 | 11151 | -32.249, 0.775, -1.138 | 0.00597 | width 40.6 mm |
| crack | gap-wide | cell:WALL0 | near | 16 | 1450 | 13509 | -39.157, 0.625, 1.084 | 0.00597 | width 40.6 mm |
| crack | gap-wide | cell:WALL1 | near | 14 | 746 | 11146 | -32.25, 0.625, -1.14 | 0.00596 | width 40.5 mm |
| degenerate | normal-flipped-vs-winding | ground:SIDEWALK | near | 5 | 1251 | 3297 | 17.828, 0.625, 15.763 | -0.98827 |  |
| degenerate | normal-flipped-vs-winding | ground:SIDEWALK | mid | 5 | 1251 | 3465 | 17.828, 0.625, 15.763 | -0.98827 |  |
| degenerate | normal-flipped-vs-winding | ground:SIDEWALK | far | 5 | 1251 | 3633 | 17.828, 0.625, 15.763 | -0.98827 |  |
| degenerate | zero-area | ground:SIDEWALK | near | 9 | 509 | 6551 | -22.457, 0.351, -5.012 | 0 |  |
| degenerate | zero-area | ground:SIDEWALK | near | 9 | 509 | 6552 | -22.287, 0.351, -5.185 | 0 |  |
| degenerate | zero-area | ground:SIDEWALK | near | 9 | 509 | 6553 | -22.436, 0.351, -5.172 | 0 |  |
| floating | detached-part | cell:GLASS | far | 45 | 792 | 35882 | -19.26, 1.014, 3.251 | 0.11944 | 24 tris, gap 812 mm |
| floating | detached-part | cell:GLASS | far | 49 | 1026 | 40226 | 22.542, 1.014, -0.348 | 0.11586 | 24 tris, gap 788 mm |
| floating | detached-part | cell:GLASS | far | 49 | 1026 | 40228 | 22.542, 1.664, -0.348 | 0.11586 | 24 tris, gap 788 mm |
| hole | open-edge | cell:WALL0 | far | 49 | 1026 | 40181 | 22.688, 0.81, -1.242 | 1.42086 |  |
| hole | open-edge | ground:SIDEWALK | near | 0 | 1299 | 786 | 6.163, 0.07, -42.853 | 1.38656 |  |
| hole | open-edge | ground:SIDEWALK | mid | 0 | 1299 | 824 | 6.163, 0.07, -42.853 | 1.38656 |  |
| hole | open-edge-facing-down | cell:WALL2 | mid | 3 | 1131 | 1972 | -14.915, 0.87, 2.442 | 1.08364 |  |
| hole | open-edge-facing-down | cell:WALL0 | near | 3 | 1131 | 1744 | -14.168, 0.95, 2.494 | 1.07939 |  |
| hole | open-edge-facing-down | cell:WALL0 | mid | 3 | 1131 | 1979 | -14.167, 0.87, 2.493 | 1.07934 |  |
| inverted | outer-face-into-solid | cell:WALL0 | mid | 18 | 1495 | 15549 | 31.744, 0.538, 12.828 | 0.58891 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:WALL0 | mid | 13 | 1303 | 10528 | -14.26, 0.538, -37.243 | 0.58744 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:ROOF1 | mid | 14 | 1053 | 12389 | 1.554, 1.35, 19.15 | 0.58523 | meets back of cell:WALL0 |
| poke | WALL0>>WALL0 | cell:WALL0 | near | 49 | 1026 | 39913 | 23.006, 0.85, -1.713 | 0.13447 | crosses cellq1025s1 WALL0 |
| poke | WALL0>>WALL0 | cell:WALL0 | near | 45 | 8 | 35212 | -19.343, 0.85, 10.005 | 0.12621 | crosses cellq147s1 WALL0 |
| poke | WALL0>>WALL0 | cell:WALL0 | near | 37 | 993 | 30362 | 12.826, 0.2, -27.827 | 0.1262 | crosses cellq86s1 WALL0 |
| poke | WALL0>>WALL1 | cell:WALL0 | near | 49 | 1026 | 39914 | 22.979, 0.85, 0.071 | 0.13865 | crosses cellq1027s1 WALL1 |
| poke | WALL0>>WALL1 | cell:WALL0 | near | 20 | 767 | 18465 | 17.467, 0.2, 29.791 | 0.12936 | crosses cellq1110s1 WALL1 |
| poke | WALL0>>WALL1 | cell:WALL0 | near | 35 | 772 | 28436 | 12.581, 0.85, 4.485 | 0.11399 | crosses cellq773s1 WALL1 |
| poke | WALL0>>WALL2 | cell:WALL0 | far | 48 | 796 | 39116 | 3.979, 1.192, -0.645 | 0.13172 | crosses cellq567s1 WALL2 |
| poke | WALL0>>WALL2 | cell:WALL0 | far | 5 | 1110 | 4250 | 1.147, 0.867, -18.024 | 0.09258 | crosses cellq1252s1 WALL2 |
| poke | WALL0>>WALL2 | cell:WALL0 | far | 23 | 819 | 21500 | 5.249, 0.867, -20.947 | 0.08448 | crosses cellq245s1 WALL2 |
| poke | WALL1>>WALL0 | cell:WALL1 | far | 25 | 1396 | 22815 | 34.463, 0.217, 10.211 | 0.09469 | crosses cellq304s1 WALL0 |
| poke | WALL1>>WALL0 | cell:WALL1 | far | 26 | 1419 | 23811 | -10.924, 0.542, 30.889 | 0.09411 | crosses cellq1620s1 WALL0 |
| poke | WALL1>>WALL0 | cell:WALL1 | near | 26 | 1419 | 23515 | -11.022, 0.525, 31.09 | 0.0939 | crosses cellq1620s1 WALL0 |
| poke | WALL2>>WALL0 | cell:WALL2 | far | 4 | 893 | 3287 | -29.751, 0.542, -0.997 | 0.09149 | crosses cellq892s1 WALL0 |
| poke | WALL2>>WALL0 | cell:WALL2 | near | 4 | 893 | 2972 | -29.875, 0.525, -0.873 | 0.06167 | crosses cellq892s1 WALL0 |
| poke | WALL2>>WALL0 | cell:WALL2 | far | 22 | 1246 | 20554 | 29.92, 0.217, -14.716 | 0.03953 | crosses cellq704s1 WALL0 |
| poke | WALL2>>WALL2 | cell:WALL2 | near | 17 | 1054 | 14159 | 10.499, 0.525, 27.603 | 0.03309 | crosses cellq1053s1 WALL2 |
| poke | WALL2>>WALL2 | cell:WALL2 | far | 17 | 1054 | 14509 | 10.482, 0.542, 27.657 | 0.0329 | crosses cellq1053s1 WALL2 |
| poke | WALL2>>WALL2 | cell:WALL2 | mid | 17 | 1054 | 14390 | 10.506, 0.398, 27.61 | 0.00842 | crosses cellq1053s1 WALL2 |
| zfight | ROAD~SKIRT | ground:ROAD | near | 39 | 1416 | 30937 | 0.471, 0.54, 21.849 | 0.00655 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | mid | 39 | 1416 | 31092 | 0.471, 0.54, 21.849 | 0.00655 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | near | 16 | 1450 | 13555 | -38.743, 0.159, 0.421 | 0.00629 | cell:SKIRT |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | near | 7 | 293 | 5312 | 1.317, 1.675, -23.303 | 0.02216 | cell:ROOF1 |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | mid | 7 | 293 | 5388 | 1.317, 1.675, -23.303 | 0.02216 | cell:ROOF1 |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | near | 41 | 1288 | 32636 | 22.389, 1.675, 24.631 | 0.01969 | cell:ROOF1 |
| zfight | ROOF0~ROOF3 | cell:ROOF0 | near | 46 | 542 | 37411 | -18.388, 1.35, -2.468 | 0.02013 | cell:ROOF3 |
| zfight | ROOF0~ROOF3 | cell:ROOF0 | mid | 46 | 542 | 37415 | -18.388, 1.35, -2.468 | 0.02013 | cell:ROOF3 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | near | 46 | 542 | 37412 | -18.327, 1.35, -1.299 | 0.01863 | cell:ROOF2 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | mid | 46 | 542 | 37416 | -18.327, 1.35, -1.299 | 0.01863 | cell:ROOF2 |
| zfight | ROOF2~ROOF3 | cell:ROOF2 | near | 46 | 542 | 37413 | -17.787, 1.35, -1.94 | 0.01935 | cell:ROOF3 |
| zfight | ROOF2~ROOF3 | cell:ROOF2 | mid | 46 | 542 | 37417 | -17.787, 1.35, -1.94 | 0.01935 | cell:ROOF3 |
| zfight | WALL0~GLASS | cell:WALL0 | mid | 35 | 713 | 29096 | -11.161, 1.16, -9.451 | 0.00335 | cell:GLASS |
| zfight | WALL0~GLASS | cell:WALL0 | near | 41 | 1288 | 32634 | 22.421, 0.825, 25.477 | 0.00122 | cell:GLASS |
| zfight | WALL0~GLASS | cell:WALL0 | near | 41 | 1288 | 32635 | 22.421, 1.475, 25.477 | 0.00122 | cell:GLASS |
| zfight | WALL0~WALL1 | cell:WALL0 | near | 49 | 1026 | 39912 | 22.887, 0.885, -0.03 | 0.00331 | cell:WALL1 |
| zfight | WALL0~WALL1 | cell:WALL0 | mid | 49 | 1026 | 40116 | 22.887, 0.885, -0.03 | 0.00331 | cell:WALL1 |
| zfight | WALL1~GLASS | cell:WALL1 | near | 14 | 1053 | 12210 | 1.784, 1.15, 18.558 | 0.00137 | cell:GLASS |
| zfight | WALL1~WALL0 | cell:WALL1 | near | 7 | 293 | 5311 | 1.441, 0.485, -22.421 | 0.00846 | cell:WALL0 |
| zfight | WALL1~WALL0 | cell:WALL1 | mid | 7 | 293 | 5387 | 1.441, 0.485, -22.421 | 0.00846 | cell:WALL0 |
| zfight | WALL2~GLASS | cell:WALL2 | mid | 43 | 593 | 34016 | 3.637, 1.81, -1.134 | 0.00297 | cell:GLASS |

### lantern

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-thin | cell:WALL0 | mid | 0 | 27 | 200 | -24.696, 0.8, 9.503 | 0.001 | width 6.8 mm |
| crack | gap-thin | cell:WALL0 | mid | 13 | 113 | 11350 | 12.046, 0.475, 31.715 | 0.001 | width 6.8 mm |
| crack | gap-thin | cell:WALL0 | near | 19 | 198 | 14633 | -36.44, 0.405, -0.572 | 0.001 | width 6.8 mm |
| crack | gap-wide | ground:STONE | near | 27 | 1252 | 18017 | 3.008, 1.201, -12.168 | 0.00596 | width 40.6 mm |
| crack | gap-wide | ground:STONE | mid | 27 | 1252 | 18249 | 3.008, 1.201, -12.168 | 0.00596 | width 40.6 mm |
| crack | gap-wide | ground:STONE | mid | 27 | 1252 | 18255 | 3.008, 1.201, -12.162 | 0.00596 | width 40.6 mm |
| degenerate | zero-area | ground:ROAD | near | 8 | 1345 | 8704 | 10.942, 0.345, 28.631 | 0 |  |
| degenerate | zero-area | ground:ROAD | mid | 8 | 1345 | 8847 | 10.942, 0.345, 28.631 | 0 |  |
| degenerate | zero-area | ground:ROAD | far | 8 | 1345 | 8993 | 10.942, 0.345, 28.631 | 0 |  |
| floating | detached-part | cell:ROOF0 | far | 8 | 233 | 9382 | -4.543, 1.438, -23.195 | 0.07939 | 250 tris, gap 540 mm |
| floating | detached-part | cell:ROOF0 | mid | 8 | 233 | 9311 | -4.546, 1.373, -23.194 | 0.02888 | 260 tris, gap 196 mm |
| floating | detached-part | cell:CHIMNEY | far | 0 | 53 | 1254 | -17.442, 1.727, -31.371 | 0.01978 | 8 tris, gap 134 mm |
| hole | open-edge | cell:CHIMNEY | far | 19 | 198 | 14930 | -35.812, 1.193, 0.417 | 1.39789 |  |
| hole | open-edge | cell:CHIMNEY | far | 0 | 27 | 403 | -24.685, 1.946, 10.452 | 1.24914 |  |
| hole | open-edge | cell:CHIMNEY | far | 34 | 469 | 24984 | 20.249, 1.408, 15.933 | 1.24211 |  |
| hole | open-edge-facing-down | cell:DARK | near | 0 | 27 | 62 | -25.439, 0.931, 9.834 | 1.45376 |  |
| hole | open-edge-facing-down | cell:DARK | mid | 0 | 27 | 271 | -25.439, 0.931, 9.834 | 1.45376 |  |
| hole | open-edge-facing-down | cell:DARK | mid | 17 | 32 | 13444 | -1.077, 4.398, -15.824 | 1.43969 |  |
| inverted | outer-face-into-solid | cell:ROOF1 | far | 45 | 827 | 33573 | -11.865, 0.95, 26.263 | 0.59913 | meets back of cell:ROOF0 |
| inverted | outer-face-into-solid | cell:ROOF1 | far | 48 | 1406 | 36850 | -11.735, 1.051, 31.759 | 0.59799 | meets back of cell:ROOF0 |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 37 | 254 | 26869 | 29.05, 0.455, -13.45 | 0.59643 | meets back of cell:ROOF0 |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 18 | 611 | 13905 | -14.172, 1.954, 32.627 | 0.06314 | crosses cellq206s3 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | near | 6 | 0 | 7114 | -34.908, 1.937, 0.011 | 0.06123 | crosses cellq1582s2 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 6 | 0 | 7290 | -34.908, 1.937, 0.011 | 0.06123 | crosses cellq1582s2 CHIMNEY |
| poke | CHIMNEY>>ROOF0 | cell:CHIMNEY | near | 4 | 107 | 4856 | -32.259, 1.102, 13.376 | 0.01366 | crosses cellq106s2 ROOF0 |
| poke | CHIMNEY>>ROOF0 | cell:CHIMNEY | near | 7 | 915 | 7527 | -1.03, 2.24, -17.162 | 0.00837 | crosses cellq914s2 ROOF0 |
| poke | CHIMNEY>>ROOF0 | cell:CHIMNEY | mid | 7 | 915 | 7652 | -1.03, 2.24, -17.162 | 0.00837 | crosses cellq914s2 ROOF0 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 25 | 932 | 17159 | 28.902, 1.095, -3.242 | 0.02254 | crosses cellq459s2 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 46 | 256 | 34466 | 7.421, 1.752, 13.448 | 0.01641 | crosses cellq257s2 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 27 | 280 | 18719 | 5.143, 2.077, 1.62 | 0.0156 | crosses cellq1257s2 ROOF1 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 22 | 499 | 15480 | -16.271, 1.029, 25.735 | 0.05091 | crosses cellq496s2 WALL0 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 6 | 1653 | 6903 | -14.897, 2.111, -20.678 | 0.02867 | crosses cellq837s2 WALL0 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 7 | 915 | 7651 | -1.834, 2.169, -17.319 | 0.02431 | crosses cellq60s2 WALL0 |
| poke | ROOF0>>CHIMNEY | cell:ROOF0 | near | 44 | 122 | 32336 | 6.427, 2.795, -2.071 | 0.02726 | crosses cellq121s3 CHIMNEY |
| poke | ROOF0>>CHIMNEY | cell:ROOF0 | mid | 44 | 122 | 32545 | 6.427, 2.795, -2.071 | 0.02726 | crosses cellq121s3 CHIMNEY |
| poke | ROOF0>>CHIMNEY | cell:ROOF0 | near | 43 | 861 | 31561 | -6.474, 1.915, 21.597 | 0.02562 | crosses cellq860s2 CHIMNEY |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 29 | 772 | 19716 | 36.381, 1.458, 13.635 | 0.05623 | crosses cellq1289s3 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 31 | 50 | 21653 | -13.25, 1.838, -21.811 | 0.04236 | crosses cellq1710s2 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 29 | 772 | 19901 | 36.527, 1.419, 13.637 | 0.04052 | crosses cellq1289s3 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 31 | 50 | 21652 | -13.25, 1.838, -21.811 | 0.04359 | crosses cellq508s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 31 | 50 | 21811 | -13.359, 1.61, -21.736 | 0.04335 | crosses cellq508s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 29 | 772 | 19714 | 36.381, 1.458, 13.635 | 0.04238 | crosses cellq775s3 ROOF1 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 7 | 457 | 8280 | -18.51, 0.95, -30.302 | 0.03853 | crosses cellq457s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 17 | 32 | 13459 | -1.575, 1.254, -15.976 | 0.0228 | crosses cellq32s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 7 | 457 | 8564 | -18.336, 0.95, -30.341 | 0.02232 | crosses cellq457s2 ROOF2 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 31 | 50 | 21655 | -14.004, 0.897, -21.725 | 0.04295 | crosses cellq1161s1 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 13 | 113 | 11238 | 11.112, 0.625, 32.02 | 0.0326 | crosses cellq112s1 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 17 | 32 | 13154 | -2.435, 2.575, -15.985 | 0.01948 | crosses cellq35s3 TIMBER |
| poke | ROOF0>>TRIM | cell:ROOF0 | mid | 31 | 50 | 21813 | -12.949, 1.886, -21.042 | 0.02119 | crosses cellq1710s2 TRIM |
| poke | ROOF0>>TRIM | cell:ROOF0 | near | 31 | 50 | 21654 | -12.864, 2.001, -20.992 | 0.01636 | crosses cellq1710s2 TRIM |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 29 | 772 | 19718 | 37.053, 1.295, 14.02 | 0.05085 | crosses cellq1289s2 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 31 | 50 | 21656 | -14.004, 0.897, -21.725 | 0.02534 | crosses cellq1161s1 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 0 | 27 | 344 | -24.261, 1.893, 10.394 | 0.01814 | crosses cellq24s3 WALL0 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | near | 29 | 772 | 19717 | 36.66, 1.304, 12.831 | 0.04628 | crosses cellq775s2 WALL1 |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | near | 41 | 1315 | 29230 | -17.327, 0.775, -32.565 | 0.01422 | crosses cellq1312s2 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | near | 17 | 32 | 13175 | -2.851, 4.026, -15.028 | 0.01094 | crosses cellq35s6 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | near | 19 | 1297 | 14148 | -12.58, 1.101, 23.179 | 0.01068 | crosses cellq1295s2 CHIMNEY |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 17 | 32 | 13150 | -0.445, 2.575, -15.788 | 0.01911 | crosses cellq323s3 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 17 | 32 | 13157 | -0.445, 3.225, -15.788 | 0.01911 | crosses cellq323s4 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 17 | 32 | 13165 | -0.445, 3.875, -15.788 | 0.01911 | crosses cellq323s5 TIMBER |
| poke | ROOF1>>WALL0 | cell:ROOF1 | near | 22 | 10 | 15676 | -0.084, 2.201, -2.94 | 0.03329 | crosses cellq8s2 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 22 | 10 | 15892 | -0.138, 2.19, -2.933 | 0.03127 | crosses cellq8s2 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | near | 34 | 1051 | 24493 | 14.329, 1.368, -25.077 | 0.01977 | crosses cellq168s2 WALL0 |
| poke | ROOF2>>CHIMNEY | cell:ROOF2 | near | 17 | 32 | 13147 | -0.129, 1.427, -16.768 | 0.01415 | crosses cellq33s2 CHIMNEY |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | far | 44 | 122 | 32668 | 6.71, 1.607, -2.801 | 0.06404 | crosses cellq122s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 44 | 122 | 32541 | 6.006, 1.6, -2.957 | 0.01512 | crosses cellq122s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | near | 44 | 122 | 32322 | 6.168, 1.6, -2.964 | 0.00447 | crosses cellq122s2 ROOF2 |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 44 | 122 | 32328 | 6.48, 1.6, -2.033 | 0.01935 | crosses cellq121s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 44 | 122 | 32323 | 5.442, 1.6, -2.93 | 0.0084 | crosses cellq123s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 42 | 166 | 30131 | 3.213, 0.971, -25.894 | 0.00821 | crosses cellq165s1 TIMBER |
| poke | TIMBER>>ROOF0 | cell:TIMBER | near | 31 | 50 | 21649 | -13.972, 0.925, -21.764 | 0.04217 | crosses cellq1161s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 42 | 166 | 30295 | 2.968, 0.919, -25.358 | 0.0348 | crosses cellq166s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 45 | 982 | 33882 | -4.071, 0.457, 36.078 | 0.02647 | crosses cellq982s2 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 23 | 653 | 16828 | -21.837, 0.919, 5.635 | 0.13347 | crosses cellq653s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 18 | 611 | 13902 | -13.939, 1.244, 31.458 | 0.10531 | crosses cellq611s3 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 45 | 1415 | 32959 | 17.866, 0.919, 28.033 | 0.08662 | crosses cellq1415s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 7 | 457 | 8669 | -18.631, 0.982, -30.728 | 0.08179 | crosses cellq457s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | mid | 17 | 32 | 13457 | -1.403, 1.27, -16.024 | 0.07057 | crosses cellq32s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 17 | 32 | 13551 | -1.506, 1.277, -15.936 | 0.06704 | crosses cellq32s2 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 32 | 1376 | 22656 | -21.567, 1.276, -0.755 | 0.0176 | crosses cellq489s1 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 45 | 331 | 34099 | -19.891, 0.951, 29.087 | 0.01664 | crosses cellq1352s1 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 42 | 493 | 30504 | 14.086, 1.561, 3.712 | 0.01613 | crosses cellq22s1 TIMBER |
| poke | TIMBER>>TRIM | cell:TIMBER | near | 17 | 845 | 12589 | 18.008, 1.284, 4.65 | 0.03483 | crosses cellq845s2 TRIM |
| poke | TIMBER>>TRIM | cell:TIMBER | near | 49 | 1507 | 37817 | -19.751, 2.584, -6.796 | 0.02176 | crosses cellq1507s3 TRIM |
| poke | TIMBER>>TRIM | cell:TIMBER | near | 48 | 1521 | 35659 | -21.698, 1.284, 3.428 | 0.02121 | crosses cellq1521s2 TRIM |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 32 | 1376 | 22657 | -21.619, 1.253, -0.745 | 0.0124 | crosses cellq489s1 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 23 | 653 | 16693 | -20.979, 0.928, 4.749 | 0.01104 | crosses cellq1413s1 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 43 | 715 | 30826 | 27.851, 0.928, 15.238 | 0.01005 | crosses cellq639s1 WALL0 |
| poke | TIMBER>>WALL1 | cell:TIMBER | near | 21 | 1034 | 15056 | 7.073, 0.928, -27.421 | 0.00645 | crosses cellq1035s1 WALL1 |
| poke | TRIM>>CHIMNEY | cell:TRIM | near | 1 | 799 | 2888 | -13.095, 2.103, 4.68 | 0.01 | crosses cellq798s2 CHIMNEY |
| poke | TRIM>>CHIMNEY | cell:TRIM | mid | 1 | 799 | 3039 | -13.095, 2.103, 4.68 | 0.01 | crosses cellq798s2 CHIMNEY |
| poke | TRIM>>CHIMNEY | cell:TRIM | near | 2 | 349 | 3845 | 1.69, 2.787, 2.248 | 0.01 | crosses cellq3s2 CHIMNEY |
| poke | TRIM>>ROOF0 | cell:TRIM | mid | 31 | 50 | 21814 | -12.887, 1.652, -21.087 | 0.02697 | crosses cellq1710s2 ROOF0 |
| poke | TRIM>>ROOF0 | cell:TRIM | near | 31 | 50 | 21657 | -12.887, 1.652, -21.087 | 0.02102 | crosses cellq1710s2 ROOF0 |
| poke | WALL0>>CHIMNEY | cell:WALL0 | mid | 48 | 1521 | 35835 | -22.596, 2.465, 2.898 | 0.01748 | crosses cellq826s2 CHIMNEY |
| poke | WALL0>>CHIMNEY | cell:WALL0 | near | 48 | 1521 | 35665 | -22.605, 2.443, 2.912 | 0.01666 | crosses cellq826s2 CHIMNEY |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 45 | 331 | 34326 | -19.579, 0.802, 29.791 | 0.2146 | crosses cellq331s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 6 | 405 | 6602 | -19.109, 1.127, 6.165 | 0.17601 | crosses cellq405s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 35 | 332 | 25296 | -31.942, 0.802, -3.663 | 0.17468 | crosses cellq332s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 45 | 827 | 33557 | -11.82, 0.802, 26.087 | 0.15531 | crosses cellq827s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 41 | 1315 | 29422 | -17.611, 0.533, -31.442 | 0.1254 | crosses cellq1315s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 17 | 32 | 13552 | -1.813, 3.683, -15.89 | 0.04229 | crosses cellq32s6 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 7 | 457 | 8562 | -18.501, 0.858, -30.271 | 0.0665 | crosses cellq457s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | near | 42 | 166 | 30128 | 2.869, 0.897, -25.281 | 0.06032 | crosses cellq166s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 42 | 166 | 30298 | 2.825, 0.742, -25.319 | 0.0533 | crosses cellq166s2 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 40 | 1528 | 28368 | 21.698, 0.572, -31.311 | 0.02538 | crosses cellq1053s1 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 35 | 26 | 26052 | -18.888, 0.897, 14.514 | 0.02536 | crosses cellq27s1 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 48 | 1406 | 36388 | -11.289, 1.547, 32.589 | 0.02497 | crosses cellq130s2 TIMBER |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 18 | 611 | 13968 | -13.849, 1.083, 31.575 | 0.14966 | crosses cellq611s3 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 6 | 405 | 6547 | -19.491, 1.183, 5.827 | 0.11179 | crosses cellq405s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 11 | 894 | 11013 | -8.419, 0.533, 28.828 | 0.11056 | crosses cellq894s2 ROOF1 |
| poke | WALL1>>TIMBER | cell:WALL1 | near | 11 | 894 | 10863 | -7.756, 0.572, 28.48 | 0.02581 | crosses cellq518s1 TIMBER |
| poke | WALL1>>TIMBER | cell:WALL1 | near | 48 | 1406 | 36377 | -11.289, 0.897, 32.589 | 0.02497 | crosses cellq130s1 TIMBER |
| poke | WALL1>>TIMBER | cell:WALL1 | near | 35 | 332 | 25091 | -32.928, 0.897, -4.516 | 0.01973 | crosses cellq333s1 TIMBER |
| poke | WALL2>>ROOF0 | cell:WALL2 | near | 42 | 166 | 30120 | 2.942, 0.897, -25.292 | 0.06056 | crosses cellq166s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 42 | 166 | 30293 | 2.97, 0.742, -25.341 | 0.05263 | crosses cellq166s2 ROOF0 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 42 | 166 | 30378 | 3.042, 0.802, -25.458 | 0.04629 | crosses cellq166s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 17 | 32 | 13550 | -1.341, 1.127, -16.192 | 0.04117 | crosses cellq32s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | mid | 44 | 122 | 32539 | 6.26, 1.508, -2.938 | 0.02943 | crosses cellq122s2 ROOF2 |
| poke | WALL2>>TIMBER | cell:WALL2 | near | 7 | 457 | 8282 | -18.948, 0.897, -31.213 | 0.01334 | crosses cellq458s1 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | near | 17 | 32 | 13132 | -1.141, 1.222, -16.831 | 0.01121 | crosses cellq33s1 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | near | 42 | 166 | 30122 | 3.28, 0.897, -25.867 | 0.00937 | crosses cellq165s1 TIMBER |
| zfight | RAIL~TRIM | cell:RAIL | far | 19 | 198 | 14934 | -36.932, 0.303, -0.179 | 0.01079 | cell:TRIM |
| zfight | RAIL~TRIM | cell:RAIL | far | 45 | 331 | 34324 | -19.389, 0.628, 30.197 | 0.01037 | cell:TRIM |
| zfight | RAIL~TRIM | cell:RAIL | far | 42 | 493 | 30705 | 12.951, 1.278, 3.751 | 0.01005 | cell:TRIM |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 41 | 1315 | 29218 | -17.679, 0.152, -31.363 | 0.00013 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 40 | 1528 | 28361 | 21.214, 0.147, -31.643 | 0 | cell:STONEB0 |
| zfight | WALL1~DARK | cell:WALL1 | far | 17 | 32 | 13546 | -1.088, 1.733, -15.818 | 0.06224 | cell:DARK |
| zfight | WALL1~DARK | cell:WALL1 | far | 17 | 32 | 13547 | -1.088, 2.383, -15.818 | 0.06224 | cell:DARK |
| zfight | WALL1~DARK | cell:WALL1 | far | 17 | 32 | 13548 | -1.088, 3.033, -15.818 | 0.06224 | cell:DARK |

### hearthmoor

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-thin | cell:WALL0 | near | 10 | 1457 | 8260 | 4.589, 1.144, 20.881 | 0.001 | width 6.8 mm |
| crack | gap-thin | cell:ROOF0 | near | 13 | 656 | 9799 | 1.618, 2.18, 2.661 | 0.001 | width 6.8 mm |
| crack | gap-thin | cell:ROOF0 | near | 13 | 56 | 10163 | 26.65, 0.933, -2.476 | 0.001 | width 6.8 mm |
| crack | gap-wide | cell:STONEB2 | mid | 18 | 139 | 13818 | 21.628, 2.264, -17.259 | 0.00597 | width 40.6 mm |
| crack | gap-wide | cell:ROOF0 | near | 18 | 139 | 13695 | 19.983, 2.46, -18.17 | 0.00592 | width 40.3 mm |
| crack | gap-wide | cell:ROOF0 | near | 21 | 756 | 16502 | -37.257, 2.397, 11.301 | 0.00592 | width 40.3 mm |
| degenerate | normal-flipped-vs-winding | cell:STONEB0 | near | 35 | 501 | 30974 | 9.18, 1.164, -5.521 | -0.68616 |  |
| degenerate | normal-flipped-vs-winding | cell:STONEB0 | near | 23 | 320 | 17913 | 13.603, 0.563, 24.253 | -0.68865 |  |
| degenerate | normal-flipped-vs-winding | cell:STONEB0 | near | 20 | 1571 | 15812 | -35.063, 0.252, -9.134 | -0.74558 |  |
| degenerate | zero-area | ground:MEADOW | near | 8 | 1395 | 6145 | 7.559, 0, -30.473 | 0 |  |
| degenerate | zero-area | ground:MEADOW | mid | 8 | 1395 | 6352 | 7.559, 0, -30.473 | 0 |  |
| degenerate | zero-area | ground:MEADOW | far | 8 | 1395 | 6507 | 7.559, 0, -30.473 | 0 |  |
| floating | detached-part | cell:ROOF2 | far | 25 | 166 | 20033 | 11.938, 2.135, -15.44 | 0.08495 | 90 tris, gap 578 mm |
| floating | detached-part | cell:TIMBER | far | 23 | 320 | 18436 | 13.552, 0.915, 24.173 | 0.0402 | 2 tris, gap 273 mm |
| floating | detached-part | cell:TIMBER | far | 24 | 117 | 19484 | -22.472, 1.565, 8.765 | 0.039 | 2 tris, gap 265 mm |
| hole | open-edge | cell:CHIMNEY | far | 32 | 813 | 28368 | -19.167, 1.44, 37.898 | 1.46621 |  |
| hole | open-edge | cell:CHIMNEY | far | 32 | 813 | 28369 | -19.217, 1.446, 37.936 | 1.45069 |  |
| hole | open-edge | cell:ROOF0 | far | 7 | 1303 | 5666 | -16.258, 2.336, 8.498 | 1.40736 |  |
| hole | open-edge-facing-down | stilt:DARK | near | 32 | 813 | 27970 | -19.377, 0.646, 38.847 | 1.15676 |  |
| hole | open-edge-facing-down | stilt:DARK | mid | 32 | 813 | 28150 | -19.377, 0.646, 38.847 | 1.15676 |  |
| hole | open-edge-facing-down | stilt:DARK | near | 21 | 756 | 16365 | -36.111, 0.646, 10.599 | 0.99134 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | far | 37 | 1280 | 32753 | -0.381, 0.789, 22.224 | 0.59596 | meets back of cell:STONEB0 |
| inverted | outer-face-into-solid | cell:STONEB0 | mid | 29 | 4 | 25089 | -10.858, 0.742, -19.653 | 0.59454 | meets back of cell:MORTAR |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 31 | 633 | 27707 | -0.081, 0.367, 19.185 | 0.58798 | meets back of cell:MORTAR |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 36 | 1760 | 31829 | 18.512, 4.534, -7.902 | 0.04 | crosses cellq1761s5 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 18 | 139 | 13837 | 19.545, 2.664, -18.218 | 0.02637 | crosses cellq739s4 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | near | 25 | 451 | 20177 | 2.506, 2.041, -43.651 | 0.01595 | crosses cellq427s3 CHIMNEY |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 39 | 446 | 32998 | -8.894, 2.513, -26.763 | 0.00873 | crosses cellq1473s4 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 31 | 253 | 27242 | -33.519, 2.513, 4.074 | 0.00631 | crosses cellq252s4 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 46 | 234 | 40651 | 14.616, 2.188, 10.06 | 0.00434 | crosses cellq145s3 ROOF1 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | near | 26 | 654 | 21014 | -5.198, 2.189, 21.306 | 0.01682 | crosses cellq512s3 WALL0 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 35 | 501 | 31316 | 8.679, 3.705, -4.663 | 0.0163 | crosses cellq500s3 WALL0 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | near | 15 | 905 | 11372 | -4.438, 2.053, -29.863 | 0.01445 | crosses cellq503s3 WALL0 |
| poke | MORTAR>>ROOF0 | cell:MORTAR | mid | 49 | 947 | 44493 | 1.561, 7.107, -11.418 | 0.02578 | crosses cellq947s11 ROOF0 |
| poke | MORTAR>>ROOF0 | cell:MORTAR | mid | 41 | 1017 | 34562 | -9.435, 7.432, 7.855 | 0.02315 | crosses cellq1017s11 ROOF0 |
| poke | MORTAR>>ROOF0 | cell:MORTAR | mid | 15 | 905 | 11592 | -6.148, 5.482, -30.135 | 0.02244 | crosses cellq905s9 ROOF0 |
| poke | MORTAR>>ROOF1 | cell:MORTAR | near | 36 | 1760 | 31577 | 18.999, 2.383, -8.157 | 0.05029 | crosses cellq1761s2 ROOF1 |
| poke | MORTAR>>ROOF1 | cell:MORTAR | mid | 21 | 1142 | 17209 | 6.065, 2.383, -1.648 | 0.05017 | crosses cellq1143s2 ROOF1 |
| poke | MORTAR>>ROOF1 | cell:MORTAR | near | 21 | 1142 | 16975 | 6.065, 2.383, -1.648 | 0.05005 | crosses cellq1143s2 ROOF1 |
| poke | MORTAR>>ROOF2 | cell:MORTAR | mid | 18 | 139 | 13828 | 20.546, 2.188, -17.251 | 0.03449 | crosses cellq139s4 ROOF2 |
| poke | MORTAR>>ROOF2 | cell:MORTAR | near | 36 | 1760 | 31586 | 19.582, 3.207, -7.597 | 0.02904 | crosses cellq1760s4 ROOF2 |
| poke | MORTAR>>ROOF2 | cell:MORTAR | mid | 25 | 166 | 19894 | 12.521, 1.85, -13.997 | 0.02822 | crosses cellq166s2 ROOF2 |
| poke | MORTAR>>TIMBER | cell:MORTAR | mid | 18 | 139 | 13835 | 20.625, 2.232, -17.295 | 0.017 | crosses cellq139s4 TIMBER |
| poke | MORTAR>>TIMBER | cell:MORTAR | near | 18 | 139 | 13714 | 20.625, 2.232, -17.295 | 0.00435 | crosses cellq139s4 TIMBER |
| poke | ROOF0>>MORTAR | cell:ROOF0 | near | 21 | 1142 | 16981 | 5.628, 2.332, -2.692 | 0.04727 | crosses cellq225s2 MORTAR |
| poke | ROOF0>>MORTAR | cell:ROOF0 | mid | 21 | 1142 | 17215 | 5.647, 2.311, -2.825 | 0.04726 | crosses cellq225s2 MORTAR |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 7 | 1303 | 5579 | -16.523, 2.093, 8.98 | 0.72334 | crosses cellq1181s2 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 45 | 692 | 39555 | -6.408, 1.617, 32.723 | 0.49344 | crosses cellq693s2 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 13 | 57 | 9314 | 25.438, 1.892, -5.893 | 0.46991 | crosses cellq989s2 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 1 | 862 | 838 | 31.557, 1.003, -10.223 | 0.51828 | crosses cellq863s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 8 | 1395 | 6485 | 7.228, 1.165, -30.521 | 0.47543 | crosses cellq1394s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 48 | 1066 | 42851 | 14.804, 2.309, 7.397 | 0.43835 | crosses cellq1065s2 ROOF1 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 33 | 989 | 29958 | 0.526, 2.49, 13.053 | 0.44115 | crosses cellq988s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 18 | 879 | 14371 | -23.73, 0.974, 18.143 | 0.33476 | crosses cellq876s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 46 | 1121 | 41098 | 7.938, 1.784, 6.742 | 0.31861 | crosses cellq1043s2 ROOF2 |
| poke | ROOF0>>ROOF3 | cell:ROOF0 | near | 43 | 233 | 37095 | -30.641, 1.296, 10.944 | 0.0526 | crosses cellq675s2 ROOF3 |
| poke | ROOF0>>ROOF3 | cell:ROOF0 | mid | 43 | 233 | 37317 | -30.638, 1.282, 10.895 | 0.05214 | crosses cellq675s2 ROOF3 |
| poke | ROOF0>>STONEB0 | cell:ROOF0 | mid | 21 | 1142 | 17216 | 5.647, 2.311, -2.825 | 0.02325 | crosses cellq225s2 STONEB0 |
| poke | ROOF0>>STONEB0 | cell:ROOF0 | near | 21 | 1142 | 16982 | 5.628, 2.332, -2.692 | 0.01117 | crosses cellq225s2 STONEB0 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | mid | 29 | 4 | 25075 | -10.358, 1.603, -20.446 | 0.05965 | crosses cellq931s2 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 29 | 4 | 24838 | -10.217, 1.534, -20.308 | 0.05959 | crosses cellq931s2 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 8 | 55 | 6761 | -32.778, 0.924, -25.629 | 0.05934 | crosses cellq52s2 TIMBER |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 29 | 4 | 24837 | -10.217, 1.534, -20.308 | 0.0596 | crosses cellq931s2 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 29 | 4 | 25074 | -10.358, 1.603, -20.446 | 0.0596 | crosses cellq931s2 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 13 | 656 | 9849 | 2.084, 2.346, 2.212 | 0.05404 | crosses cellq657s2 WALL0 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | mid | 14 | 1414 | 11059 | 14.59, 1.129, -14.001 | 0.0447 | crosses cellq1413s1 WALL1 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | mid | 30 | 480 | 25932 | 12.464, 1.363, -9.03 | 0.04452 | crosses cellq481s1 WALL1 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | mid | 45 | 692 | 39557 | -5.848, 1.02, 33.24 | 0.03689 | crosses cellq668s1 WALL1 |
| poke | ROOF0>>WALL2 | cell:ROOF0 | mid | 13 | 656 | 10066 | 0.877, 2.056, 2.482 | 0.04317 | crosses cellq659s1 WALL2 |
| poke | ROOF0>>WALL2 | cell:ROOF0 | mid | 20 | 559 | 15764 | 10.813, 1.574, 32.18 | 0.03799 | crosses cellq556s2 WALL2 |
| poke | ROOF0>>WALL2 | cell:ROOF0 | near | 20 | 559 | 15577 | 10.766, 1.565, 32.319 | 0.03711 | crosses cellq556s2 WALL2 |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | near | 32 | 813 | 28108 | -19.425, 1.536, 37.323 | 0.02235 | crosses cellq731s3 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | near | 21 | 756 | 16512 | -36.329, 1.54, 9.475 | 0.0057 | crosses cellq700s3 CHIMNEY |
| poke | ROOF1>>MORTAR | cell:ROOF1 | mid | 41 | 1017 | 34560 | -9.406, 1.986, 7.175 | 0.04817 | crosses cellq1196s2 MORTAR |
| poke | ROOF1>>MORTAR | cell:ROOF1 | near | 41 | 1017 | 34316 | -9.313, 2.007, 7.264 | 0.04813 | crosses cellq1196s2 MORTAR |
| poke | ROOF1>>MORTAR | cell:ROOF1 | near | 36 | 1760 | 31584 | 19.031, 2.331, -8.149 | 0.04646 | crosses cellq1761s2 MORTAR |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 33 | 989 | 29964 | 0.904, 2.437, 14.565 | 0.59362 | crosses cellq345s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 8 | 1395 | 6491 | 5.894, 1.136, -31.163 | 0.58059 | crosses cellq879s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 36 | 1676 | 32216 | -19.127, 1.788, 6.124 | 0.47381 | crosses cellq1675s2 ROOF0 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | near | 1 | 862 | 700 | 32.272, 1.038, -9.906 | 0.1025 | crosses cellq863s2 ROOF1 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | mid | 1 | 862 | 846 | 32.354, 1.011, -9.951 | 0.10135 | crosses cellq863s2 ROOF1 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | near | 8 | 1395 | 6320 | 6.67, 1.263, -30.966 | 0.09481 | crosses cellq1394s2 ROOF1 |
| poke | ROOF1>>ROOF2 | cell:ROOF1 | near | 33 | 989 | 29820 | 0.542, 2.577, 13.784 | 0.09622 | crosses cellq988s2 ROOF2 |
| poke | ROOF1>>ROOF2 | cell:ROOF1 | near | 18 | 879 | 14242 | -23.603, 1.006, 17.588 | 0.07578 | crosses cellq876s2 ROOF2 |
| poke | ROOF1>>ROOF2 | cell:ROOF1 | mid | 33 | 989 | 29966 | 0.615, 2.538, 13.844 | 0.04979 | crosses cellq988s2 ROOF2 |
| poke | ROOF1>>STONEB0 | cell:ROOF1 | mid | 36 | 1760 | 31819 | 19.652, 2.306, -7.801 | 0.04129 | crosses cellq1268s2 STONEB0 |
| poke | ROOF1>>STONEB0 | cell:ROOF1 | near | 41 | 1017 | 34317 | -9.313, 2.007, 7.264 | 0.04098 | crosses cellq1196s2 STONEB0 |
| poke | ROOF1>>STONEB0 | cell:ROOF1 | mid | 36 | 1760 | 31821 | 19.111, 2.306, -8.213 | 0.03658 | crosses cellq1761s2 STONEB0 |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 8 | 1395 | 6322 | 5.47, 0.646, -30.654 | 0.04733 | crosses cellq879s1 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 17 | 253 | 12797 | 3.622, 1.62, 3.137 | 0.04594 | crosses cellq1496s1 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 18 | 879 | 14244 | -24.251, 0.639, 16.853 | 0.0419 | crosses cellq878s1 TIMBER |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 4 | 1537 | 2822 | -25.819, 0.997, -3.753 | 0.03297 | crosses cellq876s1 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 1 | 862 | 847 | 33.289, 0.669, -10.483 | 0.03215 | crosses cellq861s1 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 8 | 1395 | 6495 | 5.556, 0.696, -30.677 | 0.0289 | crosses cellq879s1 WALL0 |
| poke | ROOF2>>MORTAR | cell:ROOF2 | mid | 21 | 1142 | 17220 | 6.227, 2.311, -1.603 | 0.04953 | crosses cellq1143s2 MORTAR |
| poke | ROOF2>>MORTAR | cell:ROOF2 | near | 21 | 1142 | 16986 | 6.116, 2.332, -1.662 | 0.04952 | crosses cellq1143s2 MORTAR |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 42 | 254 | 35811 | 3.298, 2.563, -5.562 | 0.40717 | crosses cellq253s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 45 | 692 | 39562 | -6.364, 1.354, 34.812 | 0.3784 | crosses cellq1417s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 19 | 410 | 15325 | -23.504, 1.256, 26.862 | 0.33197 | crosses cellq411s2 ROOF0 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | near | 19 | 410 | 15072 | -23.446, 1.314, 26.326 | 0.06203 | crosses cellq784s2 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | near | 30 | 744 | 26239 | -11.321, 1.323, -18.576 | 0.05042 | crosses cellq630s2 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | mid | 30 | 744 | 26464 | -11.185, 1.262, -18.624 | 0.05038 | crosses cellq630s2 ROOF1 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | near | 42 | 254 | 35629 | 3.202, 2.611, -5.505 | 0.03376 | crosses cellq255s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 42 | 254 | 35810 | 3.298, 2.563, -5.562 | 0.03351 | crosses cellq255s2 ROOF2 |
| poke | ROOF2>>STONEB0 | cell:ROOF2 | near | 21 | 1142 | 16987 | 6.116, 2.332, -1.662 | 0.04593 | crosses cellq1143s2 STONEB0 |
| poke | ROOF2>>STONEB0 | cell:ROOF2 | mid | 21 | 1142 | 17221 | 6.227, 2.311, -1.603 | 0.00814 | crosses cellq1143s2 STONEB0 |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 7 | 1303 | 5401 | -14.137, 1.621, 8.561 | 0.05948 | crosses cellq1302s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 25 | 166 | 19680 | 12.881, 1.944, -14.973 | 0.0559 | crosses cellq1071s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 30 | 744 | 26244 | -10.583, 0.965, -18.478 | 0.05009 | crosses cellq629s1 TIMBER |
| poke | ROOF2>>WALL0 | cell:ROOF2 | mid | 45 | 692 | 39565 | -6.956, 0.995, 34.356 | 0.03742 | crosses cellq695s1 WALL0 |
| poke | ROOF2>>WALL0 | cell:ROOF2 | mid | 7 | 1303 | 5589 | -14.165, 1.673, 8.657 | 0.03337 | crosses cellq1302s1 WALL0 |
| poke | ROOF2>>WALL0 | cell:ROOF2 | mid | 30 | 744 | 26468 | -10.632, 0.995, -18.55 | 0.03315 | crosses cellq629s1 WALL0 |
| poke | ROOF2>>WALL2 | cell:ROOF2 | mid | 42 | 254 | 35813 | 3.068, 1.992, -6.108 | 0.02662 | crosses cellq255s1 WALL2 |
| poke | ROOF2>>WALL2 | cell:ROOF2 | near | 42 | 254 | 35632 | 3.018, 1.945, -6.158 | 0.01869 | crosses cellq255s1 WALL2 |
| poke | STONEB0>>ROOF0 | cell:STONEB0 | mid | 18 | 139 | 13830 | 19.904, 2.242, -17.219 | 0.12158 | crosses cellq139s4 ROOF0 |
| poke | STONEB0>>ROOF0 | cell:STONEB0 | far | 41 | 862 | 35014 | -23.554, 1.269, -32.511 | 0.06829 | crosses cellq862s3 ROOF0 |
| poke | STONEB0>>ROOF0 | cell:STONEB0 | mid | 35 | 501 | 31312 | 9.355, 2.552, -5.455 | 0.05645 | crosses cellq501s3 ROOF0 |
| poke | STONEB0>>ROOF1 | cell:STONEB0 | far | 32 | 813 | 28392 | -19.53, 1.269, 38.966 | 0.13912 | crosses cellq813s3 ROOF1 |
| poke | STONEB0>>ROOF1 | cell:STONEB0 | far | 21 | 756 | 16784 | -36.229, 1.269, 10.715 | 0.11125 | crosses cellq756s3 ROOF1 |
| poke | STONEB0>>ROOF1 | cell:STONEB0 | mid | 36 | 1760 | 31812 | 19.623, 2.424, -7.628 | 0.03874 | crosses cellq1268s2 ROOF1 |
| poke | STONEB0>>ROOF2 | cell:STONEB0 | mid | 18 | 139 | 13829 | 20.538, 2.238, -17.237 | 0.06203 | crosses cellq139s4 ROOF2 |
| poke | STONEB0>>ROOF2 | cell:STONEB0 | far | 18 | 139 | 13909 | 20.329, 2.244, -17.235 | 0.0578 | crosses cellq139s4 ROOF2 |
| poke | STONEB0>>ROOF2 | cell:STONEB0 | near | 49 | 947 | 44220 | 1.254, 1.126, -11.358 | 0.02459 | crosses cellq947s2 ROOF2 |
| poke | STONEB0>>TIMBER | cell:STONEB0 | mid | 41 | 762 | 35331 | 26.642, 1.063, 28.895 | 0.09817 | crosses cellq762s3 TIMBER |
| poke | STONEB0>>TIMBER | cell:STONEB0 | mid | 28 | 55 | 23573 | -0.629, 2.038, 31.112 | 0.03365 | crosses cellq55s4 TIMBER |
| poke | STONEB0>>TIMBER | cell:STONEB0 | mid | 34 | 1369 | 30305 | 30.262, 1.063, -18.163 | 0.03259 | crosses cellq1369s3 TIMBER |
| poke | STONEB0>>WALL0 | cell:STONEB0 | near | 35 | 501 | 31114 | 9.35, 2.501, -5.498 | 0.01509 | crosses cellq501s3 WALL0 |
| poke | STONEB0>>WALL0 | cell:STONEB0 | mid | 35 | 501 | 31313 | 9.347, 2.363, -5.485 | 0.00912 | crosses cellq501s3 WALL0 |
| poke | STONEB1>>ROOF0 | cell:STONEB1 | mid | 21 | 1142 | 17206 | 6.154, 2.363, -2.297 | 0.01004 | crosses cellq1142s3 ROOF0 |
| poke | STONEB1>>ROOF0 | cell:STONEB1 | near | 21 | 1142 | 16972 | 6.172, 2.501, -2.301 | 0.00902 | crosses cellq1142s3 ROOF0 |
| poke | STONEB1>>ROOF0 | cell:STONEB1 | near | 41 | 862 | 34802 | -23.179, 1.132, -32.704 | 0.00611 | crosses cellq862s3 ROOF0 |
| poke | STONEB1>>ROOF1 | cell:STONEB1 | mid | 41 | 862 | 34953 | -23.018, 1.278, -32.709 | 0.15172 | crosses cellq862s3 ROOF1 |
| poke | STONEB1>>ROOF1 | cell:STONEB1 | far | 41 | 862 | 35013 | -22.724, 1.274, -32.767 | 0.05973 | crosses cellq862s3 ROOF1 |
| poke | STONEB1>>ROOF1 | cell:STONEB1 | mid | 21 | 1142 | 17205 | 5.622, 2.385, -2.657 | 0.0293 | crosses cellq225s2 ROOF1 |
| poke | STONEB1>>TIMBER | cell:STONEB1 | near | 21 | 1142 | 16973 | 6.17, 2.432, -2.345 | 0.00801 | crosses cellq1142s3 TIMBER |
| poke | STONEB1>>TIMBER | cell:STONEB1 | mid | 21 | 1142 | 17207 | 6.17, 2.157, -2.359 | 0.00421 | crosses cellq1142s3 TIMBER |
| poke | STONEB2>>ROOF0 | cell:STONEB2 | far | 25 | 451 | 20439 | 1.109, 1.269, -43.423 | 0.02145 | crosses cellq451s3 ROOF0 |
| poke | STONEB2>>ROOF0 | cell:STONEB2 | mid | 18 | 139 | 13833 | 20.655, 2.253, -17.15 | 0.01553 | crosses cellq139s4 ROOF0 |
| poke | STONEB2>>ROOF0 | cell:STONEB2 | near | 25 | 451 | 20172 | 1.123, 1.157, -43.138 | 0.00791 | crosses cellq451s3 ROOF0 |
| poke | STONEB2>>ROOF1 | cell:STONEB2 | near | 36 | 1760 | 31578 | 19.005, 2.392, -8.169 | 0.04517 | crosses cellq1761s2 ROOF1 |
| poke | STONEB2>>ROOF1 | cell:STONEB2 | near | 36 | 1760 | 31573 | 18.981, 1.896, -7.298 | 0.01975 | crosses cellq1760s2 ROOF1 |
| poke | STONEB2>>ROOF1 | cell:STONEB2 | mid | 36 | 1760 | 31814 | 19.007, 2.402, -8.161 | 0.01722 | crosses cellq1761s2 ROOF1 |
| poke | STONEB2>>ROOF2 | cell:STONEB2 | mid | 18 | 139 | 13834 | 20.655, 2.253, -17.15 | 0.13569 | crosses cellq139s4 ROOF2 |
| poke | STONEB2>>ROOF2 | cell:STONEB2 | far | 25 | 451 | 20438 | 1.109, 1.269, -43.423 | 0.11109 | crosses cellq451s3 ROOF2 |
| poke | STONEB2>>ROOF2 | cell:STONEB2 | far | 25 | 166 | 20031 | 12.423, 1.92, -13.698 | 0.07869 | crosses cellq166s2 ROOF2 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 4 | 969 | 1893 | 8.857, 1.583, 17.319 | 0.15159 | crosses cellq969s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 46 | 1121 | 41281 | 7.069, 1.583, 6.439 | 0.13188 | crosses cellq1121s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 43 | 233 | 37311 | -31.513, 0.913, 10.685 | 0.12218 | crosses cellq233s2 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 36 | 1676 | 32202 | -18.504, 1.243, 6.418 | 0.35604 | crosses cellq1676s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 8 | 1395 | 6479 | 5.916, 0.613, -30.32 | 0.3466 | crosses cellq1395s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 4 | 1537 | 2805 | -25.493, 0.938, -3.634 | 0.32636 | crosses cellq1537s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | mid | 25 | 166 | 19892 | 12.376, 1.893, -14.103 | 0.2301 | crosses cellq166s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 19 | 410 | 15400 | -22.77, 0.957, 26.609 | 0.14021 | crosses cellq410s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 25 | 166 | 20030 | 12.225, 1.932, -14.156 | 0.08921 | crosses cellq166s2 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 10 | 1517 | 7306 | -1.425, 2.184, 5.442 | 0.16823 | crosses cellq1518s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 10 | 1517 | 7304 | -2.213, 2.077, 4.455 | 0.15077 | crosses cellq1519s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 30 | 786 | 26731 | 14.579, 1.466, 11.649 | 0.10936 | crosses cellq376s2 TIMBER |
| poke | TIMBER>>WALL2 | cell:TIMBER | near | 7 | 1303 | 5386 | -15.228, 1.604, 8.978 | 0.08327 | crosses cellq1303s2 WALL2 |
| poke | TIMBER>>WALL2 | cell:TIMBER | mid | 7 | 1303 | 5575 | -15.384, 1.597, 8.764 | 0.03575 | crosses cellq1303s2 WALL2 |
| poke | TIMBER>>WALL2 | cell:TIMBER | near | 45 | 692 | 39378 | -6.509, 0.942, 33.69 | 0.01135 | crosses cellq692s2 WALL2 |
| poke | WALL0>>CHIMNEY | cell:WALL0 | mid | 26 | 654 | 21200 | -5.205, 2.244, 21.283 | 0.00862 | crosses cellq655s3 CHIMNEY |
| poke | WALL0>>CHIMNEY | cell:WALL0 | near | 26 | 654 | 21016 | -5.185, 2.222, 21.277 | 0.00803 | crosses cellq655s3 CHIMNEY |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 1 | 862 | 876 | 32.201, 0.477, -10.968 | 0.17416 | crosses cellq862s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 21 | 1142 | 17322 | 6.483, 1.846, -2.749 | 0.11075 | crosses cellq1142s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 8 | 1395 | 6551 | 6.463, 0.477, -29.998 | 0.09406 | crosses cellq1395s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 33 | 989 | 29954 | 1.487, 1.863, 13.59 | 0.05373 | crosses cellq989s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | near | 33 | 989 | 29808 | 1.508, 1.907, 13.68 | 0.05356 | crosses cellq989s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | near | 1 | 862 | 688 | 32.46, 0.607, -10.848 | 0.04925 | crosses cellq862s2 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 30 | 744 | 26441 | -10.362, 0.888, -19.49 | 0.12124 | crosses cellq744s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 42 | 254 | 35897 | 3.617, 1.777, -6.237 | 0.09504 | crosses cellq254s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 25 | 166 | 20032 | 12.672, 1.777, -14.383 | 0.0871 | crosses cellq166s2 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 42 | 254 | 35801 | 3.754, 1.863, -6.173 | 0.01092 | crosses cellq254s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 42 | 254 | 35620 | 3.676, 1.907, -6.167 | 0.00545 | crosses cellq254s2 TIMBER |
| poke | WALL0>>WALL2 | cell:WALL0 | mid | 7 | 1303 | 5574 | -15.271, 1.538, 8.926 | 0.05608 | crosses cellq1303s2 WALL2 |
| poke | WALL0>>WALL2 | cell:WALL0 | near | 7 | 1303 | 5385 | -15.231, 1.538, 8.98 | 0.03014 | crosses cellq1303s2 WALL2 |
| poke | WALL1>>ROOF0 | cell:WALL1 | mid | 10 | 1457 | 8505 | 4.013, 1.213, 20.407 | 0.05373 | crosses cellq1457s2 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 33 | 989 | 29802 | 1.528, 1.907, 13.77 | 0.05146 | crosses cellq989s2 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 10 | 1457 | 8313 | 4.051, 1.257, 20.443 | 0.0511 | crosses cellq1457s2 ROOF0 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 41 | 1017 | 34660 | -9.854, 1.452, 7.869 | 0.21138 | crosses cellq1017s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 33 | 989 | 29947 | 1.576, 1.777, 13.996 | 0.04297 | crosses cellq989s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 41 | 1017 | 34550 | -9.809, 1.452, 7.907 | 0.04217 | crosses cellq1017s2 ROOF1 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 7 | 1303 | 5684 | -14.879, 1.452, 9.407 | 0.13372 | crosses cellq1303s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 30 | 744 | 26448 | -10.51, 0.888, -19.4 | 0.12537 | crosses cellq744s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 45 | 692 | 39632 | -6.229, 0.802, 34.036 | 0.11652 | crosses cellq692s2 ROOF0 |
| poke | WALL2>>ROOF1 | cell:WALL2 | near | 19 | 410 | 15046 | -22.703, 0.932, 26.454 | 0.02668 | crosses cellq410s2 ROOF1 |
| poke | WALL2>>ROOF1 | cell:WALL2 | mid | 19 | 410 | 15301 | -22.735, 0.888, 26.494 | 0.02322 | crosses cellq410s2 ROOF1 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 19 | 410 | 15398 | -22.771, 0.802, 26.61 | 0.13949 | crosses cellq410s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 21 | 1142 | 17320 | 6.659, 1.846, -2.379 | 0.10491 | crosses cellq1142s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | near | 7 | 1303 | 5381 | -15.113, 1.582, 9.123 | 0.03306 | crosses cellq1303s2 ROOF2 |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 7 | 1303 | 5571 | -14.971, 1.538, 8.992 | 0.01263 | crosses cellq1303s2 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 30 | 744 | 26451 | -10.415, 0.888, -19.219 | 0.01219 | crosses cellq744s2 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 45 | 692 | 39549 | -6.545, 0.888, 33.864 | 0.0118 | crosses cellq692s2 TIMBER |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | near | 48 | 1066 | 42684 | 14.409, 2.281, 7.039 | 0.05734 | cell:ROOF1 |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | near | 4 | 1537 | 2645 | -25.166, 1.329, -4.16 | 0.0416 | cell:ROOF1 |
| zfight | ROOF0~ROOF2 | cell:ROOF0 | mid | 13 | 656 | 10056 | 0.877, 2.056, 2.482 | 0.11969 | cell:ROOF2 |
| zfight | ROOF0~ROOF2 | cell:ROOF0 | near | 13 | 656 | 9840 | 1.025, 2.212, 2.286 | 0.10462 | cell:ROOF2 |
| zfight | ROOF2~ROOF0 | cell:ROOF2 | mid | 19 | 410 | 15298 | -23.066, 1.025, 26.914 | 0.03966 | cell:ROOF0 |
| zfight | STONEB0~STEP | cell:STONEB0 | mid | 35 | 501 | 31310 | 8.597, 1.256, -5.454 | 0.00007 | cell:STEP |
| zfight | STONEB0~STEP | cell:STONEB0 | near | 35 | 501 | 31111 | 9.109, 1.177, -5.535 | 0.00002 | cell:STEP |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 33 | 989 | 29800 | 1.515, 1.198, 13.654 | 0.00001 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 19 | 410 | 15043 | -22.693, 0.455, 26.451 | 0.00009 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 36 | 1760 | 31571 | 18.986, 1.5, -7.298 | 0.00009 | cell:STONEB0 |
| zfight | STONE~WALL0 | ground:STONE | near | 47 | 772 | 41507 | 34.145, 0.123, -0.824 | 0.00167 | cell:WALL0 |
| zfight | WALL1~GLASS | cell:WALL1 | far | 4 | 1537 | 2865 | -25.692, 0.628, -3.664 | 0.00715 | cell:GLASS |

### oasis

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-thin | cell:STONEB0 | near | 38 | 810 | 17713 | -16.58, 0.78, 13.999 | 0.00099 | width 6.7 mm |
| crack | gap-thin | ground:ROAD | near | 2 | 968 | 1371 | 6.601, 0.035, 31.853 | 0.00095 | width 6.5 mm |
| crack | gap-thin | ground:ROAD | mid | 2 | 968 | 1447 | 6.601, 0.035, 31.853 | 0.00095 | width 6.5 mm |
| crack | gap-wide | cell:WALL2 | near | 6 | 103 | 3566 | 27.013, 1.95, -27.549 | 0.00595 | width 40.5 mm |
| crack | gap-wide | cell:STONEB0 | near | 38 | 810 | 17716 | -16.602, 0.78, 14.002 | 0.00595 | width 40.4 mm |
| crack | gap-wide | ground:STONE | near | 23 | 600 | 10890 | -22.056, 0.69, -0.152 | 0.0059 | width 40.1 mm |
| degenerate | zero-area | ground:ROAD | near | 1 | 156 | 509 | -27.031, 0.196, 24.601 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 1 | 156 | 510 | -26.293, 0.339, 23.563 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 1 | 156 | 511 | -26.4, 0.335, 23.716 | 0 |  |
| floating | detached-part | cell:ROOF3 | near | 48 | 162 | 20730 | 1.689, 1.944, 5.127 | 0.05229 | 148 tris, gap 356 mm |
| floating | detached-part | cell:WALL0 | mid | 30 | 524 | 13766 | 18.097, 3.779, -19.334 | 0.0442 | 24 tris, gap 301 mm |
| floating | detached-part | cell:WALL0 | mid | 36 | 470 | 17175 | -22.899, 2.154, 34.042 | 0.0394 | 24 tris, gap 268 mm |
| hole | open-edge | cell:WALL1 | far | 4 | 761 | 2111 | 4.183, 2.275, 9.739 | 1.39978 |  |
| hole | open-edge | cell:WALL1 | far | 4 | 761 | 2112 | 4.183, 2.925, 9.739 | 1.39978 |  |
| hole | open-edge | cell:WALL1 | far | 30 | 524 | 13833 | 18.566, 2.275, -18.92 | 1.38216 |  |
| hole | open-edge-facing-down | ground:STONE | near | 23 | 759 | 11163 | 14.231, 0.455, 15.479 | 1.16199 |  |
| hole | open-edge-facing-down | ground:STONE | mid | 23 | 759 | 11243 | 14.231, 0.455, 15.479 | 1.16199 |  |
| hole | open-edge-facing-down | ground:STONE | far | 23 | 759 | 11323 | 14.231, 0.455, 15.479 | 1.16199 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 5 | 1663 | 2649 | -3.633, 0.13, -39.155 | 0.59819 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:WALL0 | near | 15 | 354 | 8153 | 14.022, 2.67, -9.221 | 0.59503 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:WALL0 | mid | 15 | 354 | 8207 | 14.022, 2.67, -9.221 | 0.59503 | meets back of cell:WALL0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 8 | 841 | 4351 | -23.144, 2.817, -8.294 | 0.10968 | crosses cellq841s5 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | near | 46 | 777 | 20049 | -5.097, 1.257, 27.013 | 0.08323 | crosses cellq777s3 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | near | 34 | 1022 | 16484 | 27.89, 1.257, 18.524 | 0.08081 | crosses cellq1022s3 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 8 | 841 | 4429 | -22.851, 2.058, -8.297 | 0.0338 | crosses cellq841s4 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 16 | 160 | 9026 | 4.931, 1.408, 36.008 | 0.03356 | crosses cellq160s3 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | near | 6 | 103 | 3569 | 27.157, 0.607, -27.318 | 0.03097 | crosses cellq103s2 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 12 | 1022 | 6927 | 13.193, 0.802, 29.303 | 0.15518 | crosses cellq1022s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 12 | 1022 | 6880 | 13.213, 0.888, 29.468 | 0.13063 | crosses cellq1022s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | near | 12 | 1022 | 6821 | 13.227, 0.932, 29.577 | 0.03362 | crosses cellq1022s2 ROOF2 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 48 | 162 | 20729 | 0.415, 3.207, 5.277 | 0.06634 | crosses cellq162s4 ROOF0 |
| poke | WALL1>>ROOF1 | cell:WALL1 | near | 30 | 524 | 13674 | 18.841, 2.232, -18.913 | 0.0458 | crosses cellq524s4 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | near | 6 | 361 | 3073 | -21.346, 1.582, -11.913 | 0.03986 | crosses cellq361s3 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 4 | 761 | 2057 | 4.096, 2.762, 9.778 | 0.01707 | crosses cellq761s4 ROOF1 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 24 | 1117 | 11577 | -16.963, 2.815, -26.836 | 0.10848 | crosses cellq1117s5 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | near | 24 | 1117 | 11487 | -16.961, 2.885, -26.837 | 0.05451 | crosses cellq1117s5 ROOF0 |
| poke | WALL2>>ROOF1 | cell:WALL2 | far | 16 | 160 | 9025 | 4.539, 1.408, 35.799 | 0.03498 | crosses cellq160s3 ROOF1 |
| poke | WALL2>>ROOF1 | cell:WALL2 | far | 8 | 841 | 4428 | -23.069, 2.058, -7.948 | 0.03463 | crosses cellq841s4 ROOF1 |
| poke | WALL2>>ROOF1 | cell:WALL2 | mid | 16 | 160 | 8962 | 4.76, 1.517, 35.768 | 0.03201 | crosses cellq160s3 ROOF1 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 1 | 540 | 913 | -19.799, 0.802, -16.47 | 0.16577 | crosses cellq540s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 24 | 1117 | 11659 | -17.087, 2.058, -26.954 | 0.15286 | crosses cellq1117s4 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | mid | 1 | 540 | 856 | -19.835, 0.888, -16.282 | 0.15173 | crosses cellq540s2 ROOF2 |
| poke | WALL2>>WALL0 | cell:WALL2 | mid | 24 | 1117 | 11578 | -16.963, 2.815, -26.836 | 0.00986 | crosses cellq1117s5 WALL0 |
| poke | WALL2>>WALL0 | cell:WALL2 | near | 24 | 1117 | 11488 | -16.961, 2.885, -26.837 | 0.00843 | crosses cellq1117s5 WALL0 |
| zfight | ROOF0~ROOF2 | cell:ROOF0 | near | 48 | 162 | 20727 | 0.418, 2.594, 5.271 | 0.00621 | cell:ROOF2 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | near | 48 | 880 | 20492 | -4.144, 1.944, -18.725 | 0.0028 | cell:ROOF2 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | near | 38 | 620 | 17607 | 2.057, 1.619, -26.12 | 0.00156 | cell:ROOF2 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 30 | 524 | 13672 | 18.295, 0.455, -19.608 | 0.00024 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 34 | 930 | 16628 | 25.253, 0.455, -6.193 | 0.0002 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 4 | 761 | 1926 | 3.694, 1.105, 9.242 | 0.00019 | cell:STONEB0 |
| zfight | WALL0~WALL2 | cell:WALL0 | near | 16 | 160 | 8884 | 4.959, 2.99, 35.516 | 0.00406 | cell:WALL2 |
| zfight | WALL0~WALL2 | cell:WALL0 | mid | 16 | 160 | 8961 | 4.959, 2.99, 35.516 | 0.00406 | cell:WALL2 |
| zfight | WALL0~WALL2 | cell:WALL0 | near | 41 | 608 | 18592 | 1.17, 2.985, -0.271 | 0.00102 | cell:WALL2 |

### frostfjord

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-thin | cell:ROOF0 | near | 2 | 1371 | 959 | -3.529, 2.475, 0.595 | 0.001 | width 6.8 mm |
| crack | gap-thin | cell:ROOF0 | near | 4 | 514 | 2223 | -7.349, 1.558, 22.818 | 0.001 | width 6.8 mm |
| crack | gap-thin | cell:ROOF0 | near | 24 | 573 | 14061 | 28.735, 5.828, -10.584 | 0.001 | width 6.8 mm |
| crack | gap-wide | ground:SIDEWALK | far | 1 | 833 | 813 | 0.129, 0.9, 11.911 | 0.006 | width 40.8 mm |
| crack | gap-wide | ground:SIDEWALK | far | 2 | 265 | 2038 | 33.251, 0.07, 6.188 | 0.006 | width 40.8 mm |
| crack | gap-wide | ground:SIDEWALK | far | 2 | 265 | 2039 | 31.723, 0.07, 6.952 | 0.006 | width 40.8 mm |
| degenerate | zero-area | ground:ROAD | near | 21 | 573 | 12391 | -28.586, 0.298, 3.294 | 0 |  |
| degenerate | zero-area | ground:CURB | near | 21 | 573 | 12392 | -28.586, 0.338, 3.294 | 0 |  |
| degenerate | zero-area | ground:CURB | near | 21 | 573 | 12393 | -28.96, 0.257, 3.057 | 0 |  |
| floating | detached-part | cell:PLANK | far | 7 | 543 | 4695 | 26.593, 0.482, -28.967 | 0.1 | 12 tris, gap 680 mm |
| floating | detached-part | cell:PLANK | far | 7 | 543 | 4696 | 26.473, 0.337, -29.186 | 0.1 | 12 tris, gap 680 mm |
| floating | detached-part | cell:PLANK | far | 7 | 703 | 5809 | 9.735, 0.482, -41.418 | 0.1 | 12 tris, gap 680 mm |
| hole | open-edge | cell:STONEB0 | near | 2 | 524 | 1297 | -14.174, 0.85, -4.552 | 1.41747 |  |
| hole | open-edge | cell:STONEB0 | mid | 2 | 524 | 1398 | -14.174, 0.85, -4.552 | 1.41747 |  |
| hole | open-edge | cell:STONEB0 | near | 2 | 524 | 1296 | -14.192, 0.85, -4.592 | 1.41169 |  |
| hole | open-edge-facing-down | cell:DARK | far | 34 | 681 | 24404 | 1.332, 1.826, -6.191 | 1.59374 |  |
| hole | open-edge-facing-down | cell:DARK | far | 34 | 681 | 24407 | 1.332, 2.476, -6.191 | 1.59374 |  |
| hole | open-edge-facing-down | ground:STONE | near | 11 | 1019 | 7699 | -21.4, 0.365, -17.534 | 1.04903 |  |
| inverted | outer-face-into-solid | cell:WALL0 | near | 38 | 170 | 26771 | -21.498, 1.481, 6.873 | 0.59708 | meets back of cell:ROOF1 |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 8 | 1337 | 6316 | 35.566, 0.277, 9.714 | 0.59473 | meets back of cell:ROOF0 |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 2 | 1371 | 1006 | -3.356, 1.438, 0.834 | 0.59333 | meets back of cell:MORTAR |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 34 | 1280 | 23613 | 0.69, 7.409, 31.116 | 0.0609 | crosses cellq1278s10 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 36 | 573 | 24671 | -5.29, 2.509, -11.033 | 0.05787 | crosses cellq574s2 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 25 | 401 | 15929 | 30.128, 1.804, 5.343 | 0.05552 | crosses cellq402s2 CHIMNEY |
| poke | CHIMNEY>>TIMBER | cell:CHIMNEY | mid | 7 | 942 | 5115 | -19.962, 2.158, -20.505 | 0.02565 | crosses cellq943s2 TIMBER |
| poke | CHIMNEY>>TIMBER | cell:CHIMNEY | mid | 43 | 718 | 29483 | 22.463, 1.969, 21.698 | 0.02145 | crosses cellq717s2 TIMBER |
| poke | CHIMNEY>>TIMBER | cell:CHIMNEY | mid | 12 | 1429 | 8857 | -24.264, 1.537, 7.545 | 0.02127 | crosses cellq646s2 TIMBER |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 2 | 265 | 1669 | 32.605, 2.142, 5.427 | 0.29012 | crosses cellq266s3 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 41 | 748 | 27404 | -25.892, 1.642, -20.338 | 0.09874 | crosses cellq589s2 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 41 | 748 | 27289 | -25.81, 1.693, -20.32 | 0.09853 | crosses cellq589s2 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 41 | 748 | 27399 | -26.321, 1.647, -20.005 | 0.49294 | crosses cellq589s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 41 | 748 | 27284 | -26.381, 1.7, -19.879 | 0.31333 | crosses cellq589s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 2 | 265 | 1933 | 32.565, 2.173, 5.407 | 0.06495 | crosses cellq379s3 ROOF1 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | mid | 34 | 681 | 24329 | 1.214, 7.568, -5.029 | 0.06565 | crosses cellq680s9 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 9 | 1 | 6827 | -20.166, 1.462, 1.922 | 0.06441 | crosses cellq0s2 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 34 | 681 | 24103 | 1.404, 7.176, -5.041 | 0.06159 | crosses cellq680s9 TIMBER |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 2 | 265 | 1674 | 31.988, 1.832, 5.691 | 0.04828 | crosses cellq266s3 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 2 | 265 | 1937 | 32.102, 1.984, 5.607 | 0.04827 | crosses cellq266s3 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 34 | 681 | 24327 | 0.56, 8.772, -6.013 | 0.02075 | crosses cellq682s10 WALL0 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | mid | 2 | 265 | 1935 | 33.066, 1.448, 5.96 | 0.03223 | crosses cellq379s2 WALL1 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | near | 2 | 265 | 1672 | 33.112, 1.298, 6.104 | 0.00864 | crosses cellq379s2 WALL1 |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | mid | 7 | 543 | 4580 | 27.559, 1.77, -28.025 | 0.01186 | crosses cellq540s3 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | near | 7 | 543 | 4340 | 27.559, 1.77, -28.025 | 0.01168 | crosses cellq540s3 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | near | 45 | 1158 | 31739 | 9.751, 2.095, -23.919 | 0.00654 | crosses cellq1159s3 CHIMNEY |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 41 | 748 | 27406 | -25.205, 1.489, -21.094 | 0.46186 | crosses cellq672s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | far | 7 | 543 | 4694 | 26.55, 1.806, -28.095 | 0.10795 | crosses cellq543s4 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | far | 45 | 821 | 31158 | 21.208, 1.481, -11.008 | 0.08106 | crosses cellq821s3 ROOF0 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | near | 41 | 748 | 27293 | -25.696, 1.693, -20.404 | 0.09764 | crosses cellq589s2 ROOF1 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | mid | 41 | 748 | 27408 | -25.683, 1.642, -20.493 | 0.09743 | crosses cellq589s2 ROOF1 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | mid | 41 | 748 | 27407 | -25.205, 1.489, -21.094 | 0.04915 | crosses cellq1167s2 ROOF1 |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 41 | 748 | 27295 | -25.481, 0.971, -21.687 | 0.05136 | crosses cellq672s1 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | mid | 41 | 748 | 27409 | -25.498, 1.022, -21.594 | 0.0246 | crosses cellq672s1 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | mid | 13 | 1228 | 9327 | 27.708, 1.693, -16.407 | 0.0143 | crosses cellq1229s2 TIMBER |
| poke | ROOF1>>WALL0 | cell:ROOF1 | near | 45 | 1158 | 31737 | 10.213, 2.408, -24.28 | 0.01998 | crosses cellq1158s4 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | near | 41 | 748 | 27294 | -25.481, 0.971, -21.687 | 0.01529 | crosses cellq672s1 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 45 | 1158 | 31990 | 10.153, 2.377, -24.292 | 0.01475 | crosses cellq1158s4 WALL0 |
| poke | ROOF2>>CHIMNEY | cell:ROOF2 | near | 45 | 1158 | 31734 | 9.092, 1.445, -25.381 | 0.00765 | crosses cellq948s2 CHIMNEY |
| poke | ROOF2>>CHIMNEY | cell:ROOF2 | mid | 45 | 1158 | 31989 | 9.092, 1.445, -25.381 | 0.00538 | crosses cellq948s2 CHIMNEY |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | near | 26 | 1091 | 16628 | 0.163, 2.766, -4.662 | 0.11874 | crosses cellq1088s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 26 | 1091 | 16800 | 0.037, 2.647, -4.619 | 0.08003 | crosses cellq1088s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 26 | 1091 | 16801 | 0.037, 2.647, -4.619 | 0.0749 | crosses cellq1089s2 ROOF0 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | far | 45 | 1158 | 32096 | 9.734, 1.481, -24.85 | 0.01492 | crosses cellq1158s3 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | near | 45 | 1158 | 31733 | 9.705, 1.569, -24.791 | 0.01195 | crosses cellq1158s3 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | mid | 45 | 1158 | 31988 | 9.692, 1.518, -24.791 | 0.00849 | crosses cellq1158s3 ROOF1 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 26 | 1091 | 16799 | 0.037, 2.647, -4.619 | 0.04668 | crosses cellq1090s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 45 | 1158 | 31985 | 10.084, 0.958, -24.984 | 0.00921 | crosses cellq1158s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | near | 45 | 1158 | 31729 | 10.064, 0.961, -24.984 | 0.00748 | crosses cellq1158s2 ROOF2 |
| poke | ROOF2>>TIMBER | cell:ROOF2 | mid | 26 | 1091 | 16805 | -0.47, 1.763, -4.693 | 0.04627 | crosses cellq1090s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 26 | 1091 | 16634 | -0.514, 1.641, -4.76 | 0.04626 | crosses cellq1090s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | mid | 26 | 1091 | 16803 | 0.047, 1.763, -3.885 | 0.04436 | crosses cellq1088s1 TIMBER |
| poke | ROOF2>>WALL0 | cell:ROOF2 | near | 26 | 1091 | 16631 | 0.09, 1.641, -3.816 | 0.01676 | crosses cellq1088s1 WALL0 |
| poke | ROOF2>>WALL0 | cell:ROOF2 | mid | 26 | 1091 | 16802 | 0.047, 1.763, -3.885 | 0.00857 | crosses cellq1088s1 WALL0 |
| poke | ROOF2>>WALL2 | cell:ROOF2 | near | 26 | 1091 | 16633 | -0.514, 1.641, -4.76 | 0.01548 | crosses cellq1090s1 WALL2 |
| poke | ROOF2>>WALL2 | cell:ROOF2 | mid | 26 | 1091 | 16804 | -0.47, 1.763, -4.693 | 0.00765 | crosses cellq1090s1 WALL2 |
| poke | TIMBER>>CHIMNEY | cell:TIMBER | mid | 9 | 1 | 7060 | -20.161, 1.496, 1.898 | 0.01756 | crosses cellq0s2 CHIMNEY |
| poke | TIMBER>>CHIMNEY | cell:TIMBER | mid | 7 | 942 | 5113 | -20.066, 2.001, -20.61 | 0.01621 | crosses cellq943s2 CHIMNEY |
| poke | TIMBER>>CHIMNEY | cell:TIMBER | mid | 24 | 573 | 14367 | 29.433, 6.492, -11.462 | 0.01448 | crosses cellq1041s9 CHIMNEY |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 41 | 748 | 27472 | -26.508, 0.957, -20.922 | 0.08636 | crosses cellq748s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 29 | 253 | 20054 | -18.67, 0.957, -15.564 | 0.07122 | crosses cellq253s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 34 | 681 | 24321 | 1.624, 7.078, -5.764 | 0.07015 | crosses cellq681s10 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 41 | 748 | 27393 | -26.127, 0.918, -21.26 | 0.46328 | crosses cellq748s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 16 | 954 | 10292 | -1.36, 1.607, -2.394 | 0.3566 | crosses cellq954s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 4 | 1559 | 2945 | -6.561, 0.957, -31.968 | 0.16598 | crosses cellq1559s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 28 | 468 | 19077 | -18.292, 1.263, -18.192 | 0.1617 | crosses cellq468s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 38 | 170 | 27057 | -23.063, 0.938, 7.23 | 0.15637 | crosses cellq170s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 17 | 317 | 10706 | 21.13, 0.957, 19.705 | 0.06032 | crosses cellq317s2 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 25 | 1345 | 15396 | 1.69, 2.251, 6.105 | 0.21063 | crosses cellq523s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 36 | 1303 | 24949 | 11.28, 1.276, 20.464 | 0.21011 | crosses cellq1305s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 4 | 514 | 2255 | -7.232, 1.125, 22.458 | 0.19468 | crosses cellq278s2 TIMBER |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 30 | 1226 | 21432 | 9.668, 1.223, 14.909 | 0.049 | crosses cellq1226s2 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | mid | 17 | 317 | 10646 | 21.57, 0.805, 19.679 | 0.04821 | crosses cellq317s2 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | far | 17 | 317 | 10708 | 21.878, 0.957, 19.663 | 0.04201 | crosses cellq317s2 WALL0 |
| poke | TIMBER>>WALL2 | stilt:TIMBER | mid | 26 | 1223 | 17308 | 17.274, 0.618, 33.488 | 0.0109 | crosses cellq1223s2 WALL2 |
| poke | TIMBER>>WALL2 | stilt:TIMBER | near | 26 | 1223 | 17084 | 17.253, 0.593, 33.413 | 0.00442 | crosses cellq1223s2 WALL2 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 22 | 577 | 12878 | 29.748, 0.825, -19.575 | 0.09635 | crosses cellq577s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 2 | 524 | 1469 | -14.409, 1.15, -4.5 | 0.07308 | crosses cellq524s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 28 | 468 | 19079 | -18.043, 1.15, -18.994 | 0.05544 | crosses cellq468s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | near | 41 | 748 | 27281 | -26.276, 0.925, -21.117 | 0.05062 | crosses cellq748s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 41 | 748 | 27396 | -26.302, 0.825, -21.095 | 0.05035 | crosses cellq748s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 2 | 265 | 1929 | 33.149, 1.083, 6.13 | 0.01206 | crosses cellq379s3 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 26 | 1091 | 16876 | -0.786, 1.475, -3.629 | 0.20582 | crosses cellq1091s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 38 | 170 | 27056 | -22.838, 0.825, 7.121 | 0.19384 | crosses cellq170s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 17 | 317 | 10643 | 21.439, 0.825, 19.683 | 0.1143 | crosses cellq317s2 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 27 | 1066 | 18157 | 12.622, 1.584, 1.227 | 0.0339 | crosses cellq1292s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 27 | 1066 | 18375 | 12.622, 1.584, 1.227 | 0.02914 | crosses cellq1292s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 42 | 572 | 27908 | -10.545, 0.898, 28.249 | 0.02552 | crosses cellq862s2 TIMBER |
| poke | WALL1>>ROOF0 | cell:WALL1 | mid | 41 | 748 | 27390 | -26.198, 0.825, -21.182 | 0.05131 | crosses cellq748s2 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 41 | 748 | 27275 | -26.224, 0.925, -21.16 | 0.05103 | crosses cellq748s2 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 41 | 748 | 27276 | -25.466, 0.875, -21.742 | 0.01572 | crosses cellq672s2 ROOF0 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 4 | 1559 | 2944 | -6.559, 0.825, -31.966 | 0.16362 | crosses cellq1559s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 6 | 803 | 3552 | -23.283, 1.15, -7.907 | 0.14238 | crosses cellq803s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 26 | 1164 | 16457 | 31.239, 0.825, 3.408 | 0.14232 | crosses cellq1164s2 ROOF1 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 26 | 1091 | 16878 | -0.648, 1.475, -4.23 | 0.06937 | crosses cellq1091s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 25 | 1345 | 15538 | 0.999, 1.8, 5.346 | 0.06263 | crosses cellq1345s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 17 | 317 | 10648 | 21.587, 0.825, 19.666 | 0.05117 | crosses cellq317s2 ROOF0 |
| poke | WALL2>>ROOF2 | cell:WALL2 | mid | 17 | 317 | 10647 | 21.32, 0.825, 20.137 | 0.15517 | crosses cellq317s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 28 | 468 | 19076 | -18.317, 1.15, -18.519 | 0.0576 | crosses cellq468s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | mid | 45 | 1158 | 31983 | 10.073, 0.825, -24.979 | 0.04328 | crosses cellq1158s2 ROOF2 |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 25 | 1345 | 15541 | 0.508, 2.266, 4.646 | 0.02069 | crosses cellq1347s2 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 26 | 1091 | 16789 | -0.656, 1.475, -3.918 | 0.01917 | crosses cellq1091s2 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | near | 25 | 1345 | 15398 | 0.508, 2.266, 4.646 | 0.00976 | crosses cellq1347s2 TIMBER |
| poke | WALL2>>WALL0 | cell:WALL2 | mid | 25 | 1345 | 15540 | 0.999, 1.8, 5.346 | 0.00938 | crosses cellq1345s2 WALL0 |
| zfight | CHIMNEY~SNOWCAP | cell:CHIMNEY | near | 36 | 573 | 24551 | -4.947, 1.999, -10.539 | 0.0016 | cell:SNOWCAP |
| zfight | STONEB0~STEP | cell:STONEB0 | near | 28 | 183 | 19394 | -18.118, 0.667, -7.535 | 0.00008 | cell:STEP |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 25 | 242 | 14600 | 12.125, 0.137, -28.083 | 0.00018 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 16 | 954 | 10104 | -1.476, 1.133, -2.917 | 0.00004 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 28 | 468 | 18763 | -18.339, 0.85, -18.829 | 0.00027 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 38 | 170 | 26746 | -22.616, 0.525, 6.996 | 0.0002 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 45 | 1158 | 31725 | 10.055, 0.525, -24.989 | 0.00011 | cell:STONEB0 |
| zfight | TIMBER~ROOF0 | cell:TIMBER | near | 24 | 573 | 14092 | 29.024, 5.497, -10.505 | 0.00145 | cell:ROOF0 |
| zfight | TIMBER~ROOF0 | cell:TIMBER | near | 46 | 1626 | 33031 | 13.606, 1.598, -9.929 | 0.00121 | cell:ROOF0 |
| zfight | WALL2~DARK | cell:WALL2 | far | 38 | 170 | 27055 | -22.659, 0.825, 6.726 | 0.02679 | cell:DARK |
| zfight | WALL2~DARK | cell:WALL2 | far | 45 | 1158 | 32091 | 10.252, 0.825, -25.04 | 0.01997 | cell:DARK |

### cloudrest

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-thin | cell:ROOF0 | near | 6 | 1258 | 3894 | 21.476, 1.796, 23.52 | 0.001 | width 6.8 mm |
| crack | gap-thin | cell:STONEB0 | mid | 31 | 1706 | 19732 | -23.851, 0.525, -18.88 | 0.001 | width 6.8 mm |
| crack | gap-thin | cell:WALL0 | near | 32 | 1106 | 20453 | 21.21, 0.75, -0.112 | 0.001 | width 6.8 mm |
| crack | gap-wide | cell:ROOF0 | near | 40 | 1364 | 26467 | 7.92, 1.734, 32.787 | 0.00595 | width 40.5 mm |
| crack | gap-wide | cell:ROOF0 | near | 40 | 1364 | 26468 | 7.919, 1.734, 32.793 | 0.00595 | width 40.5 mm |
| crack | gap-wide | cell:ROOF0 | near | 27 | 112 | 16382 | 4.155, 1.149, -23.407 | 0.00594 | width 40.4 mm |
| degenerate | zero-area | ground:ROAD | near | 11 | 767 | 6306 | 2.717, 0.708, -18.941 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 11 | 767 | 6307 | 2.816, 0.722, -18.818 | 0 |  |
| degenerate | zero-area | ground:ROAD | mid | 11 | 767 | 6348 | 2.717, 0.708, -18.941 | 0 |  |
| floating | detached-part | cell:ROOF0 | far | 13 | 518 | 8219 | -34.928, 1.42, -22.633 | 0.06033 | 200 tris, gap 410 mm |
| floating | detached-part | cell:ROOF0 | far | 47 | 1315 | 30903 | -8.946, 2.469, -20.382 | 0.05687 | 200 tris, gap 387 mm |
| floating | detached-part | cell:ROOF0 | far | 22 | 1339 | 14364 | -31.717, 6.605, 14.042 | 0.04138 | 150 tris, gap 281 mm |
| hole | open-edge | cell:ROOF1 | far | 45 | 440 | 29638 | 1.107, 2.076, -9.142 | 1.6292 |  |
| hole | open-edge | cell:CHIMNEY | far | 46 | 1080 | 30040 | 15.378, 3.139, 15.02 | 1.46818 |  |
| hole | open-edge | cell:STONEB0 | near | 38 | 234 | 25314 | -27.761, 0.525, 6.708 | 1.43797 |  |
| hole | open-edge-facing-down | stilt:DARK | near | 2 | 615 | 1936 | 25.121, 0.646, 26.435 | 0.95981 |  |
| hole | open-edge-facing-down | stilt:DARK | mid | 2 | 615 | 2150 | 25.121, 0.646, 26.435 | 0.95981 |  |
| hole | open-edge-facing-down | cell:ROOF0 | mid | 1 | 850 | 1073 | -0.306, 1.778, -21.351 | 0.49987 |  |
| inverted | outer-face-into-solid | cell:WALL0 | near | 30 | 614 | 19056 | -1.481, 1.719, 3.539 | 0.58833 | meets back of cell:MORTAR |
| inverted | outer-face-into-solid | cell:WALL0 | mid | 30 | 614 | 19248 | -1.481, 1.719, 3.539 | 0.58833 | meets back of cell:MORTAR |
| inverted | outer-face-into-solid | cell:WALL0 | mid | 20 | 847 | 12709 | -22.656, 0.61, -29.087 | 0.587 | meets back of cell:WALL0 |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 22 | 1339 | 14293 | -31.749, 6.92, 13.968 | 0.04883 | crosses cellq1337s11 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 1 | 850 | 1090 | -0.541, 2.262, -20.109 | 0.03783 | crosses cellq851s2 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 27 | 112 | 16538 | 3.136, 1.265, -23.611 | 0.03559 | crosses cellq193s2 CHIMNEY |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 10 | 113 | 6153 | -31.111, 0.888, 4.897 | 0.01144 | crosses cellq114s2 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 7 | 332 | 5190 | 25.777, 1.538, -3.99 | 0.0059 | crosses cellq335s2 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 7 | 332 | 5191 | 25.71, 1.545, -4.073 | 0.00472 | crosses cellq333s2 ROOF1 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 21 | 671 | 13171 | 21.628, 2.376, 18.809 | 0.09167 | crosses cellq287s4 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 22 | 891 | 13621 | 23.874, 6.067, 16.424 | 0.03478 | crosses cellq395s8 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 22 | 891 | 13828 | 23.796, 5.993, 16.455 | 0.01863 | crosses cellq395s8 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 11 | 1207 | 6966 | -15.628, 1.218, -29.049 | 0.04428 | crosses cellq243s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 3 | 746 | 2897 | -6.2, 2.362, -4.739 | 0.02363 | crosses cellq1424s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 0 | 1357 | 687 | 6.76, 1.867, 25.266 | 0.02112 | crosses cellq778s3 ROOF1 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | mid | 26 | 1541 | 15050 | -16.589, 1.305, -9.393 | 0.01493 | crosses cellq1541s2 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 26 | 1541 | 14825 | -16.585, 1.308, -9.394 | 0.01066 | crosses cellq1541s2 TIMBER |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | near | 13 | 1581 | 7568 | 17.573, 1.539, -12.918 | 0.00817 | crosses cellq859s2 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | near | 13 | 518 | 7972 | -35.997, 0.889, -21.244 | 0.00584 | crosses cellq173s2 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | mid | 40 | 1364 | 26690 | 8.423, 1.208, 34.149 | 0.00499 | crosses cellq1362s2 CHIMNEY |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | near | 0 | 1357 | 510 | 6.187, 1.217, 23.384 | 0.03854 | crosses cellq1358s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | near | 45 | 440 | 29365 | 0.562, 2.195, -8.679 | 0.03121 | crosses cellq593s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | near | 2 | 615 | 2108 | 24.051, 1.542, 26.208 | 0.01942 | crosses cellq995s3 ROOF0 |
| poke | ROOF1>>TIMBER | cell:ROOF1 | mid | 26 | 1541 | 15049 | -15.67, 1.305, -9.571 | 0.01493 | crosses cellq1541s2 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 26 | 1541 | 14824 | -15.667, 1.308, -9.572 | 0.01067 | crosses cellq1541s2 TIMBER |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 0 | 763 | 301 | 12.576, 1.608, 15.643 | 0.16001 | crosses cellq763s3 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 39 | 1634 | 25991 | -5.184, 0.957, -28.072 | 0.15346 | crosses cellq1634s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 38 | 226 | 25266 | -13.781, 0.957, 30.973 | 0.15205 | crosses cellq226s2 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 45 | 440 | 29639 | 0.996, 1.932, -10.078 | 0.23495 | crosses cellq440s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 8 | 680 | 5829 | -1.49, 1.932, 15.114 | 0.16943 | crosses cellq680s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 21 | 248 | 13449 | -16.671, 1.932, -0.061 | 0.1585 | crosses cellq248s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 41 | 1421 | 27329 | 7.182, 2.383, -1.281 | 0.22592 | crosses cellq1421s3 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 28 | 1637 | 17564 | -22.295, 4.658, -14.64 | 0.21732 | crosses cellq1637s8 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 4 | 760 | 3437 | -3.506, 1.932, 19.296 | 0.0528 | crosses cellq760s2 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 32 | 267 | 20248 | 7.396, 1.809, -7.911 | 0.23227 | crosses cellq1057s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 30 | 614 | 19042 | -1.472, 2.094, 3.219 | 0.18564 | crosses cellq768s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 18 | 1462 | 10067 | -10.282, 1.438, 13.253 | 0.17864 | crosses cellq1053s2 TIMBER |
| poke | TIMBER>>WALL0 | cell:TIMBER | mid | 41 | 1421 | 27233 | 7.354, 2.47, -0.859 | 0.0487 | crosses cellq1421s3 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | far | 41 | 1421 | 27331 | 7.382, 2.582, -0.691 | 0.02333 | crosses cellq1421s3 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 41 | 1421 | 27055 | 7.355, 2.425, -0.859 | 0.00759 | crosses cellq1421s3 WALL0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 38 | 234 | 25523 | -27.494, 0.825, 6.502 | 0.34058 | crosses cellq234s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 10 | 113 | 6262 | -31.887, 0.5, 5.376 | 0.27178 | crosses cellq113s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 31 | 835 | 20067 | 20.468, 0.825, -16.863 | 0.22662 | crosses cellq835s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 26 | 1302 | 16278 | -10.697, 1.15, -26.373 | 0.0643 | crosses cellq1302s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 6 | 1258 | 4162 | 21.647, 0.825, 22.941 | 0.02459 | crosses cellq1258s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 6 | 1258 | 4092 | 21.801, 0.825, 22.999 | 0.01825 | crosses cellq1258s2 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 4 | 760 | 3438 | -3.6, 1.8, 19.713 | 0.17264 | crosses cellq760s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 4 | 760 | 3346 | -3.441, 1.8, 19.602 | 0.1291 | crosses cellq760s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 46 | 1344 | 30391 | -13.966, 1.8, 16.992 | 0.10824 | crosses cellq1344s2 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 20 | 1272 | 11596 | -33.37, 4.849, 14.784 | 0.22564 | crosses cellq538s8 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 20 | 1272 | 11371 | -33.37, 4.849, 14.784 | 0.21368 | crosses cellq538s8 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 40 | 1364 | 26691 | 8.573, 1.879, 33.509 | 0.15866 | crosses cellq1363s3 TIMBER |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 1 | 850 | 1086 | 0.105, 1.8, -21.292 | 0.15823 | crosses cellq850s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 21 | 248 | 13448 | -16.671, 1.8, -0.058 | 0.15502 | crosses cellq248s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 39 | 1634 | 25988 | -5.717, 0.825, -28.283 | 0.04697 | crosses cellq1634s2 ROOF1 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 4 | 760 | 3435 | -3.504, 1.8, 19.295 | 0.15981 | crosses cellq760s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 4 | 760 | 3342 | -3.408, 1.8, 19.445 | 0.05699 | crosses cellq760s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | near | 4 | 760 | 3180 | -3.41, 1.7, 19.447 | 0.00816 | crosses cellq760s2 ROOF0 |
| poke | WALL2>>ROOF2 | cell:WALL2 | mid | 46 | 1344 | 30389 | -14.095, 1.8, 16.878 | 0.0279 | crosses cellq1344s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | near | 4 | 760 | 3181 | -3.408, 1.85, 19.446 | 0.01038 | crosses cellq760s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | near | 46 | 1344 | 30187 | -14.095, 1.85, 16.88 | 0.00634 | crosses cellq1344s2 ROOF2 |
| zfight | ROAD~SKIRT | ground:ROAD | near | 7 | 332 | 5188 | 26.705, 0.448, -4.812 | 0.02572 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | mid | 7 | 332 | 5315 | 26.705, 0.448, -4.812 | 0.02572 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | far | 7 | 332 | 5377 | 26.705, 0.448, -4.812 | 0.02572 | cell:SKIRT |
| zfight | SHUTTER~RAIL | cell:SHUTTER | near | 46 | 1080 | 29793 | 15.651, 2.278, 14.034 | 0.00072 | cell:RAIL |
| zfight | SHUTTER~RAIL | cell:SHUTTER | near | 0 | 763 | 151 | 12.393, 1.297, 16.364 | 0.00066 | cell:RAIL |
| zfight | SHUTTER~RAIL | cell:SHUTTER | near | 43 | 616 | 28798 | 0.104, 1.628, -21.994 | 0.00065 | cell:RAIL |
| zfight | STONEB0~WALL0 | cell:STONEB0 | near | 32 | 1106 | 20529 | 21.502, 0.525, -0.143 | 0.00871 | cell:WALL0 |
| zfight | STONEB0~WALL0 | cell:STONEB0 | mid | 32 | 1106 | 20610 | 21.502, 0.525, -0.143 | 0.00871 | cell:WALL0 |
| zfight | STONEB0~WALL0 | cell:STONEB0 | near | 47 | 1315 | 30623 | -10.042, 0.525, -20.495 | 0.00866 | cell:WALL0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 35 | 117 | 22555 | 2.782, 0.223, -38.73 | 0.00017 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 26 | 1248 | 15278 | 10.967, 1.052, -4.086 | 0.00016 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 26 | 1302 | 16042 | -10.51, 0.479, -26.538 | 0.00003 | cell:STONEB0 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | near | 0 | 763 | 150 | 11.477, 0.525, 15.899 | 0.00795 | cell:WALL1 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | mid | 0 | 763 | 298 | 11.477, 0.525, 15.899 | 0.00795 | cell:WALL1 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | near | 26 | 1248 | 15277 | 11.09, 1.175, -4.802 | 0.00703 | cell:WALL1 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | near | 41 | 1421 | 27051 | 7.473, 1.5, -0.417 | 0.00786 | cell:WALL2 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | mid | 41 | 1421 | 27229 | 7.473, 1.5, -0.417 | 0.00786 | cell:WALL2 |
| zfight | TIMBER~RAIL | cell:TIMBER | near | 22 | 891 | 13618 | 22.806, 3.561, 17.117 | 0.00022 | cell:RAIL |
| zfight | TIMBER~RAIL | cell:TIMBER | near | 46 | 1080 | 29794 | 15.666, 2.261, 13.89 | 0.00021 | cell:RAIL |
| zfight | TIMBER~RAIL | cell:TIMBER | near | 0 | 763 | 152 | 12.303, 1.286, 16.468 | 0.0002 | cell:RAIL |
| zfight | TIMBER~TRIM | cell:TIMBER | far | 33 | 601 | 21134 | -28.5, 0.867, -23.88 | 0.03549 | cell:TRIM |
| zfight | TIMBER~TRIM | cell:TIMBER | far | 33 | 601 | 21135 | -28.5, 1.517, -23.88 | 0.03549 | cell:TRIM |

### wildwood

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-thin | ground:ROAD | near | 42 | 416 | 20843 | 7.722, 0.672, -21.909 | 0.001 | width 6.8 mm |
| crack | gap-thin | ground:ROAD | mid | 42 | 416 | 20887 | 7.722, 0.672, -21.909 | 0.001 | width 6.8 mm |
| crack | gap-thin | ground:ROAD | far | 42 | 416 | 20931 | 7.722, 0.672, -21.909 | 0.001 | width 6.8 mm |
| crack | gap-wide | cell:PLANK | near | 14 | 953 | 6357 | -11.651, 1.162, -11.024 | 0.00598 | width 40.6 mm |
| crack | gap-wide | cell:PLANK | near | 14 | 953 | 6369 | -11.653, 1.166, -11.028 | 0.00598 | width 40.6 mm |
| crack | gap-wide | cell:PLANK | near | 34 | 168 | 16649 | 4.106, 0.517, -22.35 | 0.00597 | width 40.6 mm |
| degenerate | zero-area | ground:ROAD | near | 1 | 1046 | 989 | 8.934, 0.384, -20.99 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 1 | 1046 | 990 | 8.781, 0.4, -21.018 | 0 |  |
| degenerate | zero-area | ground:ROAD | mid | 1 | 1046 | 1064 | 8.934, 0.384, -20.99 | 0 |  |
| floating | detached-part | cell:DARK | near | 22 | 1289 | 10838 | -10.766, 1.102, -34.819 | 0.17671 | 30 tris, gap 1202 mm |
| floating | detached-part | cell:DARK | mid | 22 | 1289 | 10877 | -10.766, 1.102, -34.819 | 0.17671 | 30 tris, gap 1202 mm |
| floating | detached-part | cell:DARK | far | 22 | 1289 | 10910 | -10.766, 1.102, -34.819 | 0.17541 | 36 tris, gap 1193 mm |
| hole | open-edge | ground:ROAD | near | 19 | 1366 | 8777 | 9.844, 0.67, 22.419 | 1.18313 |  |
| hole | open-edge | ground:SIDEWALK | near | 19 | 1366 | 8779 | 9.844, 0.72, 22.419 | 1.18313 |  |
| hole | open-edge | ground:ROAD | mid | 19 | 1366 | 8860 | 9.844, 0.67, 22.419 | 1.18313 |  |
| hole | open-edge-facing-down | stilt:DARK | near | 28 | 1261 | 13254 | -32.756, 0.646, 26.331 | 0.95746 |  |
| hole | open-edge-facing-down | stilt:DARK | mid | 28 | 1261 | 13366 | -32.756, 0.646, 26.331 | 0.95746 |  |
| hole | open-edge-facing-down | stilt:DARK | far | 28 | 1261 | 13466 | -32.756, 0.646, 26.331 | 0.95746 |  |
| inverted | outer-face-into-solid | cell:STONE | far | 33 | 1282 | 16094 | -13.382, 1.064, -5.868 | 0.59303 | meets back of cell:STONE |
| inverted | outer-face-into-solid | cell:STONE | far | 38 | 695 | 18445 | 33.084, 0.414, -3.177 | 0.57948 | meets back of cell:STONE |
| inverted | outer-face-into-solid | cell:STONE | far | 33 | 1282 | 16095 | -13.336, 1.106, -5.868 | 0.56222 | meets back of cell:STONE |
| poke | STONE1>>STONE | cell:STONE1 | near | 33 | 1282 | 15908 | -13.446, 1.037, -5.104 | 0.01297 | crosses cellq1281s2 STONE |
| poke | STONE1>>STONE | cell:STONE1 | mid | 33 | 1282 | 15995 | -13.446, 1.037, -5.104 | 0.01297 | crosses cellq1281s2 STONE |
| poke | STONE1>>STONE1 | cell:STONE1 | far | 33 | 1282 | 16078 | -12.841, 1.037, -5.282 | 0.05709 | crosses cellq1281s2 STONE1 |
| poke | STONE1>>STONE1 | cell:STONE1 | far | 16 | 1238 | 7509 | -22.047, 0.386, -20.403 | 0.05203 | crosses cellq1238s3 STONE1 |
| poke | STONE1>>STONE1 | cell:STONE1 | near | 38 | 70 | 18675 | 41.248, 0.105, 15.916 | 0.02624 | crosses cellq69s3 STONE1 |
| poke | STONE2>>STONE2 | cell:STONE2 | near | 38 | 70 | 18676 | 41.448, 0.035, 15.91 | 0.00743 | crosses cellq69s3 STONE2 |
| poke | STONE>>STONE1 | cell:STONE | far | 16 | 1238 | 7507 | -21.684, 0.411, -20.503 | 0.05295 | crosses cellq1238s3 STONE1 |
| poke | STONE>>STONE1 | cell:STONE | far | 16 | 1238 | 7508 | -21.238, 0.416, -20.277 | 0.04816 | crosses cellq1122s2 STONE1 |
| poke | STONE>>STONE1 | cell:STONE | near | 16 | 1238 | 7333 | -21.882, 0.388, -20.439 | 0.0219 | crosses cellq1238s3 STONE1 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 23 | 916 | 11011 | 30.377, 0.45, 13.789 | 0.32467 | crosses cellq1636s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | mid | 23 | 916 | 11101 | 30.377, 0.45, 13.789 | 0.32467 | crosses cellq1636s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | far | 23 | 916 | 11188 | 30.377, 0.45, 13.789 | 0.32467 | crosses cellq1636s2 TIMBER |

## Transparency audit (static scan, 36 transparent materials)

Flags: `depth-write` = transparent but writes depth (hides what is behind it, order-dependent); `order` = no renderOrder anywhere in its file (drawn by distance only).

| where | material | depthWrite | side | blending | renderOrder | flags |
|---|---|---|---|---|---|---|
| src/render/aurora.ts:44 | m (ShaderMaterial) | false | DoubleSide | AdditiveBlending | file sets some |  |
| src/render/bubbles.ts:91 | tex (SpriteMaterial) | false | Front | Normal | file sets some |  |
| src/render/bubbles.ts:129 | map (SpriteMaterial) | false | Front | AdditiveBlending | file sets some |  |
| src/render/cloudsea.ts:242 | cloudMat (ShaderMaterial) | false | DoubleSide | Normal | file sets some |  |
| src/render/cloudsea.ts:288 | fallMat (ShaderMaterial) | false | DoubleSide | Normal | file sets some |  |
| src/render/domes.ts:45 | rules (ShaderMaterial) | false | DoubleSide | Normal | file sets some |  |
| src/render/events.ts:73 | map (PointsMaterial) | false | Front | AdditiveBlending | none | order |
| src/render/ferry.ts:36 | boat (MeshLambertMaterial) | false | DoubleSide | Normal | file sets some |  |
| src/render/finds.ts:19 | ringGeo (MeshBasicMaterial) | false | Front | Normal | none | order |
| src/render/marssky.ts:31 | starMat (PointsMaterial) | false | Front | Normal | file sets some |  |
| src/render/marssky.ts:36 | glowMat (ShaderMaterial) | false | Front | AdditiveBlending | file sets some |  |
| src/render/marssky.ts:41 | moon (MeshBasicMaterial) | false | Front | Normal | file sets some |  |
| src/render/opensea.ts:419 | glassMat (MeshBasicMaterial) | false | DoubleSide | AdditiveBlending | file sets some |  |
| src/render/opensea.ts:420 | boatMat (MeshLambertMaterial) | false | DoubleSide | AdditiveBlending | file sets some |  |
| src/render/opensea.ts:423 | glassDay (MeshBasicMaterial) | false | Front | AdditiveBlending | file sets some |  |
| src/render/overlays.ts:90 | mat (LineBasicMaterial) | default (true) | Front | Normal | file sets some | depth-write |
| src/render/props.ts:86 | trees (MeshBasicMaterial) | false | Front | AdditiveBlending | none | order |
| src/render/props.ts:113 | lampBody (PointsMaterial) | false | Front | AdditiveBlending | none | order |
| src/render/props.ts:126 | lights (PointsMaterial) | false | Front | AdditiveBlending | none | order |
| src/render/scene.ts:97 | gridBase (LineBasicMaterial) | default (true) | Front | Normal | file sets some | depth-write |
| src/render/scene.ts:124 | hoverMat (MeshBasicMaterial) | false | DoubleSide | AdditiveBlending | file sets some |  |
| src/render/sea.ts:135 | seaMat (ShaderMaterial) | false | Front | Normal | file sets some |  |
| src/render/sea.ts:226 | ringMat (ShaderMaterial) | false | Front | Normal | file sets some |  |
| src/render/sea.ts:261 | ribbonMat (ShaderMaterial) | false | DoubleSide | Normal | file sets some |  |
| src/render/seafloor.ts:125 | mkInst (MeshBasicMaterial) | false | Front | AdditiveBlending | none | order |
| src/render/seafloor.ts:134 | i (ShaderMaterial) | false | Front | AdditiveBlending | none | order |
| src/render/seafloor.ts:151 | g (ShaderMaterial) | false | Front | Normal | none | order |
| src/render/sealife.ts:201 | group (MeshLambertMaterial) | false | DoubleSide | Normal | file sets some |  |
| src/render/smoke.ts:39 | mat (ShaderMaterial) | false | DoubleSide | Normal | file sets some |  |
| src/render/town.ts:97 | ? (MeshBasicMaterial) | false | DoubleSide | Normal | file sets some |  |
| src/render/tubes.ts:57 | glass (ShaderMaterial) | false | DoubleSide | Normal | file sets some |  |
| src/render/underwater.ts:83 | glowMat (ShaderMaterial) | false | DoubleSide | AdditiveBlending | file sets some |  |
| src/render/weather.ts:35 | rainU (ShaderMaterial) | false | Front | Normal | file sets some |  |
| src/render/weather.ts:53 | flakes (ShaderMaterial) | false | Front | Normal | set |  |
| src/render/weather.ts:76 | bankU (ShaderMaterial) | false | Front | Normal | file sets some |  |
| src/render/wildlife.ts:81 | fishMat (ShaderMaterial) | false | DoubleSide | Normal | file sets some |  |
