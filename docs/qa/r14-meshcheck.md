# R14 mesh-integrity check

Generated 2026-12-21 by scripts/meshcheck.mjs (checker src/qa/meshcheck.ts, towns src/qa/session.ts). Findings: /tmp/mc4o/<world>.jsonl; focus shots: `node e2e/r14-focus.mjs <jsonl> <line,...>` (e2e/r14-focus.mjs).

A sample is one window: a centre quad column and every quad touching it, built at tiers near (0), mid (1) and far (2) from a Generate town, a random edit session (house, shop, road, pier, river, raise, lower, demolish, tubes in Kelp) or a session topped up by Generate. Counts are per 1000 windows (all three tiers together unless stated); structural = walls, roofs, stone bodies, ground layers; detail = relief parts (beams, shutters, rails, stone relief) whose open edges are by design.

**How to read (r14 s3):** open edges are classed by camera: `hole/seethrough` = a view ray from one of 16 camera directions above the horizon passes through the gap and its first hit behind is the back of a surface (inside of a part), with nothing in front; `hole/hidden` = closed beyond, buried or never seen (not a defect). `crack/gap-seethrough` = two surfaces end 2 mm or more apart (measured) and a camera sees through; `gap-subpixel` (under 2 mm) and `gap-hidden` are not defects. `inverted` now needs the face's +normal side inside a solid and its -normal side outside (5-ray votes). Focus shots in /mnt/project-files/r14/meshcheck/ (bay lines of /tmp/mc3/bay.jsonl).

**Confirmed real (shot shows it):** (1) roof seam slivers: ROOF0 (also thatch) see-through slivers show grass or sky between shingle runs at near and mid tier (bay-hole-seethrough-456-c, -969-d, -480-b); (2) wall corner and wall-to-roof hairline seams, light line along the corner (bay-hole-seethrough-1576-b, -3936-a); (3) pier plank hairline showing sea (bay-hole-seethrough-1184-a); (4) dark wedge at a bent plinth stone corner, STONEB0 normal-flipped (bay-degenerate-normal-flipped-vs-winding-6904-a). **Not confirmed (shot does not show it):** hole/seethrough at far tier (bay 3024), crack/gap-seethrough on 2 mm gaps (bay 7667), inverted (bay 143 shows only a small green sliver at a plinth corner), floating detached-part (bay 480 shows no detached frame; far-tier floating frames still unconfirmed). Counts per 1000 windows of the confirmed hole/seethrough class (structural, all tiers; bay, reddust, kelp, lantern, hearthmoor, oasis, frostfjord, cloudrest, wildwood): 21800, 10300, 7800, 11300, 17300, 9400, 4900, 10600, 2300 (was 100000 to 290000 before the camera test); crack/gap-seethrough 3400, 320, 90, 1300, 4000, 2000, 880, 850, 1000; inverted 3100, 160, 3000, 2300, 9400, 210, 2700, 3200, 480 (was 6000 to 60000). Per-tier counts are in the meta lines. Poke and zfight classes are unchanged from the first run and not re-validated.

| world | windows | windows/s (3 tiers) | est. min for 5000 (one process) |
|---|---|---|---|
| bay | 200 | 0.512 | 163 |
| reddust | 200 | 0.629 | 132 |
| kelp | 200 | 0.53 | 157 |
| lantern | 200 | 0.67 | 124 |
| hearthmoor | 200 | 0.501 | 166 |
| oasis | 200 | 0.846 | 99 |
| frostfjord | 200 | 0.911 | 91 |
| cloudrest | 200 | 0.756 | 110 |
| wildwood | 200 | 1.317 | 63 |

## Totals per 1000 windows by check and class (all tiers, before the per-window example cap, from the totals in each world's meta line)

| class | bay | reddust | kelp | lantern | hearthmoor | oasis | frostfjord | cloudrest | wildwood |
|---|---|---|---|---|---|---|---|---|---|
| crackgap-hidden | 7965 | 38605 | 20920 | 5575 | 9720 | 2725 | 17825 | 2495 | 2540 |
| crackgap-hidden-detail | 3495 | 21525 | 3870 | 3365 | 3715 | 11105 | 3070 | 6730 | 910 |
| crackgap-seethrough | 2790 | 365 | 95 | 1295 | 3955 | 1010 | 815 | 580 | 1030 |
| crackgap-seethrough-detail | 1140 | 365 | 45 | 375 | 50 | 140 | 695 | 690 | 445 |
| crackgap-subpixel | 11775 | 69660 | 22980 | 7475 | 28630 | 3475 | 38035 | 4610 | 550 |
| crackgap-subpixel-detail | 1855 | 13730 | 890 | 4855 | 2670 | 105 | 3070 | 6155 | 80 |
| degeneratezero-area | 75 | 1575 | 195 | 405 | 390 | 465 | 120 | 35 | 405 |
| floatingdetached-part | 1875 | 2180 | 1525 | 855 | 315 | 2155 | 205 | 350 | 1275 |
| holehidden | 236520 | 202440 | 83290 | 253475 | 179370 | 76990 | 145495 | 240785 | 113180 |
| holehidden-detail | 149510 | 220980 | 177190 | 134250 | 77765 | 173835 | 46920 | 74210 | 63290 |
| holeseethrough | 24415 | 11620 | 7620 | 20230 | 18295 | 9315 | 5005 | 15805 | 2485 |
| holeseethrough-detail | 29315 | 12450 | 10815 | 7230 | 6565 | 30420 | 9450 | 7640 | 16975 |
| invertedouter-face-into-solid | 2865 | 160 | 2940 | 1985 | 8890 | 1030 | 2560 | 3380 | 390 |
| pokeCHIMNEY>>CHIMNEY | 0 | 0 | 0 | 780 | 0 | 0 | 0 | 0 | 0 |
| pokeCHIMNEY>>ROOF0 | 0 | 0 | 0 | 100 | 0 | 0 | 0 | 0 | 0 |
| pokeCHIMNEY>>ROOF1 | 0 | 0 | 0 | 90 | 0 | 0 | 0 | 0 | 0 |
| pokeCHIMNEY>>WALL0 | 0 | 0 | 0 | 110 | 0 | 0 | 0 | 0 | 0 |
| pokeMORTAR>>ROOF0 | 0 | 0 | 0 | 0 | 205 | 0 | 0 | 0 | 0 |
| pokeMORTAR>>ROOF1 | 0 | 0 | 0 | 0 | 95 | 0 | 0 | 0 | 0 |
| pokeMORTAR>>ROOF2 | 0 | 0 | 0 | 0 | 60 | 0 | 0 | 0 | 0 |
| pokeMORTAR>>TIMBER | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeROOF0>>CHIMNEY | 0 | 0 | 0 | 200 | 0 | 0 | 0 | 0 | 0 |
| pokeROOF0>>MORTAR | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeROOF0>>ROOF0 | 435 | 0 | 0 | 30 | 1565 | 0 | 325 | 375 | 0 |
| pokeROOF0>>ROOF1 | 25 | 0 | 0 | 30 | 415 | 0 | 85 | 95 | 0 |
| pokeROOF0>>ROOF2 | 70 | 0 | 0 | 25 | 150 | 0 | 10 | 15 | 0 |
| pokeROOF0>>ROOF3 | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeROOF0>>STONEB0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeROOF0>>TIMBER | 20 | 0 | 0 | 850 | 730 | 0 | 320 | 10 | 0 |
| pokeROOF0>>TRIM | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 |
| pokeROOF0>>WALL0 | 25 | 0 | 0 | 80 | 990 | 0 | 60 | 0 | 0 |
| pokeROOF0>>WALL1 | 0 | 0 | 0 | 5 | 120 | 0 | 10 | 0 | 0 |
| pokeROOF0>>WALL2 | 0 | 0 | 0 | 0 | 70 | 0 | 0 | 0 | 0 |
| pokeROOF1>>CHIMNEY | 0 | 0 | 0 | 40 | 0 | 0 | 0 | 0 | 0 |
| pokeROOF1>>MORTAR | 0 | 0 | 0 | 0 | 30 | 0 | 0 | 0 | 0 |
| pokeROOF1>>ROOF0 | 15 | 0 | 0 | 0 | 330 | 0 | 100 | 120 | 0 |
| pokeROOF1>>ROOF1 | 5 | 0 | 0 | 0 | 150 | 0 | 20 | 0 | 0 |
| pokeROOF1>>ROOF2 | 0 | 0 | 0 | 0 | 20 | 0 | 0 | 10 | 0 |
| pokeROOF1>>STONEB0 | 0 | 0 | 0 | 0 | 30 | 0 | 0 | 0 | 0 |
| pokeROOF1>>TIMBER | 0 | 0 | 0 | 85 | 100 | 0 | 70 | 10 | 0 |
| pokeROOF1>>WALL0 | 0 | 0 | 0 | 20 | 130 | 0 | 20 | 0 | 0 |
| pokeROOF2>>CHIMNEY | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 |
| pokeROOF2>>MORTAR | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeROOF2>>ROOF0 | 55 | 0 | 0 | 0 | 255 | 0 | 35 | 10 | 0 |
| pokeROOF2>>ROOF1 | 10 | 0 | 0 | 0 | 30 | 0 | 10 | 0 | 0 |
| pokeROOF2>>ROOF2 | 10 | 0 | 0 | 15 | 10 | 0 | 30 | 0 | 0 |
| pokeROOF2>>STONEB0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 |
| pokeROOF2>>TIMBER | 0 | 0 | 0 | 20 | 90 | 0 | 30 | 0 | 0 |
| pokeROOF2>>WALL0 | 10 | 0 | 0 | 0 | 140 | 0 | 10 | 0 | 0 |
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
| pokeTIMBER>>ROOF0 | 795 | 0 | 0 | 1135 | 1480 | 0 | 1020 | 560 | 0 |
| pokeTIMBER>>ROOF1 | 85 | 0 | 0 | 215 | 275 | 0 | 225 | 265 | 0 |
| pokeTIMBER>>ROOF2 | 90 | 0 | 0 | 110 | 165 | 0 | 120 | 75 | 0 |
| pokeTIMBER>>TIMBER | 670 | 0 | 0 | 1350 | 645 | 0 | 1125 | 600 | 1695 |
| pokeTIMBER>>TRIM | 0 | 0 | 0 | 25 | 0 | 0 | 0 | 0 | 0 |
| pokeTIMBER>>WALL0 | 30 | 0 | 0 | 115 | 0 | 0 | 145 | 15 | 0 |
| pokeTIMBER>>WALL1 | 0 | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 0 |
| pokeTIMBER>>WALL2 | 0 | 0 | 0 | 0 | 20 | 0 | 10 | 0 | 0 |
| pokeTRIM>>CHIMNEY | 0 | 0 | 0 | 200 | 0 | 0 | 0 | 0 | 0 |
| pokeTRIM>>ROOF0 | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL0>>CHIMNEY | 0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL0>>ROOF0 | 420 | 0 | 0 | 270 | 1630 | 785 | 695 | 405 | 0 |
| pokeWALL0>>ROOF1 | 105 | 0 | 0 | 85 | 260 | 105 | 20 | 80 | 0 |
| pokeWALL0>>ROOF2 | 95 | 0 | 0 | 35 | 165 | 130 | 90 | 30 | 0 |
| pokeWALL0>>TIMBER | 30 | 0 | 0 | 500 | 10 | 0 | 55 | 30 | 0 |
| pokeWALL0>>WALL0 | 0 | 0 | 1665 | 0 | 0 | 975 | 0 | 0 | 0 |
| pokeWALL0>>WALL1 | 0 | 0 | 240 | 0 | 0 | 175 | 0 | 0 | 0 |
| pokeWALL0>>WALL2 | 0 | 0 | 150 | 0 | 10 | 195 | 0 | 0 | 0 |
| pokeWALL1>>ROOF0 | 45 | 0 | 0 | 0 | 230 | 10 | 20 | 0 | 0 |
| pokeWALL1>>ROOF1 | 220 | 0 | 0 | 210 | 135 | 130 | 135 | 110 | 0 |
| pokeWALL1>>TIMBER | 10 | 0 | 0 | 35 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL1>>WALL0 | 0 | 0 | 225 | 0 | 0 | 30 | 0 | 0 | 0 |
| pokeWALL1>>WALL1 | 0 | 0 | 0 | 0 | 0 | 225 | 0 | 0 | 0 |
| pokeWALL2>>ROOF0 | 55 | 0 | 0 | 10 | 185 | 10 | 65 | 15 | 0 |
| pokeWALL2>>ROOF1 | 0 | 0 | 0 | 0 | 10 | 45 | 0 | 0 | 0 |
| pokeWALL2>>ROOF2 | 125 | 0 | 0 | 40 | 90 | 225 | 65 | 20 | 0 |
| pokeWALL2>>TIMBER | 0 | 0 | 0 | 30 | 40 | 0 | 20 | 0 | 0 |
| pokeWALL2>>WALL0 | 0 | 0 | 195 | 0 | 0 | 55 | 5 | 0 | 0 |
| pokeWALL2>>WALL2 | 0 | 0 | 15 | 0 | 0 | 180 | 0 | 0 | 0 |
| zfightDARK~GLASS | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightDARK~TRIM | 0 | 180 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightGLASS~DARK | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightRAIL~TRIM | 0 | 0 | 0 | 390 | 0 | 0 | 0 | 0 | 0 |
| zfightROAD~SKIRT | 25 | 20 | 20 | 0 | 0 | 0 | 0 | 15 | 0 |
| zfightROAD~STONEB0 | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightROAD~STONEB1 | 15 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightROOF0~ROOF1 | 0 | 0 | 60 | 0 | 10 | 0 | 0 | 0 | 0 |
| zfightROOF0~ROOF2 | 0 | 0 | 0 | 0 | 10 | 5 | 0 | 0 | 0 |
| zfightROOF0~ROOF3 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightROOF0~SNOWCAP | 0 | 0 | 0 | 0 | 0 | 0 | 5 | 0 | 0 |
| zfightROOF1~ROOF2 | 0 | 0 | 10 | 0 | 0 | 10 | 0 | 0 | 0 |
| zfightROOF2~ROOF0 | 0 | 0 | 0 | 0 | 5 | 0 | 0 | 0 | 0 |
| zfightROOF2~ROOF3 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightSHUTTER~RAIL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 65 | 0 |
| zfightSTONEB0~SHUTTER | 0 | 0 | 0 | 0 | 0 | 250 | 0 | 0 | 0 |
| zfightSTONEB0~STEP | 20 | 0 | 0 | 0 | 10 | 0 | 5 | 0 | 0 |
| zfightSTONEB0~WALL0 | 490 | 0 | 0 | 0 | 0 | 0 | 0 | 160 | 0 |
| zfightSTONEB1~SHUTTER | 0 | 0 | 0 | 0 | 0 | 25 | 0 | 0 | 0 |
| zfightSTONEB1~STEP | 20 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightSTONEB1~STONEB0 | 25 | 0 | 0 | 10 | 5 | 0 | 10 | 20 | 0 |
| zfightSTONEB1~WALL1 | 80 | 0 | 0 | 0 | 0 | 0 | 0 | 50 | 0 |
| zfightSTONEB2~SHUTTER | 0 | 0 | 0 | 0 | 0 | 25 | 0 | 0 | 0 |
| zfightSTONEB2~STONEB0 | 60 | 0 | 0 | 0 | 10 | 50 | 15 | 0 | 0 |
| zfightSTONEB2~WALL2 | 70 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 |
| zfightSTONE~WALL0 | 0 | 25 | 0 | 0 | 5 | 0 | 0 | 0 | 0 |
| zfightSTONE~WALL1 | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightTIMBER~RAIL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 55 | 0 |
| zfightTIMBER~ROOF0 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 |
| zfightTIMBER~TRIM | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 |
| zfightTRIM~ROOF0 | 0 | 0 | 0 | 180 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL0~GLASS | 0 | 0 | 15 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL0~ROOF0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 50 | 0 |
| zfightWALL0~WALL1 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL0~WALL2 | 0 | 0 | 0 | 0 | 0 | 25 | 0 | 0 | 0 |
| zfightWALL1~DARK | 0 | 0 | 0 | 120 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL1~GLASS | 0 | 0 | 5 | 0 | 5 | 0 | 0 | 0 | 0 |
| zfightWALL1~WALL0 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL2~DARK | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 |
| zfightWALL2~GLASS | 0 | 0 | 5 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL2~ROOF2 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

## Worst examples per world (10 per check class, structural first; line = line in the jsonl for e2e/r14-focus.mjs)

