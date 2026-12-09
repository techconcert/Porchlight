# R10 Hearthmoor, phase 1 (#149 #152 #153)

Done 2026-12-09 on branch r10-hearthmoor.

- Registry: `hearthmoor` playable, `dev: true` (needs `?worlds=all`, hidden from the picker until the orchestrator flips it). Registry tests updated.
- `src/theme/hearthmoor/`: palette (daub families, ochre and pink daub, stone grey; thatch gold, shingle and slate roofs; dark oak timber via `baked.slots[SLOT.TIMBER]`; earthy ground; torch light pools; foggy dawn and warm night sky keys), sound (geese, rooster, church bell, hammer, hooves, cart creak; no gulls, no music), mobility (horse cart 80, hay wagon 15, rider 5 with `parks: false`, speed 0.7), residents (belted tunics and caps; draw water, bake, herd geese, chop, hoe, curfew bell), text, keeps, tools, ambience (Morning Mist, Harvest), trades (smithy, tavern, baker, weaver, chandler, apothecary).
- Phase 2 and 3 (buildings, mill, quays, oaks) not started: the Bay's kit and trees stand in.
- e2e: `e2e/r10-hearthmoor.mjs` (`QUICK=1` stops once three carts drive). Shots in /mnt/project-files/r10/hearthmoor/.
- Known gaps: spot acts (hoe, herd, bake) are rare in a run so only some close-ups exist; the well and geese are not objects, only hand props; trees still the Bay's blossom and round; the night walls read grey.
