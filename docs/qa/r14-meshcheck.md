# R14 mesh-integrity check

Generated 2026-12-17 by scripts/meshcheck.mjs (checker src/qa/meshcheck.ts, towns src/qa/session.ts). Findings: /tmp/mc3/<world>.jsonl; focus shots: `node e2e/r14-focus.mjs <jsonl> <line,...>` (e2e/r14-focus.mjs).

A sample is one window: a centre quad column and every quad touching it, built at tiers near (0), mid (1) and far (2) from a Generate town, a random edit session (house, shop, road, pier, river, raise, lower, demolish, tubes in Kelp) or a session topped up by Generate. Counts are per 1000 windows (all three tiers together unless stated); structural = walls, roofs, stone bodies, ground layers; detail = relief parts (beams, shutters, rails, stone relief) whose open edges are by design.

**How to read (r14 s3):** open edges are classed by camera: `hole/seethrough` = a view ray from one of 16 camera directions above the horizon passes through the gap and its first hit behind is the back of a surface (inside of a part), with nothing in front; `hole/hidden` = closed beyond, buried or never seen (not a defect). `crack/gap-seethrough` = two surfaces end 2 mm or more apart (measured) and a camera sees through; `gap-subpixel` (under 2 mm) and `gap-hidden` are not defects. `inverted` now needs the face's +normal side inside a solid and its -normal side outside (5-ray votes). Focus shots in /mnt/project-files/r14/meshcheck/ (bay lines of /tmp/mc3/bay.jsonl).

**Confirmed real (shot shows it):** (1) roof seam slivers: ROOF0 (also thatch) see-through slivers show grass or sky between shingle runs at near and mid tier (bay-hole-seethrough-456-c, -969-d, -480-b); (2) wall corner and wall-to-roof hairline seams, light line along the corner (bay-hole-seethrough-1576-b, -3936-a); (3) pier plank hairline showing sea (bay-hole-seethrough-1184-a); (4) dark wedge at a bent plinth stone corner, STONEB0 normal-flipped (bay-degenerate-normal-flipped-vs-winding-6904-a). **Not confirmed (shot does not show it):** hole/seethrough at far tier (bay 3024), crack/gap-seethrough on 2 mm gaps (bay 7667), inverted (bay 143 shows only a small green sliver at a plinth corner), floating detached-part (bay 480 shows no detached frame; far-tier floating frames still unconfirmed). Counts per 1000 windows of the confirmed hole/seethrough class (structural, all tiers; bay, reddust, kelp, lantern, hearthmoor, oasis, frostfjord, cloudrest, wildwood): 21800, 10300, 7800, 11300, 17300, 9400, 4900, 10600, 2300 (was 100000 to 290000 before the camera test); crack/gap-seethrough 3400, 320, 90, 1300, 4000, 2000, 880, 850, 1000; inverted 3100, 160, 3000, 2300, 9400, 210, 2700, 3200, 480 (was 6000 to 60000). Per-tier counts are in the meta lines. Poke and zfight classes are unchanged from the first run and not re-validated.

| world | windows | windows/s (3 tiers) | est. min for 5000 (one process) |
|---|---|---|---|
| bay | 300 | 0.236 | 353 |
| reddust | 300 | 0.283 | 294 |
| kelp | 300 | 0.237 | 352 |
| lantern | 300 | 0.399 | 209 |
| hearthmoor | 300 | 0.405 | 206 |
| oasis | 300 | 1.115 | 75 |
| frostfjord | 300 | 0.693 | 120 |
| cloudrest | 300 | 0.934 | 89 |
| wildwood | 300 | 1.736 | 48 |

## Totals per 1000 windows by check and class (all tiers, before the per-window example cap, from the totals in each world's meta line)

| class | bay | reddust | kelp | lantern | hearthmoor | oasis | frostfjord | cloudrest | wildwood |
|---|---|---|---|---|---|---|---|---|---|
| crackgap-hidden | 10310 | 36283 | 21443 | 6220 | 10810 | 2663 | 18423 | 3600 | 2590 |
| crackgap-hidden-detail | 4503 | 16737 | 4327 | 4187 | 3860 | 887 | 3417 | 6657 | 713 |
| crackgap-seethrough | 3427 | 317 | 90 | 1327 | 4043 | 1970 | 883 | 850 | 1023 |
| crackgap-seethrough-detail | 1397 | 323 | 77 | 463 | 37 | 10 | 630 | 753 | 533 |
| crackgap-subpixel | 12750 | 65530 | 23770 | 8713 | 31817 | 2197 | 34217 | 5190 | 537 |
| crackgap-subpixel-detail | 2223 | 11470 | 807 | 5973 | 2567 | 150 | 3207 | 6147 | 77 |
| degeneratenormal-flipped-vs-winding | 20 | 30 | 10 | 0 | 20 | 0 | 0 | 0 | 0 |
| degeneratezero-area | 390 | 1790 | 350 | 300 | 270 | 310 | 330 | 123 | 290 |
| floatingdetached-part | 1840 | 1883 | 1723 | 1333 | 333 | 287 | 217 | 423 | 1400 |
| holehidden | 269523 | 192013 | 86607 | 291550 | 180720 | 84087 | 148677 | 270090 | 109997 |
| holehidden-detail | 166347 | 202390 | 183807 | 160857 | 76673 | 25947 | 45333 | 75473 | 67010 |
| holeseethrough | 21793 | 10300 | 7837 | 11260 | 17343 | 9427 | 4920 | 10587 | 2267 |
| holeseethrough-detail | 30590 | 11517 | 11180 | 8403 | 6143 | 6707 | 9110 | 7460 | 20673 |
| invertedouter-face-into-solid | 3143 | 163 | 3003 | 2300 | 9410 | 213 | 2740 | 3217 | 480 |
| pokeCHIMNEY>>CHIMNEY | 197 | 0 | 0 | 927 | 190 | 0 | 213 | 260 | 0 |
| pokeCHIMNEY>>ROOF0 | 0 | 0 | 0 | 133 | 0 | 0 | 0 | 0 | 0 |
| pokeCHIMNEY>>ROOF1 | 0 | 0 | 0 | 107 | 37 | 0 | 0 | 20 | 0 |
| pokeCHIMNEY>>TIMBER | 0 | 0 | 0 | 0 | 0 | 0 | 147 | 0 | 0 |
| pokeCHIMNEY>>WALL0 | 13 | 0 | 0 | 107 | 27 | 0 | 0 | 0 | 0 |
| pokeCHIMNEY>>WALL2 | 0 | 0 | 0 | 13 | 0 | 0 | 0 | 0 | 0 |
| pokeMORTAR>>ROOF0 | 0 | 0 | 0 | 0 | 193 | 0 | 0 | 0 | 0 |
| pokeMORTAR>>ROOF1 | 0 | 0 | 0 | 0 | 87 | 0 | 0 | 0 | 0 |
| pokeMORTAR>>ROOF2 | 0 | 0 | 0 | 0 | 47 | 0 | 0 | 0 | 0 |
| pokeMORTAR>>TIMBER | 0 | 0 | 0 | 0 | 13 | 0 | 0 | 0 | 0 |
| pokeROOF0>>CHIMNEY | 0 | 0 | 0 | 233 | 0 | 0 | 0 | 0 | 0 |
| pokeROOF0>>MORTAR | 0 | 0 | 0 | 0 | 7 | 0 | 0 | 0 | 0 |
| pokeROOF0>>ROOF0 | 307 | 0 | 0 | 57 | 1407 | 0 | 107 | 137 | 0 |
| pokeROOF0>>ROOF1 | 27 | 0 | 0 | 27 | 360 | 0 | 47 | 57 | 0 |
| pokeROOF0>>ROOF2 | 33 | 0 | 0 | 23 | 153 | 0 | 13 | 3 | 0 |
| pokeROOF0>>ROOF3 | 0 | 0 | 0 | 0 | 7 | 0 | 0 | 0 | 0 |
| pokeROOF0>>STONEB0 | 0 | 0 | 0 | 0 | 7 | 0 | 0 | 0 | 0 |
| pokeROOF0>>TIMBER | 23 | 0 | 0 | 993 | 820 | 0 | 303 | 7 | 0 |
| pokeROOF0>>TRIM | 0 | 0 | 0 | 13 | 0 | 0 | 0 | 0 | 0 |
| pokeROOF0>>WALL0 | 30 | 0 | 0 | 77 | 993 | 0 | 33 | 0 | 0 |
| pokeROOF0>>WALL1 | 0 | 0 | 0 | 7 | 147 | 0 | 13 | 0 | 0 |
| pokeROOF0>>WALL2 | 0 | 0 | 0 | 7 | 80 | 0 | 0 | 0 | 0 |
| pokeROOF1>>CHIMNEY | 0 | 0 | 0 | 53 | 20 | 0 | 20 | 37 | 0 |
| pokeROOF1>>MORTAR | 0 | 0 | 0 | 0 | 27 | 0 | 0 | 0 | 0 |
| pokeROOF1>>ROOF0 | 13 | 0 | 0 | 0 | 233 | 0 | 47 | 67 | 0 |
| pokeROOF1>>ROOF1 | 3 | 0 | 0 | 0 | 127 | 0 | 13 | 0 | 0 |
| pokeROOF1>>ROOF2 | 7 | 0 | 0 | 0 | 13 | 0 | 0 | 0 | 0 |
| pokeROOF1>>STONEB0 | 0 | 0 | 0 | 0 | 27 | 0 | 0 | 0 | 0 |
| pokeROOF1>>TIMBER | 0 | 0 | 0 | 87 | 80 | 0 | 73 | 7 | 0 |
| pokeROOF1>>WALL0 | 0 | 0 | 0 | 20 | 107 | 0 | 27 | 0 | 0 |
| pokeROOF2>>CHIMNEY | 0 | 0 | 0 | 7 | 0 | 0 | 7 | 0 | 0 |
| pokeROOF2>>MORTAR | 0 | 0 | 0 | 0 | 7 | 0 | 0 | 0 | 0 |
| pokeROOF2>>ROOF0 | 13 | 0 | 0 | 0 | 147 | 0 | 13 | 0 | 0 |
| pokeROOF2>>ROOF1 | 7 | 0 | 0 | 0 | 20 | 0 | 10 | 0 | 0 |
| pokeROOF2>>ROOF2 | 7 | 0 | 0 | 10 | 7 | 0 | 13 | 0 | 0 |
| pokeROOF2>>STONEB0 | 0 | 0 | 0 | 0 | 7 | 0 | 0 | 0 | 0 |
| pokeROOF2>>TIMBER | 0 | 0 | 0 | 20 | 60 | 0 | 30 | 0 | 0 |
| pokeROOF2>>WALL0 | 0 | 0 | 0 | 0 | 87 | 0 | 7 | 0 | 0 |
| pokeROOF2>>WALL1 | 0 | 0 | 0 | 0 | 0 | 0 | 7 | 0 | 0 |
| pokeROOF2>>WALL2 | 0 | 0 | 0 | 0 | 7 | 0 | 7 | 0 | 0 |
| pokeROOF3>>TIMBER | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 |
| pokeROOF3>>WALL0 | 0 | 0 | 0 | 0 | 0 | 0 | 7 | 0 | 0 |
| pokeSTONE1>>STONE | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 17 |
| pokeSTONE1>>STONE1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 40 |
| pokeSTONE2>>STONE1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 7 |
| pokeSTONE2>>STONE2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 7 |
| pokeSTONE>>STONE | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 7 |
| pokeSTONE>>STONE1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 20 |
| pokeSTONEB0>>ROOF0 | 0 | 0 | 0 | 0 | 247 | 0 | 0 | 0 | 0 |
| pokeSTONEB0>>ROOF1 | 0 | 0 | 0 | 0 | 57 | 0 | 0 | 0 | 0 |
| pokeSTONEB0>>ROOF2 | 0 | 0 | 0 | 0 | 53 | 0 | 0 | 0 | 0 |
| pokeSTONEB0>>TIMBER | 0 | 0 | 0 | 0 | 73 | 0 | 0 | 0 | 0 |
| pokeSTONEB0>>WALL0 | 0 | 0 | 0 | 0 | 7 | 0 | 0 | 0 | 0 |
| pokeSTONEB1>>ROOF0 | 0 | 0 | 0 | 0 | 20 | 0 | 0 | 0 | 0 |
| pokeSTONEB1>>ROOF1 | 0 | 0 | 0 | 0 | 50 | 0 | 0 | 0 | 0 |
| pokeSTONEB1>>TIMBER | 0 | 0 | 0 | 0 | 7 | 0 | 0 | 0 | 0 |
| pokeSTONEB2>>ROOF0 | 0 | 0 | 0 | 0 | 23 | 0 | 0 | 0 | 0 |
| pokeSTONEB2>>ROOF1 | 0 | 0 | 0 | 0 | 13 | 0 | 0 | 0 | 0 |
| pokeSTONEB2>>ROOF2 | 0 | 0 | 0 | 0 | 57 | 0 | 0 | 0 | 0 |
| pokeTIMBER>>CHIMNEY | 0 | 0 | 0 | 0 | 0 | 0 | 77 | 0 | 0 |
| pokeTIMBER>>ROOF0 | 823 | 0 | 0 | 1257 | 1470 | 0 | 977 | 557 | 0 |
| pokeTIMBER>>ROOF1 | 130 | 0 | 0 | 237 | 273 | 0 | 243 | 240 | 0 |
| pokeTIMBER>>ROOF2 | 67 | 0 | 0 | 127 | 143 | 0 | 97 | 90 | 0 |
| pokeTIMBER>>TIMBER | 700 | 0 | 0 | 1567 | 613 | 0 | 1067 | 677 | 1357 |
| pokeTIMBER>>TRIM | 0 | 0 | 0 | 17 | 0 | 0 | 0 | 0 | 0 |
| pokeTIMBER>>WALL0 | 33 | 0 | 0 | 110 | 0 | 0 | 163 | 10 | 0 |
| pokeTIMBER>>WALL1 | 0 | 0 | 0 | 17 | 0 | 0 | 7 | 0 | 0 |
| pokeTIMBER>>WALL2 | 0 | 0 | 0 | 0 | 13 | 0 | 7 | 7 | 0 |
| pokeTRIM>>CHIMNEY | 0 | 0 | 0 | 233 | 0 | 0 | 0 | 0 | 0 |
| pokeTRIM>>ROOF0 | 0 | 0 | 0 | 13 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL0>>CHIMNEY | 7 | 0 | 0 | 10 | 7 | 0 | 0 | 0 | 0 |
| pokeWALL0>>ROOF0 | 507 | 0 | 0 | 293 | 1637 | 477 | 697 | 443 | 0 |
| pokeWALL0>>ROOF1 | 133 | 0 | 0 | 70 | 277 | 133 | 20 | 53 | 0 |
| pokeWALL0>>ROOF2 | 100 | 0 | 0 | 50 | 150 | 93 | 70 | 50 | 0 |
| pokeWALL0>>TIMBER | 20 | 0 | 0 | 570 | 7 | 0 | 50 | 27 | 0 |
| pokeWALL0>>WALL0 | 0 | 0 | 1670 | 0 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL0>>WALL1 | 0 | 0 | 240 | 0 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL0>>WALL2 | 0 | 0 | 180 | 0 | 7 | 0 | 0 | 3 | 0 |
| pokeWALL1>>ROOF0 | 37 | 0 | 0 | 0 | 180 | 7 | 13 | 0 | 0 |
| pokeWALL1>>ROOF1 | 247 | 0 | 0 | 243 | 103 | 133 | 153 | 107 | 0 |
| pokeWALL1>>TIMBER | 7 | 0 | 0 | 37 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL1>>WALL0 | 0 | 0 | 210 | 0 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL1>>WALL2 | 0 | 0 | 20 | 0 | 0 | 0 | 0 | 0 | 0 |
| pokeWALL2>>ROOF0 | 47 | 0 | 0 | 17 | 123 | 13 | 53 | 30 | 0 |
| pokeWALL2>>ROOF1 | 0 | 0 | 0 | 0 | 7 | 50 | 0 | 0 | 0 |
| pokeWALL2>>ROOF2 | 127 | 0 | 0 | 37 | 60 | 210 | 53 | 37 | 0 |
| pokeWALL2>>TIMBER | 0 | 0 | 0 | 27 | 27 | 0 | 20 | 7 | 0 |
| pokeWALL2>>WALL0 | 0 | 0 | 190 | 0 | 0 | 13 | 3 | 0 | 0 |
| pokeWALL2>>WALL2 | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightCHIMNEY~SNOWCAP | 0 | 0 | 0 | 0 | 0 | 0 | 7 | 0 | 0 |
| zfightDARK~GLASS | 0 | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightDOOR~IRON | 0 | 0 | 0 | 0 | 0 | 7 | 0 | 0 | 0 |
| zfightGLASS~DARK | 0 | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightPLANK~TRIM | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightRAIL~TRIM | 0 | 0 | 0 | 443 | 0 | 0 | 0 | 0 | 0 |
| zfightROAD~SKIRT | 23 | 13 | 13 | 0 | 0 | 0 | 0 | 10 | 0 |
| zfightROAD~STONEB0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightROAD~STONEB1 | 10 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightROOF0~ROOF1 | 0 | 0 | 67 | 0 | 7 | 0 | 0 | 0 | 0 |
| zfightROOF0~ROOF2 | 0 | 0 | 0 | 0 | 10 | 7 | 0 | 0 | 0 |
| zfightROOF0~ROOF3 | 0 | 0 | 7 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightROOF0~SNOWCAP | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 0 |
| zfightROOF1~ROOF2 | 0 | 0 | 20 | 0 | 0 | 10 | 0 | 0 | 0 |
| zfightROOF1~ROOF3 | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightROOF2~ROOF0 | 0 | 0 | 0 | 0 | 3 | 0 | 0 | 0 | 0 |
| zfightROOF2~ROOF3 | 0 | 0 | 13 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightSHUTTER~RAIL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 73 | 0 |
| zfightSIDEWALK~STONEB0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 0 |
| zfightSTONEB0~STEP | 23 | 0 | 0 | 0 | 23 | 0 | 10 | 0 | 0 |
| zfightSTONEB0~STONEB2 | 0 | 0 | 0 | 7 | 0 | 0 | 0 | 0 | 0 |
| zfightSTONEB0~TIMBER | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 3 | 0 |
| zfightSTONEB0~WALL0 | 460 | 0 | 0 | 0 | 0 | 0 | 0 | 207 | 0 |
| zfightSTONEB1~STEP | 13 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightSTONEB1~STONEB0 | 20 | 0 | 0 | 7 | 3 | 0 | 13 | 13 | 0 |
| zfightSTONEB1~WALL1 | 93 | 0 | 0 | 0 | 0 | 0 | 0 | 47 | 0 |
| zfightSTONEB2~STONEB0 | 67 | 0 | 0 | 3 | 7 | 43 | 10 | 0 | 0 |
| zfightSTONEB2~WALL2 | 87 | 0 | 0 | 0 | 0 | 0 | 0 | 20 | 0 |
| zfightSTONE~WALL0 | 0 | 17 | 0 | 0 | 3 | 13 | 0 | 0 | 0 |
| zfightSTONE~WALL1 | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightTIMBER~GLASS | 7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightTIMBER~RAIL | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 57 | 0 |
| zfightTIMBER~ROOF0 | 3 | 0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 |
| zfightTIMBER~SIDEWALK | 0 | 0 | 0 | 0 | 0 | 0 | 10 | 0 | 0 |
| zfightTIMBER~TRIM | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 7 | 0 |
| zfightWALL0~GLASS | 0 | 0 | 10 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL0~TRIM | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL0~WALL1 | 0 | 0 | 7 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL0~WALL2 | 0 | 0 | 0 | 0 | 0 | 33 | 0 | 0 | 0 |
| zfightWALL1~DARK | 0 | 0 | 0 | 90 | 0 | 0 | 20 | 0 | 0 |
| zfightWALL1~GLASS | 0 | 0 | 3 | 0 | 3 | 0 | 0 | 0 | 0 |
| zfightWALL1~WALL0 | 0 | 0 | 7 | 0 | 0 | 0 | 0 | 0 | 0 |
| zfightWALL2~DARK | 0 | 0 | 0 | 0 | 0 | 0 | 7 | 0 | 0 |
| zfightWALL2~GLASS | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 0 |

## Worst examples per world (10 per check class, structural first; line = line in the jsonl for e2e/r14-focus.mjs)