### bay

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | cell:WALL0 | mid | 26 | 56 | 20439 | 18.898, 0.647, 16.952 | 0.006 | width 40.8 mm |
| crack | gap-hidden | cell:ROOF0 | mid | 46 | 540 | 33624 | -3.613, 3.729, -2.892 | 0.00592 | width 40.3 mm |
| crack | gap-hidden | cell:STONEB0 | near | 26 | 1037 | 20664 | -24.919, 0.477, 17.529 | 0.00591 | width 40.2 mm |
| crack | gap-seethrough | cell:ROOF0 | near | 16 | 132 | 13864 | 15.085, 3.261, 6.174 | 0.00556 | width 37.8 mm |
| crack | gap-seethrough | cell:ROOF0 | mid | 49 | 14 | 35572 | 13.953, 3.262, -3.125 | 0.00553 | width 37.6 mm |
| crack | gap-seethrough | cell:WALL0 | mid | 36 | 35 | 27270 | 4.989, 1.3, 20.927 | 0.00545 | width 37.0 mm |
| crack | gap-subpixel | cell:ROOF0 | near | 18 | 1608 | 15119 | -4.549, 2.058, -13.623 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL2 | near | 36 | 1266 | 26715 | 10.294, 0.275, 35.438 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL1 | mid | 39 | 750 | 29717 | -11.048, 1.745, 8.05 | 0.002 | width 13.6 mm |
| degenerate | zero-area | ground:ROAD | near | 11 | 1044 | 8941 | 29.122, 0.091, 18.404 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 11 | 1044 | 8942 | 28.941, 0.113, 18.352 | 0 |  |
| degenerate | zero-area | ground:ROAD | mid | 11 | 1044 | 9090 | 29.122, 0.091, 18.404 | 0 |  |
| floating | detached-part | cell:ROOF0 | far | 28 | 593 | 22991 | -17.428, 2.573, -29.761 | 0.05683 | 192 tris, gap 386 mm |
| floating | detached-part | cell:TIMBER | far | 7 | 15 | 5980 | -10.184, 1.992, 1.683 | 0.04946 | 2 tris, gap 336 mm |
| floating | detached-part | cell:TIMBER | far | 7 | 15 | 5983 | -10.184, 2.643, 1.683 | 0.04946 | 2 tris, gap 336 mm |
| hole | hidden | cell:ROOF1 | far | 47 | 501 | 34412 | 15.147, 1.33, 14.225 | 1.52867 |  |
| hole | hidden | cell:PLANK | far | 26 | 627 | 19964 | -3.589, 2.263, 9.978 | 1.48429 |  |
| hole | hidden | cell:ROOF0 | far | 6 | 351 | 4245 | -9.487, 4.178, 8.841 | 1.48388 |  |
| hole | seethrough | cell:ROOF1 | far | 47 | 501 | 34413 | 15.189, 1.33, 14.183 | 1.53978 |  |
| hole | seethrough | cell:ROOF1 | far | 22 | 974 | 17374 | -6.151, 1.98, -10.972 | 1.4083 |  |
| hole | seethrough | cell:ROOF1 | far | 7 | 15 | 5956 | -10.55, 1.655, 0.684 | 1.40256 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 0 | 224 | 163 | 25.698, 0.427, -7.216 | 0.31831 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:STONEB1 | near | 23 | 347 | 18303 | -29.396, 0.534, 3.131 | 0.28879 | meets back of cell:TIMBER |
| inverted | outer-face-into-solid | cell:ROOF1 | mid | 49 | 642 | 35998 | 16.821, 2.154, 15.225 | 0.2827 | meets back of cell:ROOF1 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 15 | 992 | 12593 | 8.686, 2.445, -14.608 | 0.04875 | crosses cellq1342s3 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 16 | 1460 | 13377 | -22.229, 2.8, -7.138 | 0.04444 | crosses cellq1459s4 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 16 | 1460 | 13378 | -22.247, 2.786, -7.173 | 0.04196 | crosses cellq1461s4 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 47 | 501 | 34369 | 13.638, 2.278, 13.728 | 0.02865 | crosses cellq1555s3 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 47 | 501 | 34200 | 13.539, 2.316, 13.75 | 0.02193 | crosses cellq1555s3 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 23 | 347 | 18299 | -28.623, 2.351, 4.06 | 0.01553 | crosses cellq935s3 ROOF1 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 14 | 1590 | 11444 | 21.881, 1.726, 3.68 | 0.0228 | crosses cellq379s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 10 | 774 | 8642 | 28.206, 2.838, 17.915 | 0.0168 | crosses cellq894s4 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 30 | 514 | 24473 | -18.06, 2.278, -3.992 | 0.01312 | crosses cellq513s3 ROOF2 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | far | 15 | 774 | 11967 | -14.652, 2.143, -36.27 | 0.01257 | crosses cellq773s3 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | mid | 15 | 774 | 11941 | -14.455, 2.358, -36.276 | 0.00975 | crosses cellq773s3 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 15 | 774 | 11812 | -14.357, 2.475, -36.28 | 0.00825 | crosses cellq773s3 TIMBER |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 18 | 1608 | 15311 | -4.846, 2.333, -14.111 | 0.01464 | crosses cellq768s3 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 15 | 992 | 12592 | 8.737, 2.381, -14.682 | 0.0115 | crosses cellq300s3 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 15 | 992 | 12359 | 8.693, 2.442, -14.556 | 0.00816 | crosses cellq300s3 WALL0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 40 | 1275 | 31112 | -6.442, 3.212, 29.42 | 0.01506 | crosses cellq1274s4 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | near | 28 | 1829 | 22120 | -13.978, 1.152, -31.817 | 0.01044 | crosses cellq1830s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | near | 40 | 1275 | 30916 | -6.466, 3.22, 29.465 | 0.00619 | crosses cellq1274s4 ROOF0 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | near | 36 | 415 | 27573 | -16.61, 3.306, 6.37 | 0.01704 | crosses cellq568s3 ROOF1 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | near | 17 | 1207 | 14408 | -1.545, 3.603, 1.955 | 0.02406 | crosses cellq1563s4 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 39 | 753 | 29099 | 23.197, 1.979, -9.337 | 0.01745 | crosses cellq1110s3 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 14 | 1590 | 11633 | 21.818, 1.696, 3.622 | 0.01611 | crosses cellq61s2 ROOF0 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | mid | 39 | 753 | 29100 | 23.139, 1.96, -9.304 | 0.01939 | crosses cellq752s3 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | near | 39 | 753 | 28904 | 23.174, 2.004, -9.235 | 0.01 | crosses cellq752s3 ROOF1 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | near | 14 | 1590 | 11439 | 21.892, 1.701, 3.573 | 0.01807 | crosses cellq379s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 14 | 1590 | 11632 | 21.742, 1.656, 3.476 | 0.01632 | crosses cellq379s2 ROOF2 |
| poke | ROOF2>>WALL0 | cell:ROOF2 | mid | 17 | 1207 | 14576 | -1.57, 3.544, 1.723 | 0.01444 | crosses cellq614s4 WALL0 |
| poke | ROOF2>>WALL0 | cell:ROOF2 | near | 17 | 1207 | 14406 | -1.546, 3.583, 1.905 | 0.01107 | crosses cellq614s4 WALL0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 49 | 642 | 36067 | 15.641, 1.913, 15.191 | 0.15226 | crosses cellq642s3 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 25 | 51 | 19597 | 10.145, 1.607, 4.629 | 0.15097 | crosses cellq51s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 9 | 326 | 7703 | 9.457, 1.932, -13.596 | 0.04508 | crosses cellq326s3 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 28 | 1829 | 22250 | -14.358, 0.632, -31.057 | 0.08388 | crosses cellq1829s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 9 | 326 | 7702 | 8.963, 1.932, -13.898 | 0.05832 | crosses cellq326s3 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 25 | 51 | 19595 | 10.806, 1.607, 4.869 | 0.03472 | crosses cellq51s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 49 | 14 | 35658 | 14.754, 2.582, -3.096 | 0.15446 | crosses cellq14s3 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 1 | 1408 | 1183 | 21.856, 1.282, 5.576 | 0.09949 | crosses cellq1408s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 37 | 812 | 28672 | -25.354, 1.607, 10.41 | 0.09528 | crosses cellq812s3 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 1 | 1408 | 858 | 22.146, 1.466, 4.517 | 0.10845 | crosses cellq1409s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 1 | 1186 | 2130 | 10.685, 1.387, 11.16 | 0.1008 | crosses cellq1150s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 46 | 540 | 33462 | -3.538, 3.332, -2.876 | 0.09207 | crosses cellq1038s4 TIMBER |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 4 | 96 | 3704 | -30.408, 1.201, 0.595 | 0.01514 | crosses cellq96s3 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 11 | 69 | 9447 | -28.462, 1.526, -11.773 | 0.01512 | crosses cellq69s3 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 29 | 725 | 23114 | -19.996, 0.898, -18.344 | 0.01481 | crosses cellq725s2 WALL0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 7 | 463 | 5538 | -23.771, 0.825, -21.009 | 0.13609 | crosses cellq463s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | near | 7 | 463 | 5297 | -23.771, 0.925, -21.01 | 0.12508 | crosses cellq463s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 22 | 1314 | 16962 | -24.812, 0.5, -17.425 | 0.1024 | crosses cellq1314s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 49 | 642 | 36068 | 16.772, 1.733, 14.757 | 0.04293 | crosses cellq642s3 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 9 | 690 | 8072 | 4.753, 1.573, -27.416 | 0.01016 | crosses cellq690s3 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 49 | 642 | 35995 | 16.639, 1.733, 14.802 | 0.00982 | crosses cellq642s3 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 1 | 1408 | 1182 | 21.857, 1.15, 5.575 | 0.11036 | crosses cellq1408s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 41 | 597 | 32014 | 5, 1.083, -33.466 | 0.09275 | crosses cellq597s3 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 37 | 812 | 28625 | -25.349, 1.517, 10.16 | 0.04989 | crosses cellq812s3 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 22 | 1314 | 16965 | -24.665, 0.918, -18.251 | 0.15497 | crosses cellq172s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 22 | 1314 | 16811 | -24.665, 0.918, -18.251 | 0.12049 | crosses cellq172s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 46 | 540 | 33461 | -3.59, 3.489, -2.915 | 0.042 | crosses cellq1038s4 TIMBER |
| poke | WALL1>>ROOF0 | cell:WALL1 | far | 49 | 642 | 36066 | 16.064, 1.733, 14.972 | 0.24036 | crosses cellq642s3 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | mid | 49 | 642 | 35993 | 16.157, 1.733, 14.975 | 0.06971 | crosses cellq642s3 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 16 | 645 | 13608 | -19.224, 0.925, -15.766 | 0.03367 | crosses cellq645s2 ROOF0 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 28 | 1829 | 22230 | -14.298, 0.5, -30.902 | 0.17522 | crosses cellq1829s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 25 | 51 | 19568 | 10.501, 1.475, 4.769 | 0.09037 | crosses cellq51s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 28 | 1829 | 22249 | -14.356, 0.5, -31.059 | 0.05806 | crosses cellq1829s2 ROOF1 |
| poke | WALL1>>TIMBER | cell:WALL1 | mid | 13 | 1068 | 10466 | -31.435, 0.5, -19.925 | 0.01549 | crosses cellq1068s2 TIMBER |
| poke | WALL1>>TIMBER | cell:WALL1 | near | 13 | 1068 | 10363 | -31.386, 0.6, -19.94 | 0.00537 | crosses cellq1068s2 TIMBER |
| poke | WALL2>>ROOF0 | cell:WALL2 | near | 41 | 597 | 31757 | 4.535, 1.257, -33.4 | 0.04369 | crosses cellq597s3 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 36 | 415 | 27690 | -15.533, 2.492, 7.477 | 0.03834 | crosses cellq415s3 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 37 | 812 | 28620 | -25.396, 1.517, 10.249 | 0.02844 | crosses cellq812s3 ROOF0 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 49 | 14 | 35657 | 14.754, 2.383, -3.094 | 0.15253 | crosses cellq14s3 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | near | 41 | 597 | 31758 | 4.68, 1.257, -33.328 | 0.11513 | crosses cellq597s3 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 37 | 812 | 28670 | -25.355, 1.408, 10.41 | 0.09437 | crosses cellq812s3 ROOF2 |
| zfight | ROAD~SKIRT | ground:ROAD | far | 9 | 877 | 7389 | 17.881, 0.14, -23.085 | 0.0467 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | near | 45 | 963 | 32764 | -26.335, 0.302, 22.863 | 0.02326 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | mid | 45 | 963 | 32947 | -26.335, 0.302, 22.863 | 0.02326 | cell:SKIRT |
| zfight | ROAD~STONEB0 | ground:ROAD | near | 25 | 51 | 19442 | 10.058, 1.175, 4.174 | 0.01852 | cell:STONEB0 |
| zfight | ROAD~STONEB0 | ground:ROAD | mid | 25 | 51 | 19567 | 10.058, 1.175, 4.174 | 0.01852 | cell:STONEB0 |
| zfight | ROAD~STONEB0 | ground:ROAD | far | 25 | 51 | 19594 | 10.058, 1.175, 4.174 | 0.01852 | cell:STONEB0 |
| zfight | ROAD~STONEB1 | ground:ROAD | far | 25 | 51 | 19593 | 11.284, 1.175, 4.732 | 0.01763 | cell:STONEB1 |
| zfight | ROAD~STONEB1 | ground:ROAD | near | 25 | 51 | 19440 | 11.284, 1.175, 4.732 | 0.01761 | cell:STONEB1 |
| zfight | ROAD~STONEB1 | ground:ROAD | mid | 25 | 51 | 19566 | 11.284, 1.175, 4.732 | 0.01761 | cell:STONEB1 |
| zfight | STONEB0~STEP | cell:STONEB0 | mid | 21 | 954 | 16630 | -0.08, 0.792, -14.166 | 0.00018 | cell:STEP |
| zfight | STONEB0~STEP | cell:STONEB0 | mid | 39 | 1018 | 29453 | -32.041, 0.204, -9.531 | 0.00009 | cell:STEP |
| zfight | STONEB0~STEP | cell:STONEB0 | near | 21 | 954 | 16462 | -0.089, 0.792, -14.162 | 0.00004 | cell:STEP |
| zfight | STONEB0~WALL0 | cell:STONEB0 | near | 47 | 501 | 34196 | 14.433, 0.85, 12.882 | 0.01196 | cell:WALL0 |
| zfight | STONEB0~WALL0 | cell:STONEB0 | mid | 47 | 501 | 34364 | 14.433, 0.85, 12.882 | 0.01196 | cell:WALL0 |
| zfight | STONEB0~WALL0 | cell:STONEB0 | near | 40 | 1275 | 30911 | -4.989, 0.525, 29.027 | 0.00871 | cell:WALL0 |
| zfight | STONEB1~STEP | cell:STONEB1 | mid | 23 | 347 | 18493 | -29.287, 0.135, 2.413 | 0.00014 | cell:STEP |
| zfight | STONEB1~STEP | cell:STONEB1 | mid | 40 | 1275 | 31106 | -5.474, 0.195, 29.617 | 0.00007 | cell:STEP |
| zfight | STONEB1~STEP | cell:STONEB1 | near | 23 | 347 | 18293 | -29.374, 0.13, 2.915 | 0.00005 | cell:STEP |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 23 | 347 | 18294 | -29.428, 0.126, 3.174 | 0.00005 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 3 | 519 | 2469 | 16.559, 0.386, 19.102 | 0.00001 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 13 | 1068 | 10362 | -31.276, 0.15, -19.962 | 0.00001 | cell:STONEB0 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | near | 22 | 974 | 17139 | -6.246, 1.5, -9.649 | 0.0147 | cell:WALL1 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | mid | 22 | 974 | 17335 | -6.246, 1.5, -9.649 | 0.0147 | cell:WALL1 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | near | 30 | 8 | 23860 | -6.765, 1.175, -3.52 | 0.01305 | cell:WALL1 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 26 | 627 | 19752 | -4.4, 1.175, 10.098 | 0.00027 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 49 | 642 | 35802 | 16.502, 0.85, 14.749 | 0.00025 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 40 | 694 | 30455 | 5.509, 0.2, -30.425 | 0.00023 | cell:STONEB0 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | mid | 49 | 642 | 35990 | 16.772, 0.85, 14.815 | 0.00201 | cell:WALL2 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | mid | 40 | 694 | 30644 | 5.554, 0.2, -30.139 | 0.00176 | cell:WALL2 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | mid | 28 | 593 | 22893 | -19.531, 0.525, -28.682 | 0.00145 | cell:WALL2 |
| zfight | STONE~WALL1 | ground:STONE | near | 25 | 51 | 19441 | 10.485, 1.169, 4.764 | 0.00444 | cell:WALL1 |
| zfight | WALL2~ROOF2 | cell:WALL2 | mid | 36 | 35 | 27338 | 5.205, 2.633, 20.328 | 0.00132 | cell:ROOF2 |
| zfight | WALL2~ROOF2 | cell:WALL2 | near | 36 | 35 | 27175 | 5.205, 2.633, 20.328 | 0.00078 | cell:ROOF2 |

### reddust

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | cell:DARK | near | 30 | 212 | 29613 | -23.635, 0.364, -22.631 | 0.0059 | width 40.1 mm |
| crack | gap-hidden | ground:ROAD | near | 47 | 1369 | 45859 | -11.297, 1.323, 2.645 | 0.0059 | width 40.2 mm |
| crack | gap-hidden | ground:ROAD | far | 47 | 1369 | 46153 | -11.335, 1.323, 2.611 | 0.0059 | width 40.2 mm |
| crack | gap-seethrough | cell:ROOF0 | near | 35 | 1638 | 35225 | -4.437, 0.652, -32.581 | 0.00402 | width 27.3 mm |
| crack | gap-seethrough | cell:ROOF0 | far | 7 | 1462 | 7954 | 3.447, 2.277, -5.182 | 0.004 | width 27.2 mm |
| crack | gap-seethrough | cell:ROOF1 | far | 7 | 1462 | 7958 | 3.081, 2.277, -4.305 | 0.004 | width 27.2 mm |
| crack | gap-subpixel | cell:ROOF0 | near | 1 | 267 | 388 | -7.221, 1.43, 18.12 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:ROOF0 | near | 2 | 1417 | 2467 | 10.962, 1.355, 12.626 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:ROOF0 | mid | 3 | 1191 | 3270 | 23.866, 1.049, 13.857 | 0.002 | width 13.6 mm |
| degenerate | zero-area | ground:STONE | near | 2 | 238 | 1671 | 3.564, 0.991, 10.271 | 0 |  |
| degenerate | zero-area | ground:STONE | near | 2 | 238 | 1672 | 3.411, 0.975, 10.357 | 0 |  |
| degenerate | zero-area | ground:STONE | near | 2 | 238 | 1673 | 3.411, 0.975, 10.357 | 0 |  |
| floating | detached-part | cell:RIB | near | 24 | 973 | 25127 | 9.253, 4.802, 32.977 | 0.39243 | 10 tris, gap 2669 mm |
| floating | detached-part | cell:AWNING | near | 45 | 1340 | 44681 | 16.347, 1.195, 34.022 | 0.37129 | 24 tris, gap 2525 mm |
| floating | detached-part | cell:AWNING | near | 0 | 1386 | 89 | -23.453, 1.195, -21.456 | 0.36955 | 24 tris, gap 2513 mm |
| hole | hidden | cell:ROOF2 | far | 36 | 863 | 36397 | 22.36, 1.304, 35.034 | 1.68694 |  |
| hole | hidden | cell:ROOF2 | far | 36 | 863 | 36396 | 22.087, 1.304, 34.485 | 1.58119 |  |
| hole | hidden | ground:ROAD | near | 25 | 567 | 25428 | 3.378, 0.02, -34.327 | 1.28104 |  |
| hole | seethrough | cell:WALL0 | far | 36 | 863 | 36379 | 21.46, 1.3, 34.714 | 1.18857 |  |
| hole | seethrough | ground:SIDEWALK | near | 5 | 1314 | 4747 | 3.486, 0.07, 43.432 | 1.04545 |  |
| hole | seethrough | ground:SIDEWALK | mid | 5 | 1314 | 4766 | 3.486, 0.07, 43.432 | 1.04545 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | mid | 48 | 1372 | 46948 | -36.124, 0.34, 17.02 | 0.51603 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:STONEB0 | mid | 17 | 1052 | 18154 | -11.515, 0.015, -41.012 | 0.47401 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:STONEB0 | mid | 18 | 1230 | 19812 | 19.47, 0.665, -2.616 | 0.22259 | meets back of cell:WALL0 |
| zfight | DARK~GLASS | cell:DARK | near | 7 | 1477 | 8167 | -12.407, 1.644, -10.08 | 0.00547 | cell:GLASS |
| zfight | DARK~GLASS | cell:DARK | mid | 7 | 1477 | 8378 | -12.407, 1.644, -10.08 | 0.00547 | cell:GLASS |
| zfight | DARK~TRIM | cell:DARK | near | 5 | 561 | 5435 | -1.413, 1.326, -8.575 | 0.00054 | cell:TRIM |
| zfight | DARK~TRIM | cell:DARK | mid | 5 | 561 | 5626 | -1.413, 1.326, -8.575 | 0.00054 | cell:TRIM |
| zfight | DARK~TRIM | cell:DARK | near | 1 | 638 | 1067 | 9.262, 1.001, 13.598 | 0.00052 | cell:TRIM |
| zfight | GLASS~DARK | cell:GLASS | near | 31 | 236 | 30925 | 8.423, 1.326, -0.126 | 0.0005 | cell:DARK |
| zfight | GLASS~DARK | cell:GLASS | mid | 31 | 236 | 31130 | 8.423, 1.326, -0.126 | 0.0005 | cell:DARK |
| zfight | ROAD~SKIRT | ground:ROAD | near | 34 | 955 | 33453 | -20.256, 0.663, 17.089 | 0.00841 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | mid | 34 | 955 | 33622 | -20.256, 0.663, 17.089 | 0.00841 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | far | 14 | 245 | 14185 | 15.352, 0.865, -9.686 | 0.00616 | cell:SKIRT |
| zfight | STONE~WALL0 | ground:STONE | near | 21 | 551 | 21761 | 11.061, 0.35, -26.711 | 0.00209 | cell:WALL0 |
| zfight | STONE~WALL0 | ground:STONE | mid | 21 | 551 | 21934 | 11.095, 0.322, -26.57 | 0.00134 | cell:WALL0 |
| zfight | STONE~WALL0 | ground:STONE | mid | 44 | 62 | 42863 | 21.912, 0.333, 14.986 | 0.00126 | cell:WALL0 |

