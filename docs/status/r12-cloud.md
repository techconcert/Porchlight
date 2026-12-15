# R12 Cloudrest, phase 1 (branch r12-cloud)

Done: registry entry `cloudrest` playable, lazy load, `dev: true` (needs ?worlds=all; hidden from the picker); src/theme/cloud/* (palette, sky keys, sound, tools, text and keeps, trades, ambience, mobility, residents, props, sites, kit);
`cloudSea` surround implemented in src/render/cloudsea.ts (rock cliff heightfield with moss lip, strata, spurs and hanging roots, two cloud layers tinted by the sky key's water colour, instanced puffs, 9 floating islets with undersides, a drifting airship via `SurroundKit.skyShip`).
Engine touches (shared): `hasWater()` now `kind === 'sea'`; `SurroundKit.skyShip`; render/surround.ts branch; surround.test.ts stub test now uses `seaFloor`.
Checks: tsc clean; vitest theme + sites + surround green; Bay parity (r5-audit --dry) 30/30 byte-identical vs r11m6; e2e/r12-cloud.mjs full game day ok, airships move, acts happen (fognet, bees, canvas, coil, cl-hoe, cl-twist), no console errors.
Shots: /mnt/project-files/r12/cloud/p1-*.png.

Known gaps: buildings are still the Bay's cottages (phase 2 #165); no mast, windmill, rope bridges or waterfalls (#166); the cliff is a steep skirt, not a true inverted cone; no airship close-up or site shot yet (the e2e targets the wrong car); work sites unverified visually; Dock tool placement over the edge untested; sea features off (no boats, ferry, finds, lighthouse).
