# R11 Lantern Valley, phase 1 (#144 world data, #148 mobility, first pass of #147 acts)

Branch r11-lantern. `lantern` is playable but `dev: true` (needs `?worlds=all`, hidden in the picker; the orchestrator flips it at release). WORLDS order untouched.

## Done
- Registry: lazy `load`, tests updated (loaders list, dev list, access, boot choice).
- src/theme/lantern/: index, palette (spec colours, golden-hour keys, indigo/hemp/lacquer coats), sound (cicadas, frogs, wind chimes, gate drum, watchman's clappers, wooden door clack, heron; no bells, no gulls, no music), text, keeps, tools (House, Stall, Lane, Jetty, Canal, Pine), ambience (river mist, oil-paper umbrellas, straw hats, seasons named Blossom / Rice green / Maples / Snow), trades (teahouse, silk, paper, noodle, apothecary, potter; lacquer plaque signs), props (paper lanterns on posts, bamboo fences, stone garden lantern, lotus pond, bamboo rests instead of bays, lantern strings), mobility, residents, sea, kit.
- Mobility: palanquin (kago, 2 bearers, 50%), porter with shoulder pole (36%), ox cart (8%), Chinese wheelbarrow (6%); three LODs each; no rickshaws or bicycles.
- Acts: sweep (dawn), hang lanterns (dusk), shoulder pole, wash cloth, pick tea, feed silkworms (props in hand). They use the existing spots; job sites (#176) come later.
- Nothing Bay-like: unpaved stone-flag lanes (new gated `GroundLook.flags`), no terraces, chimneys, glass look (dark openings), street lamps or fountains; piers railless; open sea has stone beacon with fire in a lantern house, sampans, a junk, a flat punt ferry, thatched islet huts, grey-jade sea.

## Shared file touched
- src/theme/bay/kit/build.ts: `GroundLook.flags` (gated; only Lantern sets it). Bay, Hearthmoor, Frostfjord unchanged (Bay parity checked with e2e/r5-audit.mjs).
- src/theme/registry.ts and registry.test.ts.

## Known gaps (phase 2 and later)
- Buildings are Bay-kit rustic cottages (dark-framed plaster, tile and thatch): no upturned eaves, horse-head walls, paper lattice, noren, gassho, civic towers (#145).
- No canals with channels beside lanes, arch bridges, pines/maples/cherry/bamboo trees, rice terraces, water wheel (#146). Tree tool uses the Bay trees.
- Beacon, islet huts, boats and punt are built but not yet looked at in a close screenshot.
- Real job sites (#176).