### kelp

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | cell:WALL1 | near | 14 | 746 | 9041 | -32.247, 0.775, -1.136 | 0.00597 | width 40.6 mm |
| crack | gap-hidden | cell:WALL1 | near | 14 | 746 | 9036 | -32.248, 0.625, -1.138 | 0.00596 | width 40.5 mm |
| crack | gap-hidden | cell:WALL1 | mid | 14 | 746 | 9215 | -32.247, 0.545, -1.137 | 0.00596 | width 40.6 mm |
| crack | gap-seethrough | cell:WALL2 | mid | 18 | 978 | 12129 | -1.97, 1.625, 19.623 | 0.00569 | width 38.7 mm |
| crack | gap-seethrough | cell:WALL2 | mid | 22 | 1246 | 16491 | 30.528, 0.65, -14.594 | 0.00512 | width 34.8 mm |
| crack | gap-seethrough | cell:WALL2 | mid | 22 | 1246 | 16509 | 29.967, 0.65, -14.683 | 0.00455 | width 30.9 mm |
| crack | gap-subpixel | cell:WALL2 | mid | 3 | 1131 | 1590 | -15.008, 0.87, 2.535 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL0 | near | 20 | 767 | 14880 | 19.018, 0.3, 30.373 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL0 | near | 28 | 973 | 20017 | 28.394, 0.45, -12.015 | 0.002 | width 13.6 mm |
| degenerate | zero-area | ground:SIDEWALK | near | 9 | 509 | 5277 | -22.457, 0.351, -5.012 | 0 |  |
| degenerate | zero-area | ground:SIDEWALK | near | 9 | 509 | 5278 | -22.287, 0.351, -5.185 | 0 |  |
| degenerate | zero-area | ground:SIDEWALK | near | 9 | 509 | 5279 | -22.436, 0.351, -5.172 | 0 |  |
| floating | detached-part | cell:GLASS | far | 45 | 792 | 28996 | -19.26, 1.014, 3.251 | 0.11944 | 24 tris, gap 812 mm |
| floating | detached-part | cell:GLASS | far | 49 | 1026 | 32593 | 22.542, 1.014, -0.348 | 0.11586 | 24 tris, gap 788 mm |
| floating | detached-part | cell:GLASS | far | 49 | 1026 | 32595 | 22.542, 1.664, -0.348 | 0.11586 | 24 tris, gap 788 mm |
| hole | hidden | cell:WALL0 | far | 49 | 1026 | 32547 | 22.688, 0.81, -1.242 | 1.42086 |  |
| hole | hidden | ground:SIDEWALK | near | 0 | 1299 | 661 | 6.163, 0.07, -42.853 | 1.38656 |  |
| hole | hidden | ground:SIDEWALK | mid | 0 | 1299 | 695 | 6.163, 0.07, -42.853 | 1.38656 |  |
| hole | seethrough | cell:ROOF1 | far | 35 | 713 | 23699 | -11.321, 1.312, -9.722 | 1.31768 |  |
| hole | seethrough | cell:WALL1 | mid | 35 | 713 | 23502 | -12.151, 0.89, -10.161 | 1.24881 |  |
| hole | seethrough | cell:WALL0 | far | 14 | 746 | 9363 | -32.912, 0.485, -0.542 | 1.23819 |  |
| inverted | outer-face-into-solid | cell:WALL0 | mid | 13 | 1303 | 8510 | -14.26, 0.538, -37.243 | 0.58744 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:WALL0 | near | 47 | 1609 | 30996 | 8.159, 1.442, -20.355 | 0.57423 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:WALL0 | near | 17 | 1054 | 11480 | 10.19, 1.117, 28.372 | 0.57208 | meets back of cell:WALL0 |
| poke | WALL0>>WALL0 | cell:WALL0 | near | 49 | 1026 | 32385 | 23.006, 0.85, -1.713 | 0.13447 | crosses cellq1025s1 WALL0 |
| poke | WALL0>>WALL0 | cell:WALL0 | near | 45 | 8 | 28522 | -19.343, 0.85, 10.005 | 0.12621 | crosses cellq147s1 WALL0 |
| poke | WALL0>>WALL0 | cell:WALL0 | near | 37 | 993 | 24606 | 12.826, 0.2, -27.827 | 0.1262 | crosses cellq86s1 WALL0 |
| poke | WALL0>>WALL1 | cell:WALL0 | near | 49 | 1026 | 32386 | 22.979, 0.85, 0.071 | 0.13865 | crosses cellq1027s1 WALL1 |
| poke | WALL0>>WALL1 | cell:WALL0 | near | 20 | 767 | 15002 | 17.467, 0.2, 29.791 | 0.12936 | crosses cellq1110s1 WALL1 |
| poke | WALL0>>WALL1 | cell:WALL0 | near | 35 | 772 | 23096 | 12.581, 0.85, 4.485 | 0.11399 | crosses cellq773s1 WALL1 |
| poke | WALL0>>WALL2 | cell:WALL0 | far | 48 | 796 | 31640 | 3.979, 1.192, -0.645 | 0.13172 | crosses cellq567s1 WALL2 |
| poke | WALL0>>WALL2 | cell:WALL0 | far | 5 | 1110 | 3450 | 1.147, 0.867, -18.024 | 0.09258 | crosses cellq1252s1 WALL2 |
| poke | WALL0>>WALL2 | cell:WALL0 | far | 23 | 819 | 17457 | 5.249, 0.867, -20.947 | 0.08448 | crosses cellq245s1 WALL2 |
| poke | WALL1>>WALL0 | cell:WALL1 | far | 25 | 1396 | 18583 | 34.463, 0.217, 10.211 | 0.09469 | crosses cellq304s1 WALL0 |
| poke | WALL1>>WALL0 | cell:WALL1 | far | 26 | 1419 | 19384 | -10.924, 0.542, 30.889 | 0.09411 | crosses cellq1620s1 WALL0 |
| poke | WALL1>>WALL0 | cell:WALL1 | near | 26 | 1419 | 19145 | -11.022, 0.525, 31.09 | 0.0939 | crosses cellq1620s1 WALL0 |
| poke | WALL2>>WALL0 | cell:WALL2 | far | 4 | 893 | 2669 | -29.751, 0.542, -0.997 | 0.09149 | crosses cellq892s1 WALL0 |
| poke | WALL2>>WALL0 | cell:WALL2 | near | 4 | 893 | 2392 | -29.875, 0.525, -0.873 | 0.06167 | crosses cellq892s1 WALL0 |
| poke | WALL2>>WALL0 | cell:WALL2 | far | 22 | 1246 | 16661 | 29.92, 0.217, -14.716 | 0.03953 | crosses cellq704s1 WALL0 |
| poke | WALL2>>WALL2 | cell:WALL2 | near | 17 | 1054 | 11472 | 10.499, 0.525, 27.603 | 0.03309 | crosses cellq1053s1 WALL2 |
| poke | WALL2>>WALL2 | cell:WALL2 | far | 17 | 1054 | 11730 | 10.482, 0.542, 27.657 | 0.0329 | crosses cellq1053s1 WALL2 |
| poke | WALL2>>WALL2 | cell:WALL2 | mid | 17 | 1054 | 11638 | 10.506, 0.398, 27.61 | 0.00842 | crosses cellq1053s1 WALL2 |
| zfight | ROAD~SKIRT | ground:ROAD | near | 39 | 1416 | 25067 | 0.471, 0.54, 21.849 | 0.00655 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | mid | 39 | 1416 | 25164 | 0.471, 0.54, 21.849 | 0.00655 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | near | 16 | 1450 | 10991 | -38.743, 0.159, 0.421 | 0.00629 | cell:SKIRT |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | near | 7 | 293 | 4235 | 1.317, 1.675, -23.303 | 0.02216 | cell:ROOF1 |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | mid | 7 | 293 | 4272 | 1.317, 1.675, -23.303 | 0.02216 | cell:ROOF1 |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | near | 41 | 1288 | 26402 | 22.389, 1.675, 24.631 | 0.01969 | cell:ROOF1 |
| zfight | ROOF0~ROOF3 | cell:ROOF0 | near | 46 | 542 | 30235 | -18.388, 1.35, -2.468 | 0.02013 | cell:ROOF3 |
| zfight | ROOF0~ROOF3 | cell:ROOF0 | mid | 46 | 542 | 30239 | -18.388, 1.35, -2.468 | 0.02013 | cell:ROOF3 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | near | 46 | 542 | 30236 | -18.327, 1.35, -1.299 | 0.01863 | cell:ROOF2 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | mid | 46 | 542 | 30240 | -18.327, 1.35, -1.299 | 0.01863 | cell:ROOF2 |
| zfight | ROOF2~ROOF3 | cell:ROOF2 | near | 46 | 542 | 30237 | -17.787, 1.35, -1.94 | 0.01935 | cell:ROOF3 |
| zfight | ROOF2~ROOF3 | cell:ROOF2 | mid | 46 | 542 | 30241 | -17.787, 1.35, -1.94 | 0.01935 | cell:ROOF3 |
| zfight | WALL0~GLASS | cell:WALL0 | mid | 35 | 713 | 23652 | -11.161, 1.16, -9.451 | 0.00335 | cell:GLASS |
| zfight | WALL0~GLASS | cell:WALL0 | near | 41 | 1288 | 26400 | 22.421, 0.825, 25.477 | 0.00122 | cell:GLASS |
| zfight | WALL0~GLASS | cell:WALL0 | near | 41 | 1288 | 26401 | 22.421, 1.475, 25.477 | 0.00122 | cell:GLASS |
| zfight | WALL0~WALL1 | cell:WALL0 | near | 49 | 1026 | 32384 | 22.887, 0.885, -0.03 | 0.00331 | cell:WALL1 |
| zfight | WALL0~WALL1 | cell:WALL0 | mid | 49 | 1026 | 32517 | 22.887, 0.885, -0.03 | 0.00331 | cell:WALL1 |
| zfight | WALL1~GLASS | cell:WALL1 | near | 14 | 1053 | 9920 | 1.784, 1.15, 18.558 | 0.00137 | cell:GLASS |
| zfight | WALL1~WALL0 | cell:WALL1 | near | 7 | 293 | 4234 | 1.441, 0.485, -22.421 | 0.00846 | cell:WALL0 |
| zfight | WALL1~WALL0 | cell:WALL1 | mid | 7 | 293 | 4271 | 1.441, 0.485, -22.421 | 0.00846 | cell:WALL0 |
| zfight | WALL2~GLASS | cell:WALL2 | mid | 43 | 593 | 27506 | 3.637, 1.81, -1.134 | 0.00297 | cell:GLASS |

