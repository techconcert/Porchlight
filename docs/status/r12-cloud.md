# R12 Cloudrest, phase 1 (branch r12-cloud)

Done: registry entry `cloudrest` playable, lazy load, `dev: true` (needs ?worlds=all; hidden from the picker); src/theme/cloud/* (palette, sky keys, sound, tools, text and keeps, trades, ambience, mobility, residents, props, sites, kit);
`cloudSea` surround implemented in src/render/cloudsea.ts (rock cliff heightfield with moss lip, strata, spurs and hanging roots, two cloud layers tinted by the sky key's water colour, instanced puffs, 9 floating islets with undersides, a drifting airship via `SurroundKit.skyShip`).
Engine touches (shared): `hasWater()` now `kind === 'sea'`; `SurroundKit.skyShip`; render/surround.ts branch; surround.test.ts stub test now uses `seaFloor`.
Checks: tsc clean; vitest theme + sites + surround green; Bay parity (r5-audit --dry) 30/30 byte-identical vs r11m6; e2e/r12-cloud.mjs full game day ok, airships move, acts happen (fognet, bees, canvas, coil, cl-hoe, cl-twist), no console errors.
Shots: /mnt/project-files/r12/cloud/p1-*.png.

Known gaps: buildings are still the Bay's cottages (phase 2 #165); no mast, windmill, rope bridges or waterfalls (#166); the cliff is a steep skirt, not a true inverted cone; no airship close-up or site shot yet (the e2e targets the wrong car); work sites unverified visually; Dock tool placement over the edge untested; sea features off (no boats, ferry, finds, lighthouse).

## Phase 2 (branch r12-cloud2)
Done: stream colour fix (sky keys' `water` is now clear mountain blue-green; the cloud sea takes the horizon colour via an optional third `update(water, seconds, cloud)` arg, main.ts passes `light.horizon`); new `alpine` look flag (bay/kit/extras.ts) used by walls, roof and build: whitewash ground storey on the rubble plinth, dark horizontal-board upper storeys, green plank shutters, carved balconies (about 40% of upper windows) or sill flower boxes, deep eaves (+0.11) with rafter ends, no bell/gambrel/round-corner towers, plain stone stack without the pot; calmer roof and wall palette; landmarks (theme/cloud/landmarks.ts, `SurroundKit.landmarks`): riveted steel mooring mast with brass cup, winch house at its foot, and a timber windmill, on rock spurs at the rim (render/cloudsea.ts).
Checks: tsc clean; Bay parity 30/30 byte-identical vs r12m1. Shots: /mnt/project-files/r12/cloud/p2-*.png (e2e/r12-cloud.mjs with P2=1).
Remaining (#166): waterfalls off the edge, Dock tool over the edge, plank walks and rope bridges, fog nets, airship close-up and waterfall/bridge shots; winch house roof is rough; shutters rarely visible; wall frame beams still read as thick logs.