### bay

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | cell:WALL0 | mid | 26 | 56 | 19943 | 18.898, 0.647, 16.952 | 0.006 | width 40.8 mm |
| crack | gap-hidden | cell:WALL0 | mid | 57 | 213 | 41770 | 10.269, 2.597, 0.967 | 0.006 | width 40.8 mm |
| crack | gap-hidden | cell:WALL0 | mid | 63 | 204 | 47488 | 4.058, 2.597, -0.179 | 0.006 | width 40.8 mm |
| crack | gap-seethrough | cell:ROOF0 | near | 49 | 35 | 34146 | -7.328, 3.531, 8.926 | 0.0058 | width 39.4 mm |
| crack | gap-seethrough | cell:ROOF0 | mid | 49 | 35 | 34354 | -7.328, 3.531, 8.926 | 0.0058 | width 39.4 mm |
| crack | gap-seethrough | cell:ROOF0 | mid | 49 | 35 | 34355 | -7.307, 3.531, 8.964 | 0.0058 | width 39.4 mm |
| crack | gap-subpixel | cell:ROOF0 | near | 18 | 1608 | 14783 | -4.549, 2.058, -13.623 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL2 | near | 36 | 1266 | 26106 | 10.294, 0.275, 35.438 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL1 | mid | 39 | 750 | 29052 | -11.048, 1.745, 8.05 | 0.002 | width 13.6 mm |
| degenerate | normal-flipped-vs-winding | cell:STONEB0 | near | 39 | 1018 | 28519 | -32.046, 0.202, -9.533 | -0.31732 |  |
| degenerate | normal-flipped-vs-winding | cell:STONEB0 | near | 9 | 877 | 6904 | 17.819, 0.13, -22.92 | -0.55274 |  |
| degenerate | normal-flipped-vs-winding | cell:STONEB0 | near | 9 | 877 | 6905 | 17.318, 0.174, -22.856 | -0.59003 |  |
| degenerate | zero-area | ground:ROAD | near | 11 | 1044 | 8742 | 29.122, 0.091, 18.404 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 11 | 1044 | 8743 | 28.941, 0.113, 18.352 | 0 |  |
| degenerate | zero-area | ground:ROAD | mid | 11 | 1044 | 8891 | 29.122, 0.091, 18.404 | 0 |  |
| floating | detached-part | cell:PLANK | far | 64 | 1104 | 48308 | 20.409, 0.482, -35.867 | 0.1 | 12 tris, gap 680 mm |
| floating | detached-part | cell:PLANK | far | 64 | 1104 | 48309 | 20.512, 0.337, -35.611 | 0.05997 | 12 tris, gap 408 mm |
| floating | detached-part | cell:ROOF0 | far | 28 | 593 | 22419 | -17.428, 2.573, -29.761 | 0.05683 | 192 tris, gap 386 mm |
| hole | hidden | cell:ROOF1 | far | 47 | 501 | 33596 | 15.147, 1.33, 14.225 | 1.52867 |  |
| hole | hidden | cell:PLANK | far | 26 | 627 | 19468 | -3.589, 2.263, 9.978 | 1.48429 |  |
| hole | hidden | cell:CHIMNEY | far | 6 | 351 | 4139 | -9.487, 4.178, 8.841 | 1.48388 |  |
| hole | seethrough | cell:ROOF1 | far | 47 | 501 | 33597 | 15.189, 1.33, 14.183 | 1.53978 |  |
| hole | seethrough | cell:ROOF1 | far | 22 | 974 | 16960 | -6.151, 1.98, -10.972 | 1.4083 |  |
| hole | seethrough | cell:ROOF1 | far | 7 | 15 | 5837 | -10.55, 1.655, 0.684 | 1.40256 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | far | 74 | 1523 | 57380 | -9.956, 1.369, 12.435 | 0.46803 | meets back of cell:STONEB0 |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 0 | 224 | 147 | 25.698, 0.427, -7.216 | 0.31831 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:STONEB1 | near | 23 | 347 | 17858 | -29.396, 0.534, 3.131 | 0.28879 | meets back of cell:TIMBER |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | near | 1 | 449 | 1634 | -7.712, 4.375, 7.551 | 0.02546 | crosses cellq735s6 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | near | 27 | 885 | 20592 | -10.369, 2.043, 24.005 | 0.02479 | crosses cellq827s3 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | near | 17 | 1207 | 14081 | -1.545, 3.603, 1.955 | 0.02406 | crosses cellq1563s4 CHIMNEY |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 58 | 778 | 43546 | 21.429, 1.751, -28.252 | 0.01927 | crosses cellq181s3 WALL0 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 17 | 1207 | 14254 | -1.57, 3.544, 1.723 | 0.01444 | crosses cellq614s4 WALL0 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | near | 17 | 1207 | 14079 | -1.546, 3.583, 1.905 | 0.01107 | crosses cellq614s4 WALL0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 15 | 992 | 12309 | 8.686, 2.445, -14.608 | 0.04875 | crosses cellq1342s3 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 72 | 1675 | 55229 | 23.08, 2.786, 20.983 | 0.04712 | crosses cellq1676s4 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 72 | 1675 | 55228 | 23.079, 2.8, 21.019 | 0.04688 | crosses cellq1674s4 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 64 | 1094 | 47859 | 8.329, 2.362, 21.736 | 0.0318 | crosses cellq1196s3 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 47 | 501 | 33551 | 13.638, 2.278, 13.728 | 0.02865 | crosses cellq1555s3 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 47 | 501 | 33382 | 13.539, 2.316, 13.75 | 0.02193 | crosses cellq1555s3 ROOF1 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 14 | 1590 | 11203 | 21.881, 1.726, 3.68 | 0.0228 | crosses cellq379s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 10 | 774 | 8448 | 28.206, 2.838, 17.915 | 0.0168 | crosses cellq894s4 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 30 | 514 | 23869 | -18.06, 2.278, -3.992 | 0.01312 | crosses cellq513s3 ROOF2 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | far | 15 | 774 | 11703 | -14.652, 2.143, -36.27 | 0.01257 | crosses cellq773s3 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | far | 65 | 790 | 48623 | -12.329, 2.143, -29.827 | 0.01052 | crosses cellq17s3 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | mid | 15 | 774 | 11677 | -14.455, 2.358, -36.276 | 0.00975 | crosses cellq773s3 TIMBER |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 18 | 1608 | 14955 | -4.846, 2.333, -14.111 | 0.01464 | crosses cellq768s3 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 70 | 1380 | 53444 | -33.72, 1.679, -2.635 | 0.01443 | crosses cellq1378s3 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 70 | 1380 | 53228 | -33.71, 1.693, -2.602 | 0.01399 | crosses cellq1378s3 WALL0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | near | 64 | 1094 | 47740 | 8.896, 2.466, 22.911 | 0.01431 | crosses cellq1095s3 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | near | 28 | 1829 | 21551 | -13.978, 1.152, -31.817 | 0.01044 | crosses cellq1830s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | near | 71 | 282 | 53640 | 27.268, 2.022, -10.56 | 0.00994 | crosses cellq283s3 ROOF0 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | near | 36 | 415 | 26935 | -16.61, 3.306, 6.37 | 0.01704 | crosses cellq568s3 ROOF1 |
| poke | ROOF1>>ROOF2 | cell:ROOF1 | near | 71 | 282 | 53641 | 27.213, 2.057, -10.624 | 0.00903 | crosses cellq1040s3 ROOF2 |
| poke | ROOF1>>ROOF2 | cell:ROOF1 | mid | 71 | 282 | 53772 | 27.285, 2.014, -10.65 | 0.00889 | crosses cellq1040s3 ROOF2 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 39 | 753 | 28444 | 23.197, 1.979, -9.337 | 0.01745 | crosses cellq1110s3 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 14 | 1590 | 11387 | 21.818, 1.696, 3.622 | 0.01611 | crosses cellq61s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | near | 14 | 1590 | 11199 | 21.881, 1.744, 3.675 | 0.01543 | crosses cellq61s2 ROOF0 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | mid | 39 | 753 | 28445 | 23.139, 1.96, -9.304 | 0.01939 | crosses cellq752s3 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | near | 39 | 753 | 28263 | 23.174, 2.004, -9.235 | 0.01 | crosses cellq752s3 ROOF1 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | near | 14 | 1590 | 11198 | 21.892, 1.701, 3.573 | 0.01807 | crosses cellq379s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 14 | 1590 | 11386 | 21.742, 1.656, 3.476 | 0.01632 | crosses cellq379s2 ROOF2 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 49 | 642 | 35227 | 15.641, 1.913, 15.191 | 0.15226 | crosses cellq642s3 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 25 | 51 | 19125 | 10.145, 1.607, 4.629 | 0.15097 | crosses cellq51s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 66 | 918 | 49777 | -0.111, 2.582, -20.849 | 0.08708 | crosses cellq918s4 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 66 | 918 | 49775 | 0.486, 2.582, -20.805 | 0.09016 | crosses cellq918s4 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 66 | 315 | 49403 | -8.42, 1.913, 20.249 | 0.08939 | crosses cellq315s3 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 28 | 1829 | 21685 | -14.358, 0.632, -31.057 | 0.08388 | crosses cellq1829s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 49 | 14 | 34820 | 14.754, 2.582, -3.096 | 0.15446 | crosses cellq14s3 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 51 | 850 | 36329 | 23.565, 1.607, 30.277 | 0.12053 | crosses cellq850s3 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 1 | 1408 | 1132 | 21.856, 1.282, 5.576 | 0.09949 | crosses cellq1408s2 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 74 | 1523 | 57141 | -10.679, 2.173, 12.911 | 0.16177 | crosses cellq1521s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 74 | 1523 | 57140 | -9.453, 2.071, 12.936 | 0.14293 | crosses cellq1522s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 1 | 1408 | 807 | 22.146, 1.466, 4.517 | 0.10845 | crosses cellq1409s2 TIMBER |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 68 | 480 | 50770 | -27.011, 1.526, 17.221 | 0.01984 | crosses cellq480s3 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | mid | 68 | 480 | 50937 | -27.017, 1.388, 17.205 | 0.01861 | crosses cellq480s3 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 4 | 96 | 3605 | -30.408, 1.201, 0.595 | 0.01514 | crosses cellq96s3 WALL0 |
| poke | WALL0>>CHIMNEY | cell:WALL0 | near | 58 | 778 | 43316 | 21.426, 1.774, -28.234 | 0.01524 | crosses cellq779s3 CHIMNEY |
| poke | WALL0>>CHIMNEY | cell:WALL0 | mid | 58 | 778 | 43548 | 21.419, 1.816, -28.225 | 0.01149 | crosses cellq779s3 CHIMNEY |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 68 | 1122 | 51365 | 2.16, 2.383, 11.87 | 0.23248 | crosses cellq1122s3 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 52 | 1565 | 36999 | 14.03, 2.167, 13.157 | 0.14217 | crosses cellq1565s3 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 7 | 463 | 5419 | -23.771, 0.825, -21.009 | 0.13609 | crosses cellq463s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 66 | 315 | 49402 | -8.114, 1.733, 20.248 | 0.14635 | crosses cellq315s3 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 71 | 282 | 53770 | 28.389, 1.517, -11.143 | 0.05327 | crosses cellq282s3 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 49 | 642 | 35228 | 16.772, 1.733, 14.757 | 0.04293 | crosses cellq642s3 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 1 | 1408 | 1131 | 21.857, 1.15, 5.575 | 0.11036 | crosses cellq1408s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 41 | 597 | 31223 | 5, 1.083, -33.466 | 0.09275 | crosses cellq597s3 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 41 | 597 | 31150 | 4.532, 1.192, -33.562 | 0.05499 | crosses cellq597s3 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 22 | 1314 | 16555 | -24.665, 0.918, -18.251 | 0.15497 | crosses cellq172s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 22 | 1314 | 16399 | -24.665, 0.918, -18.251 | 0.12049 | crosses cellq172s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 46 | 540 | 32653 | -3.59, 3.489, -2.915 | 0.042 | crosses cellq1038s4 TIMBER |
| poke | WALL1>>ROOF0 | cell:WALL1 | far | 49 | 642 | 35226 | 16.064, 1.733, 14.972 | 0.24036 | crosses cellq642s3 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | mid | 49 | 642 | 35151 | 16.157, 1.733, 14.975 | 0.06971 | crosses cellq642s3 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 49 | 642 | 34962 | 16.089, 1.863, 15.02 | 0.06582 | crosses cellq642s3 ROOF0 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 28 | 1829 | 21665 | -14.298, 0.5, -30.902 | 0.17522 | crosses cellq1829s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 66 | 918 | 49774 | 0.485, 2.383, -20.803 | 0.1049 | crosses cellq918s4 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 25 | 51 | 19097 | 10.501, 1.475, 4.769 | 0.09037 | crosses cellq51s2 ROOF1 |
| poke | WALL1>>TIMBER | cell:WALL1 | mid | 13 | 1068 | 10251 | -31.435, 0.5, -19.925 | 0.01549 | crosses cellq1068s2 TIMBER |
| poke | WALL1>>TIMBER | cell:WALL1 | near | 13 | 1068 | 10146 | -31.386, 0.6, -19.94 | 0.00537 | crosses cellq1068s2 TIMBER |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 36 | 415 | 27061 | -15.533, 2.492, 7.477 | 0.03834 | crosses cellq415s3 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 37 | 812 | 27986 | -25.396, 1.517, 10.249 | 0.02844 | crosses cellq812s3 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 51 | 850 | 36278 | 23.768, 1.517, 30.304 | 0.02835 | crosses cellq850s3 ROOF0 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 49 | 14 | 34819 | 14.754, 2.383, -3.094 | 0.15253 | crosses cellq14s3 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 51 | 850 | 36327 | 23.565, 1.408, 30.276 | 0.11972 | crosses cellq850s3 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | near | 41 | 597 | 30977 | 4.68, 1.257, -33.328 | 0.11513 | crosses cellq597s3 ROOF2 |
| zfight | ROAD~SKIRT | ground:ROAD | far | 9 | 877 | 7246 | 17.881, 0.14, -23.085 | 0.0467 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | near | 45 | 963 | 31972 | -26.335, 0.302, 22.863 | 0.02326 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | mid | 45 | 963 | 32155 | -26.335, 0.302, 22.863 | 0.02326 | cell:SKIRT |
| zfight | ROAD~STONEB0 | ground:ROAD | near | 25 | 51 | 18967 | 10.058, 1.175, 4.174 | 0.01852 | cell:STONEB0 |
| zfight | ROAD~STONEB0 | ground:ROAD | mid | 25 | 51 | 19096 | 10.058, 1.175, 4.174 | 0.01852 | cell:STONEB0 |
| zfight | ROAD~STONEB0 | ground:ROAD | far | 25 | 51 | 19122 | 10.058, 1.175, 4.174 | 0.01852 | cell:STONEB0 |
| zfight | ROAD~STONEB1 | ground:ROAD | far | 25 | 51 | 19121 | 11.284, 1.175, 4.732 | 0.01763 | cell:STONEB1 |
| zfight | ROAD~STONEB1 | ground:ROAD | near | 25 | 51 | 18965 | 11.284, 1.175, 4.732 | 0.01761 | cell:STONEB1 |
| zfight | ROAD~STONEB1 | ground:ROAD | mid | 25 | 51 | 19095 | 11.284, 1.175, 4.732 | 0.01761 | cell:STONEB1 |
| zfight | STONEB0~STEP | cell:STONEB0 | mid | 63 | 1247 | 47115 | -6.534, 1.256, 8.378 | 0.00027 | cell:STEP |
| zfight | STONEB0~STEP | cell:STONEB0 | near | 63 | 1247 | 46864 | -6.527, 1.257, 8.371 | 0.0002 | cell:STEP |
| zfight | STONEB0~STEP | cell:STONEB0 | mid | 21 | 954 | 16226 | -0.08, 0.792, -14.166 | 0.00018 | cell:STEP |
| zfight | STONEB0~WALL0 | cell:STONEB0 | near | 47 | 501 | 33378 | 14.433, 0.85, 12.882 | 0.01196 | cell:WALL0 |
| zfight | STONEB0~WALL0 | cell:STONEB0 | mid | 47 | 501 | 33546 | 14.433, 0.85, 12.882 | 0.01196 | cell:WALL0 |
| zfight | STONEB0~WALL0 | cell:STONEB0 | near | 40 | 1275 | 30200 | -4.989, 0.525, 29.027 | 0.00871 | cell:WALL0 |
| zfight | STONEB1~STEP | cell:STONEB1 | mid | 23 | 347 | 18042 | -29.287, 0.135, 2.413 | 0.00014 | cell:STEP |
| zfight | STONEB1~STEP | cell:STONEB1 | mid | 40 | 1275 | 30384 | -5.474, 0.195, 29.617 | 0.00007 | cell:STEP |
| zfight | STONEB1~STEP | cell:STONEB1 | near | 23 | 347 | 17848 | -29.374, 0.13, 2.915 | 0.00005 | cell:STEP |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 23 | 347 | 17849 | -29.428, 0.126, 3.174 | 0.00005 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 3 | 519 | 2382 | 16.559, 0.386, 19.102 | 0.00001 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 13 | 1068 | 10145 | -31.276, 0.15, -19.962 | 0.00001 | cell:STONEB0 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | near | 22 | 974 | 16725 | -6.246, 1.5, -9.649 | 0.0147 | cell:WALL1 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | mid | 22 | 974 | 16919 | -6.246, 1.5, -9.649 | 0.0147 | cell:WALL1 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | near | 30 | 8 | 23278 | -6.765, 1.175, -3.52 | 0.01305 | cell:WALL1 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | mid | 65 | 1021 | 48938 | 26.938, 0.178, -0.421 | 0.00031 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 26 | 627 | 19266 | -4.4, 1.175, 10.098 | 0.00027 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 49 | 642 | 34959 | 16.502, 0.85, 14.749 | 0.00025 | cell:STONEB0 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | mid | 49 | 642 | 35148 | 16.772, 0.85, 14.815 | 0.00201 | cell:WALL2 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | mid | 66 | 315 | 49306 | -8.149, 0.85, 20.164 | 0.00198 | cell:WALL2 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | mid | 40 | 694 | 29937 | 5.554, 0.2, -30.139 | 0.00176 | cell:WALL2 |
| zfight | STONE~WALL1 | ground:STONE | near | 25 | 51 | 18966 | 10.485, 1.169, 4.764 | 0.00444 | cell:WALL1 |
| zfight | TIMBER~GLASS | cell:TIMBER | far | 53 | 1534 | 38628 | 14.115, 1.3, 23.219 | 0.03759 | cell:GLASS |
| zfight | TIMBER~GLASS | cell:TIMBER | far | 66 | 315 | 49401 | -8.31, 0.935, 20.17 | 0.03588 | cell:GLASS |
| zfight | TIMBER~ROOF0 | cell:TIMBER | mid | 53 | 711 | 38022 | -12.213, 1.907, 35.491 | 0.00291 | cell:ROOF0 |

### reddust

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | cell:DARK | near | 62 | 956 | 56253 | 25.997, 0.364, 21.774 | 0.00595 | width 40.5 mm |
| crack | gap-hidden | cell:DARK | near | 62 | 956 | 56307 | 25.997, 1.014, 21.774 | 0.00595 | width 40.5 mm |
| crack | gap-hidden | ground:ROAD | near | 55 | 1283 | 52961 | 3.274, 0.997, 1.5 | 0.00594 | width 40.4 mm |
| crack | gap-seethrough | cell:ROOF0 | near | 35 | 1638 | 34935 | -4.437, 0.652, -32.581 | 0.00402 | width 27.3 mm |
| crack | gap-seethrough | cell:ROOF0 | far | 7 | 1462 | 7877 | 3.447, 2.277, -5.182 | 0.004 | width 27.2 mm |
| crack | gap-seethrough | cell:ROOF1 | far | 7 | 1462 | 7881 | 3.081, 2.277, -4.305 | 0.004 | width 27.2 mm |
| crack | gap-subpixel | cell:ROOF0 | near | 1 | 267 | 389 | -7.221, 1.43, 18.12 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:ROOF0 | near | 2 | 1417 | 2454 | 10.962, 1.355, 12.626 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:ROOF0 | mid | 3 | 1191 | 3255 | 23.866, 1.049, 13.857 | 0.002 | width 13.6 mm |
| degenerate | normal-flipped-vs-winding | ground:STONE | near | 73 | 396 | 66125 | 0.282, 1.316, -4.766 | -0.98961 |  |
| degenerate | normal-flipped-vs-winding | ground:STONE | mid | 73 | 396 | 66395 | 0.282, 1.316, -4.766 | -0.98961 |  |
| degenerate | normal-flipped-vs-winding | ground:STONE | far | 73 | 396 | 66722 | 0.282, 1.316, -4.766 | -0.98961 |  |
| degenerate | zero-area | ground:STONE | near | 2 | 238 | 1658 | 3.564, 0.991, 10.271 | 0 |  |
| degenerate | zero-area | ground:STONE | near | 2 | 238 | 1659 | 3.411, 0.975, 10.357 | 0 |  |
| degenerate | zero-area | ground:STONE | near | 2 | 238 | 1660 | 3.411, 0.975, 10.357 | 0 |  |
| floating | detached-part | cell:RIB | near | 24 | 973 | 24887 | 9.253, 4.802, 32.977 | 0.39243 | 10 tris, gap 2669 mm |
| floating | detached-part | cell:AWNING | near | 45 | 1340 | 44344 | 16.347, 1.195, 34.022 | 0.37129 | 24 tris, gap 2525 mm |
| floating | detached-part | cell:AWNING | near | 0 | 1386 | 89 | -23.453, 1.195, -21.456 | 0.36955 | 24 tris, gap 2513 mm |
| hole | hidden | cell:ROOF2 | far | 36 | 863 | 36099 | 22.36, 1.304, 35.034 | 1.68694 |  |
| hole | hidden | ground:STONE | near | 54 | 175 | 52182 | -27.98, 0.3, 14.345 | 1.66776 |  |
| hole | hidden | ground:STONE | mid | 54 | 175 | 52258 | -27.98, 0.3, 14.345 | 1.66776 |  |
| hole | seethrough | cell:WALL0 | far | 36 | 863 | 36081 | 21.46, 1.3, 34.714 | 1.18857 |  |
| hole | seethrough | ground:ROAD | near | 63 | 35 | 57296 | 14.305, 0.465, 26.2 | 1.1462 |  |
| hole | seethrough | ground:ROAD | mid | 63 | 35 | 57473 | 14.305, 0.465, 26.2 | 1.1462 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | mid | 72 | 1689 | 66064 | 15.213, 0.665, -20.553 | 0.5989 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:STONEB0 | mid | 48 | 1372 | 46575 | -36.124, 0.34, 17.02 | 0.51603 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:STONEB0 | mid | 17 | 1052 | 17974 | -11.515, 0.015, -41.012 | 0.47401 | meets back of cell:WALL0 |
| zfight | DARK~GLASS | cell:DARK | near | 7 | 1477 | 8090 | -12.407, 1.644, -10.08 | 0.00547 | cell:GLASS |
| zfight | DARK~GLASS | cell:DARK | mid | 7 | 1477 | 8301 | -12.407, 1.644, -10.08 | 0.00547 | cell:GLASS |
| zfight | GLASS~DARK | cell:GLASS | near | 31 | 236 | 30656 | 8.423, 1.326, -0.126 | 0.0005 | cell:DARK |
| zfight | GLASS~DARK | cell:GLASS | mid | 31 | 236 | 30859 | 8.423, 1.326, -0.126 | 0.0005 | cell:DARK |
| zfight | PLANK~TRIM | ground:PLANK | near | 63 | 35 | 57374 | 15.039, 0.408, 26.734 | 0.00084 | ground:TRIM |
| zfight | PLANK~TRIM | ground:PLANK | mid | 63 | 35 | 57551 | 15.039, 0.408, 26.734 | 0.00084 | ground:TRIM |
| zfight | PLANK~TRIM | ground:PLANK | far | 63 | 35 | 57728 | 15.039, 0.408, 26.734 | 0.00084 | ground:TRIM |
| zfight | ROAD~SKIRT | ground:ROAD | near | 34 | 955 | 33164 | -20.256, 0.663, 17.089 | 0.00841 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | mid | 34 | 955 | 33332 | -20.256, 0.663, 17.089 | 0.00841 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | far | 14 | 245 | 14029 | 15.352, 0.865, -9.686 | 0.00616 | cell:SKIRT |
| zfight | STONE~WALL0 | ground:STONE | near | 21 | 551 | 21563 | 11.061, 0.35, -26.711 | 0.00209 | cell:WALL0 |
| zfight | STONE~WALL0 | ground:STONE | mid | 21 | 551 | 21735 | 11.095, 0.322, -26.57 | 0.00134 | cell:WALL0 |
| zfight | STONE~WALL0 | ground:STONE | mid | 44 | 62 | 42530 | 21.912, 0.333, 14.986 | 0.00126 | cell:WALL0 |