### lantern

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | ground:STONE | near | 27 | 1252 | 15138 | 3.008, 1.201, -12.165 | 0.00596 | width 40.6 mm |
| crack | gap-hidden | ground:STONE | mid | 27 | 1252 | 15322 | 3.008, 1.201, -12.165 | 0.00596 | width 40.6 mm |
| crack | gap-hidden | ground:STONE | mid | 27 | 1252 | 15328 | 3.008, 1.201, -12.165 | 0.00596 | width 40.6 mm |
| crack | gap-seethrough | ground:STONE | mid | 27 | 1252 | 15317 | 3.035, 1.173, -12.358 | 0.00561 | width 38.2 mm |
| crack | gap-seethrough | ground:STONE | far | 27 | 1252 | 15506 | 3.035, 1.173, -12.358 | 0.00561 | width 38.2 mm |
| crack | gap-seethrough | ground:PLANK | far | 32 | 543 | 18803 | 18.958, 0.07, 45.906 | 0.0056 | width 38.1 mm |
| crack | gap-subpixel | cell:WALL0 | mid | 41 | 1315 | 24658 | -18.035, 1.125, -31.975 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL0 | mid | 45 | 827 | 28169 | -12.443, 2.1, 25.77 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | ground:CURB | near | 48 | 964 | 30248 | -11.866, 1.227, -3.432 | 0.002 | width 13.6 mm |
| degenerate | zero-area | ground:ROAD | near | 8 | 1345 | 7133 | 10.942, 0.345, 28.631 | 0 |  |
| degenerate | zero-area | ground:ROAD | mid | 8 | 1345 | 7255 | 10.942, 0.345, 28.631 | 0 |  |
| degenerate | zero-area | ground:ROAD | far | 8 | 1345 | 7370 | 10.942, 0.345, 28.631 | 0 |  |
| floating | detached-part | cell:ROOF0 | far | 8 | 233 | 7732 | -4.543, 1.438, -23.195 | 0.07939 | 250 tris, gap 540 mm |
| floating | detached-part | cell:CHIMNEY | far | 0 | 53 | 972 | -17.442, 1.727, -31.371 | 0.01978 | 8 tris, gap 134 mm |
| floating | detached-part | cell:CHIMNEY | far | 27 | 280 | 15850 | 5.135, 2.059, 1.597 | 0.01898 | 4 tris, gap 129 mm |
| hole | hidden | cell:DARK | near | 0 | 27 | 50 | -25.439, 0.931, 9.834 | 1.45376 |  |
| hole | hidden | cell:DARK | mid | 0 | 27 | 221 | -25.439, 0.931, 9.834 | 1.45376 |  |
| hole | hidden | cell:DARK | mid | 7 | 457 | 6991 | -19.03, 1.581, -29.774 | 1.42971 |  |
| hole | seethrough | ground:DARK | near | 27 | 897 | 14862 | -29.304, 0.066, 17.645 | 1.18109 |  |
| hole | seethrough | ground:DARK | mid | 27 | 897 | 14962 | -29.304, 0.066, 17.645 | 1.18109 |  |
| hole | seethrough | ground:DARK | far | 27 | 897 | 15050 | -29.304, 0.066, 17.645 | 1.18109 |  |
| inverted | outer-face-into-solid | cell:ROOF1 | far | 48 | 1406 | 30819 | -11.519, 0.999, 31.815 | 0.59557 | meets back of cell:ROOF0 |
| inverted | outer-face-into-solid | cell:ROOF2 | far | 17 | 32 | 11315 | -0.925, 1.394, -15.89 | 0.51067 | meets back of cell:ROOF1 |
| inverted | outer-face-into-solid | cell:STONEB0 | mid | 2 | 71 | 3008 | -10.605, 0.78, 5.948 | 0.49328 | meets back of cell:ROOF0 |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 18 | 611 | 11597 | -14.172, 1.954, 32.627 | 0.06314 | crosses cellq206s3 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | near | 6 | 0 | 5887 | -34.908, 1.937, 0.011 | 0.06123 | crosses cellq1582s2 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 6 | 0 | 6014 | -34.908, 1.937, 0.011 | 0.06123 | crosses cellq1582s2 CHIMNEY |
| poke | CHIMNEY>>ROOF0 | cell:CHIMNEY | mid | 4 | 107 | 4141 | -32.243, 1.1, 13.46 | 0.01515 | crosses cellq106s2 ROOF0 |
| poke | CHIMNEY>>ROOF0 | cell:CHIMNEY | near | 7 | 915 | 6236 | -1.03, 2.24, -17.162 | 0.00837 | crosses cellq914s2 ROOF0 |
| poke | CHIMNEY>>ROOF0 | cell:CHIMNEY | mid | 7 | 915 | 6331 | -1.03, 2.24, -17.162 | 0.00837 | crosses cellq914s2 ROOF0 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 25 | 932 | 14348 | 28.902, 1.095, -3.242 | 0.02045 | crosses cellq459s2 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | mid | 27 | 280 | 15802 | 5.236, 2.075, 1.671 | 0.0175 | crosses cellq1257s2 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | mid | 34 | 469 | 21021 | 20.562, 1.425, 15.57 | 0.01673 | crosses cellq597s2 ROOF1 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 22 | 499 | 12928 | -16.271, 1.029, 25.735 | 0.05091 | crosses cellq496s2 WALL0 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 6 | 1653 | 5714 | -14.897, 2.111, -20.678 | 0.02867 | crosses cellq837s2 WALL0 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 7 | 915 | 6330 | -1.834, 2.169, -17.319 | 0.02431 | crosses cellq60s2 WALL0 |
| poke | ROOF0>>CHIMNEY | cell:ROOF0 | near | 44 | 122 | 27301 | 6.427, 2.795, -2.071 | 0.02726 | crosses cellq121s3 CHIMNEY |
| poke | ROOF0>>CHIMNEY | cell:ROOF0 | mid | 44 | 122 | 27466 | 6.427, 2.795, -2.071 | 0.02726 | crosses cellq121s3 CHIMNEY |
| poke | ROOF0>>CHIMNEY | cell:ROOF0 | near | 43 | 861 | 26596 | -6.474, 1.915, 21.597 | 0.02562 | crosses cellq860s2 CHIMNEY |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 29 | 772 | 16484 | 36.381, 1.458, 13.635 | 0.05623 | crosses cellq1289s3 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 31 | 50 | 18105 | -13.25, 1.838, -21.811 | 0.04236 | crosses cellq1710s2 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 29 | 772 | 16631 | 36.527, 1.419, 13.637 | 0.04052 | crosses cellq1289s3 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 31 | 50 | 18104 | -13.25, 1.838, -21.811 | 0.04359 | crosses cellq508s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 31 | 50 | 18234 | -13.359, 1.61, -21.736 | 0.04335 | crosses cellq508s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 29 | 772 | 16482 | 36.381, 1.458, 13.635 | 0.04238 | crosses cellq775s3 ROOF1 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 7 | 457 | 6846 | -18.51, 0.95, -30.302 | 0.02393 | crosses cellq457s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 7 | 457 | 7046 | -18.336, 0.95, -30.341 | 0.02232 | crosses cellq457s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 17 | 32 | 10993 | -1.627, 1.257, -15.944 | 0.01347 | crosses cellq32s2 ROOF2 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 31 | 50 | 18107 | -14.004, 0.897, -21.725 | 0.04295 | crosses cellq1161s1 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 13 | 113 | 9414 | 11.112, 0.625, 32.02 | 0.03689 | crosses cellq112s1 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 42 | 493 | 25653 | 14.114, 1.593, 3.539 | 0.03408 | crosses cellq22s1 TIMBER |
| poke | ROOF0>>TRIM | cell:ROOF0 | mid | 31 | 50 | 18236 | -12.949, 1.886, -21.042 | 0.02119 | crosses cellq1710s2 TRIM |
| poke | ROOF0>>TRIM | cell:ROOF0 | near | 31 | 50 | 18106 | -12.864, 2.001, -20.992 | 0.01636 | crosses cellq1710s2 TRIM |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 29 | 772 | 16486 | 37.053, 1.295, 14.02 | 0.05085 | crosses cellq1289s2 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 31 | 50 | 18108 | -14.004, 0.897, -21.725 | 0.02534 | crosses cellq1161s1 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 0 | 27 | 295 | -24.261, 1.893, 10.394 | 0.01814 | crosses cellq24s3 WALL0 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | near | 29 | 772 | 16485 | 36.66, 1.304, 12.831 | 0.04628 | crosses cellq775s2 WALL1 |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | mid | 17 | 32 | 11255 | -2.79, 4.03, -15.045 | 0.01828 | crosses cellq35s6 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | mid | 41 | 1315 | 24737 | -17.356, 0.78, -32.525 | 0.01707 | crosses cellq1312s2 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | mid | 45 | 827 | 28189 | -12.019, 1.106, 25.112 | 0.01234 | crosses cellq824s2 CHIMNEY |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 17 | 32 | 11004 | -0.445, 2.575, -15.788 | 0.01911 | crosses cellq323s3 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 17 | 32 | 11011 | -0.445, 3.225, -15.788 | 0.01911 | crosses cellq323s4 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 17 | 32 | 11019 | -0.445, 3.875, -15.788 | 0.01911 | crosses cellq323s5 TIMBER |
| poke | ROOF1>>WALL0 | cell:ROOF1 | near | 22 | 10 | 13090 | -0.084, 2.201, -2.94 | 0.03329 | crosses cellq8s2 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 22 | 10 | 13244 | -0.138, 2.19, -2.933 | 0.03127 | crosses cellq8s2 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | near | 34 | 1051 | 20664 | 14.326, 1.368, -25.071 | 0.01987 | crosses cellq168s2 WALL0 |
| poke | ROOF2>>CHIMNEY | cell:ROOF2 | mid | 17 | 32 | 11252 | -0.169, 1.431, -16.722 | 0.01599 | crosses cellq33s2 CHIMNEY |
| poke | ROOF2>>CHIMNEY | cell:ROOF2 | near | 17 | 32 | 11001 | -0.151, 1.422, -16.774 | 0.00967 | crosses cellq33s2 CHIMNEY |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | far | 44 | 122 | 27566 | 6.71, 1.607, -2.801 | 0.06404 | crosses cellq122s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | near | 44 | 122 | 27290 | 6.384, 1.6, -2.778 | 0.02854 | crosses cellq122s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 44 | 122 | 27462 | 6.405, 1.6, -2.613 | 0.02261 | crosses cellq122s2 ROOF2 |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 44 | 122 | 27291 | 6.48, 1.6, -2.033 | 0.01935 | crosses cellq121s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 44 | 122 | 27284 | 5.442, 1.6, -2.93 | 0.0084 | crosses cellq123s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 42 | 166 | 25338 | 3.213, 0.971, -25.894 | 0.00821 | crosses cellq165s1 TIMBER |
| poke | TIMBER>>ROOF0 | cell:TIMBER | near | 31 | 50 | 18101 | -13.972, 0.925, -21.764 | 0.04217 | crosses cellq1161s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 42 | 166 | 25461 | 2.968, 0.919, -25.358 | 0.0348 | crosses cellq166s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | near | 32 | 1376 | 19014 | -20.199, 1.267, -1.032 | 0.02822 | crosses cellq1376s2 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 23 | 653 | 14047 | -21.837, 0.919, 5.635 | 0.13347 | crosses cellq653s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 18 | 611 | 11594 | -13.939, 1.244, 31.458 | 0.10531 | crosses cellq611s3 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 45 | 1415 | 27818 | 17.866, 0.919, 28.033 | 0.08662 | crosses cellq1415s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 7 | 457 | 7123 | -18.631, 0.982, -30.728 | 0.08179 | crosses cellq457s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | mid | 17 | 32 | 11249 | -1.403, 1.27, -16.024 | 0.07057 | crosses cellq32s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 17 | 32 | 11305 | -1.506, 1.277, -15.936 | 0.06704 | crosses cellq32s2 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 32 | 1376 | 19016 | -21.567, 1.276, -0.755 | 0.01753 | crosses cellq489s1 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 45 | 331 | 28689 | -19.891, 0.951, 29.087 | 0.01661 | crosses cellq1352s1 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 32 | 1376 | 19013 | -20.292, 1.229, -0.928 | 0.01597 | crosses cellq1047s1 TIMBER |
| poke | TIMBER>>TRIM | cell:TIMBER | near | 17 | 845 | 10479 | 18.008, 1.284, 4.65 | 0.03483 | crosses cellq845s2 TRIM |
| poke | TIMBER>>TRIM | cell:TIMBER | near | 49 | 1507 | 31694 | -19.751, 2.584, -6.796 | 0.02176 | crosses cellq1507s3 TRIM |
| poke | TIMBER>>TRIM | cell:TIMBER | near | 48 | 1521 | 30007 | -21.698, 1.284, 3.428 | 0.02121 | crosses cellq1521s2 TRIM |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 32 | 1376 | 19017 | -21.619, 1.253, -0.745 | 0.0124 | crosses cellq489s1 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 23 | 653 | 13937 | -20.979, 0.928, 4.749 | 0.01104 | crosses cellq1413s1 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 43 | 715 | 25925 | 27.851, 0.928, 15.238 | 0.01005 | crosses cellq639s1 WALL0 |
| poke | TIMBER>>WALL1 | cell:TIMBER | near | 21 | 1034 | 12560 | 7.073, 0.928, -27.421 | 0.00645 | crosses cellq1035s1 WALL1 |
| poke | TRIM>>CHIMNEY | cell:TRIM | near | 1 | 799 | 2396 | -13.095, 2.103, 4.68 | 0.01 | crosses cellq798s2 CHIMNEY |
| poke | TRIM>>CHIMNEY | cell:TRIM | mid | 1 | 799 | 2522 | -13.095, 2.103, 4.68 | 0.01 | crosses cellq798s2 CHIMNEY |
| poke | TRIM>>CHIMNEY | cell:TRIM | near | 2 | 349 | 3157 | 1.69, 2.787, 2.248 | 0.01 | crosses cellq3s2 CHIMNEY |
| poke | TRIM>>ROOF0 | cell:TRIM | mid | 31 | 50 | 18237 | -12.887, 1.652, -21.087 | 0.02697 | crosses cellq1710s2 ROOF0 |
| poke | TRIM>>ROOF0 | cell:TRIM | near | 31 | 50 | 18109 | -12.887, 1.652, -21.087 | 0.02102 | crosses cellq1710s2 ROOF0 |
| poke | WALL0>>CHIMNEY | cell:WALL0 | mid | 48 | 1521 | 30138 | -22.596, 2.465, 2.898 | 0.01748 | crosses cellq826s2 CHIMNEY |
| poke | WALL0>>CHIMNEY | cell:WALL0 | near | 48 | 1521 | 30013 | -22.605, 2.443, 2.912 | 0.01666 | crosses cellq826s2 CHIMNEY |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 45 | 331 | 28851 | -19.579, 0.802, 29.791 | 0.2146 | crosses cellq331s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 6 | 405 | 5470 | -19.109, 1.127, 6.165 | 0.17601 | crosses cellq405s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 35 | 332 | 21304 | -31.942, 0.802, -3.663 | 0.17468 | crosses cellq332s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 45 | 827 | 28250 | -11.82, 0.802, 26.087 | 0.15531 | crosses cellq827s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 41 | 1315 | 24736 | -17.611, 0.533, -31.442 | 0.1254 | crosses cellq1315s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 17 | 32 | 11306 | -1.813, 3.683, -15.89 | 0.04229 | crosses cellq32s6 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 7 | 457 | 7044 | -18.501, 0.858, -30.271 | 0.0665 | crosses cellq457s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | near | 42 | 166 | 25335 | 2.869, 0.897, -25.281 | 0.06032 | crosses cellq166s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 42 | 166 | 25464 | 2.825, 0.742, -25.319 | 0.04542 | crosses cellq166s2 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 35 | 26 | 21991 | -18.888, 0.897, 14.514 | 0.02892 | crosses cellq27s1 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 40 | 1528 | 23837 | 21.698, 0.572, -31.311 | 0.02892 | crosses cellq1053s1 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 48 | 1406 | 30522 | -11.289, 1.547, 32.589 | 0.02854 | crosses cellq130s2 TIMBER |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 18 | 611 | 11622 | -13.849, 1.083, 31.575 | 0.14966 | crosses cellq611s3 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 6 | 405 | 5447 | -19.491, 1.183, 5.827 | 0.11179 | crosses cellq405s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 11 | 894 | 9235 | -8.419, 0.533, 28.828 | 0.11056 | crosses cellq894s2 ROOF1 |
| poke | WALL1>>TIMBER | cell:WALL1 | near | 11 | 894 | 9117 | -7.756, 0.572, 28.48 | 0.02934 | crosses cellq518s1 TIMBER |
| poke | WALL1>>TIMBER | cell:WALL1 | near | 48 | 1406 | 30511 | -11.289, 0.897, 32.589 | 0.02854 | crosses cellq130s1 TIMBER |
| poke | WALL1>>TIMBER | cell:WALL1 | near | 35 | 332 | 21169 | -32.928, 0.897, -4.516 | 0.02319 | crosses cellq333s1 TIMBER |
| poke | WALL2>>ROOF0 | cell:WALL2 | near | 42 | 166 | 25327 | 2.942, 0.897, -25.292 | 0.06056 | crosses cellq166s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 42 | 166 | 25459 | 2.97, 0.742, -25.341 | 0.04613 | crosses cellq166s2 ROOF0 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 42 | 166 | 25504 | 3.042, 0.802, -25.458 | 0.04629 | crosses cellq166s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 17 | 32 | 11304 | -1.341, 1.127, -16.192 | 0.04117 | crosses cellq32s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | near | 44 | 122 | 27285 | 6.348, 1.547, -2.831 | 0.02563 | crosses cellq122s2 ROOF2 |
| poke | WALL2>>TIMBER | cell:WALL2 | near | 7 | 457 | 6848 | -18.948, 0.897, -31.213 | 0.0168 | crosses cellq458s1 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | near | 17 | 32 | 10985 | -1.141, 1.222, -16.831 | 0.01472 | crosses cellq33s1 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | near | 42 | 166 | 25329 | 3.28, 0.897, -25.867 | 0.01289 | crosses cellq165s1 TIMBER |
| zfight | RAIL~TRIM | cell:RAIL | far | 19 | 198 | 12413 | -36.932, 0.303, -0.179 | 0.01079 | cell:TRIM |
| zfight | RAIL~TRIM | cell:RAIL | far | 45 | 331 | 28849 | -19.389, 0.628, 30.197 | 0.01037 | cell:TRIM |
| zfight | RAIL~TRIM | cell:RAIL | far | 42 | 493 | 25794 | 12.951, 1.278, 3.751 | 0.01005 | cell:TRIM |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 41 | 1315 | 24571 | -17.679, 0.152, -31.363 | 0.00013 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 40 | 1528 | 23830 | 21.214, 0.147, -31.643 | 0 | cell:STONEB0 |
| zfight | TRIM~ROOF0 | cell:TRIM | mid | 33 | 259 | 19815 | 12.196, 1.404, 40.999 | 0.00183 | cell:ROOF0 |
| zfight | TRIM~ROOF0 | cell:TRIM | mid | 28 | 1039 | 16126 | -4.733, 1.729, 2.307 | 0.00175 | cell:ROOF0 |
| zfight | TRIM~ROOF0 | cell:TRIM | mid | 43 | 861 | 26725 | -5.326, 1.406, 21.824 | 0.00173 | cell:ROOF0 |
| zfight | WALL1~DARK | cell:WALL1 | far | 17 | 32 | 11300 | -1.088, 1.733, -15.818 | 0.06224 | cell:DARK |
| zfight | WALL1~DARK | cell:WALL1 | far | 17 | 32 | 11301 | -1.088, 2.383, -15.818 | 0.06224 | cell:DARK |
| zfight | WALL1~DARK | cell:WALL1 | far | 17 | 32 | 11302 | -1.088, 3.033, -15.818 | 0.06224 | cell:DARK |

