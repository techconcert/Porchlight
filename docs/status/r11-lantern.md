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

# Phase 2, round 1 (#145 buildings, first pass)

Gated by a new `extras().eastern` flag (set only in src/theme/lantern/kit/index.ts, with `rustic`), so Bay, Hearthmoor, Frostfjord and Oasis are unchanged.

## Done
- Roofs: tile roofs are now ~85% of houses (palette weights; thatch 14%, cedar 1%). Eaves reach 0.115 m out (Bay 0.055), the eave sweeps up (FLARE 0.05) and curls higher at gable-end and hip corners, the ridge is a fatter roll and its gable ends rise in a small horn.
- Walls: no timber frame bands, no head beam, no knee braces, no half posts per arm, no sill beam; black corner posts only (timber slot is black-brown in the Lantern palette); whitewash and lime plaster dominate the wall weights.
- Windows: paper panels (glass slot is cream paper, gs 1, no dark hole), dark lattice mullions and transom, no plank shutters.
- Horse-head gable: free gable ends of 2+ storey corners get a three-step white firewall with black tile caps above the roof (src/theme/bay/kit/roof.ts, gableWall). NOT YET SEEN in a screenshot (the close-ups faced the long walls): check next round.
- Other eastern gable ends: plain whitewash (no king post, bargeboard, gable window).
- Shops (R branch, counter hatch) now also get a noren: rod and four split cloth strips over the door (awning slot colour: red for now).
- e2e/r11-lantern.mjs: `P2=1` mode writes p2-*.png (day street, island mid, horse-head close-ups, night).

## Remaining (#145)
- Verify horse-head in a gable-facing close-up; tune step height and cap.
- Wooden sliding doors (still the Bay plank door), shop open front deeper than the hatch, wooden plaque on the wall, noren in indigo/white not red.
- Gassho farmhouse: thatch is only the palette minority, not steeper.
- Roof tile courses are still the Bay's tile styles (style 1); curved ridged tiles not done. Tiled roofs look flat-shaded from far.
- Plinth is the Bay stone plinth (grey enough); no dark brick band yet.
- Civic towers, pagoda, gate.

## Remaining (#146, nothing started)
Arch bridges, rice terraces, stone canal edges, pines/maples/cherry/bamboo trees, water wheel.

# Phase 2, round 2 (art director verdict on p2-day-street)

Done (all gated by `extras().eastern` or Lantern files; Bay audit 31/31 byte-identical vs r10final):
- Thatch cut to 8% (5 + 3 weights); thatch buildings get roof rise x1.7 in the Lantern kit (steeper gassho A-frame; not yet confirmed in a clean shot, only a few remain).
- Gable braces gone: the shoulder gable no longer draws king post / strut for eastern (roof.ts, bug was `gableFrame` on shoulder ends).
- Windows: slimmer dark frames (0.008) and a 4 x 3 lattice (3 mullions, 2 transoms). Round-top and shoji strips NOT done.
- Roof colours: blue-grey tile replaced by charcoal; all tile families neutral grey-black.
- Horse-head: its condition `c[k] >= 2` was always false (States are 0/1/2 = empty/house/road, not floors), now removed (all eastern gable ends, lift 0.1). STILL NOT VISIBLE in p3-gable-close0: that gable has a gambrel/curved profile and probably a different path (valley or profile); needs debugging next round.
- Far tiers: not separately audited; lod gableWall already shares the horse-head code.
- e2e: `P3=1 node e2e/r11-lantern.mjs` writes p3-*.png (day street, island mid, gable closes from 4 sides, night).

Not started: #146 stone canal edges, humped arch bridges, pine/maple/bamboo trees.

# Phase 2, round 4 (horse-head, theme trees, noren)

Done:
- Horse-head found: the debug counters showed the eastern firewall code ran only for gable ends WITHOUT a shoulder, and about half the gable ends are shoulders (they took the shoulder code and returned early). Now every eastern gable end that is not a valley border gets the firewall; each of the three steps is flat-topped (max of its two edge heights + 0.13) so it reads as a stair. Seen in p4-day-street and p4-gable-close-a (stepped white walls above the roofs). Round/mansard towers have no gable end, so no firewall there.
- Trees (src/theme/lantern/trees.ts, hooked in props.ts): conifer = black pine (twisted trunk, side branches, flat cloud pads), round = maple (green lumps, the season turns them gold/red; p4-trees-autumn), every fourth round tree = bamboo clump, blossom = the Bay cherry.
- Noren: awning slot colour is now indigo (0x2f4a7a), no red.
- Canal banks already read as pale grey stone kerb in p4-day-street; arch bridges (stone fascia with arch) already exist in the shared kit.
- e2e/r11-lantern.mjs: `P4=1` writes p4-*.png (adds a tree row in autumn).

Remaining (#146): humped arch bridge (the deck ramp `liftAt` is engine-shared; needs a gated hump), distinct ashlar canal bank courses, rice terraces on slopes (later item), water wheel; sliding wooden door look, civic towers, gassho steepness check.

# Phase 2, round 5 (art director verdict on p4-day-street)

Done:
- Roofs: eastern roofs ignore the gambrel/mansard profile, the bell dome and the sag (roof.ts, gated by `extras().eastern`): straight hips with the upturned eave corners only. Domes gone in p5-day-street.
- Round tower look: `ROUND_R` in src/theme/bay/kit/round.ts is now a live binding with `setRoundR`; Lantern sets 0.3 (Bay 0.6, unchanged), ground and buildings share it, so houses are squarer, not drums.
- Windows: frames and lattice are dark-brown wood (SLOT.RAIL), frame 0.006, lattice 4 x 3 with 0.0035 bars (walls.ts, eastern only).
- Palette: warmer lime-white walls (heavier weight), plinth/bank stone dark grey (`stones`, `stone`, `mortar`).
- #146 humped bridge: `setBridgeHump` in src/modules/layout.ts (liftAt adds a convex swell on the ramp between road and deck; 0 by default, Lantern sets 0.09, so heights.ts and the kit agree). Seen in p5-bridge.
- e2e: `P5=1 node e2e/r11-lantern.mjs` writes p5-*.png (adds a bridge close-up). Old p1-p4 shots deleted.

Remaining: ashlar canal bank courses, wooden sliding door look, rice terraces, water wheel, civic towers. The hump is mild (ramp swell only; a bridge deck stays level).

# Phase 2, round 6 (release-blocking review of p5)

Done:
- Corner rounding is skipped for eastern buildings (build.ts: `roundCorner` gated by `!extras().eastern`): the radial map was pulling hip roofs into cones; eastern interiors also lose the 1.1 roof crown (roof.ts). The p6 street still shows a big bulging roof on a bent wall: that one is the relaxed grid's own curved footprint, not the corner map. Not solved.
- Thatch weights cut (golden 2, weathered 1, cedar 1: about 4%). Not gated to small 1-storey buildings (the roof colour is per building, no size hook).
- Sliding wooden door (walls.ts, eastern): vertical slats in a dark-brown frame, no planks, straps or ring. Door arch frame still round.
- Bridge hump 0.09 to 0.16 (reads as an arch in p6-bridge).
- e2e: `P6=1 node e2e/r11-lantern.mjs` writes p6-*.png. p5 shots deleted. Bay parity: 30 shots byte-identical.