### kelp

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | cell:WALL1 | near | 14 | 746 | 9041 | -32.247, 0.775, -1.136 | 0.00597 | width 40.6 mm |
| crack | gap-hidden | cell:WALL1 | near | 14 | 746 | 9036 | -32.248, 0.625, -1.138 | 0.00596 | width 40.5 mm |
| crack | gap-hidden | cell:WALL1 | mid | 14 | 746 | 9215 | -32.247, 0.545, -1.137 | 0.00596 | width 40.6 mm |
| crack | gap-seethrough | cell:WALL2 | mid | 18 | 978 | 12134 | -1.97, 1.625, 19.623 | 0.00569 | width 38.7 mm |
| crack | gap-seethrough | cell:WALL2 | mid | 22 | 1246 | 16499 | 30.528, 0.65, -14.594 | 0.00512 | width 34.8 mm |
| crack | gap-seethrough | cell:WALL1 | mid | 59 | 1132 | 37936 | -21.935, 1.625, 13.558 | 0.00479 | width 32.6 mm |
| crack | gap-subpixel | cell:WALL2 | mid | 3 | 1131 | 1588 | -15.008, 0.87, 2.535 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL0 | near | 20 | 767 | 14886 | 19.018, 0.3, 30.373 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL0 | near | 28 | 973 | 20022 | 28.394, 0.45, -12.015 | 0.002 | width 13.6 mm |
| degenerate | normal-flipped-vs-winding | ground:SIDEWALK | near | 5 | 1251 | 2675 | 17.828, 0.625, 15.763 | -0.98827 |  |
| degenerate | normal-flipped-vs-winding | ground:SIDEWALK | mid | 5 | 1251 | 2814 | 17.828, 0.625, 15.763 | -0.98827 |  |
| degenerate | normal-flipped-vs-winding | ground:SIDEWALK | far | 5 | 1251 | 2953 | 17.828, 0.625, 15.763 | -0.98827 |  |
| degenerate | zero-area | ground:SIDEWALK | near | 9 | 509 | 5279 | -22.457, 0.351, -5.012 | 0 |  |
| degenerate | zero-area | ground:SIDEWALK | near | 9 | 509 | 5280 | -22.287, 0.351, -5.185 | 0 |  |
| degenerate | zero-area | ground:SIDEWALK | near | 9 | 509 | 5281 | -22.436, 0.351, -5.172 | 0 |  |
| floating | detached-part | cell:GLASS | far | 65 | 1222 | 43106 | 4.305, 1.339, 29.005 | 0.121 | 24 tris, gap 823 mm |
| floating | detached-part | cell:GLASS | far | 45 | 792 | 28997 | -19.26, 1.014, 3.251 | 0.11944 | 24 tris, gap 812 mm |
| floating | detached-part | cell:GLASS | far | 65 | 1222 | 43105 | 4.735, 0.689, 29.881 | 0.11884 | 24 tris, gap 808 mm |
| hole | hidden | cell:WALL0 | far | 49 | 1026 | 32546 | 22.688, 0.81, -1.242 | 1.42086 |  |
| hole | hidden | cell:WALL2 | mid | 51 | 831 | 33360 | 4.34, 1.54, -3.5 | 1.39461 |  |
| hole | hidden | cell:ROOF2 | far | 51 | 831 | 33452 | 4.656, 1.962, -2.452 | 1.39018 |  |
| hole | seethrough | cell:WALL1 | mid | 71 | 16 | 46925 | -0.392, 0.565, 29.089 | 1.40773 |  |
| hole | seethrough | cell:WALL1 | far | 71 | 16 | 47056 | -0.399, 0.485, 29.082 | 1.40746 |  |
| hole | seethrough | cell:ROOF1 | far | 71 | 16 | 47091 | -0.417, 0.987, 28.942 | 1.37503 |  |
| inverted | outer-face-into-solid | cell:WALL0 | mid | 51 | 535 | 34137 | 8.341, 0.863, 11.246 | 0.59685 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:WALL0 | mid | 13 | 1303 | 8511 | -14.26, 0.538, -37.243 | 0.58744 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:WALL0 | near | 47 | 1609 | 30994 | 8.159, 1.442, -20.355 | 0.57423 | meets back of cell:WALL0 |
| poke | WALL0>>WALL0 | cell:WALL0 | near | 49 | 1026 | 32384 | 23.006, 0.85, -1.713 | 0.13447 | crosses cellq1025s1 WALL0 |
| poke | WALL0>>WALL0 | cell:WALL0 | near | 45 | 8 | 28523 | -19.343, 0.85, 10.005 | 0.12621 | crosses cellq147s1 WALL0 |
| poke | WALL0>>WALL0 | cell:WALL0 | near | 37 | 993 | 24606 | 12.826, 0.2, -27.827 | 0.1262 | crosses cellq86s1 WALL0 |
| poke | WALL0>>WALL1 | cell:WALL0 | near | 49 | 1026 | 32385 | 22.979, 0.85, 0.071 | 0.13865 | crosses cellq1027s1 WALL1 |
| poke | WALL0>>WALL1 | cell:WALL0 | near | 20 | 767 | 15008 | 17.467, 0.2, 29.791 | 0.12936 | crosses cellq1110s1 WALL1 |
| poke | WALL0>>WALL1 | cell:WALL0 | near | 35 | 772 | 23097 | 12.581, 0.85, 4.485 | 0.11399 | crosses cellq773s1 WALL1 |
| poke | WALL0>>WALL2 | cell:WALL0 | far | 48 | 796 | 31636 | 3.979, 1.192, -0.645 | 0.13172 | crosses cellq567s1 WALL2 |
| poke | WALL0>>WALL2 | cell:WALL0 | near | 65 | 1222 | 42898 | 5.281, 0.525, 30.147 | 0.11393 | crosses cellq1221s1 WALL2 |
| poke | WALL0>>WALL2 | cell:WALL0 | far | 59 | 1203 | 37632 | 5.049, 0.867, -21.845 | 0.10059 | crosses cellq519s1 WALL2 |
| poke | WALL1>>WALL0 | cell:WALL1 | far | 71 | 16 | 47094 | -0.525, 0.542, 29.231 | 0.09976 | crosses cellq19s1 WALL0 |
| poke | WALL1>>WALL0 | cell:WALL1 | near | 71 | 16 | 46873 | -0.703, 0.525, 29.454 | 0.09941 | crosses cellq19s1 WALL0 |
| poke | WALL1>>WALL0 | cell:WALL1 | far | 25 | 1396 | 18585 | 34.463, 0.217, 10.211 | 0.09469 | crosses cellq304s1 WALL0 |
| poke | WALL1>>WALL2 | cell:WALL1 | far | 66 | 1114 | 43289 | -6.572, 0.867, 14.716 | 0.0292 | crosses cellq1115s1 WALL2 |
| poke | WALL1>>WALL2 | cell:WALL1 | near | 66 | 1114 | 43228 | -6.35, 0.85, 14.862 | 0.02917 | crosses cellq1115s1 WALL2 |
| poke | WALL1>>WALL2 | cell:WALL1 | far | 69 | 1311 | 44797 | -17.486, 0.542, 26.387 | 0.02801 | crosses cellq1310s1 WALL2 |
| poke | WALL2>>WALL0 | cell:WALL2 | far | 4 | 893 | 2669 | -29.751, 0.542, -0.997 | 0.09149 | crosses cellq892s1 WALL0 |
| poke | WALL2>>WALL0 | cell:WALL2 | near | 4 | 893 | 2393 | -29.875, 0.525, -0.873 | 0.06167 | crosses cellq892s1 WALL0 |
| poke | WALL2>>WALL0 | cell:WALL2 | far | 22 | 1246 | 16669 | 29.92, 0.217, -14.716 | 0.03953 | crosses cellq704s1 WALL0 |
| poke | WALL2>>WALL2 | cell:WALL2 | near | 17 | 1054 | 11475 | 10.499, 0.525, 27.603 | 0.03309 | crosses cellq1053s1 WALL2 |
| poke | WALL2>>WALL2 | cell:WALL2 | far | 17 | 1054 | 11733 | 10.482, 0.542, 27.657 | 0.0329 | crosses cellq1053s1 WALL2 |
| poke | WALL2>>WALL2 | cell:WALL2 | mid | 17 | 1054 | 11641 | 10.506, 0.398, 27.61 | 0.00842 | crosses cellq1053s1 WALL2 |
| zfight | ROAD~SKIRT | ground:ROAD | near | 39 | 1416 | 25068 | 0.471, 0.54, 21.849 | 0.00655 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | mid | 39 | 1416 | 25165 | 0.471, 0.54, 21.849 | 0.00655 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | near | 16 | 1450 | 10992 | -38.743, 0.159, 0.421 | 0.00629 | cell:SKIRT |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | near | 66 | 1114 | 43227 | -7.606, 2, 14.751 | 0.02879 | cell:ROOF1 |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | mid | 66 | 1114 | 43279 | -7.606, 2, 14.751 | 0.02879 | cell:ROOF1 |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | near | 68 | 541 | 44120 | 0.469, 2.325, 11.042 | 0.02816 | cell:ROOF1 |
| zfight | ROOF0~ROOF3 | cell:ROOF0 | near | 46 | 542 | 30233 | -18.388, 1.35, -2.468 | 0.02013 | cell:ROOF3 |
| zfight | ROOF0~ROOF3 | cell:ROOF0 | mid | 46 | 542 | 30237 | -18.388, 1.35, -2.468 | 0.02013 | cell:ROOF3 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | near | 46 | 542 | 30234 | -18.327, 1.35, -1.299 | 0.01863 | cell:ROOF2 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | mid | 46 | 542 | 30238 | -18.327, 1.35, -1.299 | 0.01863 | cell:ROOF2 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | mid | 64 | 671 | 41663 | 21.86, 1.025, -0.738 | 0.00269 | cell:ROOF2 |
| zfight | ROOF1~ROOF3 | cell:ROOF1 | near | 63 | 1028 | 40546 | 17.381, 1.35, -10.669 | 0.00069 | cell:ROOF3 |
| zfight | ROOF2~ROOF3 | cell:ROOF2 | near | 46 | 542 | 30235 | -17.787, 1.35, -1.94 | 0.01935 | cell:ROOF3 |
| zfight | ROOF2~ROOF3 | cell:ROOF2 | mid | 46 | 542 | 30239 | -17.787, 1.35, -1.94 | 0.01935 | cell:ROOF3 |
| zfight | ROOF2~ROOF3 | cell:ROOF2 | mid | 63 | 1028 | 40601 | 16.839, 1.35, -10.327 | 0.0024 | cell:ROOF3 |
| zfight | WALL0~GLASS | cell:WALL0 | mid | 35 | 713 | 23653 | -11.161, 1.16, -9.451 | 0.00335 | cell:GLASS |
| zfight | WALL0~GLASS | cell:WALL0 | near | 41 | 1288 | 26399 | 22.421, 0.825, 25.477 | 0.00122 | cell:GLASS |
| zfight | WALL0~GLASS | cell:WALL0 | near | 41 | 1288 | 26400 | 22.421, 1.475, 25.477 | 0.00122 | cell:GLASS |
| zfight | WALL0~TRIM | cell:WALL0 | near | 55 | 262 | 34904 | -0.634, 0.982, 9.002 | 0.00018 | cell:TRIM |
| zfight | WALL0~WALL1 | cell:WALL0 | near | 49 | 1026 | 32383 | 22.887, 0.885, -0.03 | 0.00331 | cell:WALL1 |
| zfight | WALL0~WALL1 | cell:WALL0 | mid | 49 | 1026 | 32516 | 22.887, 0.885, -0.03 | 0.00331 | cell:WALL1 |
| zfight | WALL1~GLASS | cell:WALL1 | near | 14 | 1053 | 9920 | 1.784, 1.15, 18.558 | 0.00137 | cell:GLASS |
| zfight | WALL1~WALL0 | cell:WALL1 | near | 7 | 293 | 4237 | 1.441, 0.485, -22.421 | 0.00846 | cell:WALL0 |
| zfight | WALL1~WALL0 | cell:WALL1 | mid | 7 | 293 | 4274 | 1.441, 0.485, -22.421 | 0.00846 | cell:WALL0 |
| zfight | WALL2~GLASS | cell:WALL2 | mid | 43 | 593 | 27504 | 3.637, 1.81, -1.134 | 0.00297 | cell:GLASS |