### hearthmoor

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | cell:STONEB2 | mid | 18 | 139 | 11490 | 21.629, 2.264, -17.256 | 0.00597 | width 40.6 mm |
| crack | gap-hidden | cell:ROOF2 | near | 36 | 1760 | 26155 | 19.525, 3.67, -7.084 | 0.00595 | width 40.5 mm |
| crack | gap-hidden | cell:ROOF0 | near | 21 | 756 | 13842 | -37.255, 2.396, 11.298 | 0.00592 | width 40.3 mm |
| crack | gap-seethrough | cell:STONEB0 | near | 39 | 446 | 27190 | -9.272, 0.525, -25.967 | 0.00581 | width 39.5 mm |
| crack | gap-seethrough | cell:ROOF0 | near | 47 | 1437 | 34596 | 33.013, 0.66, 15.311 | 0.00581 | width 39.5 mm |
| crack | gap-seethrough | cell:STONEB0 | near | 32 | 813 | 23294 | -20.099, 1.346, 39.238 | 0.00578 | width 39.3 mm |
| crack | gap-subpixel | cell:ROOF0 | near | 4 | 969 | 1405 | 9.231, 1.722, 17.03 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:ROOF0 | mid | 4 | 569 | 1944 | -31.587, 0.731, -0.229 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL0 | near | 17 | 253 | 10608 | 3.474, 1.3, 1.756 | 0.002 | width 13.6 mm |
| degenerate | zero-area | ground:MEADOW | near | 8 | 1395 | 5099 | 7.559, 0, -30.473 | 0 |  |
| degenerate | zero-area | ground:MEADOW | mid | 8 | 1395 | 5239 | 7.559, 0, -30.473 | 0 |  |
| degenerate | zero-area | ground:MEADOW | far | 8 | 1395 | 5374 | 7.559, 0, -30.473 | 0 |  |
| floating | detached-part | cell:ROOF2 | far | 25 | 166 | 16857 | 11.938, 2.135, -15.44 | 0.08495 | 90 tris, gap 578 mm |
| floating | detached-part | cell:TIMBER | far | 23 | 320 | 15519 | 13.552, 0.915, 24.173 | 0.0402 | 2 tris, gap 273 mm |
| floating | detached-part | cell:TIMBER | far | 24 | 117 | 16438 | -22.472, 1.565, 8.765 | 0.039 | 2 tris, gap 265 mm |
| hole | hidden | cell:ROOF1 | far | 32 | 813 | 23518 | -19.167, 1.44, 37.898 | 1.46621 |  |
| hole | hidden | cell:ROOF1 | far | 32 | 813 | 23519 | -19.217, 1.446, 37.936 | 1.45069 |  |
| hole | hidden | cell:ROOF0 | far | 7 | 1303 | 4712 | -16.258, 2.336, 8.498 | 1.40736 |  |
| hole | seethrough | cell:STONEB1 | far | 32 | 813 | 23494 | -20.293, 1.3, 39.641 | 1.26684 |  |
| hole | seethrough | cell:WALL2 | far | 7 | 1303 | 4690 | -14.746, 1.625, 9.569 | 1.26056 |  |
| hole | seethrough | cell:STONEB2 | mid | 25 | 166 | 16678 | 12.356, 1.5, -13.52 | 1.14126 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | far | 37 | 1280 | 27120 | -0.381, 0.789, 22.224 | 0.59596 | meets back of cell:STONEB0 |
| inverted | outer-face-into-solid | cell:STONEB2 | mid | 36 | 1760 | 26424 | 18.828, 1.5, -7.35 | 0.42603 | meets back of cell:STONEB2 |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 39 | 1429 | 27632 | -14.79, 0.54, -14.911 | 0.38237 | meets back of cell:MORTAR |
| poke | MORTAR>>ROOF0 | cell:MORTAR | near | 25 | 451 | 16968 | 1.161, 1.213, -43.158 | 0.03037 | crosses cellq451s3 ROOF0 |
| poke | MORTAR>>ROOF0 | cell:MORTAR | mid | 49 | 947 | 36662 | 1.561, 7.107, -11.418 | 0.02578 | crosses cellq947s11 ROOF0 |
| poke | MORTAR>>ROOF0 | cell:MORTAR | near | 18 | 139 | 11409 | 20.654, 2.232, -17.2 | 0.02379 | crosses cellq139s4 ROOF0 |
| poke | MORTAR>>ROOF1 | cell:MORTAR | near | 36 | 1760 | 26192 | 18.999, 2.383, -8.157 | 0.05029 | crosses cellq1761s2 ROOF1 |
| poke | MORTAR>>ROOF1 | cell:MORTAR | mid | 21 | 1142 | 14393 | 6.065, 2.383, -1.648 | 0.05017 | crosses cellq1143s2 ROOF1 |
| poke | MORTAR>>ROOF1 | cell:MORTAR | near | 21 | 1142 | 14203 | 6.065, 2.383, -1.648 | 0.05005 | crosses cellq1143s2 ROOF1 |
| poke | MORTAR>>ROOF2 | cell:MORTAR | near | 36 | 1760 | 26201 | 19.582, 3.207, -7.597 | 0.02904 | crosses cellq1760s4 ROOF2 |
| poke | MORTAR>>ROOF2 | cell:MORTAR | mid | 25 | 166 | 16732 | 12.521, 1.85, -13.997 | 0.02822 | crosses cellq166s2 ROOF2 |
| poke | MORTAR>>ROOF2 | cell:MORTAR | mid | 15 | 905 | 9640 | -5.96, 1.582, -30.297 | 0.02361 | crosses cellq905s3 ROOF2 |
| poke | MORTAR>>TIMBER | cell:MORTAR | mid | 18 | 139 | 11513 | 20.625, 2.232, -17.295 | 0.017 | crosses cellq139s4 TIMBER |
| poke | MORTAR>>TIMBER | cell:MORTAR | near | 18 | 139 | 11412 | 20.625, 2.232, -17.295 | 0.00435 | crosses cellq139s4 TIMBER |
| poke | ROOF0>>MORTAR | cell:ROOF0 | near | 21 | 1142 | 14209 | 5.628, 2.332, -2.692 | 0.04727 | crosses cellq225s2 MORTAR |
| poke | ROOF0>>MORTAR | cell:ROOF0 | mid | 21 | 1142 | 14399 | 5.647, 2.311, -2.825 | 0.04726 | crosses cellq225s2 MORTAR |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 7 | 1303 | 4643 | -16.523, 2.093, 8.98 | 0.72334 | crosses cellq1181s2 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 45 | 692 | 32577 | -6.408, 1.617, 32.723 | 0.49344 | crosses cellq693s2 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 13 | 57 | 7707 | 25.438, 1.892, -5.893 | 0.46991 | crosses cellq989s2 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 1 | 862 | 682 | 31.557, 1.003, -10.223 | 0.51828 | crosses cellq863s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 8 | 1395 | 5360 | 7.228, 1.165, -30.521 | 0.47543 | crosses cellq1394s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 48 | 1066 | 35245 | 14.804, 2.309, 7.397 | 0.43835 | crosses cellq1065s2 ROOF1 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 33 | 989 | 24870 | 0.526, 2.49, 13.053 | 0.44115 | crosses cellq988s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 18 | 879 | 11957 | -23.73, 0.974, 18.143 | 0.33476 | crosses cellq876s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 46 | 1121 | 33700 | 7.938, 1.784, 6.742 | 0.31861 | crosses cellq1043s2 ROOF2 |
| poke | ROOF0>>ROOF3 | cell:ROOF0 | near | 43 | 233 | 30515 | -30.641, 1.296, 10.944 | 0.0526 | crosses cellq675s2 ROOF3 |
| poke | ROOF0>>ROOF3 | cell:ROOF0 | mid | 43 | 233 | 30723 | -30.638, 1.282, 10.895 | 0.05214 | crosses cellq675s2 ROOF3 |
| poke | ROOF0>>STONEB0 | cell:ROOF0 | mid | 21 | 1142 | 14400 | 5.647, 2.311, -2.825 | 0.02325 | crosses cellq225s2 STONEB0 |
| poke | ROOF0>>STONEB0 | cell:ROOF0 | near | 21 | 1142 | 14210 | 5.628, 2.332, -2.692 | 0.01117 | crosses cellq225s2 STONEB0 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | mid | 29 | 4 | 20840 | -10.358, 1.603, -20.446 | 0.05965 | crosses cellq931s2 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 29 | 4 | 20617 | -10.217, 1.534, -20.308 | 0.05959 | crosses cellq931s2 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 8 | 55 | 5575 | -32.778, 0.924, -25.629 | 0.05934 | crosses cellq52s2 TIMBER |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 29 | 4 | 20616 | -10.217, 1.534, -20.308 | 0.0596 | crosses cellq931s2 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 29 | 4 | 20839 | -10.358, 1.603, -20.446 | 0.0596 | crosses cellq931s2 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 13 | 656 | 8199 | 2.084, 2.346, 2.212 | 0.05404 | crosses cellq657s2 WALL0 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | mid | 14 | 1414 | 9210 | 14.59, 1.129, -14.001 | 0.0447 | crosses cellq1413s1 WALL1 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | mid | 30 | 480 | 21594 | 12.464, 1.363, -9.03 | 0.04452 | crosses cellq481s1 WALL1 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | mid | 45 | 692 | 32579 | -5.848, 1.02, 33.24 | 0.03689 | crosses cellq668s1 WALL1 |
| poke | ROOF0>>WALL2 | cell:ROOF0 | mid | 13 | 656 | 8397 | 0.877, 2.056, 2.482 | 0.04317 | crosses cellq659s1 WALL2 |
| poke | ROOF0>>WALL2 | cell:ROOF0 | mid | 20 | 559 | 13186 | 10.813, 1.574, 32.18 | 0.03799 | crosses cellq556s2 WALL2 |
| poke | ROOF0>>WALL2 | cell:ROOF0 | near | 20 | 559 | 12987 | 10.766, 1.565, 32.319 | 0.03711 | crosses cellq556s2 WALL2 |
| poke | ROOF1>>MORTAR | cell:ROOF1 | mid | 41 | 1017 | 28600 | -9.406, 1.986, 7.175 | 0.04817 | crosses cellq1196s2 MORTAR |
| poke | ROOF1>>MORTAR | cell:ROOF1 | near | 41 | 1017 | 28399 | -9.313, 2.007, 7.264 | 0.04813 | crosses cellq1196s2 MORTAR |
| poke | ROOF1>>MORTAR | cell:ROOF1 | near | 36 | 1760 | 26199 | 19.031, 2.331, -8.149 | 0.04646 | crosses cellq1761s2 MORTAR |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 33 | 989 | 24876 | 0.904, 2.437, 14.565 | 0.59362 | crosses cellq345s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 8 | 1395 | 5366 | 5.894, 1.136, -31.163 | 0.58059 | crosses cellq879s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 36 | 1676 | 26722 | -19.127, 1.788, 6.124 | 0.47381 | crosses cellq1675s2 ROOF0 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | near | 1 | 862 | 567 | 32.272, 1.038, -9.906 | 0.1025 | crosses cellq863s2 ROOF1 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | mid | 1 | 862 | 690 | 32.354, 1.011, -9.951 | 0.10135 | crosses cellq863s2 ROOF1 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | near | 8 | 1395 | 5230 | 6.67, 1.263, -30.966 | 0.09481 | crosses cellq1394s2 ROOF1 |
| poke | ROOF1>>ROOF2 | cell:ROOF1 | near | 33 | 989 | 24742 | 0.542, 2.577, 13.784 | 0.09622 | crosses cellq988s2 ROOF2 |
| poke | ROOF1>>ROOF2 | cell:ROOF1 | near | 18 | 879 | 11851 | -23.603, 1.006, 17.588 | 0.07578 | crosses cellq876s2 ROOF2 |
| poke | ROOF1>>ROOF2 | cell:ROOF1 | mid | 33 | 989 | 24878 | 0.615, 2.538, 13.844 | 0.04979 | crosses cellq988s2 ROOF2 |
| poke | ROOF1>>STONEB0 | cell:ROOF1 | mid | 36 | 1760 | 26413 | 19.652, 2.306, -7.801 | 0.04129 | crosses cellq1268s2 STONEB0 |
| poke | ROOF1>>STONEB0 | cell:ROOF1 | near | 41 | 1017 | 28400 | -9.313, 2.007, 7.264 | 0.04098 | crosses cellq1196s2 STONEB0 |
| poke | ROOF1>>STONEB0 | cell:ROOF1 | mid | 36 | 1760 | 26415 | 19.111, 2.306, -8.213 | 0.03658 | crosses cellq1761s2 STONEB0 |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 8 | 1395 | 5232 | 5.47, 0.646, -30.654 | 0.04733 | crosses cellq879s1 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 17 | 253 | 10639 | 3.622, 1.62, 3.137 | 0.04594 | crosses cellq1496s1 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 18 | 879 | 11853 | -24.251, 0.639, 16.853 | 0.0419 | crosses cellq878s1 TIMBER |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 4 | 1537 | 2339 | -25.819, 0.997, -3.753 | 0.03297 | crosses cellq876s1 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 1 | 862 | 691 | 33.289, 0.669, -10.483 | 0.03215 | crosses cellq861s1 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 8 | 1395 | 5370 | 5.556, 0.696, -30.677 | 0.0289 | crosses cellq879s1 WALL0 |
| poke | ROOF2>>MORTAR | cell:ROOF2 | mid | 21 | 1142 | 14404 | 6.227, 2.311, -1.603 | 0.04953 | crosses cellq1143s2 MORTAR |
| poke | ROOF2>>MORTAR | cell:ROOF2 | near | 21 | 1142 | 14214 | 6.116, 2.332, -1.662 | 0.04952 | crosses cellq1143s2 MORTAR |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 42 | 254 | 29594 | 3.298, 2.563, -5.562 | 0.40717 | crosses cellq253s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 45 | 692 | 32584 | -6.364, 1.354, 34.812 | 0.3784 | crosses cellq1417s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 19 | 410 | 12808 | -23.504, 1.256, 26.862 | 0.33197 | crosses cellq411s2 ROOF0 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | near | 19 | 410 | 12564 | -23.446, 1.314, 26.326 | 0.06203 | crosses cellq784s2 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | near | 30 | 744 | 21813 | -11.321, 1.323, -18.576 | 0.05042 | crosses cellq630s2 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | mid | 30 | 744 | 21975 | -11.185, 1.262, -18.624 | 0.05038 | crosses cellq630s2 ROOF1 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | near | 42 | 254 | 29418 | 3.202, 2.611, -5.505 | 0.03376 | crosses cellq255s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 42 | 254 | 29593 | 3.298, 2.563, -5.562 | 0.03351 | crosses cellq255s2 ROOF2 |
| poke | ROOF2>>STONEB0 | cell:ROOF2 | near | 21 | 1142 | 14215 | 6.116, 2.332, -1.662 | 0.04593 | crosses cellq1143s2 STONEB0 |
| poke | ROOF2>>STONEB0 | cell:ROOF2 | mid | 21 | 1142 | 14405 | 6.227, 2.311, -1.603 | 0.00814 | crosses cellq1143s2 STONEB0 |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 7 | 1303 | 4479 | -14.137, 1.621, 8.561 | 0.05948 | crosses cellq1302s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 25 | 166 | 16585 | 12.881, 1.944, -14.973 | 0.0559 | crosses cellq1071s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 30 | 744 | 21818 | -10.583, 0.965, -18.478 | 0.05009 | crosses cellq629s1 TIMBER |
| poke | ROOF2>>WALL0 | cell:ROOF2 | mid | 45 | 692 | 32587 | -6.956, 0.995, 34.356 | 0.03742 | crosses cellq695s1 WALL0 |
| poke | ROOF2>>WALL0 | cell:ROOF2 | mid | 7 | 1303 | 4653 | -14.165, 1.673, 8.657 | 0.03337 | crosses cellq1302s1 WALL0 |
| poke | ROOF2>>WALL0 | cell:ROOF2 | mid | 30 | 744 | 21979 | -10.632, 0.995, -18.55 | 0.03315 | crosses cellq629s1 WALL0 |
| poke | ROOF2>>WALL2 | cell:ROOF2 | mid | 42 | 254 | 29596 | 3.068, 1.992, -6.108 | 0.02662 | crosses cellq255s1 WALL2 |
| poke | ROOF2>>WALL2 | cell:ROOF2 | near | 42 | 254 | 29421 | 3.018, 1.945, -6.158 | 0.01869 | crosses cellq255s1 WALL2 |
| poke | STONEB0>>ROOF0 | cell:STONEB0 | mid | 18 | 139 | 11508 | 19.904, 2.242, -17.219 | 0.12158 | crosses cellq139s4 ROOF0 |
| poke | STONEB0>>ROOF0 | cell:STONEB0 | far | 41 | 862 | 28934 | -23.554, 1.269, -32.511 | 0.06829 | crosses cellq862s3 ROOF0 |
| poke | STONEB0>>ROOF0 | cell:STONEB0 | mid | 35 | 501 | 25950 | 9.355, 2.552, -5.455 | 0.05645 | crosses cellq501s3 ROOF0 |
| poke | STONEB0>>ROOF1 | cell:STONEB0 | far | 32 | 813 | 23543 | -19.53, 1.269, 38.966 | 0.13912 | crosses cellq813s3 ROOF1 |
| poke | STONEB0>>ROOF1 | cell:STONEB0 | far | 21 | 756 | 14076 | -36.229, 1.269, 10.715 | 0.11125 | crosses cellq756s3 ROOF1 |
| poke | STONEB0>>ROOF1 | cell:STONEB0 | mid | 36 | 1760 | 26406 | 19.623, 2.424, -7.628 | 0.03874 | crosses cellq1268s2 ROOF1 |
| poke | STONEB0>>ROOF2 | cell:STONEB0 | mid | 18 | 139 | 11507 | 20.538, 2.238, -17.237 | 0.06203 | crosses cellq139s4 ROOF2 |
| poke | STONEB0>>ROOF2 | cell:STONEB0 | far | 18 | 139 | 11560 | 20.329, 2.244, -17.235 | 0.0578 | crosses cellq139s4 ROOF2 |
| poke | STONEB0>>ROOF2 | cell:STONEB0 | near | 49 | 947 | 36444 | 1.254, 1.126, -11.358 | 0.02459 | crosses cellq947s2 ROOF2 |
| poke | STONEB0>>TIMBER | cell:STONEB0 | mid | 41 | 762 | 29180 | 26.642, 1.063, 28.895 | 0.09817 | crosses cellq762s3 TIMBER |
| poke | STONEB0>>TIMBER | cell:STONEB0 | mid | 28 | 55 | 19662 | -0.629, 2.038, 31.112 | 0.03365 | crosses cellq55s4 TIMBER |
| poke | STONEB0>>TIMBER | cell:STONEB0 | mid | 34 | 1369 | 25153 | 30.262, 1.063, -18.163 | 0.03259 | crosses cellq1369s3 TIMBER |
| poke | STONEB0>>WALL0 | cell:STONEB0 | near | 35 | 501 | 25799 | 9.35, 2.501, -5.498 | 0.01509 | crosses cellq501s3 WALL0 |
| poke | STONEB0>>WALL0 | cell:STONEB0 | mid | 35 | 501 | 25951 | 9.347, 2.363, -5.485 | 0.00912 | crosses cellq501s3 WALL0 |
| poke | STONEB1>>ROOF0 | cell:STONEB1 | near | 41 | 862 | 28805 | -23.179, 1.132, -32.704 | 0.01379 | crosses cellq862s3 ROOF0 |
| poke | STONEB1>>ROOF0 | cell:STONEB1 | mid | 41 | 862 | 28914 | -23.165, 0.857, -32.708 | 0.00849 | crosses cellq862s3 ROOF0 |
| poke | STONEB1>>ROOF0 | cell:STONEB1 | near | 21 | 1142 | 14200 | 6.18, 2.432, -2.303 | 0.0068 | crosses cellq1142s3 ROOF0 |
| poke | STONEB1>>ROOF1 | cell:STONEB1 | mid | 41 | 862 | 28913 | -23.018, 1.278, -32.709 | 0.15172 | crosses cellq862s3 ROOF1 |
| poke | STONEB1>>ROOF1 | cell:STONEB1 | far | 41 | 862 | 28933 | -22.724, 1.274, -32.767 | 0.05973 | crosses cellq862s3 ROOF1 |
| poke | STONEB1>>ROOF1 | cell:STONEB1 | mid | 21 | 1142 | 14389 | 5.622, 2.385, -2.657 | 0.0293 | crosses cellq225s2 ROOF1 |
| poke | STONEB1>>TIMBER | cell:STONEB1 | near | 21 | 1142 | 14201 | 6.17, 2.432, -2.345 | 0.00801 | crosses cellq1142s3 TIMBER |
| poke | STONEB1>>TIMBER | cell:STONEB1 | mid | 21 | 1142 | 14391 | 6.17, 2.157, -2.359 | 0.00421 | crosses cellq1142s3 TIMBER |
| poke | STONEB2>>ROOF0 | cell:STONEB2 | far | 25 | 451 | 17145 | 1.109, 1.269, -43.423 | 0.02145 | crosses cellq451s3 ROOF0 |
| poke | STONEB2>>ROOF0 | cell:STONEB2 | mid | 18 | 139 | 11511 | 20.655, 2.253, -17.15 | 0.01553 | crosses cellq139s4 ROOF0 |
| poke | STONEB2>>ROOF0 | cell:STONEB2 | mid | 25 | 451 | 17098 | 1.132, 1.268, -43.151 | 0.0051 | crosses cellq451s3 ROOF0 |
| poke | STONEB2>>ROOF1 | cell:STONEB2 | near | 36 | 1760 | 26193 | 19.005, 2.392, -8.169 | 0.04517 | crosses cellq1761s2 ROOF1 |
| poke | STONEB2>>ROOF1 | cell:STONEB2 | near | 36 | 1760 | 26188 | 18.981, 1.896, -7.298 | 0.01975 | crosses cellq1760s2 ROOF1 |
| poke | STONEB2>>ROOF1 | cell:STONEB2 | mid | 36 | 1760 | 26408 | 19.007, 2.402, -8.161 | 0.01722 | crosses cellq1761s2 ROOF1 |
| poke | STONEB2>>ROOF2 | cell:STONEB2 | mid | 18 | 139 | 11512 | 20.655, 2.253, -17.15 | 0.13569 | crosses cellq139s4 ROOF2 |
| poke | STONEB2>>ROOF2 | cell:STONEB2 | far | 25 | 451 | 17144 | 1.109, 1.269, -43.423 | 0.11109 | crosses cellq451s3 ROOF2 |
| poke | STONEB2>>ROOF2 | cell:STONEB2 | far | 25 | 166 | 16855 | 12.423, 1.92, -13.698 | 0.07869 | crosses cellq166s2 ROOF2 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 4 | 969 | 1591 | 8.857, 1.583, 17.319 | 0.15159 | crosses cellq969s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 46 | 1121 | 33858 | 7.069, 1.583, 6.439 | 0.13188 | crosses cellq1121s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 43 | 233 | 30717 | -31.513, 0.913, 10.685 | 0.12218 | crosses cellq233s2 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 36 | 1676 | 26708 | -18.504, 1.243, 6.418 | 0.35604 | crosses cellq1676s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 8 | 1395 | 5354 | 5.916, 0.613, -30.32 | 0.3466 | crosses cellq1395s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 4 | 1537 | 2322 | -25.493, 0.938, -3.634 | 0.32636 | crosses cellq1537s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | mid | 25 | 166 | 16730 | 12.376, 1.893, -14.103 | 0.2301 | crosses cellq166s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 19 | 410 | 12865 | -22.77, 0.957, 26.609 | 0.14021 | crosses cellq410s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 25 | 166 | 16854 | 12.225, 1.932, -14.156 | 0.08921 | crosses cellq166s2 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 10 | 1517 | 6103 | -1.425, 2.184, 5.442 | 0.16823 | crosses cellq1518s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 10 | 1517 | 6101 | -2.213, 2.077, 4.455 | 0.15077 | crosses cellq1519s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 30 | 786 | 22186 | 14.579, 1.466, 11.649 | 0.10936 | crosses cellq376s2 TIMBER |
| poke | TIMBER>>WALL2 | cell:TIMBER | near | 7 | 1303 | 4464 | -15.228, 1.604, 8.978 | 0.08327 | crosses cellq1303s2 WALL2 |
| poke | TIMBER>>WALL2 | cell:TIMBER | mid | 7 | 1303 | 4639 | -15.384, 1.597, 8.764 | 0.03575 | crosses cellq1303s2 WALL2 |
| poke | TIMBER>>WALL2 | cell:TIMBER | near | 45 | 692 | 32424 | -6.509, 0.942, 33.69 | 0.01135 | crosses cellq692s2 WALL2 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 1 | 862 | 712 | 32.201, 0.477, -10.968 | 0.17416 | crosses cellq862s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 21 | 1142 | 14476 | 6.483, 1.846, -2.749 | 0.11075 | crosses cellq1142s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 8 | 1395 | 5418 | 6.463, 0.477, -29.998 | 0.09406 | crosses cellq1395s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 33 | 989 | 24866 | 1.487, 1.863, 13.59 | 0.05373 | crosses cellq989s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | near | 33 | 989 | 24730 | 1.508, 1.907, 13.68 | 0.05356 | crosses cellq989s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | near | 1 | 862 | 555 | 32.46, 0.607, -10.848 | 0.04925 | crosses cellq862s2 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 30 | 744 | 21952 | -10.362, 0.888, -19.49 | 0.12124 | crosses cellq744s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 42 | 254 | 29655 | 3.617, 1.777, -6.237 | 0.09504 | crosses cellq254s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 25 | 166 | 16856 | 12.672, 1.777, -14.383 | 0.0871 | crosses cellq166s2 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 42 | 254 | 29584 | 3.754, 1.863, -6.173 | 0.01092 | crosses cellq254s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 42 | 254 | 29409 | 3.676, 1.907, -6.167 | 0.00545 | crosses cellq254s2 TIMBER |
| poke | WALL0>>WALL2 | cell:WALL0 | mid | 7 | 1303 | 4638 | -15.271, 1.538, 8.926 | 0.05608 | crosses cellq1303s2 WALL2 |
| poke | WALL0>>WALL2 | cell:WALL0 | near | 7 | 1303 | 4463 | -15.231, 1.538, 8.98 | 0.03014 | crosses cellq1303s2 WALL2 |
| poke | WALL1>>ROOF0 | cell:WALL1 | mid | 10 | 1457 | 7021 | 4.013, 1.213, 20.407 | 0.05373 | crosses cellq1457s2 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 33 | 989 | 24724 | 1.528, 1.907, 13.77 | 0.05146 | crosses cellq989s2 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 10 | 1457 | 6884 | 4.051, 1.257, 20.443 | 0.0511 | crosses cellq1457s2 ROOF0 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 41 | 1017 | 28695 | -9.854, 1.452, 7.869 | 0.21138 | crosses cellq1017s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 33 | 989 | 24859 | 1.576, 1.777, 13.996 | 0.04297 | crosses cellq989s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 41 | 1017 | 28590 | -9.809, 1.452, 7.907 | 0.04217 | crosses cellq1017s2 ROOF1 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 7 | 1303 | 4737 | -14.879, 1.452, 9.407 | 0.13372 | crosses cellq1303s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 30 | 744 | 21959 | -10.51, 0.888, -19.4 | 0.12537 | crosses cellq744s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 45 | 692 | 32641 | -6.229, 0.802, 34.036 | 0.11652 | crosses cellq692s2 ROOF0 |
| poke | WALL2>>ROOF1 | cell:WALL2 | near | 19 | 410 | 12538 | -22.703, 0.932, 26.454 | 0.02668 | crosses cellq410s2 ROOF1 |
| poke | WALL2>>ROOF1 | cell:WALL2 | mid | 19 | 410 | 12784 | -22.735, 0.888, 26.494 | 0.02322 | crosses cellq410s2 ROOF1 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 19 | 410 | 12863 | -22.771, 0.802, 26.61 | 0.13949 | crosses cellq410s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 21 | 1142 | 14474 | 6.659, 1.846, -2.379 | 0.10491 | crosses cellq1142s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | near | 7 | 1303 | 4459 | -15.113, 1.582, 9.123 | 0.03306 | crosses cellq1303s2 ROOF2 |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 7 | 1303 | 4635 | -14.971, 1.538, 8.992 | 0.01263 | crosses cellq1303s2 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 30 | 744 | 21962 | -10.415, 0.888, -19.219 | 0.01219 | crosses cellq744s2 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 45 | 692 | 32571 | -6.545, 0.888, 33.864 | 0.0118 | crosses cellq692s2 TIMBER |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | near | 48 | 1066 | 35097 | 14.409, 2.281, 7.039 | 0.05734 | cell:ROOF1 |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | near | 4 | 1537 | 2177 | -25.166, 1.329, -4.16 | 0.0416 | cell:ROOF1 |
| zfight | ROOF0~ROOF2 | cell:ROOF0 | mid | 13 | 656 | 8387 | 0.877, 2.056, 2.482 | 0.11969 | cell:ROOF2 |
| zfight | ROOF0~ROOF2 | cell:ROOF0 | near | 13 | 656 | 8190 | 1.025, 2.212, 2.286 | 0.10462 | cell:ROOF2 |
| zfight | ROOF2~ROOF0 | cell:ROOF2 | mid | 19 | 410 | 12781 | -23.066, 1.025, 26.914 | 0.03966 | cell:ROOF0 |
| zfight | STONEB0~STEP | cell:STONEB0 | mid | 35 | 501 | 25948 | 8.597, 1.256, -5.454 | 0.00007 | cell:STEP |
| zfight | STONEB0~STEP | cell:STONEB0 | near | 35 | 501 | 25796 | 9.109, 1.177, -5.535 | 0.00002 | cell:STEP |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 33 | 989 | 24722 | 1.515, 1.198, 13.654 | 0.00001 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 19 | 410 | 12535 | -22.693, 0.455, 26.451 | 0.00009 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 36 | 1760 | 26186 | 18.986, 1.5, -7.298 | 0.00009 | cell:STONEB0 |
| zfight | STONE~WALL0 | ground:STONE | near | 47 | 772 | 34028 | 34.145, 0.123, -0.824 | 0.00167 | cell:WALL0 |
| zfight | WALL1~GLASS | cell:WALL1 | far | 4 | 1537 | 2371 | -25.692, 0.628, -3.664 | 0.00715 | cell:GLASS |

