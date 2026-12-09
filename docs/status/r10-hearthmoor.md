# R10 Hearthmoor, phase 1 (#149 #152 #153)

Done 2026-12-09 on branch r10-hearthmoor.

- Registry: `hearthmoor` playable, `dev: true` (needs `?worlds=all`, hidden from the picker until the orchestrator flips it). Registry tests updated.
- `src/theme/hearthmoor/`: palette (daub families, ochre and pink daub, stone grey; thatch gold, shingle and slate roofs; dark oak timber via `baked.slots[SLOT.TIMBER]`; earthy ground; torch light pools; foggy dawn and warm night sky keys), sound (geese, rooster, church bell, hammer, hooves, cart creak; no gulls, no music), mobility (horse cart 80, hay wagon 15, rider 5 with `parks: false`, speed 0.7), residents (belted tunics and caps; draw water, bake, herd geese, chop, hoe, curfew bell), text, keeps, tools, ambience (Morning Mist, Harvest), trades (smithy, tavern, baker, weaver, chandler, apothecary).
- Phase 2 and 3 (buildings, mill, quays, oaks) not started: the Bay's kit and trees stand in.
- e2e: `e2e/r10-hearthmoor.mjs` (`QUICK=1` stops once three carts drive). Shots in /mnt/project-files/r10/hearthmoor/.
- Known gaps: spot acts (hoe, herd, bake) are rare in a run so only some close-ups exist; the well and geese are not objects, only hand props; trees still the Bay's blossom and round; the night walls read grey.

# R10 Hearthmoor, phase 2 (#150): half-timbered buildings and the castle

Done 2026-12-09 on branch r10-hearthmoor.

- Wrapper: `src/theme/hearthmoor/kit/index.ts` (Theme.kit.building) calls the Bay's `buildingTemplate` with a new optional `look` (jetty, stone mask, framing pattern, crenel), shingle style per corner and a forced terrace deck on keep tops, then appends corner turrets, cones and banners. Rules in `hearthmoor/index.ts`: `build.roofStyle` (thatch families -> style 3, shingle families -> 2, slate -> 1) and `build.tall` (stone tower from 4 storeys, keep = connected cluster of 4+ vertices of 3+ storeys, slate roof colour index).
- Bay kit hooks (all default to today's output; Bay parity run 30 of 30 shots byte-identical): `wallArm` takes `jet`, `ext`, `turn`, `stone`, `frame`; `roofSurface` Mods `ov` (extra eave overhang); roof style 3 = thatch (smooth slab, golden with darker weathered lower edge, fat rolled eave lip and ridge, no courses); `terraceCorner(crenel)`; `rim(r)`.
- Engine hooks (inert unless the theme sets them): `BuildRules.tall` and `roofStyle` (src/theme/kits.ts), `BuildingOpts.look` and `tall` (src/modules/layout.ts), `TownCtx.tallAt` and the `:t` key suffix (render/town/specs.ts), `refreshTall`, `roofRgb` and `shingleAt` in render/town.ts, `makeRoofs(coneFrom)` in town/roofs.ts.
- Looks: upper floors jettied 5 cm over a rounded bressummer with a bead and joist ends (not on blind walls, not on stone), dark timber studding, braces or crosses kept clear of openings, stone towers and keeps in rough courses with small arched windows, keep tops crenellated with chamfered merlons, round corner turrets with slate cones and red banners.
- Phase 1 review fixes: horse rebuilt from round ellipsoids and tapering tubes with round hooves; carts and wagons ignore the car tint and take oak and weathered wood tones (an occasional muted red or blue board); oaks and fruit orchard trees (`hearthmoor/trees.ts`), no pink blossom.
- e2e: `e2e/r10-hm-buildings.mjs` (also `BUILDINGS=1 node e2e/r10-hearthmoor.mjs`): village fixture, castle keep and stone tower, street, mid and island views, shots `p2-*.png`.
- Known gaps: a jetted wall next to a blind (non-jetted) wall leaves a 5 cm step at the corner; thatch hips meeting dormers still look lumpy close up; keep deck is a bare cobble yard; the far copy of keep and tower walls is banded, not stoned; mill, quays, cranes are phase 3.