### lantern

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | ground:STONE | near | 27 | 1252 | 14394 | 3.008, 1.201, -12.165 | 0.00596 | width 40.6 mm |
| crack | gap-hidden | ground:STONE | mid | 27 | 1252 | 14574 | 3.008, 1.201, -12.165 | 0.00596 | width 40.6 mm |
| crack | gap-hidden | ground:STONE | mid | 27 | 1252 | 14580 | 3.008, 1.201, -12.165 | 0.00596 | width 40.6 mm |
| crack | gap-seethrough | ground:STONE | mid | 27 | 1252 | 14569 | 3.035, 1.173, -12.358 | 0.00561 | width 38.2 mm |
| crack | gap-seethrough | ground:STONE | far | 27 | 1252 | 14760 | 3.035, 1.173, -12.358 | 0.00561 | width 38.2 mm |
| crack | gap-seethrough | ground:PLANK | far | 32 | 543 | 17918 | 18.958, 0.07, 45.906 | 0.0056 | width 38.1 mm |
| crack | gap-subpixel | cell:WALL0 | mid | 41 | 1315 | 23422 | -18.035, 1.125, -31.975 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL0 | mid | 45 | 827 | 26733 | -12.443, 2.1, 25.77 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | ground:CURB | near | 48 | 964 | 28686 | -11.866, 1.227, -3.432 | 0.002 | width 13.6 mm |
| degenerate | zero-area | ground:ROAD | near | 8 | 1345 | 6843 | 10.942, 0.345, 28.631 | 0 |  |
| degenerate | zero-area | ground:ROAD | mid | 8 | 1345 | 6954 | 10.942, 0.345, 28.631 | 0 |  |
| degenerate | zero-area | ground:ROAD | far | 8 | 1345 | 7069 | 10.942, 0.345, 28.631 | 0 |  |
| floating | detached-part | cell:PLANK | far | 66 | 757 | 42869 | 29.818, 0.482, -25.804 | 0.1 | 12 tris, gap 680 mm |
| floating | detached-part | cell:PLANK | far | 66 | 757 | 42870 | 30.024, 0.337, -25.819 | 0.1 | 12 tris, gap 680 mm |
| floating | detached-part | cell:ROOF0 | far | 8 | 233 | 7392 | -4.543, 1.438, -23.195 | 0.07939 | 250 tris, gap 540 mm |
| hole | hidden | cell:DARK | mid | 73 | 19 | 48918 | 0.361, 1.798, -17.719 | 1.60741 |  |
| hole | hidden | cell:DARK | near | 73 | 19 | 48726 | 0.883, 1.906, -17.781 | 1.54081 |  |
| hole | hidden | cell:DARK | mid | 73 | 19 | 48917 | 0.883, 1.906, -17.781 | 1.54081 |  |
| hole | seethrough | cell:CHIMNEY | far | 73 | 575 | 49457 | -7.329, 1.54, -39.66 | 1.23975 |  |
| hole | seethrough | ground:DARK | near | 27 | 897 | 14114 | -29.304, 0.066, 17.645 | 1.18109 |  |
| hole | seethrough | ground:DARK | mid | 27 | 897 | 14216 | -29.304, 0.066, 17.645 | 1.18109 |  |
| inverted | outer-face-into-solid | cell:ROOF1 | far | 48 | 1406 | 29251 | -11.519, 0.999, 31.815 | 0.59557 | meets back of cell:ROOF0 |
| inverted | outer-face-into-solid | cell:ROOF1 | near | 17 | 32 | 10652 | -1.682, 3.891, -15.908 | 0.57593 | meets back of cell:ROOF0 |
| inverted | outer-face-into-solid | cell:ROOF1 | mid | 72 | 1066 | 48456 | 2.605, 1.004, -31.891 | 0.51302 | meets back of cell:ROOF0 |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | near | 68 | 1036 | 44378 | 26.985, 1.499, 9.143 | 0.07452 | crosses cellq1037s2 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | near | 72 | 798 | 47898 | 12.128, 1.856, -30.947 | 0.07436 | crosses cellq797s2 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 72 | 798 | 48010 | 12.128, 1.856, -30.947 | 0.07436 | crosses cellq797s2 CHIMNEY |
| poke | CHIMNEY>>ROOF0 | cell:CHIMNEY | mid | 4 | 107 | 3953 | -32.243, 1.1, 13.46 | 0.01515 | crosses cellq106s2 ROOF0 |
| poke | CHIMNEY>>ROOF0 | cell:CHIMNEY | near | 7 | 915 | 5970 | -1.03, 2.24, -17.162 | 0.00837 | crosses cellq914s2 ROOF0 |
| poke | CHIMNEY>>ROOF0 | cell:CHIMNEY | mid | 7 | 915 | 6064 | -1.03, 2.24, -17.162 | 0.00837 | crosses cellq914s2 ROOF0 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 73 | 1309 | 49649 | 38.942, 1.42, 17.239 | 0.02917 | crosses cellq769s3 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 54 | 962 | 32900 | 18.434, 1.427, -2.272 | 0.02471 | crosses cellq961s2 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 25 | 932 | 13630 | 28.902, 1.095, -3.242 | 0.02045 | crosses cellq459s2 ROOF1 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 22 | 499 | 12374 | -16.271, 1.029, 25.735 | 0.05091 | crosses cellq496s2 WALL0 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 71 | 209 | 47014 | -24.927, 2.291, -26.038 | 0.03758 | crosses cellq208s4 WALL0 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 6 | 1653 | 5479 | -14.897, 2.111, -20.678 | 0.02867 | crosses cellq837s2 WALL0 |
| poke | CHIMNEY>>WALL2 | cell:CHIMNEY | mid | 67 | 1226 | 43131 | -3.783, 2.979, 7.127 | 0.03604 | crosses cellq416s3 WALL2 |
| poke | CHIMNEY>>WALL2 | cell:CHIMNEY | mid | 72 | 798 | 48009 | 12.521, 1.785, -31.812 | 0.02231 | crosses cellq44s2 WALL2 |
| poke | CHIMNEY>>WALL2 | cell:CHIMNEY | near | 72 | 798 | 47897 | 12.597, 1.793, -31.948 | 0.01869 | crosses cellq44s2 WALL2 |
| poke | ROOF0>>CHIMNEY | cell:ROOF0 | near | 44 | 122 | 25909 | 6.427, 2.795, -2.071 | 0.02726 | crosses cellq121s3 CHIMNEY |
| poke | ROOF0>>CHIMNEY | cell:ROOF0 | mid | 44 | 122 | 26072 | 6.427, 2.795, -2.071 | 0.02726 | crosses cellq121s3 CHIMNEY |
| poke | ROOF0>>CHIMNEY | cell:ROOF0 | near | 43 | 861 | 25263 | -6.474, 1.915, 21.597 | 0.02562 | crosses cellq860s2 CHIMNEY |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 66 | 1489 | 42461 | 7.966, 2.249, -33.06 | 0.97702 | crosses cellq1491s3 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 66 | 1489 | 42327 | 8.052, 2.476, -33.085 | 0.61142 | crosses cellq1491s3 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 64 | 158 | 40239 | 36.589, 1.448, 12.122 | 0.12372 | crosses cellq1567s2 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 31 | 50 | 17229 | -13.25, 1.838, -21.811 | 0.04359 | crosses cellq508s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 31 | 50 | 17359 | -13.359, 1.61, -21.736 | 0.04335 | crosses cellq508s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 29 | 772 | 15721 | 36.381, 1.458, 13.635 | 0.04238 | crosses cellq775s3 ROOF1 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | far | 67 | 1579 | 43540 | 31.651, 0.957, 6.145 | 0.12788 | crosses cellq1579s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 7 | 457 | 6555 | -18.51, 0.95, -30.302 | 0.03853 | crosses cellq457s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 67 | 1579 | 43469 | 31.881, 0.95, 5.949 | 0.0276 | crosses cellq1579s2 ROOF2 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 31 | 50 | 17232 | -14.004, 0.897, -21.725 | 0.04295 | crosses cellq1161s1 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 13 | 113 | 8995 | 11.112, 0.625, 32.02 | 0.0326 | crosses cellq112s1 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 73 | 575 | 49196 | -8.876, 1.275, -40.363 | 0.02218 | crosses cellq1456s2 TIMBER |
| poke | ROOF0>>TRIM | cell:ROOF0 | mid | 64 | 158 | 40241 | 35.927, 1.684, 12.339 | 0.0286 | crosses cellq157s2 TRIM |
| poke | ROOF0>>TRIM | cell:ROOF0 | near | 64 | 158 | 40106 | 35.874, 1.77, 12.408 | 0.02668 | crosses cellq157s2 TRIM |
| poke | ROOF0>>TRIM | cell:ROOF0 | mid | 31 | 50 | 17361 | -12.949, 1.886, -21.042 | 0.02119 | crosses cellq1710s2 TRIM |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 29 | 772 | 15725 | 37.053, 1.295, 14.02 | 0.05085 | crosses cellq1289s2 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 64 | 158 | 40242 | 36.614, 0.971, 11.535 | 0.04531 | crosses cellq1567s1 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 31 | 50 | 17233 | -14.004, 0.897, -21.725 | 0.02534 | crosses cellq1161s1 WALL0 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | near | 29 | 772 | 15724 | 36.66, 1.304, 12.831 | 0.04628 | crosses cellq775s2 WALL1 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | near | 66 | 1489 | 42329 | 8.161, 1.191, -32.412 | 0.02761 | crosses cellq1490s2 WALL1 |
| poke | ROOF0>>WALL2 | cell:ROOF0 | mid | 72 | 798 | 48006 | 12.458, 1.594, -31.865 | 0.01149 | crosses cellq44s2 WALL2 |
| poke | ROOF0>>WALL2 | cell:ROOF0 | near | 72 | 798 | 47893 | 12.518, 1.628, -31.915 | 0.01144 | crosses cellq44s2 WALL2 |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | mid | 72 | 1066 | 48441 | 1.683, 1.105, -31.152 | 0.02026 | crosses cellq1067s2 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | mid | 73 | 19 | 48980 | -0.472, 1.431, -19.269 | 0.0188 | crosses cellq18s2 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | mid | 17 | 32 | 10839 | -2.79, 4.03, -15.045 | 0.01828 | crosses cellq35s6 CHIMNEY |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 17 | 32 | 10590 | -0.445, 2.575, -15.788 | 0.01911 | crosses cellq323s3 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 17 | 32 | 10597 | -0.445, 3.225, -15.788 | 0.01911 | crosses cellq323s4 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 17 | 32 | 10605 | -0.445, 3.875, -15.788 | 0.01911 | crosses cellq323s5 TIMBER |
| poke | ROOF1>>WALL0 | cell:ROOF1 | near | 22 | 10 | 12504 | -0.084, 2.201, -2.94 | 0.03329 | crosses cellq8s2 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 22 | 10 | 12638 | -0.138, 2.19, -2.933 | 0.03127 | crosses cellq8s2 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | near | 34 | 1051 | 19632 | 14.326, 1.368, -25.071 | 0.01987 | crosses cellq168s2 WALL0 |
| poke | ROOF2>>CHIMNEY | cell:ROOF2 | mid | 17 | 32 | 10836 | -0.169, 1.431, -16.722 | 0.01599 | crosses cellq33s2 CHIMNEY |
| poke | ROOF2>>CHIMNEY | cell:ROOF2 | near | 17 | 32 | 10587 | -0.151, 1.422, -16.774 | 0.00967 | crosses cellq33s2 CHIMNEY |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | far | 44 | 122 | 26171 | 6.71, 1.607, -2.801 | 0.06404 | crosses cellq122s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 44 | 122 | 26068 | 6.006, 1.6, -2.957 | 0.01512 | crosses cellq122s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | near | 44 | 122 | 25895 | 6.168, 1.6, -2.964 | 0.00447 | crosses cellq122s2 ROOF2 |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 44 | 122 | 25901 | 6.48, 1.6, -2.033 | 0.01935 | crosses cellq121s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 73 | 575 | 49201 | -6.715, 0.631, -40.816 | 0.0096 | crosses cellq572s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 44 | 122 | 25896 | 5.442, 1.6, -2.93 | 0.0084 | crosses cellq123s1 TIMBER |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 73 | 575 | 49408 | -8.198, 3.185, -40.493 | 0.0855 | crosses cellq575s6 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | near | 31 | 50 | 17226 | -13.972, 0.925, -21.764 | 0.04217 | crosses cellq1161s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | near | 64 | 158 | 40101 | 36.69, 0.94, 11.514 | 0.04 | crosses cellq1567s2 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 23 | 653 | 13365 | -21.837, 0.919, 5.635 | 0.13347 | crosses cellq653s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 18 | 611 | 11167 | -13.939, 1.244, 31.458 | 0.10531 | crosses cellq611s3 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 71 | 1039 | 47494 | 25.089, 0.62, 38.959 | 0.09754 | crosses cellq1039s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 7 | 457 | 6833 | -18.631, 0.982, -30.728 | 0.08179 | crosses cellq457s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | mid | 17 | 32 | 10833 | -1.403, 1.27, -16.024 | 0.07057 | crosses cellq32s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 17 | 32 | 10890 | -1.506, 1.277, -15.936 | 0.06704 | crosses cellq32s2 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 73 | 575 | 49192 | -7.932, 0.619, -40.558 | 0.02687 | crosses stiltq575s1 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 73 | 19 | 48808 | -0.702, 2.576, -18.044 | 0.01769 | crosses cellq64s3 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 32 | 1376 | 18096 | -21.567, 1.276, -0.755 | 0.0176 | crosses cellq489s1 TIMBER |
| poke | TIMBER>>TRIM | cell:TIMBER | near | 17 | 845 | 10089 | 18.008, 1.284, 4.65 | 0.03483 | crosses cellq845s2 TRIM |
| poke | TIMBER>>TRIM | cell:TIMBER | near | 49 | 1507 | 30061 | -19.751, 2.584, -6.796 | 0.02176 | crosses cellq1507s3 TRIM |
| poke | TIMBER>>TRIM | cell:TIMBER | near | 48 | 1521 | 28446 | -21.698, 1.284, 3.428 | 0.02121 | crosses cellq1521s2 TRIM |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 32 | 1376 | 18097 | -21.619, 1.253, -0.745 | 0.0124 | crosses cellq489s1 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 73 | 19 | 48800 | 0.279, 1.903, -16.935 | 0.01129 | crosses cellq1722s2 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 23 | 653 | 13261 | -20.979, 0.928, 4.749 | 0.01104 | crosses cellq1413s1 WALL0 |
| poke | TIMBER>>WALL1 | cell:TIMBER | near | 73 | 1309 | 49647 | 38.01, 1.253, 17.336 | 0.01044 | crosses cellq769s2 WALL1 |
| poke | TIMBER>>WALL1 | cell:TIMBER | near | 72 | 424 | 47613 | -22.827, 0.928, -11.167 | 0.00985 | crosses cellq1018s1 WALL1 |
| poke | TIMBER>>WALL1 | cell:TIMBER | near | 65 | 1415 | 41013 | -21.418, 1.253, 4.708 | 0.00787 | crosses cellq915s1 WALL1 |
| poke | TRIM>>CHIMNEY | cell:TRIM | near | 73 | 575 | 49202 | -7.923, 1.151, -39.609 | 0.01694 | crosses cellq827s2 CHIMNEY |
| poke | TRIM>>CHIMNEY | cell:TRIM | mid | 73 | 575 | 49406 | -7.923, 1.151, -39.609 | 0.01694 | crosses cellq827s2 CHIMNEY |
| poke | TRIM>>CHIMNEY | cell:TRIM | near | 1 | 799 | 2329 | -13.095, 2.103, 4.68 | 0.01 | crosses cellq798s2 CHIMNEY |
| poke | TRIM>>ROOF0 | cell:TRIM | mid | 64 | 158 | 40243 | 35.811, 1.516, 12.417 | 0.02867 | crosses cellq157s2 ROOF0 |
| poke | TRIM>>ROOF0 | cell:TRIM | mid | 31 | 50 | 17362 | -12.887, 1.652, -21.087 | 0.02697 | crosses cellq1710s2 ROOF0 |
| poke | TRIM>>ROOF0 | cell:TRIM | near | 64 | 158 | 40109 | 35.811, 1.516, 12.417 | 0.02675 | crosses cellq157s2 ROOF0 |
| poke | WALL0>>CHIMNEY | cell:WALL0 | mid | 54 | 763 | 32730 | -0.945, 2.28, 8.83 | 0.031 | crosses cellq760s2 CHIMNEY |
| poke | WALL0>>CHIMNEY | cell:WALL0 | mid | 48 | 1521 | 28576 | -22.596, 2.465, 2.898 | 0.01748 | crosses cellq826s2 CHIMNEY |
| poke | WALL0>>CHIMNEY | cell:WALL0 | near | 48 | 1521 | 28452 | -22.605, 2.443, 2.912 | 0.01666 | crosses cellq826s2 CHIMNEY |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 45 | 331 | 27365 | -19.579, 0.802, 29.791 | 0.2146 | crosses cellq331s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 6 | 405 | 5251 | -19.109, 1.127, 6.165 | 0.17601 | crosses cellq405s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 35 | 332 | 20211 | -31.942, 0.802, -3.663 | 0.17468 | crosses cellq332s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 45 | 827 | 26809 | -11.82, 0.802, 26.087 | 0.15531 | crosses cellq827s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 41 | 1315 | 23496 | -17.611, 0.533, -31.442 | 0.1254 | crosses cellq1315s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 73 | 19 | 49010 | 0.477, 1.127, -18.536 | 0.04696 | crosses cellq19s2 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 7 | 457 | 6753 | -18.501, 0.858, -30.271 | 0.0665 | crosses cellq457s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | near | 65 | 139 | 41298 | 17.585, 0.897, 28.306 | 0.06621 | crosses cellq139s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | near | 42 | 166 | 24095 | 2.869, 0.897, -25.281 | 0.06032 | crosses cellq166s2 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 67 | 1579 | 43302 | 32.628, 1.547, 6.035 | 0.02571 | crosses cellq940s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 67 | 1226 | 42991 | -3.013, 1.872, 7.102 | 0.02566 | crosses cellq416s1 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 67 | 1226 | 42996 | -3.013, 2.522, 7.102 | 0.02566 | crosses cellq416s2 TIMBER |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 18 | 611 | 11196 | -13.849, 1.083, 31.575 | 0.14966 | crosses cellq611s3 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 71 | 1039 | 47514 | 25.199, 0.477, 39.024 | 0.13141 | crosses cellq1039s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 6 | 405 | 5225 | -19.491, 1.183, 5.827 | 0.11179 | crosses cellq405s2 ROOF1 |
| poke | WALL1>>TIMBER | cell:WALL1 | near | 70 | 572 | 45924 | 18.403, 0.897, -18.254 | 0.02611 | crosses cellq1202s1 TIMBER |
| poke | WALL1>>TIMBER | cell:WALL1 | near | 11 | 894 | 8728 | -7.756, 0.572, 28.48 | 0.02581 | crosses cellq518s1 TIMBER |
| poke | WALL1>>TIMBER | cell:WALL1 | near | 48 | 1406 | 28942 | -11.289, 0.897, 32.589 | 0.02497 | crosses cellq130s1 TIMBER |
| poke | WALL2>>ROOF0 | cell:WALL2 | near | 65 | 139 | 41292 | 17.631, 0.897, 28.421 | 0.06956 | crosses cellq139s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | near | 42 | 166 | 24087 | 2.942, 0.897, -25.292 | 0.06056 | crosses cellq166s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 42 | 166 | 24217 | 2.97, 0.742, -25.341 | 0.05263 | crosses cellq166s2 ROOF0 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 42 | 166 | 24262 | 3.042, 0.802, -25.458 | 0.04629 | crosses cellq166s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 17 | 32 | 10889 | -1.341, 1.127, -16.192 | 0.04117 | crosses cellq32s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 65 | 139 | 41449 | 17.842, 0.802, 28.505 | 0.03519 | crosses cellq139s2 ROOF2 |
| poke | WALL2>>TIMBER | cell:WALL2 | near | 67 | 1337 | 43651 | -6.204, 1.547, 12.727 | 0.02526 | crosses cellq1338s1 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | near | 7 | 457 | 6557 | -18.948, 0.897, -31.213 | 0.01334 | crosses cellq458s1 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | near | 17 | 32 | 10572 | -1.141, 1.222, -16.831 | 0.01121 | crosses cellq33s1 TIMBER |
| zfight | RAIL~TRIM | cell:RAIL | far | 19 | 198 | 11926 | -36.932, 0.303, -0.179 | 0.01079 | cell:TRIM |
| zfight | RAIL~TRIM | cell:RAIL | far | 45 | 331 | 27363 | -19.389, 0.628, 30.197 | 0.01037 | cell:TRIM |
| zfight | RAIL~TRIM | cell:RAIL | far | 73 | 19 | 49009 | 0.417, 0.953, -18.107 | 0.01006 | cell:TRIM |
| zfight | STONEB0~STONEB2 | cell:STONEB0 | near | 67 | 1337 | 43644 | -5.923, 0.883, 13.459 | 0 | cell:STONEB2 |
| zfight | STONEB0~STONEB2 | cell:STONEB0 | mid | 67 | 1337 | 43784 | -5.92, 0.884, 13.458 | 0 | cell:STONEB2 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 41 | 1315 | 23336 | -17.679, 0.152, -31.363 | 0.00013 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 40 | 1528 | 22644 | 21.214, 0.147, -31.643 | 0 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 67 | 1337 | 43645 | -5.993, 0.867, 13.526 | 0 | cell:STONEB0 |
| zfight | WALL1~DARK | cell:WALL1 | far | 73 | 19 | 49008 | 0.354, 1.127, -17.728 | 0.06987 | cell:DARK |
| zfight | WALL1~DARK | cell:WALL1 | far | 17 | 32 | 10885 | -1.088, 1.733, -15.818 | 0.06224 | cell:DARK |
| zfight | WALL1~DARK | cell:WALL1 | far | 17 | 32 | 10886 | -1.088, 2.383, -15.818 | 0.06224 | cell:DARK |