### oasis

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | cell:STONEB0 | near | 38 | 810 | 26844 | -16.599, 0.78, 14.002 | 0.00595 | width 40.4 mm |
| crack | gap-hidden | ground:STONE | near | 23 | 600 | 16808 | -22.058, 0.69, -0.153 | 0.0059 | width 40.1 mm |
| crack | gap-hidden | ground:STONE | near | 23 | 600 | 16817 | -22.058, 0.688, -0.153 | 0.0059 | width 40.1 mm |
| crack | gap-seethrough | cell:WALL0 | near | 7 | 459 | 5359 | -16.111, 0.975, 19.913 | 0.00549 | width 37.4 mm |
| crack | gap-seethrough | cell:STONEB0 | near | 0 | 1495 | 459 | 38.821, 0.756, 6.343 | 0.005 | width 34.0 mm |
| crack | gap-seethrough | cell:STONEB0 | near | 2 | 290 | 1389 | -16.635, 1.731, -7.015 | 0.005 | width 34.0 mm |
| crack | gap-subpixel | cell:WALL0 | near | 2 | 290 | 1422 | -17.123, 2.6, -6.701 | 0.00199 | width 13.5 mm |
| crack | gap-subpixel | cell:WALL0 | near | 16 | 160 | 13252 | 4.921, 1.625, 35.871 | 0.00199 | width 13.5 mm |
| crack | gap-subpixel | cell:WALL0 | near | 38 | 35 | 26215 | 0.624, 0.65, -32.831 | 0.00198 | width 13.5 mm |
| degenerate | zero-area | ground:ROAD | near | 1 | 156 | 657 | -27.031, 0.196, 24.601 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 1 | 156 | 658 | -26.293, 0.339, 23.563 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 1 | 156 | 659 | -26.4, 0.335, 23.716 | 0 |  |
| floating | detached-part | cell:TIMBER | far | 26 | 586 | 19677 | -16.973, 1.62, 14.28 | 0.08305 | 2 tris, gap 565 mm |
| floating | detached-part | cell:ROOF3 | near | 48 | 162 | 31144 | 1.689, 1.944, 5.127 | 0.05245 | 148 tris, gap 357 mm |
| floating | detached-part | cell:TIMBER | far | 48 | 1261 | 31634 | -9.706, 1.945, -23.012 | 0.046 | 2 tris, gap 313 mm |
| hole | hidden | cell:WALL1 | far | 4 | 761 | 2747 | 4.183, 2.275, 9.739 | 1.39978 |  |
| hole | hidden | cell:WALL1 | far | 30 | 524 | 20863 | 18.566, 2.271, -18.92 | 1.38216 |  |
| hole | hidden | cell:WALL1 | far | 30 | 524 | 20820 | 18.734, 0.975, -19.086 | 1.37371 |  |
| hole | seethrough | cell:WALL1 | far | 30 | 524 | 20864 | 18.646, 2.271, -18.985 | 1.40539 |  |
| hole | seethrough | cell:WALL1 | far | 4 | 761 | 2748 | 4.183, 2.925, 9.739 | 1.39978 |  |
| hole | seethrough | cell:WALL1 | far | 30 | 524 | 20821 | 18.734, 1.625, -19.086 | 1.37371 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | far | 10 | 1660 | 7564 | 10.512, 0.046, -29.974 | 0.4593 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:STONEB0 | far | 32 | 1391 | 23567 | -11.095, 1.021, 6.071 | 0.45305 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 2 | 968 | 1939 | 5.424, 0.044, 32.088 | 0.4067 | meets back of cell:WALL0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 46 | 579 | 29947 | -25.495, 2.817, -23.739 | 0.14493 | crosses cellq579s5 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 11 | 995 | 9702 | -18.896, 2.817, 16.011 | 0.14028 | crosses cellq995s5 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 48 | 880 | 30941 | -4.18, 2.492, -18.799 | 0.13661 | crosses cellq880s4 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | near | 32 | 1495 | 22873 | 14.982, 1.907, -18.161 | 0.06209 | crosses cellq1495s3 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 8 | 841 | 6634 | -22.851, 2.058, -8.297 | 0.0338 | crosses cellq841s4 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 16 | 160 | 13528 | 4.931, 1.408, 36.008 | 0.03356 | crosses cellq160s3 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 34 | 930 | 25207 | 25.094, 1.571, -6.085 | 0.16534 | crosses cellq930s3 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 12 | 1022 | 10244 | 13.193, 0.802, 29.303 | 0.15518 | crosses cellq1022s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 13 | 67 | 10557 | 9.155, 1.896, 19.414 | 0.15447 | crosses cellq67s3 ROOF2 |
| poke | WALL0>>WALL0 | cell:WALL0 | far | 8 | 841 | 6636 | -23.29, 2.708, -8.588 | 0.01258 | crosses cellq841s5 WALL0 |
| poke | WALL0>>WALL0 | cell:WALL0 | far | 30 | 524 | 20876 | 17.811, 2.708, -19.085 | 0.01244 | crosses cellq524s5 WALL0 |
| poke | WALL0>>WALL0 | cell:WALL0 | far | 35 | 1461 | 25720 | 34.374, 2.708, 16.472 | 0.01187 | crosses cellq1461s5 WALL0 |
| poke | WALL0>>WALL1 | cell:WALL0 | far | 34 | 1022 | 24924 | 27.565, 0.477, 18.937 | 0.01301 | crosses cellq1022s2 WALL1 |
| poke | WALL0>>WALL1 | cell:WALL0 | far | 18 | 418 | 14759 | -0.701, 1.733, 22.437 | 0.01237 | crosses cellq418s3 WALL1 |
| poke | WALL0>>WALL1 | cell:WALL0 | far | 33 | 1227 | 24219 | 28.647, 1.083, 20.572 | 0.01179 | crosses cellq1227s3 WALL1 |
| poke | WALL0>>WALL2 | cell:WALL0 | far | 1 | 540 | 1171 | -19.533, 0.802, -16.043 | 0.01347 | crosses cellq540s2 WALL2 |
| poke | WALL0>>WALL2 | cell:WALL0 | far | 24 | 1117 | 17537 | -16.961, 2.058, -27.404 | 0.01305 | crosses cellq1117s4 WALL2 |
| poke | WALL0>>WALL2 | cell:WALL0 | far | 42 | 909 | 29015 | 14.862, 1.408, 22.568 | 0.01243 | crosses cellq909s3 WALL2 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 48 | 162 | 31143 | 0.416, 3.207, 5.199 | 0.04923 | crosses cellq162s4 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | mid | 48 | 162 | 31231 | 0.405, 3.196, 5.131 | 0.01288 | crosses cellq162s4 ROOF0 |
| poke | WALL1>>ROOF1 | cell:WALL1 | near | 6 | 361 | 3938 | -21.346, 1.582, -11.913 | 0.03986 | crosses cellq361s3 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 8 | 423 | 6923 | -16.352, 1.517, -26.939 | 0.02158 | crosses cellq423s3 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 6 | 361 | 4066 | -21.551, 1.408, -11.608 | 0.01207 | crosses cellq361s3 ROOF1 |
| poke | WALL1>>WALL0 | cell:WALL1 | far | 13 | 67 | 10583 | 9.089, 2.383, 19.745 | 0.01053 | crosses cellq67s4 WALL0 |
| poke | WALL1>>WALL0 | cell:WALL1 | far | 48 | 162 | 31287 | 0.238, 3.033, 5.495 | 0.00944 | crosses cellq162s4 WALL0 |
| poke | WALL1>>WALL0 | cell:WALL1 | mid | 13 | 67 | 10558 | 9.222, 2.492, 19.617 | 0.00684 | crosses cellq67s4 WALL0 |
| poke | WALL1>>WALL1 | cell:WALL1 | far | 6 | 361 | 4157 | -21.224, 1.408, -12.135 | 0.01432 | crosses cellq361s3 WALL1 |
| poke | WALL1>>WALL1 | cell:WALL1 | far | 8 | 423 | 7006 | -16.569, 1.408, -26.557 | 0.01397 | crosses cellq423s3 WALL1 |
| poke | WALL1>>WALL1 | cell:WALL1 | far | 4 | 761 | 2769 | 4.014, 2.708, 9.578 | 0.01274 | crosses cellq761s4 WALL1 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 24 | 1117 | 17447 | -16.963, 2.815, -26.836 | 0.10848 | crosses cellq1117s5 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | near | 24 | 1117 | 17325 | -16.961, 2.885, -26.837 | 0.05451 | crosses cellq1117s5 ROOF0 |
| poke | WALL2>>ROOF1 | cell:WALL2 | far | 16 | 160 | 13527 | 4.539, 1.408, 35.799 | 0.03498 | crosses cellq160s3 ROOF1 |
| poke | WALL2>>ROOF1 | cell:WALL2 | far | 8 | 841 | 6633 | -23.069, 2.058, -7.948 | 0.03463 | crosses cellq841s4 ROOF1 |
| poke | WALL2>>ROOF1 | cell:WALL2 | mid | 6 | 103 | 5214 | 27.143, 0.563, -27.249 | 0.03218 | crosses cellq103s2 ROOF1 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 1 | 540 | 1172 | -19.799, 0.802, -16.47 | 0.16577 | crosses cellq540s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 24 | 1117 | 17538 | -17.087, 2.058, -26.954 | 0.15286 | crosses cellq1117s4 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | mid | 1 | 540 | 1076 | -19.84, 0.888, -16.254 | 0.15175 | crosses cellq540s2 ROOF2 |
| poke | WALL2>>WALL0 | cell:WALL2 | mid | 24 | 1117 | 17448 | -16.963, 2.815, -26.836 | 0.01205 | crosses cellq1117s5 WALL0 |
| poke | WALL2>>WALL0 | cell:WALL2 | near | 24 | 1117 | 17326 | -16.961, 2.885, -26.837 | 0.00888 | crosses cellq1117s5 WALL0 |
| poke | WALL2>>WALL0 | cell:WALL2 | near | 14 | 369 | 11084 | -13.72, 2.882, -28.234 | 0.00436 | crosses cellq369s5 WALL0 |
| poke | WALL2>>WALL2 | cell:WALL2 | far | 8 | 841 | 6638 | -23.508, 2.708, -8.239 | 0.01222 | crosses cellq841s5 WALL2 |
| poke | WALL2>>WALL2 | cell:WALL2 | far | 12 | 1022 | 10247 | 12.904, 0.802, 29.662 | 0.01128 | crosses cellq1022s2 WALL2 |
| poke | WALL2>>WALL2 | cell:WALL2 | mid | 8 | 841 | 6547 | -23.47, 2.871, -8.287 | 0.00701 | crosses cellq841s5 WALL2 |
| zfight | ROOF0~ROOF2 | cell:ROOF0 | near | 48 | 162 | 31140 | 0.418, 2.594, 5.271 | 0.00621 | cell:ROOF2 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | near | 48 | 880 | 30824 | -4.144, 1.944, -18.725 | 0.0028 | cell:ROOF2 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | near | 38 | 620 | 26595 | 2.057, 1.619, -26.12 | 0.00156 | cell:ROOF2 |
| zfight | STONEB0~SHUTTER | cell:STONEB0 | near | 6 | 103 | 5025 | 26.77, 0.934, -27.625 | 0.00164 | cell:SHUTTER |
| zfight | STONEB0~SHUTTER | cell:STONEB0 | near | 48 | 1261 | 31423 | -10.409, 0.609, -23.017 | 0.00136 | cell:SHUTTER |
| zfight | STONEB0~SHUTTER | cell:STONEB0 | near | 7 | 459 | 5429 | -16.497, 1.909, 20.664 | 0.00124 | cell:SHUTTER |
| zfight | STONEB1~SHUTTER | cell:STONEB1 | near | 30 | 524 | 20628 | 18.717, 1.259, -19.084 | 0.00212 | cell:SHUTTER |
| zfight | STONEB1~SHUTTER | cell:STONEB1 | near | 27 | 299 | 19999 | -22.441, 0.609, -20.497 | 0.00107 | cell:SHUTTER |
| zfight | STONEB1~SHUTTER | cell:STONEB1 | near | 43 | 1344 | 29093 | -39.985, 0.934, -19.747 | 0.00106 | cell:SHUTTER |
| zfight | STONEB2~SHUTTER | cell:STONEB2 | near | 24 | 1117 | 17318 | -17.169, 0.609, -26.935 | 0.00117 | cell:SHUTTER |
| zfight | STONEB2~SHUTTER | cell:STONEB2 | near | 42 | 909 | 28735 | 14.434, 0.609, 23.141 | 0.00113 | cell:SHUTTER |
| zfight | STONEB2~SHUTTER | cell:STONEB2 | near | 16 | 160 | 13298 | 4.855, 2.634, 35.228 | 0.00106 | cell:SHUTTER |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 30 | 524 | 20627 | 18.295, 0.455, -19.608 | 0.00024 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 34 | 930 | 25060 | 25.253, 0.455, -6.193 | 0.0002 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 4 | 761 | 2570 | 3.694, 1.105, 9.242 | 0.00019 | cell:STONEB0 |
| zfight | WALL0~WALL2 | cell:WALL0 | near | 16 | 160 | 13299 | 4.959, 2.99, 35.516 | 0.00406 | cell:WALL2 |
| zfight | WALL0~WALL2 | cell:WALL0 | mid | 16 | 160 | 13470 | 4.959, 2.99, 35.516 | 0.00406 | cell:WALL2 |
| zfight | WALL0~WALL2 | cell:WALL0 | near | 41 | 608 | 27628 | 1.17, 2.985, -0.271 | 0.00102 | cell:WALL2 |