### hearthmoor

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | cell:STONEB0 | mid | 56 | 1379 | 41060 | 23.924, 0.458, 13.938 | 0.006 | width 40.8 mm |
| crack | gap-hidden | cell:STONEB2 | mid | 18 | 139 | 11528 | 21.629, 2.264, -17.256 | 0.00597 | width 40.6 mm |
| crack | gap-hidden | cell:ROOF2 | near | 36 | 1760 | 26176 | 19.525, 3.67, -7.084 | 0.00595 | width 40.5 mm |
| crack | gap-seethrough | cell:STONEB0 | mid | 67 | 1432 | 49429 | 10.772, 0.458, 27.236 | 0.00597 | width 40.6 mm |
| crack | gap-seethrough | cell:ROOF0 | mid | 57 | 444 | 42564 | -28.952, 1.578, -30.139 | 0.00585 | width 39.8 mm |
| crack | gap-seethrough | cell:STONEB0 | near | 39 | 446 | 27189 | -9.272, 0.525, -25.967 | 0.00581 | width 39.5 mm |
| crack | gap-subpixel | cell:ROOF0 | near | 4 | 969 | 1402 | 9.231, 1.722, 17.03 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:ROOF0 | mid | 4 | 569 | 1940 | -31.587, 0.731, -0.229 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL0 | near | 17 | 253 | 10645 | 3.474, 1.3, 1.756 | 0.002 | width 13.6 mm |
| degenerate | normal-flipped-vs-winding | cell:STONEB0 | near | 68 | 623 | 49861 | 20.732, 0.18, -30.02 | -0.23079 |  |
| degenerate | normal-flipped-vs-winding | cell:STONEB0 | near | 57 | 444 | 42211 | -29.373, 0.192, -29.996 | -0.4739 |  |
| degenerate | normal-flipped-vs-winding | cell:STONEB0 | near | 35 | 501 | 25701 | 9.18, 1.164, -5.521 | -0.68616 |  |
| degenerate | zero-area | ground:MEADOW | near | 8 | 1395 | 5115 | 7.559, 0, -30.473 | 0 |  |
| degenerate | zero-area | ground:MEADOW | mid | 8 | 1395 | 5255 | 7.559, 0, -30.473 | 0 |  |
| degenerate | zero-area | ground:MEADOW | far | 8 | 1395 | 5392 | 7.559, 0, -30.473 | 0 |  |
| floating | detached-part | cell:ROOF2 | far | 25 | 166 | 16899 | 11.938, 2.135, -15.44 | 0.08495 | 90 tris, gap 578 mm |
| floating | detached-part | cell:TIMBER | far | 64 | 196 | 47134 | 0.402, 1.565, 5.84 | 0.04384 | 2 tris, gap 298 mm |
| floating | detached-part | cell:TIMBER | far | 23 | 320 | 15564 | 13.552, 0.915, 24.173 | 0.0402 | 2 tris, gap 273 mm |
| hole | hidden | cell:CHIMNEY | far | 32 | 813 | 23532 | -19.167, 1.44, 37.898 | 1.46621 |  |
| hole | hidden | cell:CHIMNEY | far | 32 | 813 | 23533 | -19.217, 1.446, 37.936 | 1.45069 |  |
| hole | hidden | cell:ROOF0 | far | 7 | 1303 | 4730 | -16.258, 2.336, 8.498 | 1.40736 |  |
| hole | seethrough | cell:STONEB1 | far | 32 | 813 | 23508 | -20.293, 1.3, 39.641 | 1.26684 |  |
| hole | seethrough | cell:WALL2 | far | 7 | 1303 | 4708 | -14.746, 1.625, 9.569 | 1.26056 |  |
| hole | seethrough | cell:STONEB2 | mid | 25 | 166 | 16719 | 12.356, 1.5, -13.52 | 1.14126 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | far | 37 | 1280 | 27119 | -0.381, 0.789, 22.224 | 0.59596 | meets back of cell:STONEB0 |
| inverted | outer-face-into-solid | cell:STONEB2 | mid | 36 | 1760 | 26430 | 18.828, 1.5, -7.35 | 0.42603 | meets back of cell:STONEB2 |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 39 | 1429 | 27620 | -14.79, 0.54, -14.911 | 0.38237 | meets back of cell:MORTAR |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 36 | 1760 | 26429 | 18.512, 4.534, -7.902 | 0.04 | crosses cellq1761s5 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 18 | 139 | 11557 | 19.545, 2.664, -18.218 | 0.02637 | crosses cellq739s4 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | near | 25 | 451 | 17017 | 2.506, 2.041, -43.651 | 0.01595 | crosses cellq427s3 CHIMNEY |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | mid | 70 | 917 | 50948 | 17.241, 2.511, -19.221 | 0.05148 | crosses cellq1281s4 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | mid | 61 | 31 | 44499 | 31.026, 1.536, -17.796 | 0.05082 | crosses cellq1227s3 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | mid | 71 | 1596 | 52321 | -6.325, 2.511, 9.998 | 0.04015 | crosses cellq1101s3 ROOF1 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | near | 26 | 654 | 17643 | -5.198, 2.189, 21.306 | 0.01682 | crosses cellq512s3 WALL0 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | mid | 35 | 501 | 25973 | 8.679, 3.705, -4.663 | 0.0163 | crosses cellq500s3 WALL0 |
| poke | CHIMNEY>>WALL0 | cell:CHIMNEY | near | 15 | 905 | 9493 | -4.438, 2.053, -29.863 | 0.01445 | crosses cellq503s3 WALL0 |
| poke | MORTAR>>ROOF0 | cell:MORTAR | mid | 61 | 31 | 44494 | 29.661, 1.213, -17.837 | 0.05447 | crosses cellq31s3 ROOF0 |
| poke | MORTAR>>ROOF0 | cell:MORTAR | mid | 50 | 1179 | 37194 | 39.988, 5.157, -1.566 | 0.02998 | crosses cellq1179s9 ROOF0 |
| poke | MORTAR>>ROOF0 | cell:MORTAR | mid | 55 | 695 | 40446 | 34.737, 3.207, -6.028 | 0.02907 | crosses cellq695s6 ROOF0 |
| poke | MORTAR>>ROOF1 | cell:MORTAR | near | 36 | 1760 | 26204 | 18.999, 2.383, -8.157 | 0.05029 | crosses cellq1761s2 ROOF1 |
| poke | MORTAR>>ROOF1 | cell:MORTAR | mid | 21 | 1142 | 14443 | 6.065, 2.383, -1.648 | 0.05017 | crosses cellq1143s2 ROOF1 |
| poke | MORTAR>>ROOF1 | cell:MORTAR | near | 21 | 1142 | 14250 | 6.065, 2.383, -1.648 | 0.05005 | crosses cellq1143s2 ROOF1 |
| poke | MORTAR>>ROOF2 | cell:MORTAR | mid | 18 | 139 | 11548 | 20.546, 2.188, -17.251 | 0.03449 | crosses cellq139s4 ROOF2 |
| poke | MORTAR>>ROOF2 | cell:MORTAR | mid | 61 | 31 | 44490 | 29.788, 1.213, -17.825 | 0.0322 | crosses cellq31s3 ROOF2 |
| poke | MORTAR>>ROOF2 | cell:MORTAR | near | 36 | 1760 | 26213 | 19.582, 3.207, -7.597 | 0.02904 | crosses cellq1760s4 ROOF2 |
| poke | MORTAR>>TIMBER | cell:MORTAR | mid | 18 | 139 | 11555 | 20.625, 2.232, -17.295 | 0.017 | crosses cellq139s4 TIMBER |
| poke | MORTAR>>TIMBER | cell:MORTAR | mid | 61 | 31 | 44497 | 29.738, 1.257, -17.717 | 0.01588 | crosses cellq31s3 TIMBER |
| poke | MORTAR>>TIMBER | cell:MORTAR | near | 18 | 139 | 11448 | 20.625, 2.232, -17.295 | 0.00435 | crosses cellq139s4 TIMBER |
| poke | ROOF0>>MORTAR | cell:ROOF0 | near | 21 | 1142 | 14256 | 5.628, 2.332, -2.692 | 0.04727 | crosses cellq225s2 MORTAR |
| poke | ROOF0>>MORTAR | cell:ROOF0 | mid | 21 | 1142 | 14449 | 5.647, 2.311, -2.825 | 0.04726 | crosses cellq225s2 MORTAR |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 7 | 1303 | 4661 | -16.523, 2.093, 8.98 | 0.72334 | crosses cellq1181s2 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 74 | 615 | 54707 | 7.052, 1.49, 21.613 | 0.51852 | crosses cellq614s2 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 45 | 692 | 32544 | -6.408, 1.617, 32.723 | 0.49344 | crosses cellq693s2 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 1 | 862 | 679 | 31.557, 1.003, -10.223 | 0.51828 | crosses cellq863s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 8 | 1395 | 5378 | 7.228, 1.165, -30.521 | 0.47543 | crosses cellq1394s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 48 | 1066 | 35179 | 14.804, 2.309, 7.397 | 0.43835 | crosses cellq1065s2 ROOF1 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 33 | 989 | 24887 | 0.526, 2.49, 13.053 | 0.44115 | crosses cellq988s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 59 | 1654 | 43578 | -11.516, 1.963, -6.393 | 0.40237 | crosses cellq155s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 66 | 752 | 48917 | 38.17, 1.215, -8.107 | 0.37348 | crosses cellq753s2 ROOF2 |
| poke | ROOF0>>ROOF3 | cell:ROOF0 | near | 43 | 233 | 30491 | -30.641, 1.296, 10.944 | 0.0526 | crosses cellq675s2 ROOF3 |
| poke | ROOF0>>ROOF3 | cell:ROOF0 | mid | 43 | 233 | 30695 | -30.638, 1.282, 10.895 | 0.05214 | crosses cellq675s2 ROOF3 |
| poke | ROOF0>>STONEB0 | cell:ROOF0 | mid | 21 | 1142 | 14450 | 5.647, 2.311, -2.825 | 0.02325 | crosses cellq225s2 STONEB0 |
| poke | ROOF0>>STONEB0 | cell:ROOF0 | near | 21 | 1142 | 14257 | 5.628, 2.332, -2.692 | 0.01117 | crosses cellq225s2 STONEB0 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | mid | 29 | 4 | 20890 | -10.358, 1.603, -20.446 | 0.05965 | crosses cellq931s2 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 29 | 4 | 20672 | -10.217, 1.534, -20.308 | 0.05959 | crosses cellq931s2 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 8 | 55 | 5592 | -32.778, 0.924, -25.629 | 0.05934 | crosses cellq52s2 TIMBER |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 29 | 4 | 20671 | -10.217, 1.534, -20.308 | 0.0596 | crosses cellq931s2 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 29 | 4 | 20889 | -10.358, 1.603, -20.446 | 0.0596 | crosses cellq931s2 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 13 | 656 | 8230 | 2.084, 2.346, 2.212 | 0.05404 | crosses cellq657s2 WALL0 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | mid | 14 | 1414 | 9238 | 14.59, 1.129, -14.001 | 0.0447 | crosses cellq1413s1 WALL1 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | mid | 30 | 480 | 21633 | 12.464, 1.363, -9.03 | 0.04452 | crosses cellq481s1 WALL1 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | mid | 45 | 692 | 32546 | -5.848, 1.02, 33.24 | 0.03689 | crosses cellq668s1 WALL1 |
| poke | ROOF0>>WALL2 | cell:ROOF0 | mid | 72 | 502 | 53065 | -28.785, 1.215, -7.128 | 0.04863 | crosses cellq503s2 WALL2 |
| poke | ROOF0>>WALL2 | cell:ROOF0 | near | 72 | 502 | 52822 | -28.903, 1.207, -7.222 | 0.04801 | crosses cellq503s2 WALL2 |
| poke | ROOF0>>WALL2 | cell:ROOF0 | mid | 13 | 656 | 8428 | 0.877, 2.056, 2.482 | 0.04317 | crosses cellq659s1 WALL2 |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | near | 50 | 1179 | 37002 | 38.402, 1.539, -0.932 | 0.0193 | crosses cellq1139s3 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | near | 32 | 813 | 23360 | -19.445, 1.54, 37.332 | 0.01546 | crosses cellq731s3 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | near | 21 | 756 | 13897 | -36.323, 1.539, 9.463 | 0.01166 | crosses cellq700s3 CHIMNEY |
| poke | ROOF1>>MORTAR | cell:ROOF1 | mid | 41 | 1017 | 28590 | -9.406, 1.986, 7.175 | 0.04817 | crosses cellq1196s2 MORTAR |
| poke | ROOF1>>MORTAR | cell:ROOF1 | near | 41 | 1017 | 28394 | -9.313, 2.007, 7.264 | 0.04813 | crosses cellq1196s2 MORTAR |
| poke | ROOF1>>MORTAR | cell:ROOF1 | near | 36 | 1760 | 26211 | 19.031, 2.331, -8.149 | 0.04646 | crosses cellq1761s2 MORTAR |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 33 | 989 | 24893 | 0.904, 2.437, 14.565 | 0.59362 | crosses cellq345s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 8 | 1395 | 5384 | 5.894, 1.136, -31.163 | 0.58059 | crosses cellq879s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 63 | 192 | 45233 | 32.297, 1.422, -3.686 | 0.49708 | crosses cellq326s2 ROOF0 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | near | 1 | 862 | 564 | 32.272, 1.038, -9.906 | 0.1025 | crosses cellq863s2 ROOF1 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | mid | 1 | 862 | 687 | 32.354, 1.011, -9.951 | 0.10135 | crosses cellq863s2 ROOF1 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | near | 8 | 1395 | 5246 | 6.67, 1.263, -30.966 | 0.09481 | crosses cellq1394s2 ROOF1 |
| poke | ROOF1>>ROOF2 | cell:ROOF1 | near | 33 | 989 | 24759 | 0.542, 2.577, 13.784 | 0.09622 | crosses cellq988s2 ROOF2 |
| poke | ROOF1>>ROOF2 | cell:ROOF1 | near | 18 | 879 | 11892 | -23.603, 1.006, 17.588 | 0.07578 | crosses cellq876s2 ROOF2 |
| poke | ROOF1>>ROOF2 | cell:ROOF1 | mid | 33 | 989 | 24895 | 0.615, 2.538, 13.844 | 0.04979 | crosses cellq988s2 ROOF2 |
| poke | ROOF1>>STONEB0 | cell:ROOF1 | mid | 36 | 1760 | 26419 | 19.652, 2.306, -7.801 | 0.04129 | crosses cellq1268s2 STONEB0 |
| poke | ROOF1>>STONEB0 | cell:ROOF1 | near | 41 | 1017 | 28395 | -9.313, 2.007, 7.264 | 0.04098 | crosses cellq1196s2 STONEB0 |
| poke | ROOF1>>STONEB0 | cell:ROOF1 | near | 66 | 1049 | 48532 | -30.551, 1.357, 9.996 | 0.03975 | crosses cellq1048s2 STONEB0 |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 8 | 1395 | 5248 | 5.47, 0.646, -30.654 | 0.04733 | crosses cellq879s1 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 17 | 253 | 10676 | 3.622, 1.62, 3.137 | 0.04594 | crosses cellq1496s1 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 18 | 879 | 11894 | -24.251, 0.639, 16.853 | 0.0419 | crosses cellq878s1 TIMBER |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 4 | 1537 | 2337 | -25.819, 0.997, -3.753 | 0.03297 | crosses cellq876s1 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 1 | 862 | 688 | 33.289, 0.669, -10.483 | 0.03215 | crosses cellq861s1 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 8 | 1395 | 5388 | 5.556, 0.696, -30.677 | 0.0289 | crosses cellq879s1 WALL0 |
| poke | ROOF2>>MORTAR | cell:ROOF2 | mid | 21 | 1142 | 14454 | 6.227, 2.311, -1.603 | 0.04953 | crosses cellq1143s2 MORTAR |
| poke | ROOF2>>MORTAR | cell:ROOF2 | near | 21 | 1142 | 14261 | 6.116, 2.332, -1.662 | 0.04952 | crosses cellq1143s2 MORTAR |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 42 | 254 | 29578 | 3.298, 2.563, -5.562 | 0.40717 | crosses cellq253s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 45 | 692 | 32551 | -6.364, 1.354, 34.812 | 0.3784 | crosses cellq1417s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 19 | 410 | 12851 | -23.504, 1.256, 26.862 | 0.33197 | crosses cellq411s2 ROOF0 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | near | 19 | 410 | 12608 | -23.446, 1.314, 26.326 | 0.06203 | crosses cellq784s2 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | near | 30 | 744 | 21852 | -11.321, 1.323, -18.576 | 0.05042 | crosses cellq630s2 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | mid | 30 | 744 | 22013 | -11.185, 1.262, -18.624 | 0.05038 | crosses cellq630s2 ROOF1 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | near | 42 | 254 | 29404 | 3.202, 2.611, -5.505 | 0.03376 | crosses cellq255s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 42 | 254 | 29577 | 3.298, 2.563, -5.562 | 0.03351 | crosses cellq255s2 ROOF2 |
| poke | ROOF2>>STONEB0 | cell:ROOF2 | near | 21 | 1142 | 14262 | 6.116, 2.332, -1.662 | 0.04593 | crosses cellq1143s2 STONEB0 |
| poke | ROOF2>>STONEB0 | cell:ROOF2 | mid | 21 | 1142 | 14455 | 6.227, 2.311, -1.603 | 0.00814 | crosses cellq1143s2 STONEB0 |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 7 | 1303 | 4494 | -14.137, 1.621, 8.561 | 0.05948 | crosses cellq1302s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 25 | 166 | 16624 | 12.881, 1.944, -14.973 | 0.0559 | crosses cellq1071s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 30 | 744 | 21857 | -10.583, 0.965, -18.478 | 0.05009 | crosses cellq629s1 TIMBER |
| poke | ROOF2>>WALL0 | cell:ROOF2 | mid | 45 | 692 | 32554 | -6.956, 0.995, 34.356 | 0.03742 | crosses cellq695s1 WALL0 |
| poke | ROOF2>>WALL0 | cell:ROOF2 | mid | 7 | 1303 | 4671 | -14.165, 1.673, 8.657 | 0.03337 | crosses cellq1302s1 WALL0 |
| poke | ROOF2>>WALL0 | cell:ROOF2 | mid | 30 | 744 | 22017 | -10.632, 0.995, -18.55 | 0.03315 | crosses cellq629s1 WALL0 |
| poke | ROOF2>>WALL2 | cell:ROOF2 | mid | 42 | 254 | 29580 | 3.068, 1.992, -6.108 | 0.02662 | crosses cellq255s1 WALL2 |
| poke | ROOF2>>WALL2 | cell:ROOF2 | near | 42 | 254 | 29407 | 3.018, 1.945, -6.158 | 0.01869 | crosses cellq255s1 WALL2 |
| poke | STONEB0>>ROOF0 | cell:STONEB0 | mid | 18 | 139 | 11550 | 19.904, 2.242, -17.219 | 0.12158 | crosses cellq139s4 ROOF0 |
| poke | STONEB0>>ROOF0 | cell:STONEB0 | far | 41 | 862 | 28918 | -23.554, 1.269, -32.511 | 0.06829 | crosses cellq862s3 ROOF0 |
| poke | STONEB0>>ROOF0 | cell:STONEB0 | mid | 35 | 501 | 25969 | 9.355, 2.552, -5.455 | 0.05645 | crosses cellq501s3 ROOF0 |
| poke | STONEB0>>ROOF1 | cell:STONEB0 | far | 32 | 813 | 23557 | -19.53, 1.269, 38.966 | 0.13912 | crosses cellq813s3 ROOF1 |
| poke | STONEB0>>ROOF1 | cell:STONEB0 | far | 21 | 756 | 14119 | -36.229, 1.269, 10.715 | 0.11125 | crosses cellq756s3 ROOF1 |
| poke | STONEB0>>ROOF1 | cell:STONEB0 | mid | 36 | 1760 | 26412 | 19.623, 2.424, -7.628 | 0.03874 | crosses cellq1268s2 ROOF1 |
| poke | STONEB0>>ROOF2 | cell:STONEB0 | mid | 18 | 139 | 11549 | 20.538, 2.238, -17.237 | 0.06203 | crosses cellq139s4 ROOF2 |
| poke | STONEB0>>ROOF2 | cell:STONEB0 | far | 18 | 139 | 11602 | 20.329, 2.244, -17.235 | 0.0578 | crosses cellq139s4 ROOF2 |
| poke | STONEB0>>ROOF2 | cell:STONEB0 | far | 61 | 31 | 44548 | 29.993, 1.269, -18.008 | 0.05443 | crosses cellq31s3 ROOF2 |
| poke | STONEB0>>TIMBER | cell:STONEB0 | mid | 41 | 762 | 29169 | 26.642, 1.063, 28.895 | 0.09817 | crosses cellq762s3 TIMBER |
| poke | STONEB0>>TIMBER | cell:STONEB0 | mid | 28 | 55 | 19710 | -0.629, 2.038, 31.112 | 0.03365 | crosses cellq55s4 TIMBER |
| poke | STONEB0>>TIMBER | cell:STONEB0 | mid | 34 | 1369 | 25171 | 30.262, 1.063, -18.163 | 0.03259 | crosses cellq1369s3 TIMBER |
| poke | STONEB0>>WALL0 | cell:STONEB0 | near | 35 | 501 | 25817 | 9.35, 2.501, -5.498 | 0.01509 | crosses cellq501s3 WALL0 |
| poke | STONEB0>>WALL0 | cell:STONEB0 | mid | 35 | 501 | 25970 | 9.347, 2.363, -5.485 | 0.00912 | crosses cellq501s3 WALL0 |
| poke | STONEB1>>ROOF0 | cell:STONEB1 | mid | 54 | 1299 | 39300 | -31.061, 1.713, 30.227 | 0.02136 | crosses cellq1299s4 ROOF0 |
| poke | STONEB1>>ROOF0 | cell:STONEB1 | mid | 21 | 1142 | 14440 | 6.154, 2.363, -2.297 | 0.01004 | crosses cellq1142s3 ROOF0 |
| poke | STONEB1>>ROOF0 | cell:STONEB1 | near | 21 | 1142 | 14247 | 6.172, 2.501, -2.301 | 0.00902 | crosses cellq1142s3 ROOF0 |
| poke | STONEB1>>ROOF1 | cell:STONEB1 | mid | 41 | 862 | 28897 | -23.018, 1.278, -32.709 | 0.15172 | crosses cellq862s3 ROOF1 |
| poke | STONEB1>>ROOF1 | cell:STONEB1 | mid | 54 | 1299 | 39299 | -31.042, 1.912, 30.169 | 0.06194 | crosses cellq1299s4 ROOF1 |
| poke | STONEB1>>ROOF1 | cell:STONEB1 | far | 41 | 862 | 28917 | -22.724, 1.274, -32.767 | 0.05973 | crosses cellq862s3 ROOF1 |
| poke | STONEB1>>TIMBER | cell:STONEB1 | near | 21 | 1142 | 14248 | 6.17, 2.432, -2.345 | 0.00801 | crosses cellq1142s3 TIMBER |
| poke | STONEB1>>TIMBER | cell:STONEB1 | mid | 21 | 1142 | 14441 | 6.17, 2.157, -2.359 | 0.00421 | crosses cellq1142s3 TIMBER |
| poke | STONEB2>>ROOF0 | cell:STONEB2 | mid | 61 | 31 | 44495 | 29.684, 1.272, -17.828 | 0.03423 | crosses cellq31s3 ROOF0 |
| poke | STONEB2>>ROOF0 | cell:STONEB2 | far | 25 | 451 | 17196 | 1.109, 1.269, -43.423 | 0.02145 | crosses cellq451s3 ROOF0 |
| poke | STONEB2>>ROOF0 | cell:STONEB2 | mid | 18 | 139 | 11553 | 20.655, 2.253, -17.15 | 0.01553 | crosses cellq139s4 ROOF0 |
| poke | STONEB2>>ROOF1 | cell:STONEB2 | near | 36 | 1760 | 26205 | 19.005, 2.392, -8.169 | 0.04517 | crosses cellq1761s2 ROOF1 |
| poke | STONEB2>>ROOF1 | cell:STONEB2 | near | 36 | 1760 | 26200 | 18.981, 1.896, -7.298 | 0.01975 | crosses cellq1760s2 ROOF1 |
| poke | STONEB2>>ROOF1 | cell:STONEB2 | mid | 36 | 1760 | 26414 | 19.007, 2.402, -8.161 | 0.01722 | crosses cellq1761s2 ROOF1 |
| poke | STONEB2>>ROOF2 | cell:STONEB2 | mid | 18 | 139 | 11554 | 20.655, 2.253, -17.15 | 0.13569 | crosses cellq139s4 ROOF2 |
| poke | STONEB2>>ROOF2 | cell:STONEB2 | far | 25 | 451 | 17195 | 1.109, 1.269, -43.423 | 0.11109 | crosses cellq451s3 ROOF2 |
| poke | STONEB2>>ROOF2 | cell:STONEB2 | far | 25 | 166 | 16897 | 12.423, 1.92, -13.698 | 0.07869 | crosses cellq166s2 ROOF2 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 4 | 969 | 1587 | 8.857, 1.583, 17.319 | 0.15159 | crosses cellq969s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 68 | 623 | 50155 | 20.749, 0.933, -29.683 | 0.14611 | crosses cellq623s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 64 | 196 | 47055 | 0.091, 1.927, 6.502 | 0.14183 | crosses cellq196s2 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 36 | 1676 | 26715 | -18.504, 1.243, 6.418 | 0.35604 | crosses cellq1676s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 8 | 1395 | 5372 | 5.916, 0.613, -30.32 | 0.3466 | crosses cellq1395s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 4 | 1537 | 2320 | -25.493, 0.938, -3.634 | 0.32636 | crosses cellq1537s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | mid | 25 | 166 | 16772 | 12.376, 1.893, -14.103 | 0.2301 | crosses cellq166s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 19 | 410 | 12908 | -22.77, 0.957, 26.609 | 0.14021 | crosses cellq410s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 25 | 166 | 16896 | 12.225, 1.932, -14.156 | 0.08921 | crosses cellq166s2 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 65 | 1413 | 48107 | -11.082, 1.534, 8.183 | 0.16965 | crosses cellq1411s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 10 | 1517 | 6124 | -1.425, 2.184, 5.442 | 0.16823 | crosses cellq1518s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 10 | 1517 | 6122 | -2.213, 2.077, 4.455 | 0.15077 | crosses cellq1519s2 TIMBER |
| poke | TIMBER>>WALL2 | cell:TIMBER | near | 7 | 1303 | 4479 | -15.228, 1.604, 8.978 | 0.08327 | crosses cellq1303s2 WALL2 |
| poke | TIMBER>>WALL2 | cell:TIMBER | mid | 7 | 1303 | 4657 | -15.384, 1.597, 8.764 | 0.03575 | crosses cellq1303s2 WALL2 |
| poke | TIMBER>>WALL2 | cell:TIMBER | near | 45 | 692 | 32389 | -6.509, 0.942, 33.69 | 0.01135 | crosses cellq692s2 WALL2 |
| poke | WALL0>>CHIMNEY | cell:WALL0 | mid | 26 | 654 | 17780 | -5.205, 2.244, 21.283 | 0.00862 | crosses cellq655s3 CHIMNEY |
| poke | WALL0>>CHIMNEY | cell:WALL0 | near | 26 | 654 | 17645 | -5.185, 2.222, 21.277 | 0.00803 | crosses cellq655s3 CHIMNEY |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 1 | 862 | 709 | 32.201, 0.477, -10.968 | 0.17416 | crosses cellq862s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 21 | 1142 | 14526 | 6.483, 1.846, -2.749 | 0.11075 | crosses cellq1142s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 8 | 1395 | 5436 | 6.463, 0.477, -29.998 | 0.09406 | crosses cellq1395s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 66 | 1049 | 48762 | -30.052, 0.802, 9.536 | 0.23419 | crosses cellq1049s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 33 | 989 | 24883 | 1.487, 1.863, 13.59 | 0.05373 | crosses cellq989s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | near | 33 | 989 | 24747 | 1.508, 1.907, 13.68 | 0.05356 | crosses cellq989s2 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 30 | 744 | 21990 | -10.362, 0.888, -19.49 | 0.12124 | crosses cellq744s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 42 | 254 | 29639 | 3.617, 1.777, -6.237 | 0.09504 | crosses cellq254s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 25 | 166 | 16898 | 12.672, 1.777, -14.383 | 0.0871 | crosses cellq166s2 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 42 | 254 | 29568 | 3.754, 1.863, -6.173 | 0.01092 | crosses cellq254s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 42 | 254 | 29395 | 3.676, 1.907, -6.167 | 0.00545 | crosses cellq254s2 TIMBER |
| poke | WALL0>>WALL2 | cell:WALL0 | mid | 7 | 1303 | 4656 | -15.271, 1.538, 8.926 | 0.05608 | crosses cellq1303s2 WALL2 |
| poke | WALL0>>WALL2 | cell:WALL0 | near | 7 | 1303 | 4478 | -15.231, 1.538, 8.98 | 0.03014 | crosses cellq1303s2 WALL2 |
| poke | WALL1>>ROOF0 | cell:WALL1 | mid | 10 | 1457 | 7052 | 4.013, 1.213, 20.407 | 0.05373 | crosses cellq1457s2 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 33 | 989 | 24741 | 1.528, 1.907, 13.77 | 0.05146 | crosses cellq989s2 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 10 | 1457 | 6916 | 4.051, 1.257, 20.443 | 0.0511 | crosses cellq1457s2 ROOF0 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 41 | 1017 | 28685 | -9.854, 1.452, 7.869 | 0.21138 | crosses cellq1017s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 33 | 989 | 24876 | 1.576, 1.777, 13.996 | 0.04297 | crosses cellq989s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 41 | 1017 | 28580 | -9.809, 1.452, 7.907 | 0.04217 | crosses cellq1017s2 ROOF1 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 7 | 1303 | 4755 | -14.879, 1.452, 9.407 | 0.13372 | crosses cellq1303s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 30 | 744 | 21997 | -10.51, 0.888, -19.4 | 0.12537 | crosses cellq744s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 45 | 692 | 32608 | -6.229, 0.802, 34.036 | 0.11652 | crosses cellq692s2 ROOF0 |
| poke | WALL2>>ROOF1 | cell:WALL2 | near | 19 | 410 | 12582 | -22.703, 0.932, 26.454 | 0.02668 | crosses cellq410s2 ROOF1 |
| poke | WALL2>>ROOF1 | cell:WALL2 | mid | 19 | 410 | 12827 | -22.735, 0.888, 26.494 | 0.02322 | crosses cellq410s2 ROOF1 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 19 | 410 | 12906 | -22.771, 0.802, 26.61 | 0.13949 | crosses cellq410s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 21 | 1142 | 14524 | 6.659, 1.846, -2.379 | 0.10491 | crosses cellq1142s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | near | 7 | 1303 | 4474 | -15.113, 1.582, 9.123 | 0.03306 | crosses cellq1303s2 ROOF2 |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 7 | 1303 | 4653 | -14.971, 1.538, 8.992 | 0.01263 | crosses cellq1303s2 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 30 | 744 | 22000 | -10.415, 0.888, -19.219 | 0.01219 | crosses cellq744s2 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 45 | 692 | 32538 | -6.545, 0.888, 33.864 | 0.0118 | crosses cellq692s2 TIMBER |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | near | 48 | 1066 | 35035 | 14.409, 2.281, 7.039 | 0.05734 | cell:ROOF1 |
| zfight | ROOF0~ROOF1 | cell:ROOF0 | near | 4 | 1537 | 2176 | -25.166, 1.329, -4.16 | 0.0416 | cell:ROOF1 |
| zfight | ROOF0~ROOF2 | cell:ROOF0 | mid | 13 | 656 | 8418 | 0.877, 2.056, 2.482 | 0.11969 | cell:ROOF2 |
| zfight | ROOF0~ROOF2 | cell:ROOF0 | near | 13 | 656 | 8221 | 1.025, 2.212, 2.286 | 0.10462 | cell:ROOF2 |
| zfight | ROOF0~ROOF2 | cell:ROOF0 | mid | 66 | 752 | 49145 | 37.677, 0.762, -8.341 | 0.07656 | cell:ROOF2 |
| zfight | ROOF2~ROOF0 | cell:ROOF2 | mid | 19 | 410 | 12824 | -23.066, 1.025, 26.914 | 0.03966 | cell:ROOF0 |
| zfight | STONEB0~STEP | cell:STONEB0 | mid | 68 | 623 | 50152 | 20.699, 0.167, -30.123 | 0.00036 | cell:STEP |
| zfight | STONEB0~STEP | cell:STONEB0 | mid | 35 | 501 | 25967 | 8.597, 1.256, -5.454 | 0.00007 | cell:STEP |
| zfight | STONEB0~STEP | cell:STONEB0 | mid | 56 | 160 | 41654 | 5.366, 0.845, -10.912 | 0.00004 | cell:STEP |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 33 | 989 | 24739 | 1.515, 1.198, 13.654 | 0.00001 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 19 | 410 | 12579 | -22.693, 0.455, 26.451 | 0.00009 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 36 | 1760 | 26198 | 18.986, 1.5, -7.298 | 0.00009 | cell:STONEB0 |
| zfight | STONE~WALL0 | ground:STONE | near | 47 | 772 | 33990 | 34.145, 0.123, -0.824 | 0.00167 | cell:WALL0 |
| zfight | WALL1~GLASS | cell:WALL1 | far | 4 | 1537 | 2369 | -25.692, 0.628, -3.664 | 0.00715 | cell:GLASS |