### frostfjord

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | ground:SIDEWALK | near | 1 | 833 | 363 | 0.129, 0.897, 11.911 | 0.006 | width 40.8 mm |
| crack | gap-hidden | ground:SIDEWALK | far | 1 | 833 | 596 | 0.129, 0.897, 11.911 | 0.006 | width 40.8 mm |
| crack | gap-hidden | ground:SIDEWALK | near | 2 | 265 | 1245 | 31.723, 0.067, 6.952 | 0.006 | width 40.8 mm |
| crack | gap-seethrough | ground:STONE | near | 22 | 1702 | 11272 | -10.301, 0.067, -37.783 | 0.006 | width 40.8 mm |
| crack | gap-seethrough | ground:STONE | near | 22 | 1702 | 11289 | -10.414, 0.067, -38.533 | 0.006 | width 40.8 mm |
| crack | gap-seethrough | ground:STONE | mid | 22 | 1702 | 11331 | -10.301, 0.067, -37.783 | 0.006 | width 40.8 mm |
| crack | gap-subpixel | cell:ROOF0 | near | 6 | 89 | 3005 | 23.687, 1.236, 14.692 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:ROOF0 | mid | 6 | 89 | 3173 | 23.687, 1.236, 14.692 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:ROOF1 | mid | 7 | 543 | 3654 | 26.8, 1.73, -28.213 | 0.002 | width 13.6 mm |
| degenerate | zero-area | ground:ROAD | near | 21 | 573 | 10722 | -28.586, 0.298, 3.294 | 0 |  |
| degenerate | zero-area | ground:CURB | near | 21 | 573 | 10723 | -28.586, 0.338, 3.294 | 0 |  |
| degenerate | zero-area | ground:CURB | near | 21 | 573 | 10724 | -28.96, 0.257, 3.057 | 0 |  |
| floating | detached-part | cell:PLANK | far | 7 | 543 | 3837 | 26.593, 0.482, -28.967 | 0.1 | 12 tris, gap 680 mm |
| floating | detached-part | cell:PLANK | far | 7 | 543 | 3838 | 26.473, 0.337, -29.186 | 0.1 | 12 tris, gap 680 mm |
| floating | detached-part | cell:PLANK | far | 7 | 703 | 4875 | 9.735, 0.482, -41.418 | 0.1 | 12 tris, gap 680 mm |
| hole | hidden | cell:DARK | far | 34 | 681 | 20896 | 1.332, 1.826, -6.191 | 1.59374 |  |
| hole | hidden | cell:DARK | far | 34 | 681 | 20899 | 1.332, 2.476, -6.191 | 1.59374 |  |
| hole | hidden | cell:STONEB0 | near | 2 | 524 | 978 | -14.174, 0.85, -4.552 | 1.41747 |  |
| hole | seethrough | cell:STONEB0 | near | 17 | 317 | 8918 | 20.929, 0.525, 19.76 | 1.14874 |  |
| hole | seethrough | cell:STONEB0 | mid | 17 | 317 | 9030 | 20.929, 0.525, 19.76 | 1.14874 |  |
| hole | seethrough | ground:ROAD | near | 11 | 1019 | 6641 | -21.529, 0.48, -16.814 | 1.01314 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | far | 47 | 902 | 29395 | -11.5, 0.464, 33.73 | 0.56208 | meets back of cell:STONEB0 |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 45 | 1322 | 27607 | 2.056, 1.4, 7.136 | 0.44359 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:WALL0 | near | 24 | 573 | 12293 | 28.313, 0.725, -10.288 | 0.32726 | meets back of cell:TIMBER |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 2 | 265 | 1251 | 32.605, 2.142, 5.427 | 0.29012 | crosses cellq266s3 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 41 | 748 | 23562 | -25.892, 1.642, -20.338 | 0.09874 | crosses cellq589s2 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 41 | 748 | 23469 | -25.81, 1.693, -20.32 | 0.09853 | crosses cellq589s2 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 41 | 748 | 23557 | -26.321, 1.647, -20.005 | 0.49294 | crosses cellq589s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 41 | 748 | 23464 | -26.381, 1.7, -19.879 | 0.31333 | crosses cellq589s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 2 | 265 | 1509 | 32.565, 2.173, 5.407 | 0.06495 | crosses cellq379s3 ROOF1 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 22 | 577 | 11163 | 29.05, 1.393, -20.003 | 0.00997 | crosses cellq1636s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 22 | 577 | 11024 | 28.965, 1.438, -19.983 | 0.00967 | crosses cellq1636s2 ROOF2 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | mid | 34 | 681 | 20855 | 1.214, 7.568, -5.029 | 0.06565 | crosses cellq680s9 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 9 | 1 | 5908 | -20.166, 1.462, 1.922 | 0.06441 | crosses cellq0s2 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 34 | 681 | 20704 | 1.404, 7.176, -5.041 | 0.06159 | crosses cellq680s9 TIMBER |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 2 | 265 | 1256 | 31.988, 1.832, 5.691 | 0.04828 | crosses cellq266s3 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 2 | 265 | 1513 | 32.102, 1.984, 5.607 | 0.04827 | crosses cellq266s3 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 8 | 1337 | 5650 | 35.151, 2.939, 8.929 | 0.02339 | crosses cellq1338s3 WALL0 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | mid | 2 | 265 | 1511 | 33.066, 1.448, 5.96 | 0.03223 | crosses cellq379s2 WALL1 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | near | 2 | 265 | 1254 | 33.112, 1.298, 6.104 | 0.00864 | crosses cellq379s2 WALL1 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 41 | 748 | 23564 | -25.205, 1.489, -21.094 | 0.46186 | crosses cellq672s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | far | 7 | 543 | 3836 | 26.55, 1.806, -28.095 | 0.10795 | crosses cellq543s4 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | far | 45 | 821 | 26752 | 21.176, 1.622, -11.151 | 0.08284 | crosses cellq821s3 ROOF0 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | near | 41 | 748 | 23473 | -25.696, 1.693, -20.404 | 0.09764 | crosses cellq589s2 ROOF1 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | mid | 41 | 748 | 23566 | -25.683, 1.642, -20.493 | 0.09743 | crosses cellq589s2 ROOF1 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | mid | 41 | 748 | 23565 | -25.205, 1.489, -21.094 | 0.04915 | crosses cellq1167s2 ROOF1 |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 41 | 748 | 23475 | -25.481, 0.971, -21.687 | 0.05136 | crosses cellq672s1 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | mid | 41 | 748 | 23567 | -25.498, 1.022, -21.594 | 0.0246 | crosses cellq672s1 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | mid | 13 | 1228 | 8021 | 27.708, 1.693, -16.407 | 0.0143 | crosses cellq1229s2 TIMBER |
| poke | ROOF1>>WALL0 | cell:ROOF1 | near | 45 | 1158 | 27208 | 10.213, 2.408, -24.28 | 0.01998 | crosses cellq1158s4 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | near | 41 | 748 | 23474 | -25.481, 0.971, -21.687 | 0.01529 | crosses cellq672s1 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 45 | 1158 | 27378 | 10.153, 2.377, -24.292 | 0.01475 | crosses cellq1158s4 WALL0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | near | 26 | 1091 | 14407 | 0.163, 2.766, -4.662 | 0.11874 | crosses cellq1088s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 26 | 1091 | 14551 | 0.037, 2.647, -4.619 | 0.08003 | crosses cellq1088s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 26 | 1091 | 14552 | 0.037, 2.647, -4.619 | 0.0749 | crosses cellq1089s2 ROOF0 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | near | 45 | 1158 | 27204 | 9.705, 1.569, -24.791 | 0.01195 | crosses cellq1158s3 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | mid | 45 | 1158 | 27376 | 9.692, 1.518, -24.791 | 0.00849 | crosses cellq1158s3 ROOF1 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 26 | 1091 | 14550 | 0.037, 2.647, -4.619 | 0.04668 | crosses cellq1090s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 45 | 1158 | 27373 | 10.084, 0.958, -24.984 | 0.00921 | crosses cellq1158s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | near | 45 | 1158 | 27205 | 9.104, 1.409, -25.418 | 0.00835 | crosses cellq948s2 ROOF2 |
| poke | ROOF2>>TIMBER | cell:ROOF2 | mid | 26 | 1091 | 14556 | -0.47, 1.763, -4.693 | 0.04627 | crosses cellq1090s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 26 | 1091 | 14413 | -0.514, 1.641, -4.76 | 0.04626 | crosses cellq1090s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | mid | 26 | 1091 | 14554 | 0.047, 1.763, -3.885 | 0.04436 | crosses cellq1088s1 TIMBER |
| poke | ROOF2>>WALL0 | cell:ROOF2 | near | 26 | 1091 | 14410 | 0.09, 1.641, -3.816 | 0.01676 | crosses cellq1088s1 WALL0 |
| poke | ROOF2>>WALL0 | cell:ROOF2 | mid | 26 | 1091 | 14553 | 0.047, 1.763, -3.885 | 0.00857 | crosses cellq1088s1 WALL0 |
| poke | ROOF2>>WALL2 | cell:ROOF2 | near | 26 | 1091 | 14412 | -0.514, 1.641, -4.76 | 0.01548 | crosses cellq1090s1 WALL2 |
| poke | ROOF2>>WALL2 | cell:ROOF2 | mid | 26 | 1091 | 14555 | -0.47, 1.763, -4.693 | 0.00765 | crosses cellq1090s1 WALL2 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 41 | 748 | 23623 | -26.508, 0.957, -20.922 | 0.08636 | crosses cellq748s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 29 | 253 | 17304 | -18.67, 0.957, -15.564 | 0.07122 | crosses cellq253s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 34 | 681 | 20847 | 1.624, 7.078, -5.764 | 0.07015 | crosses cellq681s10 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 41 | 748 | 23551 | -26.127, 0.918, -21.26 | 0.46328 | crosses cellq748s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 16 | 954 | 8796 | -1.36, 1.607, -2.394 | 0.3566 | crosses cellq954s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 4 | 1559 | 2353 | -6.561, 0.957, -31.968 | 0.16598 | crosses cellq1559s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 28 | 468 | 16429 | -18.292, 1.263, -18.192 | 0.1617 | crosses cellq468s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 38 | 170 | 23254 | -23.063, 0.938, 7.23 | 0.15637 | crosses cellq170s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 17 | 317 | 9155 | 21.13, 0.957, 19.705 | 0.06032 | crosses cellq317s2 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 25 | 1345 | 13333 | 1.69, 2.251, 6.105 | 0.21063 | crosses cellq523s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 36 | 1303 | 21413 | 11.28, 1.276, 20.464 | 0.21011 | crosses cellq1305s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 4 | 514 | 1799 | -7.232, 1.125, 22.458 | 0.19468 | crosses cellq278s2 TIMBER |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 30 | 1226 | 18440 | 9.668, 1.223, 14.909 | 0.049 | crosses cellq1226s2 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | mid | 17 | 317 | 9117 | 21.57, 0.805, 19.679 | 0.04821 | crosses cellq317s2 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | far | 17 | 317 | 9157 | 21.878, 0.957, 19.663 | 0.04201 | crosses cellq317s2 WALL0 |
| poke | TIMBER>>WALL2 | stilt:TIMBER | mid | 26 | 1223 | 14970 | 17.274, 0.618, 33.487 | 0.01278 | crosses cellq1223s2 WALL2 |
| poke | TIMBER>>WALL2 | stilt:TIMBER | near | 26 | 1223 | 14815 | 17.253, 0.593, 33.413 | 0.00442 | crosses cellq1223s2 WALL2 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 8 | 1337 | 5646 | 35.624, 1.517, 9.257 | 0.13904 | crosses cellq1337s3 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 22 | 577 | 11161 | 29.748, 0.825, -19.575 | 0.09635 | crosses cellq577s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 2 | 524 | 1083 | -14.409, 1.15, -4.5 | 0.07308 | crosses cellq524s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | near | 41 | 748 | 23461 | -26.276, 0.925, -21.117 | 0.05062 | crosses cellq748s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 41 | 748 | 23554 | -26.302, 0.825, -21.095 | 0.05035 | crosses cellq748s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 2 | 265 | 1505 | 33.149, 1.083, 6.13 | 0.01206 | crosses cellq379s3 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 26 | 1091 | 14610 | -0.786, 1.475, -3.629 | 0.20582 | crosses cellq1091s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 38 | 170 | 23253 | -22.838, 0.825, 7.121 | 0.19384 | crosses cellq170s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 17 | 317 | 9114 | 21.439, 0.825, 19.683 | 0.1143 | crosses cellq317s2 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 27 | 1066 | 15724 | 12.622, 1.584, 1.227 | 0.0339 | crosses cellq1292s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 27 | 1066 | 15909 | 12.622, 1.584, 1.227 | 0.02914 | crosses cellq1292s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 42 | 572 | 24089 | -10.545, 0.898, 28.249 | 0.02552 | crosses cellq862s2 TIMBER |
| poke | WALL1>>ROOF0 | cell:WALL1 | mid | 41 | 748 | 23548 | -26.198, 0.825, -21.182 | 0.05131 | crosses cellq748s2 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 41 | 748 | 23455 | -26.224, 0.925, -21.16 | 0.05103 | crosses cellq748s2 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 41 | 748 | 23456 | -25.466, 0.875, -21.742 | 0.01572 | crosses cellq672s2 ROOF0 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 4 | 1559 | 2352 | -6.559, 0.825, -31.966 | 0.16362 | crosses cellq1559s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 6 | 803 | 2871 | -23.283, 1.15, -7.907 | 0.14238 | crosses cellq803s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 26 | 1164 | 14253 | 31.239, 0.825, 3.408 | 0.14232 | crosses cellq1164s2 ROOF1 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 26 | 1091 | 14612 | -0.648, 1.475, -4.23 | 0.06937 | crosses cellq1091s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 25 | 1345 | 13473 | 0.999, 1.8, 5.346 | 0.06263 | crosses cellq1345s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 17 | 317 | 9119 | 21.587, 0.825, 19.666 | 0.05117 | crosses cellq317s2 ROOF0 |
| poke | WALL2>>ROOF2 | cell:WALL2 | mid | 17 | 317 | 9118 | 21.32, 0.825, 20.137 | 0.15517 | crosses cellq317s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 28 | 468 | 16428 | -18.317, 1.15, -18.519 | 0.0576 | crosses cellq468s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | mid | 45 | 1158 | 27371 | 10.073, 0.825, -24.979 | 0.04328 | crosses cellq1158s2 ROOF2 |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 25 | 1345 | 13476 | 0.508, 2.266, 4.646 | 0.02069 | crosses cellq1347s2 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 26 | 1091 | 14540 | -0.656, 1.475, -3.918 | 0.01917 | crosses cellq1091s2 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | near | 25 | 1345 | 13335 | 0.508, 2.266, 4.646 | 0.00976 | crosses cellq1347s2 TIMBER |
| poke | WALL2>>WALL0 | cell:WALL2 | mid | 25 | 1345 | 13475 | 0.999, 1.8, 5.346 | 0.00938 | crosses cellq1345s2 WALL0 |
| zfight | ROOF0~SNOWCAP | cell:ROOF0 | near | 36 | 573 | 21082 | -4.947, 1.999, -10.539 | 0.0016 | cell:SNOWCAP |
| zfight | STONEB0~STEP | cell:STONEB0 | near | 28 | 183 | 16756 | -18.118, 0.667, -7.535 | 0.00008 | cell:STEP |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 25 | 242 | 12660 | 12.125, 0.137, -28.083 | 0.00018 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 16 | 954 | 8676 | -1.476, 1.133, -2.917 | 0.00004 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 28 | 468 | 16226 | -18.339, 0.85, -18.829 | 0.00027 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 38 | 170 | 23014 | -22.616, 0.525, 6.996 | 0.0002 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 45 | 1158 | 27196 | 10.055, 0.525, -24.989 | 0.00011 | cell:STONEB0 |
| zfight | TIMBER~ROOF0 | cell:TIMBER | near | 24 | 573 | 12272 | 29.024, 5.497, -10.505 | 0.00145 | cell:ROOF0 |
| zfight | TIMBER~ROOF0 | cell:TIMBER | near | 46 | 1626 | 28300 | 13.606, 1.598, -9.929 | 0.00121 | cell:ROOF0 |
| zfight | WALL2~DARK | cell:WALL2 | far | 38 | 170 | 23252 | -22.659, 0.825, 6.726 | 0.02679 | cell:DARK |
| zfight | WALL2~DARK | cell:WALL2 | far | 45 | 1158 | 27438 | 10.252, 0.825, -25.04 | 0.01997 | cell:DARK |