### oasis

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | ground:STONE | near | 54 | 1508 | 20656 | -0.38, 1.383, -2.894 | 0.00597 | width 40.6 mm |
| crack | gap-hidden | ground:STONE | near | 54 | 1508 | 20661 | -0.38, 1.383, -2.894 | 0.00597 | width 40.6 mm |
| crack | gap-hidden | ground:STONE | mid | 54 | 1508 | 20708 | -0.38, 1.383, -2.894 | 0.00597 | width 40.6 mm |
| crack | gap-seethrough | ground:PLANK | near | 67 | 361 | 26540 | 43.034, 0.068, -4.512 | 0.00441 | width 30.0 mm |
| crack | gap-seethrough | ground:PLANK | mid | 67 | 361 | 26730 | 43.034, 0.068, -4.512 | 0.00441 | width 30.0 mm |
| crack | gap-seethrough | ground:PLANK | near | 67 | 361 | 26531 | 43.116, 0.068, -4.314 | 0.00439 | width 29.9 mm |
| crack | gap-subpixel | ground:DARK | near | 73 | 1043 | 29630 | -29.336, 0.188, -24.475 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | ground:DARK | mid | 73 | 1043 | 29764 | -29.336, 0.188, -24.475 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL0 | near | 48 | 880 | 18314 | -4.013, 1.3, -18.328 | 0.00199 | width 13.6 mm |
| degenerate | zero-area | ground:ROAD | near | 1 | 156 | 368 | -27.031, 0.196, 24.601 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 1 | 156 | 369 | -26.293, 0.339, 23.563 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 1 | 156 | 370 | -26.4, 0.335, 23.716 | 0 |  |
| floating | detached-part | cell:ROOF3 | near | 48 | 162 | 18629 | 1.689, 1.944, 5.127 | 0.05229 | 148 tris, gap 356 mm |
| floating | detached-part | cell:WALL0 | mid | 30 | 524 | 12298 | 18.097, 3.779, -19.334 | 0.0442 | 24 tris, gap 301 mm |
| floating | detached-part | cell:WALL2 | near | 72 | 896 | 29267 | -46.375, 3.454, -8.766 | 0.0427 | 24 tris, gap 290 mm |
| hole | hidden | cell:WALL1 | far | 4 | 761 | 1930 | 4.183, 2.275, 9.739 | 1.39978 |  |
| hole | hidden | cell:WALL1 | far | 30 | 524 | 12341 | 18.566, 2.275, -18.92 | 1.38216 |  |
| hole | hidden | cell:WALL1 | far | 30 | 524 | 12328 | 18.734, 0.975, -19.086 | 1.37371 |  |
| hole | seethrough | cell:WALL1 | far | 61 | 257 | 24029 | 18.183, 1.95, 16.822 | 1.54053 |  |
| hole | seethrough | cell:WALL1 | far | 30 | 524 | 12342 | 18.646, 2.275, -18.985 | 1.40539 |  |
| hole | seethrough | cell:WALL1 | far | 4 | 761 | 1931 | 4.183, 2.925, 9.739 | 1.39978 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | far | 10 | 1660 | 4735 | 10.512, 0.046, -29.974 | 0.4593 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:STONEB0 | far | 32 | 1391 | 13980 | -11.095, 1.021, 6.071 | 0.45305 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 14 | 1132 | 6664 | -1.81, 0.464, -32.669 | 0.37915 | meets back of cell:WALL0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 8 | 841 | 3989 | -23.144, 2.817, -8.294 | 0.10968 | crosses cellq841s5 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | near | 46 | 777 | 17922 | -5.097, 1.257, 27.013 | 0.08323 | crosses cellq777s3 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | near | 34 | 1022 | 14794 | 27.89, 1.257, 18.524 | 0.08081 | crosses cellq1022s3 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | near | 63 | 487 | 24732 | -23.58, 2.557, 0.608 | 0.09045 | crosses cellq487s4 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | near | 61 | 257 | 23929 | 18.062, 1.907, 16.94 | 0.04149 | crosses cellq257s3 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 8 | 841 | 4037 | -22.851, 2.058, -8.297 | 0.0338 | crosses cellq841s4 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 12 | 1022 | 6277 | 13.193, 0.802, 29.303 | 0.15518 | crosses cellq1022s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 12 | 1022 | 6226 | 13.213, 0.888, 29.468 | 0.13063 | crosses cellq1022s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | near | 12 | 1022 | 6171 | 13.227, 0.932, 29.577 | 0.03362 | crosses cellq1022s2 ROOF2 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 48 | 162 | 18628 | 0.415, 3.207, 5.277 | 0.06634 | crosses cellq162s4 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 52 | 69 | 20149 | 7.486, 2.882, 30.901 | 0.05919 | crosses cellq69s5 ROOF0 |
| poke | WALL1>>ROOF1 | cell:WALL1 | near | 30 | 524 | 12235 | 18.841, 2.232, -18.913 | 0.0458 | crosses cellq524s4 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | near | 6 | 361 | 2769 | -21.346, 1.582, -11.913 | 0.03986 | crosses cellq361s3 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 4 | 761 | 1899 | 4.096, 2.762, 9.778 | 0.01707 | crosses cellq761s4 ROOF1 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 24 | 1117 | 10303 | -16.963, 2.815, -26.836 | 0.10848 | crosses cellq1117s5 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 59 | 1576 | 22793 | 17.219, 2.165, -17.37 | 0.06405 | crosses cellq1576s4 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | near | 24 | 1117 | 10253 | -16.961, 2.885, -26.837 | 0.05451 | crosses cellq1117s5 ROOF0 |
| poke | WALL2>>ROOF1 | cell:WALL2 | far | 16 | 160 | 8069 | 4.539, 1.408, 35.799 | 0.03498 | crosses cellq160s3 ROOF1 |
| poke | WALL2>>ROOF1 | cell:WALL2 | far | 8 | 841 | 4036 | -23.069, 2.058, -7.948 | 0.03463 | crosses cellq841s4 ROOF1 |
| poke | WALL2>>ROOF1 | cell:WALL2 | mid | 16 | 160 | 8017 | 4.76, 1.517, 35.768 | 0.03201 | crosses cellq160s3 ROOF1 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 1 | 540 | 785 | -19.799, 0.802, -16.47 | 0.16577 | crosses cellq540s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 24 | 1117 | 10358 | -17.087, 2.058, -26.954 | 0.15286 | crosses cellq1117s4 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | mid | 1 | 540 | 732 | -19.835, 0.888, -16.282 | 0.15173 | crosses cellq540s2 ROOF2 |
| poke | WALL2>>WALL0 | cell:WALL2 | mid | 59 | 1576 | 22794 | 17.219, 2.165, -17.37 | 0.00996 | crosses cellq1576s4 WALL0 |
| poke | WALL2>>WALL0 | cell:WALL2 | mid | 24 | 1117 | 10304 | -16.963, 2.815, -26.836 | 0.00986 | crosses cellq1117s5 WALL0 |
| poke | WALL2>>WALL0 | cell:WALL2 | near | 24 | 1117 | 10254 | -16.961, 2.885, -26.837 | 0.00843 | crosses cellq1117s5 WALL0 |
| zfight | DOOR~IRON | cell:DOOR | near | 59 | 1576 | 22699 | 17.382, 0.596, -17.074 | 0.00038 | cell:IRON |
| zfight | DOOR~IRON | cell:DOOR | mid | 59 | 1576 | 22790 | 17.382, 0.596, -17.074 | 0.00038 | cell:IRON |
| zfight | ROOF0~ROOF2 | cell:ROOF0 | near | 52 | 69 | 20146 | 7.492, 2.269, 30.897 | 0.00672 | cell:ROOF2 |
| zfight | ROOF0~ROOF2 | cell:ROOF0 | near | 48 | 162 | 18626 | 0.418, 2.594, 5.271 | 0.00621 | cell:ROOF2 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | near | 48 | 880 | 18386 | -4.144, 1.944, -18.725 | 0.0028 | cell:ROOF2 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | near | 66 | 458 | 26166 | -0.963, 2.269, -28.623 | 0.00199 | cell:ROOF2 |
| zfight | ROOF1~ROOF2 | cell:ROOF1 | near | 38 | 620 | 15857 | 2.057, 1.619, -26.12 | 0.00156 | cell:ROOF2 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 30 | 524 | 12233 | 18.295, 0.455, -19.608 | 0.00024 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 52 | 69 | 20145 | 7.998, 0.455, 31.332 | 0.00021 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 34 | 930 | 14976 | 25.253, 0.455, -6.193 | 0.0002 | cell:STONEB0 |
| zfight | STONE~WALL0 | ground:STONE | near | 55 | 1185 | 20899 | -5.549, 1.118, 5.39 | 0.00235 | cell:WALL0 |
| zfight | STONE~WALL0 | ground:STONE | near | 67 | 1070 | 27095 | -2.858, 0.76, -14.254 | 0.0021 | cell:WALL0 |
| zfight | STONE~WALL0 | ground:STONE | mid | 55 | 1185 | 20947 | -6.069, 1.11, 4.647 | 0.00106 | cell:WALL0 |
| zfight | WALL0~WALL2 | cell:WALL0 | near | 16 | 160 | 7956 | 4.959, 2.99, 35.516 | 0.00406 | cell:WALL2 |
| zfight | WALL0~WALL2 | cell:WALL0 | mid | 16 | 160 | 8016 | 4.959, 2.99, 35.516 | 0.00406 | cell:WALL2 |
| zfight | WALL0~WALL2 | cell:WALL0 | near | 65 | 1386 | 26025 | 35.371, 2.014, 23.661 | 0.00277 | cell:WALL2 |

### frostfjord

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | ground:SIDEWALK | near | 1 | 833 | 369 | 0.129, 0.897, 11.911 | 0.006 | width 40.8 mm |
| crack | gap-hidden | ground:SIDEWALK | mid | 1 | 833 | 568 | 0.129, 0.897, 11.911 | 0.006 | width 40.8 mm |
| crack | gap-hidden | ground:SIDEWALK | far | 1 | 833 | 649 | 0.129, 0.897, 11.911 | 0.006 | width 40.8 mm |
| crack | gap-seethrough | ground:STONE | near | 22 | 1702 | 11376 | -10.301, 0.067, -37.783 | 0.006 | width 40.8 mm |
| crack | gap-seethrough | ground:STONE | near | 22 | 1702 | 11393 | -10.414, 0.067, -38.533 | 0.006 | width 40.8 mm |
| crack | gap-seethrough | ground:STONE | mid | 22 | 1702 | 11435 | -10.301, 0.067, -37.783 | 0.006 | width 40.8 mm |
| crack | gap-subpixel | cell:ROOF0 | near | 6 | 89 | 3061 | 23.687, 1.236, 14.692 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:ROOF0 | mid | 6 | 89 | 3230 | 23.687, 1.236, 14.692 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:ROOF0 | near | 11 | 48 | 6997 | -28.202, 2.705, 27.949 | 0.002 | width 13.6 mm |
| degenerate | zero-area | ground:ROAD | near | 21 | 573 | 10824 | -28.586, 0.298, 3.294 | 0 |  |
| degenerate | zero-area | ground:CURB | near | 21 | 573 | 10825 | -28.586, 0.338, 3.294 | 0 |  |
| degenerate | zero-area | ground:CURB | near | 21 | 573 | 10826 | -28.96, 0.257, 3.057 | 0 |  |
| floating | detached-part | stilt:DARK | far | 69 | 460 | 41374 | -11.685, 0.43, 32.145 | 0.1515 | 64 tris, gap 1030 mm |
| floating | detached-part | cell:PLANK | far | 7 | 543 | 3922 | 26.593, 0.482, -28.967 | 0.1 | 12 tris, gap 680 mm |
| floating | detached-part | cell:PLANK | far | 7 | 543 | 3923 | 26.473, 0.337, -29.186 | 0.1 | 12 tris, gap 680 mm |
| hole | hidden | cell:DARK | far | 34 | 681 | 20760 | 1.332, 1.826, -6.191 | 1.59374 |  |
| hole | hidden | cell:DARK | far | 34 | 681 | 20763 | 1.332, 2.476, -6.191 | 1.59374 |  |
| hole | hidden | cell:STONEB0 | near | 2 | 524 | 1029 | -14.174, 0.85, -4.552 | 1.41747 |  |
| hole | seethrough | cell:STONEB0 | near | 17 | 317 | 9014 | 20.929, 0.525, 19.76 | 1.14874 |  |
| hole | seethrough | cell:STONEB0 | mid | 17 | 317 | 9123 | 20.929, 0.525, 19.76 | 1.14874 |  |
| hole | seethrough | ground:ROAD | near | 61 | 1372 | 35551 | -8.372, 0.305, -29.246 | 1.12935 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | far | 47 | 902 | 29085 | -11.5, 0.464, 33.73 | 0.56208 | meets back of cell:STONEB0 |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 45 | 1322 | 27287 | 2.056, 1.4, 7.136 | 0.44359 | meets back of cell:WALL0 |
| inverted | outer-face-into-solid | cell:STONEB0 | far | 61 | 75 | 36176 | 14.367, 0.74, 9.616 | 0.43338 | meets back of cell:STONEB0 |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 34 | 1280 | 20185 | 0.69, 7.409, 31.116 | 0.0609 | crosses cellq1278s10 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 36 | 573 | 20961 | -5.29, 2.509, -11.033 | 0.05787 | crosses cellq574s2 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 25 | 401 | 13950 | 30.128, 1.804, 5.343 | 0.05552 | crosses cellq402s2 CHIMNEY |
| poke | CHIMNEY>>TIMBER | cell:CHIMNEY | mid | 7 | 942 | 4300 | -19.962, 2.158, -20.505 | 0.02565 | crosses cellq943s2 TIMBER |
| poke | CHIMNEY>>TIMBER | cell:CHIMNEY | mid | 43 | 718 | 25180 | 22.463, 1.969, 21.698 | 0.02145 | crosses cellq717s2 TIMBER |
| poke | CHIMNEY>>TIMBER | cell:CHIMNEY | mid | 12 | 1429 | 7692 | -24.264, 1.537, 7.545 | 0.02127 | crosses cellq646s2 TIMBER |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 2 | 265 | 1300 | 32.605, 2.142, 5.427 | 0.29012 | crosses cellq266s3 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 41 | 748 | 23353 | -25.892, 1.642, -20.338 | 0.09874 | crosses cellq589s2 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 41 | 748 | 23260 | -25.81, 1.693, -20.32 | 0.09853 | crosses cellq589s2 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 41 | 748 | 23348 | -26.321, 1.647, -20.005 | 0.49294 | crosses cellq589s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 41 | 748 | 23255 | -26.381, 1.7, -19.879 | 0.31333 | crosses cellq589s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | near | 67 | 474 | 39857 | 4.557, 1.295, -27.962 | 0.07346 | crosses cellq1474s2 ROOF1 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 64 | 775 | 38963 | 3.177, 2.299, -30.642 | 0.04209 | crosses cellq437s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 64 | 775 | 38809 | 3.172, 2.405, -30.568 | 0.02214 | crosses cellq437s2 ROOF2 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | near | 64 | 775 | 38808 | 3.253, 2.342, -30.568 | 0.01272 | crosses cellq772s2 ROOF2 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | mid | 68 | 114 | 40638 | -8.719, 5.225, 0.351 | 0.08085 | crosses cellq964s6 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 50 | 234 | 29977 | 5.168, 2.725, -6.321 | 0.06712 | crosses cellq235s2 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | mid | 34 | 681 | 20719 | 1.214, 7.568, -5.029 | 0.06565 | crosses cellq680s9 TIMBER |
| poke | ROOF0>>WALL0 | cell:ROOF0 | near | 2 | 265 | 1305 | 31.988, 1.832, 5.691 | 0.04828 | crosses cellq266s3 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 2 | 265 | 1563 | 32.102, 1.984, 5.607 | 0.04827 | crosses cellq266s3 WALL0 |
| poke | ROOF0>>WALL0 | cell:ROOF0 | mid | 34 | 681 | 20717 | 0.56, 8.772, -6.013 | 0.02075 | crosses cellq682s10 WALL0 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | mid | 2 | 265 | 1561 | 33.066, 1.448, 5.96 | 0.03223 | crosses cellq379s2 WALL1 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | near | 67 | 474 | 39859 | 4.846, 0.964, -28.968 | 0.01291 | crosses cellq576s1 WALL1 |
| poke | ROOF0>>WALL1 | cell:ROOF0 | near | 2 | 265 | 1303 | 33.112, 1.298, 6.104 | 0.00864 | crosses cellq379s2 WALL1 |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | near | 60 | 1302 | 35092 | 2.674, 4.045, 9.33 | 0.0202 | crosses cellq791s5 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | mid | 60 | 1302 | 35233 | 2.674, 4.045, 9.33 | 0.01961 | crosses cellq791s5 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | mid | 7 | 543 | 3828 | 27.559, 1.77, -28.025 | 0.01186 | crosses cellq540s3 CHIMNEY |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 41 | 748 | 23355 | -25.205, 1.489, -21.094 | 0.46186 | crosses cellq672s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | far | 7 | 543 | 3921 | 26.55, 1.806, -28.095 | 0.10795 | crosses cellq543s4 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | far | 45 | 821 | 26433 | 21.208, 1.481, -11.008 | 0.08106 | crosses cellq821s3 ROOF0 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | near | 41 | 748 | 23264 | -25.696, 1.693, -20.404 | 0.09764 | crosses cellq589s2 ROOF1 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | mid | 41 | 748 | 23357 | -25.683, 1.642, -20.493 | 0.09743 | crosses cellq589s2 ROOF1 |
| poke | ROOF1>>ROOF1 | cell:ROOF1 | mid | 41 | 748 | 23356 | -25.205, 1.489, -21.094 | 0.04915 | crosses cellq1167s2 ROOF1 |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 41 | 748 | 23266 | -25.481, 0.971, -21.687 | 0.05136 | crosses cellq672s1 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | mid | 41 | 748 | 23358 | -25.498, 1.022, -21.594 | 0.0246 | crosses cellq672s1 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | mid | 13 | 1228 | 8120 | 27.708, 1.693, -16.407 | 0.0143 | crosses cellq1229s2 TIMBER |
| poke | ROOF1>>WALL0 | cell:ROOF1 | far | 63 | 873 | 38670 | 30.332, 1.753, -12.499 | 0.22588 | crosses cellq873s3 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | mid | 63 | 873 | 38600 | 30.301, 1.744, -12.578 | 0.11706 | crosses cellq873s3 WALL0 |
| poke | ROOF1>>WALL0 | cell:ROOF1 | near | 60 | 1302 | 35090 | 2.152, 4.358, 9.442 | 0.02922 | crosses cellq1302s6 WALL0 |
| poke | ROOF2>>CHIMNEY | cell:ROOF2 | near | 45 | 1158 | 26835 | 9.092, 1.445, -25.381 | 0.00765 | crosses cellq948s2 CHIMNEY |
| poke | ROOF2>>CHIMNEY | cell:ROOF2 | mid | 45 | 1158 | 27044 | 9.092, 1.445, -25.381 | 0.00538 | crosses cellq948s2 CHIMNEY |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | near | 26 | 1091 | 14459 | 0.163, 2.766, -4.662 | 0.11874 | crosses cellq1088s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 26 | 1091 | 14602 | 0.037, 2.647, -4.619 | 0.08003 | crosses cellq1088s2 ROOF0 |
| poke | ROOF2>>ROOF0 | cell:ROOF2 | mid | 26 | 1091 | 14603 | 0.037, 2.647, -4.619 | 0.0749 | crosses cellq1089s2 ROOF0 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | far | 45 | 1158 | 27120 | 9.734, 1.481, -24.85 | 0.01492 | crosses cellq1158s3 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | near | 45 | 1158 | 26834 | 9.705, 1.569, -24.791 | 0.01195 | crosses cellq1158s3 ROOF1 |
| poke | ROOF2>>ROOF1 | cell:ROOF2 | mid | 45 | 1158 | 27043 | 9.692, 1.518, -24.791 | 0.00849 | crosses cellq1158s3 ROOF1 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 26 | 1091 | 14601 | 0.037, 2.647, -4.619 | 0.04668 | crosses cellq1090s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | mid | 45 | 1158 | 27040 | 10.084, 0.958, -24.984 | 0.00921 | crosses cellq1158s2 ROOF2 |
| poke | ROOF2>>ROOF2 | cell:ROOF2 | near | 45 | 1158 | 26830 | 10.064, 0.961, -24.984 | 0.00748 | crosses cellq1158s2 ROOF2 |
| poke | ROOF2>>TIMBER | cell:ROOF2 | mid | 26 | 1091 | 14607 | -0.47, 1.763, -4.693 | 0.04627 | crosses cellq1090s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | near | 26 | 1091 | 14465 | -0.514, 1.641, -4.76 | 0.04626 | crosses cellq1090s1 TIMBER |
| poke | ROOF2>>TIMBER | cell:ROOF2 | mid | 26 | 1091 | 14605 | 0.047, 1.763, -3.885 | 0.04436 | crosses cellq1088s1 TIMBER |
| poke | ROOF2>>WALL0 | cell:ROOF2 | near | 26 | 1091 | 14462 | 0.09, 1.641, -3.816 | 0.01676 | crosses cellq1088s1 WALL0 |
| poke | ROOF2>>WALL0 | cell:ROOF2 | mid | 26 | 1091 | 14604 | 0.047, 1.763, -3.885 | 0.00857 | crosses cellq1088s1 WALL0 |
| poke | ROOF2>>WALL1 | cell:ROOF2 | near | 60 | 1302 | 35075 | 2.09, 2.425, 8.604 | 0.0223 | crosses cellq1302s3 WALL1 |
| poke | ROOF2>>WALL1 | cell:ROOF2 | mid | 60 | 1302 | 35219 | 2.028, 2.404, 8.588 | 0.01734 | crosses cellq1302s3 WALL1 |
| poke | ROOF2>>WALL2 | cell:ROOF2 | near | 26 | 1091 | 14464 | -0.514, 1.641, -4.76 | 0.01548 | crosses cellq1090s1 WALL2 |
| poke | ROOF2>>WALL2 | cell:ROOF2 | mid | 26 | 1091 | 14606 | -0.47, 1.763, -4.693 | 0.00765 | crosses cellq1090s1 WALL2 |
| poke | ROOF3>>TIMBER | cell:ROOF3 | far | 60 | 1302 | 35272 | 1.469, 2.513, 9.056 | 0.02565 | crosses cellq1302s3 TIMBER |
| poke | ROOF3>>TIMBER | cell:ROOF3 | mid | 60 | 1302 | 35224 | 0.996, 2.446, 9.407 | 0.01494 | crosses cellq1302s3 TIMBER |
| poke | ROOF3>>TIMBER | cell:ROOF3 | near | 60 | 1302 | 35080 | 0.993, 2.456, 9.433 | 0.01279 | crosses cellq1302s3 TIMBER |
| poke | ROOF3>>WALL0 | cell:ROOF3 | mid | 60 | 1302 | 35223 | 0.996, 2.446, 9.407 | 0.06359 | crosses cellq1302s3 WALL0 |
| poke | ROOF3>>WALL0 | cell:ROOF3 | near | 60 | 1302 | 35079 | 0.993, 2.456, 9.433 | 0.00726 | crosses cellq1302s3 WALL0 |
| poke | TIMBER>>CHIMNEY | cell:TIMBER | mid | 9 | 1 | 6167 | -20.161, 1.496, 1.898 | 0.01756 | crosses cellq0s2 CHIMNEY |
| poke | TIMBER>>CHIMNEY | cell:TIMBER | mid | 7 | 942 | 4298 | -20.066, 2.001, -20.61 | 0.01621 | crosses cellq943s2 CHIMNEY |
| poke | TIMBER>>CHIMNEY | cell:TIMBER | mid | 24 | 573 | 12591 | 29.433, 6.492, -11.462 | 0.01448 | crosses cellq1041s9 CHIMNEY |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 67 | 474 | 40103 | 5.504, 0.913, -28.05 | 0.13697 | crosses cellq474s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 41 | 748 | 23414 | -26.508, 0.957, -20.922 | 0.08636 | crosses cellq748s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 29 | 253 | 17389 | -18.67, 0.957, -15.564 | 0.07122 | crosses cellq253s2 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 41 | 748 | 23342 | -26.127, 0.918, -21.26 | 0.46328 | crosses cellq748s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 16 | 954 | 8892 | -1.36, 1.607, -2.394 | 0.3566 | crosses cellq954s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | mid | 60 | 1213 | 35526 | 3.176, 1.568, 14.208 | 0.34064 | crosses cellq1213s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 28 | 468 | 16504 | -18.292, 1.263, -18.192 | 0.1617 | crosses cellq468s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 38 | 170 | 23045 | -23.063, 0.938, 7.23 | 0.15637 | crosses cellq170s2 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 17 | 317 | 9248 | 21.13, 0.957, 19.705 | 0.06032 | crosses cellq317s2 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 71 | 1616 | 43525 | -0.958, 1.524, -21.936 | 0.28443 | crosses cellq1615s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 25 | 1345 | 13441 | 1.69, 2.251, 6.105 | 0.21063 | crosses cellq523s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 69 | 1027 | 41661 | -22.826, 1.926, -16.459 | 0.21028 | crosses cellq125s3 TIMBER |
| poke | TIMBER>>WALL0 | cell:TIMBER | mid | 63 | 873 | 38602 | 30.327, 1.684, -12.666 | 0.06266 | crosses cellq873s3 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 30 | 1226 | 18416 | 9.668, 1.223, 14.909 | 0.049 | crosses cellq1226s2 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | mid | 17 | 317 | 9210 | 21.57, 0.805, 19.679 | 0.04821 | crosses cellq317s2 WALL0 |
| poke | TIMBER>>WALL1 | cell:TIMBER | near | 60 | 1302 | 35077 | 2.22, 2.531, 8.661 | 0.01136 | crosses cellq1302s3 WALL1 |
| poke | TIMBER>>WALL1 | cell:TIMBER | mid | 60 | 1302 | 35221 | 2.148, 2.546, 8.716 | 0.00779 | crosses cellq1302s3 WALL1 |
| poke | TIMBER>>WALL2 | stilt:TIMBER | mid | 26 | 1223 | 15045 | 17.274, 0.618, 33.488 | 0.0109 | crosses cellq1223s2 WALL2 |
| poke | TIMBER>>WALL2 | stilt:TIMBER | near | 26 | 1223 | 14866 | 17.253, 0.593, 33.413 | 0.00442 | crosses cellq1223s2 WALL2 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 22 | 577 | 11265 | 29.748, 0.825, -19.575 | 0.09635 | crosses cellq577s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | near | 70 | 1374 | 42287 | 7.258, 1.25, 12.989 | 0.09041 | crosses cellq1374s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | far | 2 | 524 | 1134 | -14.409, 1.15, -4.5 | 0.07308 | crosses cellq524s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | near | 41 | 748 | 23252 | -26.276, 0.925, -21.117 | 0.05062 | crosses cellq748s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 41 | 748 | 23345 | -26.302, 0.825, -21.095 | 0.05035 | crosses cellq748s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | near | 67 | 474 | 39854 | 4.812, 0.875, -29.032 | 0.01783 | crosses cellq576s2 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 26 | 1091 | 14661 | -0.786, 1.475, -3.629 | 0.20582 | crosses cellq1091s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 38 | 170 | 23044 | -22.838, 0.825, 7.121 | 0.19384 | crosses cellq170s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 70 | 1374 | 42433 | 7.21, 1.15, 12.93 | 0.1194 | crosses cellq1374s2 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 27 | 1066 | 15799 | 12.622, 1.584, 1.227 | 0.0339 | crosses cellq1292s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 27 | 1066 | 15984 | 12.622, 1.584, 1.227 | 0.02914 | crosses cellq1292s2 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 42 | 572 | 23770 | -10.545, 0.898, 28.249 | 0.02552 | crosses cellq862s2 TIMBER |
| poke | WALL1>>ROOF0 | cell:WALL1 | mid | 41 | 748 | 23339 | -26.198, 0.825, -21.182 | 0.05131 | crosses cellq748s2 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 41 | 748 | 23246 | -26.224, 0.925, -21.16 | 0.05103 | crosses cellq748s2 ROOF0 |
| poke | WALL1>>ROOF0 | cell:WALL1 | near | 41 | 748 | 23247 | -25.466, 0.875, -21.742 | 0.01572 | crosses cellq672s2 ROOF0 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 73 | 1053 | 44878 | -0.381, 1.8, 3.347 | 0.27304 | crosses cellq1053s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 60 | 1213 | 35545 | 3.349, 1.475, 14.216 | 0.22344 | crosses cellq1213s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 4 | 1559 | 2410 | -6.559, 0.825, -31.966 | 0.16362 | crosses cellq1559s2 ROOF1 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 26 | 1091 | 14663 | -0.648, 1.475, -4.23 | 0.06937 | crosses cellq1091s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 25 | 1345 | 13583 | 0.999, 1.8, 5.346 | 0.06263 | crosses cellq1345s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 70 | 1374 | 42498 | 7.251, 1.15, 13.091 | 0.05884 | crosses cellq1374s2 ROOF0 |
| poke | WALL2>>ROOF2 | cell:WALL2 | mid | 17 | 317 | 9211 | 21.32, 0.825, 20.137 | 0.15517 | crosses cellq317s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 28 | 468 | 16503 | -18.317, 1.15, -18.519 | 0.0576 | crosses cellq468s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | mid | 45 | 1158 | 27038 | 10.073, 0.825, -24.979 | 0.04328 | crosses cellq1158s2 ROOF2 |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 25 | 1345 | 13586 | 0.508, 2.266, 4.646 | 0.02069 | crosses cellq1347s2 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 26 | 1091 | 14591 | -0.656, 1.475, -3.918 | 0.01917 | crosses cellq1091s2 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 70 | 1374 | 42438 | 7.167, 1.15, 12.993 | 0.01624 | crosses cellq1374s2 TIMBER |
| poke | WALL2>>WALL0 | cell:WALL2 | mid | 25 | 1345 | 13585 | 0.999, 1.8, 5.346 | 0.00938 | crosses cellq1345s2 WALL0 |
| zfight | CHIMNEY~SNOWCAP | cell:CHIMNEY | near | 36 | 573 | 20880 | -4.947, 1.999, -10.539 | 0.0016 | cell:SNOWCAP |
| zfight | CHIMNEY~SNOWCAP | cell:CHIMNEY | near | 60 | 1302 | 35072 | 1.598, 6.473, 9.262 | 0.00121 | cell:SNOWCAP |
| zfight | ROOF0~SNOWCAP | cell:ROOF0 | near | 64 | 775 | 38805 | 3.284, 1.559, -31.206 | 0.00191 | cell:SNOWCAP |
| zfight | SIDEWALK~STONEB0 | ground:SIDEWALK | near | 67 | 474 | 39849 | 5.548, 0.525, -28.526 | 0.00114 | cell:STONEB0 |
| zfight | STONEB0~STEP | cell:STONEB0 | near | 28 | 183 | 16826 | -18.118, 0.667, -7.535 | 0.00008 | cell:STEP |
| zfight | STONEB0~STEP | cell:STONEB0 | near | 63 | 364 | 37909 | -17.049, 0.616, 1.505 | 0.00002 | cell:STEP |
| zfight | STONEB0~STEP | cell:STONEB0 | near | 61 | 75 | 35891 | 14.708, 0.649, 9.797 | 0 | cell:STEP |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 25 | 242 | 12761 | 12.125, 0.137, -28.083 | 0.00018 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 62 | 657 | 37192 | 19.233, 0.203, -23.722 | 0.00015 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 54 | 1227 | 31480 | -2.531, 0.474, -30.207 | 0.00005 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 28 | 468 | 16301 | -18.339, 0.85, -18.829 | 0.00027 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 38 | 170 | 22803 | -22.616, 0.525, 6.996 | 0.0002 | cell:STONEB0 |
| zfight | STONEB2~STONEB0 | cell:STONEB2 | near | 45 | 1158 | 26826 | 10.055, 0.525, -24.989 | 0.00011 | cell:STONEB0 |
| zfight | TIMBER~ROOF0 | cell:TIMBER | near | 24 | 573 | 12376 | 29.024, 5.497, -10.505 | 0.00145 | cell:ROOF0 |
| zfight | TIMBER~ROOF0 | cell:TIMBER | near | 46 | 1626 | 27982 | 13.606, 1.598, -9.929 | 0.00121 | cell:ROOF0 |
| zfight | TIMBER~ROOF0 | cell:TIMBER | near | 50 | 358 | 30414 | -27.287, 1.592, -17.038 | 0.00114 | cell:ROOF0 |
| zfight | TIMBER~SIDEWALK | ground:TIMBER | near | 67 | 474 | 39848 | 5.453, 0.527, -28.659 | 0.00026 | ground:SIDEWALK |
| zfight | TIMBER~SIDEWALK | ground:TIMBER | mid | 67 | 474 | 40100 | 5.453, 0.527, -28.659 | 0.00026 | ground:SIDEWALK |
| zfight | TIMBER~SIDEWALK | ground:TIMBER | far | 67 | 474 | 40250 | 5.453, 0.527, -28.659 | 0.00026 | ground:SIDEWALK |
| zfight | WALL1~DARK | cell:WALL1 | far | 60 | 1302 | 35269 | 1.84, 2.058, 8.902 | 0.02316 | cell:DARK |
| zfight | WALL1~DARK | cell:WALL1 | far | 60 | 1302 | 35270 | 1.84, 2.708, 8.902 | 0.02316 | cell:DARK |
| zfight | WALL1~DARK | cell:WALL1 | mid | 60 | 1302 | 35217 | 1.668, 2.167, 8.998 | 0.02312 | cell:DARK |
| zfight | WALL2~DARK | cell:WALL2 | far | 38 | 170 | 23043 | -22.659, 0.825, 6.726 | 0.02679 | cell:DARK |
| zfight | WALL2~DARK | cell:WALL2 | far | 45 | 1158 | 27115 | 10.252, 0.825, -25.04 | 0.01997 | cell:DARK |