### cloudrest

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | cell:ROOF0 | near | 27 | 112 | 14610 | 4.152, 1.149, -23.406 | 0.00594 | width 40.4 mm |
| crack | gap-hidden | cell:ROOF0 | near | 39 | 574 | 23046 | 2.212, 1.268, 32.266 | 0.00594 | width 40.4 mm |
| crack | gap-hidden | cell:ROOF0 | near | 13 | 1581 | 6690 | 17.542, 2.605, -11.921 | 0.00591 | width 40.2 mm |
| crack | gap-seethrough | cell:ROOF0 | near | 19 | 1532 | 9643 | -27.324, 0.901, -3.565 | 0.0059 | width 40.1 mm |
| crack | gap-seethrough | cell:ROOF0 | near | 37 | 1498 | 21748 | -11.353, 2.049, -31.366 | 0.00581 | width 39.5 mm |
| crack | gap-seethrough | cell:ROOF0 | mid | 26 | 1302 | 14469 | -9.903, 2.317, -26.268 | 0.00566 | width 38.5 mm |
| crack | gap-subpixel | cell:ROOF0 | mid | 1 | 850 | 1006 | 1.134, 2.424, -21.126 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:ROOF0 | mid | 11 | 1207 | 6284 | -15.588, 1.101, -29.5 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL0 | far | 31 | 1706 | 17337 | -24.124, 0.975, -19.293 | 0.00199 | width 13.6 mm |
| degenerate | zero-area | ground:ROAD | near | 11 | 767 | 5611 | 2.717, 0.708, -18.941 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 11 | 767 | 5612 | 2.816, 0.722, -18.818 | 0 |  |
| degenerate | zero-area | ground:ROAD | mid | 11 | 767 | 5656 | 2.717, 0.708, -18.941 | 0 |  |
| floating | detached-part | cell:ROOF0 | far | 13 | 518 | 7319 | -34.928, 1.42, -22.633 | 0.06033 | 200 tris, gap 410 mm |
| floating | detached-part | cell:ROOF0 | far | 47 | 1315 | 26989 | -8.946, 2.469, -20.382 | 0.05687 | 200 tris, gap 387 mm |
| floating | detached-part | cell:ROOF0 | far | 22 | 1339 | 12828 | -31.717, 6.605, 14.042 | 0.04138 | 150 tris, gap 281 mm |
| hole | hidden | cell:ROOF1 | far | 45 | 440 | 25986 | 1.107, 2.076, -9.142 | 1.6292 |  |
| hole | hidden | cell:ROOF0 | far | 46 | 1080 | 26302 | 15.378, 3.139, 15.02 | 1.46818 |  |
| hole | hidden | cell:ROOF1 | far | 36 | 1534 | 20895 | -20.735, 3.051, 6.913 | 1.37755 |  |
| hole | seethrough | cell:STONEB0 | mid | 22 | 891 | 12118 | 22.959, 0.85, 16.198 | 1.15932 |  |
| hole | seethrough | cell:STONEB0 | mid | 43 | 616 | 25306 | 0.567, 0.85, -22.479 | 1.00954 |  |
| hole | seethrough | ground:PLANK | near | 15 | 1715 | 7857 | 5.252, 1.47, -3.594 | 1.00855 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 34 | 674 | 19342 | -3.78, 1.128, -7.437 | 0.48046 | meets back of cell:TIMBER |
| inverted | outer-face-into-solid | cell:STONEB0 | mid | 35 | 117 | 20083 | 2.813, 0.219, -38.755 | 0.31723 | meets back of cell:STONEB1 |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 2 | 1139 | 1309 | -31.14, 0.252, 5.07 | 0.27107 | meets back of cell:STONEB0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 21 | 671 | 11698 | 21.628, 2.376, 18.809 | 0.09167 | crosses cellq287s4 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 22 | 1339 | 12791 | -31.749, 6.92, 13.968 | 0.04883 | crosses cellq1337s11 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 22 | 891 | 12108 | 23.874, 6.067, 16.424 | 0.03478 | crosses cellq395s8 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 11 | 1207 | 6287 | -15.609, 1.239, -29.104 | 0.05992 | crosses cellq243s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 32 | 1106 | 18149 | 21.723, 1.239, 0.883 | 0.05427 | crosses cellq939s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 38 | 234 | 22437 | -26.654, 1.217, 7.23 | 0.05421 | crosses cellq235s2 ROOF1 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 14 | 1683 | 7591 | 44.757, 1.542, 0.157 | 0.03684 | crosses cellq1682s3 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 39 | 574 | 23066 | 2.621, 1.594, 32.023 | 0.01064 | crosses cellq777s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 39 | 574 | 23167 | 2.566, 1.515, 32.198 | 0.00991 | crosses cellq777s2 ROOF2 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | mid | 26 | 1541 | 13425 | -16.589, 1.305, -9.393 | 0.01493 | crosses cellq1541s2 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 26 | 1541 | 13269 | -16.585, 1.308, -9.394 | 0.01066 | crosses cellq1541s2 TIMBER |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 45 | 440 | 25942 | 0.607, 2.194, -8.735 | 0.06204 | crosses cellq593s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 2 | 615 | 2113 | 24.104, 1.543, 26.207 | 0.05687 | crosses cellq995s3 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 0 | 1357 | 612 | 6.157, 1.215, 23.411 | 0.05294 | crosses cellq1358s2 ROOF0 |
| poke | ROOF1>>ROOF2 | cell:ROOF1 | mid | 8 | 680 | 5132 | -0.536, 2.182, 14.821 | 0.00951 | crosses cellq1141s2 ROOF2 |
| poke | ROOF1>>ROOF2 | cell:ROOF1 | near | 8 | 680 | 4948 | -0.484, 2.188, 14.784 | 0.00638 | crosses cellq1141s2 ROOF2 |
| poke | ROOF1>>TIMBER | cell:ROOF1 | mid | 26 | 1541 | 13424 | -15.67, 1.305, -9.571 | 0.01493 | crosses cellq1541s2 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 26 | 1541 | 13268 | -15.667, 1.308, -9.572 | 0.01067 | crosses cellq1541s2 TIMBER |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | near | 46 | 1344 | 26444 | -14.965, 2.748, 16.021 | 0.00674 | crosses cellq265s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | near | 22 | 1339 | 12544 | -31.532, 2.48, 11.802 | 0.00443 | crosses cellq35s4 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 0 | 763 | 275 | 12.576, 1.608, 15.643 | 0.16001 | crosses cellq763s3 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 39 | 1634 | 22939 | -5.184, 0.957, -28.072 | 0.15346 | crosses cellq1634s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 38 | 226 | 22212 | -13.781, 0.957, 30.973 | 0.15205 | crosses cellq226s2 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 45 | 440 | 25987 | 0.996, 1.932, -10.078 | 0.23495 | crosses cellq440s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 8 | 680 | 5196 | -1.49, 1.932, 15.114 | 0.16943 | crosses cellq680s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 21 | 248 | 11919 | -16.671, 1.932, -0.061 | 0.1585 | crosses cellq248s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 41 | 1421 | 24090 | 7.182, 2.383, -1.281 | 0.22592 | crosses cellq1421s3 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 28 | 1637 | 15528 | -22.295, 4.658, -14.64 | 0.21732 | crosses cellq1637s8 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 4 | 760 | 3136 | -3.506, 1.932, 19.296 | 0.0528 | crosses cellq760s2 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 32 | 267 | 17832 | 7.396, 1.809, -7.911 | 0.23227 | crosses cellq1057s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 30 | 614 | 16718 | -1.472, 2.094, 3.219 | 0.18564 | crosses cellq768s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 18 | 1462 | 9082 | -10.282, 1.438, 13.253 | 0.17864 | crosses cellq1053s2 TIMBER |
| poke | TIMBER>>WALL0 | cell:TIMBER | mid | 41 | 1421 | 24020 | 7.354, 2.47, -0.859 | 0.0487 | crosses cellq1421s3 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | far | 41 | 1421 | 24092 | 7.382, 2.582, -0.691 | 0.02333 | crosses cellq1421s3 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 41 | 1421 | 23901 | 7.355, 2.425, -0.859 | 0.00759 | crosses cellq1421s3 WALL0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 38 | 234 | 22435 | -27.494, 0.825, 6.502 | 0.34058 | crosses cellq234s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 10 | 113 | 5591 | -31.887, 0.5, 5.376 | 0.27178 | crosses cellq113s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 31 | 835 | 17623 | 20.468, 0.825, -16.863 | 0.22662 | crosses cellq835s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 26 | 1302 | 14515 | -10.697, 1.15, -26.373 | 0.0643 | crosses cellq1302s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 6 | 1258 | 3760 | 21.647, 0.825, 22.941 | 0.02459 | crosses cellq1258s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 6 | 1258 | 3722 | 21.801, 0.825, 22.999 | 0.01825 | crosses cellq1258s2 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 4 | 760 | 3137 | -3.6, 1.8, 19.713 | 0.17264 | crosses cellq760s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 4 | 760 | 3080 | -3.441, 1.8, 19.602 | 0.1291 | crosses cellq760s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 46 | 1344 | 26595 | -13.966, 1.8, 16.992 | 0.10824 | crosses cellq1344s2 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 20 | 1272 | 10455 | -33.37, 4.849, 14.784 | 0.22564 | crosses cellq538s8 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 20 | 1272 | 10246 | -33.37, 4.849, 14.784 | 0.21368 | crosses cellq538s8 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 40 | 1364 | 23594 | 8.573, 1.879, 33.509 | 0.15866 | crosses cellq1363s3 TIMBER |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 1 | 850 | 1008 | 0.105, 1.8, -21.292 | 0.15823 | crosses cellq850s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 21 | 248 | 11918 | -16.671, 1.8, -0.058 | 0.15502 | crosses cellq248s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 39 | 1634 | 22936 | -5.717, 0.825, -28.283 | 0.04697 | crosses cellq1634s2 ROOF1 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 4 | 760 | 3134 | -3.504, 1.8, 19.295 | 0.15981 | crosses cellq760s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 4 | 760 | 3076 | -3.408, 1.8, 19.445 | 0.07123 | crosses cellq760s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | near | 4 | 760 | 2910 | -3.382, 1.75, 19.492 | 0.00853 | crosses cellq760s2 ROOF0 |
| poke | WALL2>>ROOF2 | cell:WALL2 | mid | 46 | 1344 | 26593 | -14.095, 1.8, 16.878 | 0.0279 | crosses cellq1344s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | near | 4 | 760 | 2911 | -3.408, 1.85, 19.446 | 0.01038 | crosses cellq760s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | near | 46 | 1344 | 26441 | -14.095, 1.85, 16.88 | 0.00634 | crosses cellq1344s2 ROOF2 |
| zfight | ROAD~SKIRT | ground:ROAD | near | 7 | 332 | 4658 | 26.705, 0.448, -4.812 | 0.02572 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | mid | 7 | 332 | 4748 | 26.705, 0.448, -4.812 | 0.02572 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | far | 7 | 332 | 4798 | 26.705, 0.448, -4.812 | 0.02572 | cell:SKIRT |
| zfight | SHUTTER~RAIL | cell:SHUTTER | near | 46 | 1080 | 26122 | 15.651, 2.278, 14.034 | 0.00072 | cell:RAIL |
| zfight | SHUTTER~RAIL | cell:SHUTTER | near | 0 | 763 | 145 | 12.393, 1.297, 16.364 | 0.00066 | cell:RAIL |
| zfight | SHUTTER~RAIL | cell:SHUTTER | near | 43 | 616 | 25294 | 0.104, 1.628, -21.994 | 0.00065 | cell:RAIL |
| zfight | STONEB0~WALL0 | cell:STONEB0 | near | 32 | 1106 | 18074 | 21.502, 0.525, -0.143 | 0.00871 | cell:WALL0 |
| zfight | STONEB0~WALL0 | cell:STONEB0 | mid | 32 | 1106 | 18147 | 21.502, 0.525, -0.143 | 0.00871 | cell:WALL0 |
| zfight | STONEB0~WALL0 | cell:STONEB0 | near | 47 | 1315 | 26763 | -10.042, 0.525, -20.495 | 0.00866 | cell:WALL0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 35 | 117 | 19888 | 2.782, 0.223, -38.73 | 0.00017 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 26 | 1248 | 13608 | 10.967, 1.052, -4.086 | 0.00016 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 26 | 1302 | 14320 | -10.51, 0.479, -26.538 | 0.00003 | cell:STONEB0 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | near | 0 | 763 | 144 | 11.477, 0.525, 15.899 | 0.00795 | cell:WALL1 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | mid | 0 | 763 | 272 | 11.477, 0.525, 15.899 | 0.00795 | cell:WALL1 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | near | 26 | 1248 | 13607 | 11.09, 1.175, -4.802 | 0.00703 | cell:WALL1 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | near | 41 | 1421 | 23897 | 7.473, 1.5, -0.417 | 0.00786 | cell:WALL2 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | mid | 41 | 1421 | 24016 | 7.473, 1.5, -0.417 | 0.00786 | cell:WALL2 |
| zfight | TIMBER~RAIL | cell:TIMBER | near | 22 | 891 | 12105 | 22.806, 3.561, 17.117 | 0.00022 | cell:RAIL |
| zfight | TIMBER~RAIL | cell:TIMBER | near | 46 | 1080 | 26123 | 15.666, 2.261, 13.89 | 0.00021 | cell:RAIL |
| zfight | TIMBER~RAIL | cell:TIMBER | near | 0 | 763 | 146 | 12.303, 1.286, 16.468 | 0.0002 | cell:RAIL |
| zfight | TIMBER~TRIM | cell:TIMBER | far | 33 | 601 | 18587 | -28.5, 0.867, -23.88 | 0.03549 | cell:TRIM |
| zfight | TIMBER~TRIM | cell:TIMBER | far | 33 | 601 | 18588 | -28.5, 1.517, -23.88 | 0.03549 | cell:TRIM |
| zfight | WALL0~ROOF0 | cell:WALL0 | mid | 37 | 493 | 21575 | -14.328, 0.928, 26.583 | 0.00154 | cell:ROOF0 |
| zfight | WALL0~ROOF0 | cell:WALL0 | mid | 47 | 617 | 27209 | -13.069, 0.895, -23.788 | 0.00145 | cell:ROOF0 |
| zfight | WALL0~ROOF0 | cell:WALL0 | mid | 8 | 680 | 5130 | -1.645, 3.233, 14.972 | 0.00136 | cell:ROOF0 |

### wildwood

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | cell:PLANK | near | 14 | 953 | 6411 | -11.652, 1.164, -11.026 | 0.00598 | width 40.6 mm |
| crack | gap-hidden | cell:PLANK | near | 34 | 168 | 16955 | 4.106, 0.52, -22.352 | 0.00597 | width 40.6 mm |
| crack | gap-hidden | cell:PLANK | near | 14 | 953 | 6406 | -11.626, 1.164, -10.66 | 0.00591 | width 40.2 mm |
| crack | gap-seethrough | cell:PLANK | near | 14 | 953 | 6400 | -11.626, 1.164, -10.66 | 0.0059 | width 40.2 mm |
| crack | gap-seethrough | cell:PLANK | near | 25 | 460 | 11676 | -7.634, 0.641, -36.351 | 0.00586 | width 39.9 mm |
| crack | gap-seethrough | cell:PLANK | near | 40 | 199 | 20608 | 19.36, 0.54, -31.934 | 0.00582 | width 39.6 mm |
| crack | gap-subpixel | ground:STONE | near | 13 | 692 | 5794 | -33.465, 0.921, -7.96 | 0.00197 | width 13.4 mm |
| crack | gap-subpixel | ground:STONE | mid | 13 | 692 | 5883 | -33.465, 0.921, -7.96 | 0.00197 | width 13.4 mm |
| crack | gap-subpixel | ground:STONE | far | 13 | 692 | 5972 | -33.465, 0.921, -7.96 | 0.00197 | width 13.4 mm |
| degenerate | zero-area | ground:ROAD | near | 1 | 1046 | 1075 | 8.934, 0.384, -20.99 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 1 | 1046 | 1076 | 8.781, 0.4, -21.018 | 0 |  |
| degenerate | zero-area | ground:ROAD | mid | 1 | 1046 | 1153 | 8.934, 0.384, -20.99 | 0 |  |
| floating | detached-part | cell:DARK | near | 22 | 1289 | 10903 | -10.766, 1.102, -34.819 | 0.17671 | 30 tris, gap 1202 mm |
| floating | detached-part | cell:DARK | mid | 22 | 1289 | 10942 | -10.766, 1.102, -34.819 | 0.17671 | 30 tris, gap 1202 mm |
| floating | detached-part | cell:DARK | far | 22 | 1289 | 10975 | -10.766, 1.102, -34.819 | 0.17541 | 36 tris, gap 1193 mm |
| hole | hidden | ground:ROAD | near | 19 | 1366 | 8794 | 9.844, 0.67, 22.419 | 1.18313 |  |
| hole | hidden | ground:SIDEWALK | near | 19 | 1366 | 8796 | 9.844, 0.72, 22.419 | 1.18313 |  |
| hole | hidden | ground:ROAD | mid | 19 | 1366 | 8877 | 9.844, 0.67, 22.419 | 1.18313 |  |
| hole | seethrough | ground:ROAD | near | 28 | 1261 | 13437 | -32.756, 0.02, 26.331 | 0.95746 |  |
| hole | seethrough | ground:ROAD | mid | 28 | 1261 | 13567 | -32.756, 0.02, 26.331 | 0.95746 |  |
| hole | seethrough | ground:ROAD | far | 28 | 1261 | 13688 | -32.756, 0.02, 26.331 | 0.95746 |  |
| inverted | outer-face-into-solid | cell:STONE | far | 25 | 460 | 12009 | -8.579, 0.545, -35.362 | 0.09503 | meets back of cell:STONE1 |
| inverted | outer-face-into-solid | cell:STONE | near | 25 | 460 | 11686 | -8.927, 0.455, -35.294 | 0.08389 | meets back of cell:STONE1 |
| inverted | outer-face-into-solid | cell:STONE | mid | 25 | 460 | 11843 | -8.927, 0.455, -35.294 | 0.08389 | meets back of cell:STONE1 |
| poke | STONE1>>STONE | cell:STONE1 | near | 33 | 1282 | 16233 | -13.446, 1.037, -5.104 | 0.01297 | crosses cellq1281s2 STONE |
| poke | STONE1>>STONE | cell:STONE1 | mid | 33 | 1282 | 16291 | -13.446, 1.037, -5.104 | 0.01297 | crosses cellq1281s2 STONE |
| poke | STONE1>>STONE1 | cell:STONE1 | far | 33 | 1282 | 16347 | -12.841, 1.037, -5.282 | 0.05709 | crosses cellq1281s2 STONE1 |
| poke | STONE1>>STONE1 | cell:STONE1 | far | 16 | 1238 | 7547 | -22.047, 0.386, -20.403 | 0.05203 | crosses cellq1238s3 STONE1 |
| poke | STONE1>>STONE1 | cell:STONE1 | near | 38 | 70 | 18889 | 41.248, 0.105, 15.916 | 0.02624 | crosses cellq69s3 STONE1 |
| poke | STONE2>>STONE2 | cell:STONE2 | near | 38 | 70 | 18890 | 41.448, 0.035, 15.91 | 0.00743 | crosses cellq69s3 STONE2 |
| poke | STONE>>STONE1 | cell:STONE | far | 16 | 1238 | 7545 | -21.684, 0.411, -20.503 | 0.05295 | crosses cellq1238s3 STONE1 |
| poke | STONE>>STONE1 | cell:STONE | far | 16 | 1238 | 7546 | -21.238, 0.416, -20.277 | 0.04816 | crosses cellq1122s2 STONE1 |
| poke | STONE>>STONE1 | cell:STONE | near | 16 | 1238 | 7441 | -21.882, 0.388, -20.439 | 0.0219 | crosses cellq1238s3 STONE1 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 23 | 916 | 11069 | 30.377, 0.45, 13.789 | 0.32467 | crosses cellq1636s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | mid | 23 | 916 | 11164 | 30.377, 0.45, 13.789 | 0.32467 | crosses cellq1636s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | far | 23 | 916 | 11254 | 30.377, 0.45, 13.789 | 0.32467 | crosses cellq1636s2 TIMBER |

## Transparency audit (static scan, 36 transparent materials)

Flags: `depth-write` = transparent but writes depth (hides what is behind it, order-dependent); `order` = no renderOrder anywhere in its file (drawn by distance only).

| where | material | depthWrite | side | blending | renderOrder | flags |
|---|---|---|---|---|---|---|
| src/render/aurora.ts:44 | m (ShaderMaterial) | false | DoubleSide | AdditiveBlending | file sets some |  |
| src/render/bubbles.ts:91 | tex (SpriteMaterial) | false | Front | Normal | file sets some |  |
| src/render/bubbles.ts:129 | map (SpriteMaterial) | false | Front | AdditiveBlending | file sets some |  |
| src/render/cloudsea.ts:254 | cloudMat (ShaderMaterial) | false | DoubleSide | Normal | file sets some |  |
| src/render/cloudsea.ts:300 | fallMat (ShaderMaterial) | false | DoubleSide | Normal | file sets some |  |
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
| src/render/town.ts:98 | ? (MeshBasicMaterial) | false | DoubleSide | Normal | file sets some |  |
| src/render/tubes.ts:57 | glass (ShaderMaterial) | false | DoubleSide | Normal | file sets some |  |
| src/render/underwater.ts:83 | glowMat (ShaderMaterial) | false | DoubleSide | AdditiveBlending | file sets some |  |
| src/render/weather.ts:35 | rainU (ShaderMaterial) | false | Front | Normal | file sets some |  |
| src/render/weather.ts:53 | flakes (ShaderMaterial) | false | Front | Normal | set |  |
| src/render/weather.ts:76 | bankU (ShaderMaterial) | false | Front | Normal | file sets some |  |
| src/render/wildlife.ts:81 | fishMat (ShaderMaterial) | false | DoubleSide | Normal | file sets some |  |

## r14o4 pass (200 windows per world, /tmp/mc4o/; before = /tmp/mc3, 300 windows; per 1000 windows, all tiers)

Fixes: pier underlay rim step closed with a thin wall (item 2); beam bases sunk 4 mm so a beam never lifts off a curved surface (wall and roof timber hairlines, item 1, partial); the normal-flipped check ignores float32-noise slivers (area under 5e-6): the 6904 finding is a 0.4 mm sliver at a bent bank, the shot (focus at 0.3) shows no wedge, so item 3 was a checker false positive. Item 1 wall-to-roof seam: the wall top ends a constant 0.03 world units under the roof sheet (the eave skirt hangs over it); no hairline was reproduced in a close focus shot (shot 1576 at 0.35 shows the post and the inside of a wall seen from behind), so no wall change was made.

| class | bay | reddust | kelp | lantern | hearthmoor | oasis | frostfjord | cloudrest | wildwood |
|---|---|---|---|---|---|---|---|---|---|
| hole/seethrough | 21793 -> 24415 | 10300 -> 11620 | 7837 -> 7620 | 11260 -> 20230 | 17343 -> 18295 | 9427 -> 9315 | 4920 -> 5005 | 10587 -> 15805 | 2267 -> 2485 |
| crack/gap-seethrough | 3427 -> 2790 | 317 -> 365 | 90 -> 95 | 1327 -> 1295 | 4043 -> 3955 | 1970 -> 1010 | 883 -> 815 | 850 -> 580 | 1023 -> 1030 |
| inverted | 3143 -> 2865 | 163 -> 160 | 3003 -> 2940 | 2300 -> 1985 | 9410 -> 8890 | 213 -> 1030 | 2740 -> 2560 | 3217 -> 3380 | 480 -> 390 |
| normal-flipped-vs-winding | 20 -> 0 | 30 -> 0 | 10 -> 0 | 0 | 20 -> 0 | 0 | 0 | 0 | 0 |

The counts move with the windows (200 vs 300) and with the r14 merges since the first run (lantern, cloudrest, oasis hole/seethrough rose, oasis detail classes rose from 6707 to 30420), so they are not a clean before/after of these three fixes.