### cloudrest

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | cell:ROOF0 | near | 67 | 1309 | 37081 | -35.684, 1.818, 0.702 | 0.00599 | width 40.7 mm |
| crack | gap-hidden | cell:ROOF0 | near | 64 | 482 | 33934 | -31.302, 1.025, 9.862 | 0.00598 | width 40.6 mm |
| crack | gap-hidden | cell:ROOF0 | near | 27 | 112 | 14189 | 4.152, 1.149, -23.406 | 0.00594 | width 40.4 mm |
| crack | gap-seethrough | cell:ROOF0 | mid | 69 | 448 | 37657 | -18.752, 2.735, -18.425 | 0.00585 | width 39.8 mm |
| crack | gap-seethrough | cell:ROOF0 | mid | 30 | 614 | 16375 | -1.604, 1.964, 4.096 | 0.00584 | width 39.7 mm |
| crack | gap-seethrough | cell:ROOF0 | near | 20 | 978 | 10568 | -9.87, 1.772, -12.009 | 0.00583 | width 39.7 mm |
| crack | gap-subpixel | cell:ROOF0 | mid | 1 | 850 | 970 | 1.134, 2.424, -21.126 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:ROOF0 | mid | 11 | 1207 | 6047 | -15.588, 1.101, -29.5 | 0.002 | width 13.6 mm |
| crack | gap-subpixel | cell:WALL0 | far | 31 | 1706 | 16846 | -24.124, 0.975, -19.293 | 0.00199 | width 13.6 mm |
| degenerate | zero-area | ground:ROAD | near | 11 | 767 | 5405 | 2.717, 0.708, -18.941 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 11 | 767 | 5406 | 2.816, 0.722, -18.818 | 0 |  |
| degenerate | zero-area | ground:ROAD | mid | 11 | 767 | 5450 | 2.717, 0.708, -18.941 | 0 |  |
| floating | detached-part | cell:ROOF0 | far | 13 | 518 | 7028 | -34.928, 1.42, -22.633 | 0.06033 | 200 tris, gap 410 mm |
| floating | detached-part | cell:ROOF0 | far | 47 | 1315 | 26169 | -8.946, 2.469, -20.382 | 0.05687 | 200 tris, gap 387 mm |
| floating | detached-part | cell:ROOF0 | far | 22 | 1339 | 12446 | -31.717, 6.605, 14.042 | 0.04138 | 150 tris, gap 281 mm |
| hole | hidden | cell:ROOF1 | far | 45 | 440 | 25191 | 1.107, 2.076, -9.142 | 1.6292 |  |
| hole | hidden | cell:CHIMNEY | far | 46 | 1080 | 25496 | 15.378, 3.139, 15.02 | 1.46818 |  |
| hole | hidden | cell:CHIMNEY | far | 36 | 1534 | 20310 | -20.735, 3.051, 6.913 | 1.37755 |  |
| hole | seethrough | cell:STONEB0 | mid | 22 | 891 | 11749 | 22.959, 0.85, 16.198 | 1.15932 |  |
| hole | seethrough | ground:PLANK | near | 72 | 328 | 39300 | 31.256, 0.2, -4.652 | 1.06539 |  |
| hole | seethrough | ground:PLANK | mid | 72 | 328 | 39382 | 31.256, 0.2, -4.652 | 1.06539 |  |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 34 | 674 | 18758 | -3.78, 1.128, -7.437 | 0.48046 | meets back of cell:TIMBER |
| inverted | outer-face-into-solid | cell:STONEB0 | mid | 35 | 117 | 19492 | 2.813, 0.219, -38.755 | 0.31723 | meets back of cell:STONEB1 |
| inverted | outer-face-into-solid | cell:STONEB0 | near | 2 | 1139 | 1251 | -31.14, 0.252, 5.07 | 0.27107 | meets back of cell:STONEB0 |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 22 | 1339 | 12409 | -31.749, 6.92, 13.968 | 0.04883 | crosses cellq1337s11 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 1 | 850 | 976 | -0.541, 2.262, -20.109 | 0.03783 | crosses cellq851s2 CHIMNEY |
| poke | CHIMNEY>>CHIMNEY | cell:CHIMNEY | mid | 27 | 112 | 14310 | 3.136, 1.265, -23.611 | 0.03559 | crosses cellq193s2 CHIMNEY |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | mid | 7 | 332 | 4574 | 25.795, 1.536, -4.078 | 0.03711 | crosses cellq333s2 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | near | 10 | 113 | 5307 | -31.111, 0.888, 4.897 | 0.01003 | crosses cellq114s2 ROOF1 |
| poke | CHIMNEY>>ROOF1 | cell:CHIMNEY | mid | 36 | 1534 | 20295 | -22.145, 3.788, 8.089 | 0.00992 | crosses cellq46s6 ROOF1 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 21 | 671 | 11341 | 21.628, 2.376, 18.809 | 0.09167 | crosses cellq287s4 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | mid | 56 | 91 | 28544 | 6.227, 2.192, -0.908 | 0.08891 | crosses cellq90s2 ROOF0 |
| poke | ROOF0>>ROOF0 | cell:ROOF0 | near | 22 | 891 | 11739 | 23.874, 6.067, 16.424 | 0.03478 | crosses cellq395s8 ROOF0 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 11 | 1207 | 6050 | -15.609, 1.239, -29.104 | 0.05992 | crosses cellq243s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 32 | 1106 | 17614 | 21.723, 1.239, 0.883 | 0.05427 | crosses cellq939s2 ROOF1 |
| poke | ROOF0>>ROOF1 | cell:ROOF0 | mid | 38 | 234 | 21811 | -26.654, 1.217, 7.23 | 0.05421 | crosses cellq235s2 ROOF1 |
| poke | ROOF0>>ROOF2 | cell:ROOF0 | mid | 14 | 1683 | 7277 | 44.757, 1.542, 0.157 | 0.03684 | crosses cellq1682s3 ROOF2 |
| poke | ROOF0>>TIMBER | cell:ROOF0 | mid | 26 | 1541 | 13028 | -16.589, 1.305, -9.393 | 0.01493 | crosses cellq1541s2 TIMBER |
| poke | ROOF0>>TIMBER | cell:ROOF0 | near | 26 | 1541 | 12873 | -16.585, 1.308, -9.394 | 0.01066 | crosses cellq1541s2 TIMBER |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | mid | 74 | 383 | 41678 | 12.413, 2.183, 7.765 | 0.03796 | crosses cellq1235s2 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | mid | 35 | 117 | 19485 | 3.982, 1.206, -38.621 | 0.03785 | crosses cellq1612s2 CHIMNEY |
| poke | ROOF1>>CHIMNEY | cell:ROOF1 | mid | 0 | 763 | 263 | 11.927, 1.206, 15.024 | 0.03261 | crosses cellq1211s2 CHIMNEY |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 45 | 440 | 25147 | 0.607, 2.194, -8.735 | 0.06204 | crosses cellq593s2 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 2 | 615 | 2000 | 24.104, 1.543, 26.207 | 0.05687 | crosses cellq995s3 ROOF0 |
| poke | ROOF1>>ROOF0 | cell:ROOF1 | mid | 0 | 1357 | 580 | 6.157, 1.215, 23.411 | 0.05294 | crosses cellq1358s2 ROOF0 |
| poke | ROOF1>>TIMBER | cell:ROOF1 | mid | 26 | 1541 | 13027 | -15.67, 1.305, -9.571 | 0.01493 | crosses cellq1541s2 TIMBER |
| poke | ROOF1>>TIMBER | cell:ROOF1 | near | 26 | 1541 | 12872 | -15.667, 1.308, -9.572 | 0.01067 | crosses cellq1541s2 TIMBER |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 58 | 493 | 30413 | -16.928, 0.957, 23.333 | 0.20891 | crosses cellq493s2 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | mid | 0 | 763 | 262 | 12.576, 1.608, 15.643 | 0.16001 | crosses cellq763s3 ROOF0 |
| poke | TIMBER>>ROOF0 | cell:TIMBER | far | 39 | 1634 | 22310 | -5.184, 0.957, -28.072 | 0.15346 | crosses cellq1634s2 ROOF0 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 45 | 440 | 25192 | 0.996, 1.932, -10.078 | 0.23495 | crosses cellq440s2 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 56 | 49 | 28914 | -18.901, 1.408, 26.809 | 0.17887 | crosses cellq49s3 ROOF1 |
| poke | TIMBER>>ROOF1 | cell:TIMBER | far | 8 | 680 | 5010 | -1.49, 1.932, 15.114 | 0.16943 | crosses cellq680s2 ROOF1 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 41 | 1421 | 23403 | 7.182, 2.383, -1.281 | 0.22592 | crosses cellq1421s3 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 28 | 1637 | 15087 | -22.295, 4.658, -14.64 | 0.21732 | crosses cellq1637s8 ROOF2 |
| poke | TIMBER>>ROOF2 | cell:TIMBER | far | 71 | 209 | 38764 | -4.95, 2.058, 8.578 | 0.1529 | crosses cellq209s3 ROOF2 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 32 | 267 | 17327 | 7.396, 1.809, -7.911 | 0.23227 | crosses cellq1057s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 30 | 614 | 16245 | -1.472, 2.094, 3.219 | 0.18564 | crosses cellq768s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 18 | 1462 | 8744 | -10.282, 1.438, 13.253 | 0.17864 | crosses cellq1053s2 TIMBER |
| poke | TIMBER>>WALL0 | cell:TIMBER | mid | 41 | 1421 | 23333 | 7.354, 2.47, -0.859 | 0.0487 | crosses cellq1421s3 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | far | 41 | 1421 | 23405 | 7.382, 2.582, -0.691 | 0.02333 | crosses cellq1421s3 WALL0 |
| poke | TIMBER>>WALL0 | cell:TIMBER | near | 41 | 1421 | 23214 | 7.355, 2.425, -0.859 | 0.00759 | crosses cellq1421s3 WALL0 |
| poke | TIMBER>>WALL2 | cell:TIMBER | near | 73 | 1556 | 39930 | 22.809, 1.268, -6.994 | 0.04139 | crosses cellq1556s2 WALL2 |
| poke | TIMBER>>WALL2 | cell:TIMBER | mid | 73 | 1556 | 40090 | 22.959, 1.264, -7.061 | 0.00807 | crosses cellq1556s2 WALL2 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 38 | 234 | 21809 | -27.494, 0.825, 6.502 | 0.34058 | crosses cellq234s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 10 | 113 | 5382 | -31.887, 0.5, 5.376 | 0.27178 | crosses cellq113s2 ROOF0 |
| poke | WALL0>>ROOF0 | cell:WALL0 | mid | 56 | 91 | 28542 | 5.159, 1.8, -0.87 | 0.24994 | crosses cellq91s2 ROOF0 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 26 | 1302 | 14098 | -10.697, 1.15, -26.373 | 0.0643 | crosses cellq1302s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | far | 6 | 1258 | 3615 | 21.647, 0.825, 22.941 | 0.02459 | crosses cellq1258s2 ROOF1 |
| poke | WALL0>>ROOF1 | cell:WALL0 | mid | 6 | 1258 | 3577 | 21.801, 0.825, 22.999 | 0.01825 | crosses cellq1258s2 ROOF1 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 58 | 153 | 30209 | -10.193, 0.5, -29.496 | 0.25026 | crosses cellq153s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | mid | 63 | 650 | 33456 | 36.727, 0.825, -3.059 | 0.2013 | crosses cellq650s2 ROOF2 |
| poke | WALL0>>ROOF2 | cell:WALL0 | far | 4 | 760 | 3011 | -3.6, 1.8, 19.713 | 0.17264 | crosses cellq760s2 ROOF2 |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 20 | 1272 | 10116 | -33.37, 4.849, 14.784 | 0.22564 | crosses cellq538s8 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | near | 20 | 1272 | 9906 | -33.37, 4.849, 14.784 | 0.21368 | crosses cellq538s8 TIMBER |
| poke | WALL0>>TIMBER | cell:WALL0 | mid | 40 | 1364 | 22911 | 8.573, 1.879, 33.509 | 0.15866 | crosses cellq1363s3 TIMBER |
| poke | WALL0>>WALL2 | cell:WALL0 | mid | 73 | 1556 | 40088 | 22.846, 1.15, -7.013 | 0.05461 | crosses cellq1556s2 WALL2 |
| poke | WALL1>>ROOF1 | cell:WALL1 | mid | 1 | 850 | 972 | 0.105, 1.8, -21.292 | 0.15823 | crosses cellq850s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 21 | 248 | 11553 | -16.671, 1.8, -0.058 | 0.15502 | crosses cellq248s2 ROOF1 |
| poke | WALL1>>ROOF1 | cell:WALL1 | far | 74 | 1583 | 41019 | 13.744, 0.825, -20.254 | 0.12323 | crosses cellq1583s2 ROOF1 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 58 | 153 | 30207 | -10.456, 0.5, -29.095 | 0.24979 | crosses cellq153s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | mid | 58 | 153 | 30136 | -10.704, 0.5, -29.438 | 0.19152 | crosses cellq153s2 ROOF0 |
| poke | WALL2>>ROOF0 | cell:WALL2 | far | 4 | 760 | 3008 | -3.504, 1.8, 19.295 | 0.15981 | crosses cellq760s2 ROOF0 |
| poke | WALL2>>ROOF2 | cell:WALL2 | mid | 63 | 650 | 33458 | 36.903, 0.825, -3.794 | 0.16402 | crosses cellq650s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | near | 73 | 1556 | 39928 | 22.747, 1.25, -6.895 | 0.08418 | crosses cellq1556s2 ROOF2 |
| poke | WALL2>>ROOF2 | cell:WALL2 | far | 63 | 650 | 33543 | 36.279, 0.825, -3.374 | 0.06574 | crosses cellq650s2 ROOF2 |
| poke | WALL2>>TIMBER | cell:WALL2 | mid | 58 | 153 | 30137 | -10.704, 0.5, -29.438 | 0.01039 | crosses cellq153s2 TIMBER |
| poke | WALL2>>TIMBER | cell:WALL2 | near | 58 | 153 | 29999 | -10.633, 0.6, -29.44 | 0.00682 | crosses cellq153s2 TIMBER |
| zfight | ROAD~SKIRT | ground:ROAD | near | 7 | 332 | 4479 | 26.705, 0.448, -4.812 | 0.02572 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | mid | 7 | 332 | 4571 | 26.705, 0.448, -4.812 | 0.02572 | cell:SKIRT |
| zfight | ROAD~SKIRT | ground:ROAD | far | 7 | 332 | 4622 | 26.705, 0.448, -4.812 | 0.02572 | cell:SKIRT |
| zfight | SHUTTER~RAIL | cell:SHUTTER | near | 46 | 1080 | 25317 | 15.651, 2.278, 14.034 | 0.00072 | cell:RAIL |
| zfight | SHUTTER~RAIL | cell:SHUTTER | near | 56 | 49 | 28718 | -19.162, 1.297, 27.477 | 0.0007 | cell:RAIL |
| zfight | SHUTTER~RAIL | cell:SHUTTER | near | 0 | 763 | 132 | 12.393, 1.297, 16.364 | 0.00066 | cell:RAIL |
| zfight | STONEB0~TIMBER | cell:STONEB0 | near | 63 | 1074 | 33678 | -17.683, 0.875, 25.566 | 0.00164 | cell:TIMBER |
| zfight | STONEB0~WALL0 | cell:STONEB0 | near | 63 | 1074 | 33677 | -17.969, 0.2, 24.667 | 0.00957 | cell:WALL0 |
| zfight | STONEB0~WALL0 | cell:STONEB0 | mid | 63 | 1074 | 33801 | -17.969, 0.2, 24.667 | 0.00957 | cell:WALL0 |
| zfight | STONEB0~WALL0 | cell:STONEB0 | near | 32 | 1106 | 17544 | 21.502, 0.525, -0.143 | 0.00871 | cell:WALL0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 35 | 117 | 19302 | 2.782, 0.223, -38.73 | 0.00017 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 26 | 1248 | 13199 | 10.967, 1.052, -4.086 | 0.00016 | cell:STONEB0 |
| zfight | STONEB1~STONEB0 | cell:STONEB1 | near | 26 | 1302 | 13902 | -10.51, 0.479, -26.538 | 0.00003 | cell:STONEB0 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | near | 0 | 763 | 131 | 11.477, 0.525, 15.899 | 0.00795 | cell:WALL1 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | mid | 0 | 763 | 259 | 11.477, 0.525, 15.899 | 0.00795 | cell:WALL1 |
| zfight | STONEB1~WALL1 | cell:STONEB1 | near | 56 | 49 | 28717 | -19.322, 0.525, 27.876 | 0.00753 | cell:WALL1 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | near | 58 | 153 | 29991 | -11.373, 0.2, -29.412 | 0.0082 | cell:WALL2 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | mid | 58 | 153 | 30129 | -11.373, 0.2, -29.412 | 0.0082 | cell:WALL2 |
| zfight | STONEB2~WALL2 | cell:STONEB2 | near | 41 | 1421 | 23210 | 7.473, 1.5, -0.417 | 0.00786 | cell:WALL2 |
| zfight | TIMBER~RAIL | cell:TIMBER | near | 22 | 891 | 11736 | 22.806, 3.561, 17.117 | 0.00022 | cell:RAIL |
| zfight | TIMBER~RAIL | cell:TIMBER | near | 46 | 1080 | 25318 | 15.666, 2.261, 13.89 | 0.00021 | cell:RAIL |
| zfight | TIMBER~RAIL | cell:TIMBER | near | 71 | 357 | 38927 | -3.628, 1.286, 26.552 | 0.00021 | cell:RAIL |
| zfight | TIMBER~TRIM | cell:TIMBER | far | 33 | 601 | 18023 | -28.5, 0.867, -23.88 | 0.03549 | cell:TRIM |
| zfight | TIMBER~TRIM | cell:TIMBER | far | 33 | 601 | 18024 | -28.5, 1.517, -23.88 | 0.03549 | cell:TRIM |

### wildwood

| check | class | part | tier | town | win | line | x, y, z | size | note |
|---|---|---|---|---|---|---|---|---|---|
| crack | gap-hidden | cell:PLANK | near | 14 | 953 | 6405 | -11.652, 1.164, -11.026 | 0.00598 | width 40.6 mm |
| crack | gap-hidden | cell:PLANK | near | 34 | 168 | 16946 | 4.106, 0.52, -22.352 | 0.00597 | width 40.6 mm |
| crack | gap-hidden | ground:ROAD | near | 73 | 607 | 36030 | -4.801, 1.322, -2.673 | 0.00592 | width 40.3 mm |
| crack | gap-seethrough | cell:PLANK | near | 14 | 953 | 6394 | -11.626, 1.164, -10.66 | 0.0059 | width 40.2 mm |
| crack | gap-seethrough | cell:PLANK | near | 25 | 460 | 11670 | -7.634, 0.641, -36.351 | 0.00586 | width 39.9 mm |
| crack | gap-seethrough | cell:PLANK | near | 40 | 199 | 20623 | 19.36, 0.54, -31.934 | 0.00582 | width 39.6 mm |
| crack | gap-subpixel | ground:STONE | near | 13 | 692 | 5788 | -33.465, 0.921, -7.96 | 0.00197 | width 13.4 mm |
| crack | gap-subpixel | ground:STONE | mid | 13 | 692 | 5877 | -33.465, 0.921, -7.96 | 0.00197 | width 13.4 mm |
| crack | gap-subpixel | ground:STONE | far | 13 | 692 | 5966 | -33.465, 0.921, -7.96 | 0.00197 | width 13.4 mm |
| degenerate | zero-area | ground:ROAD | near | 1 | 1046 | 1075 | 8.934, 0.384, -20.99 | 0 |  |
| degenerate | zero-area | ground:ROAD | near | 1 | 1046 | 1076 | 8.781, 0.4, -21.018 | 0 |  |
| degenerate | zero-area | ground:ROAD | mid | 1 | 1046 | 1153 | 8.934, 0.384, -20.99 | 0 |  |
| floating | detached-part | cell:DARK | near | 22 | 1289 | 10897 | -10.766, 1.102, -34.819 | 0.17671 | 30 tris, gap 1202 mm |
| floating | detached-part | cell:DARK | mid | 22 | 1289 | 10936 | -10.766, 1.102, -34.819 | 0.17671 | 30 tris, gap 1202 mm |
| floating | detached-part | cell:DARK | far | 22 | 1289 | 10969 | -10.766, 1.102, -34.819 | 0.17541 | 36 tris, gap 1193 mm |
| hole | hidden | ground:ROAD | near | 68 | 117 | 33167 | -16.352, 0.67, -8.33 | 1.21535 |  |
| hole | hidden | ground:SIDEWALK | near | 68 | 117 | 33169 | -16.352, 0.72, -8.33 | 1.21535 |  |
| hole | hidden | ground:ROAD | mid | 68 | 117 | 33240 | -16.352, 0.67, -8.33 | 1.21535 |  |
| hole | seethrough | ground:ROAD | near | 28 | 1261 | 13413 | -32.756, 0.02, 26.331 | 0.95746 |  |
| hole | seethrough | ground:ROAD | mid | 28 | 1261 | 13544 | -32.756, 0.02, 26.331 | 0.95746 |  |
| hole | seethrough | ground:ROAD | far | 28 | 1261 | 13666 | -32.756, 0.02, 26.331 | 0.95746 |  |
| inverted | outer-face-into-solid | cell:STONE | far | 25 | 460 | 12003 | -8.579, 0.545, -35.362 | 0.09503 | meets back of cell:STONE1 |
| inverted | outer-face-into-solid | cell:STONE | near | 25 | 460 | 11680 | -8.927, 0.455, -35.294 | 0.08389 | meets back of cell:STONE1 |
| inverted | outer-face-into-solid | cell:STONE | mid | 25 | 460 | 11837 | -8.927, 0.455, -35.294 | 0.08389 | meets back of cell:STONE1 |
| poke | STONE1>>STONE | cell:STONE1 | far | 53 | 275 | 25698 | -6.857, 0.421, 24.756 | 0.05963 | crosses cellq568s2 STONE |
| poke | STONE1>>STONE | cell:STONE1 | near | 33 | 1282 | 16224 | -13.446, 1.037, -5.104 | 0.01297 | crosses cellq1281s2 STONE |
| poke | STONE1>>STONE | cell:STONE1 | mid | 33 | 1282 | 16282 | -13.446, 1.037, -5.104 | 0.01297 | crosses cellq1281s2 STONE |
| poke | STONE1>>STONE1 | cell:STONE1 | far | 33 | 1282 | 16338 | -12.841, 1.037, -5.282 | 0.05709 | crosses cellq1281s2 STONE1 |
| poke | STONE1>>STONE1 | cell:STONE1 | far | 16 | 1238 | 7541 | -22.047, 0.386, -20.403 | 0.05203 | crosses cellq1238s3 STONE1 |
| poke | STONE1>>STONE1 | cell:STONE1 | near | 38 | 70 | 18903 | 41.248, 0.105, 15.916 | 0.02624 | crosses cellq69s3 STONE1 |
| poke | STONE2>>STONE1 | cell:STONE2 | far | 73 | 1452 | 35858 | -3.737, 1.08, 10.299 | 0.00961 | crosses cellq1451s2 STONE1 |
| poke | STONE2>>STONE1 | cell:STONE2 | mid | 73 | 1452 | 35748 | -3.779, 1.08, 10.291 | 0.00522 | crosses cellq1451s2 STONE1 |
| poke | STONE2>>STONE2 | cell:STONE2 | near | 73 | 1452 | 35628 | -4.449, 1, 10.068 | 0.02819 | crosses cellq915s2 STONE2 |
| poke | STONE2>>STONE2 | cell:STONE2 | near | 38 | 70 | 18904 | 41.448, 0.035, 15.91 | 0.00743 | crosses cellq69s3 STONE2 |
| poke | STONE>>STONE | cell:STONE | near | 53 | 275 | 25528 | -6.86, 0.386, 24.83 | 0.08386 | crosses cellq568s2 STONE |
| poke | STONE>>STONE | cell:STONE | mid | 53 | 275 | 25613 | -6.86, 0.386, 24.83 | 0.08386 | crosses cellq568s2 STONE |
| poke | STONE>>STONE1 | cell:STONE | far | 16 | 1238 | 7539 | -21.684, 0.411, -20.503 | 0.05295 | crosses cellq1238s3 STONE1 |
| poke | STONE>>STONE1 | cell:STONE | far | 16 | 1238 | 7540 | -21.238, 0.416, -20.277 | 0.04816 | crosses cellq1122s2 STONE1 |
| poke | STONE>>STONE1 | cell:STONE | near | 16 | 1238 | 7435 | -21.882, 0.388, -20.439 | 0.0219 | crosses cellq1238s3 STONE1 |
| poke | TIMBER>>TIMBER | cell:TIMBER | near | 50 | 805 | 24710 | -8.317, 1.431, 8.695 | 0.36874 | crosses cellq1492s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | mid | 50 | 805 | 24763 | -8.317, 1.431, 8.695 | 0.36874 | crosses cellq1492s2 TIMBER |
| poke | TIMBER>>TIMBER | cell:TIMBER | far | 50 | 805 | 24800 | -8.317, 1.431, 8.695 | 0.36874 | crosses cellq1492s2 TIMBER |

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
