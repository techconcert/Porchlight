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

# R10 Hearthmoor, phase 3: medieval rework (user rejected the half-timbered look, 2026-12-09)

Reworked to docs/specs/r10-references.md (no glass, no roads, no terraces, one-storey thatched cottages, stone for anything taller).

- Cottages: hand-plastered wattle and daub (`dn` noise in `wallArm`), low rubble footing (0.13), dark sill beam, box-frame braces, plank doors, small unglazed openings with plank shutters (open, closed or ajar; dark room behind), shop = counter hatch (top shutter propped as canopy, bottom folded flat), no awning, no lantern, no porch, no dormers, smoke louvre (`louvre`, build.ts) in place of the chimney, steeper thatch (roofRise x1.22) with streaked tone. Jetty removed from the Hearthmoor look.
- Stone: `build.tall` towerFloors 2: every vertex of 2+ storeys is stone with slate; lone vertex cone only from 4 storeys (`coneFloors`), `spires: false`; keeps unchanged (crenellated, turrets).
- No terraces: `BuildRules.terraces: false` makes `makeRoofs(noDecks)` turn every would-be deck into a low pitched lean-to or hip (no hubs); keep tops stay crenellated decks via the kit.
- Lanes: `BuildRules.lane.unpaved` -> `groundTemplate(look.unpaved)`: sloped verge edge instead of a kerb, wheel ruts instead of dashes, no paint on the turning head; render/overlays.ts draws no crossings and replaces painted bays by hitching rails with a trough (`props.hitch`). Palette: earth road, trodden-grass verge.
- Props (`hearthmoor/props.ts`): torches (every fifth an iron brazier), wattle hurdles, log benches, stone well, woodpiles, haystacks, cabbage beds, herbs, medieval wall decor (log bench, firewood, trough, jug, stool, bee skep, cart wheel), herb bundles for window boxes, no string lights.
- Shared files touched (all gated, Bay output unchanged): bay/kit/walls.ts (`rustic`, `louvre`), bay/kit/build.ts (`GroundLook`, `look.rustic`), bay/kit/roof.ts (thatch tone streaks, thatch only), town/roofs.ts (`noDecks`), render/town.ts, render/overlays.ts, theme/kits.ts, theme/types.ts, modules/layout.ts.
- e2e: `e2e/r10-hm-cottages.mjs` (cottages, lean-to, shop, night; `p3c-*`), `e2e/r10-hm-buildings.mjs hearthmoor p3` (`p3-*`).
- Known gaps: open sea (beacon tower, cogs, islet huts) not done, still the Bay's lighthouse, sailboats and ferry; no smoke wisp from the louvre; walls are one storey tall (2.6 m, engine constant) so cottages read tall; the second lean-to roof can pinch at inner corners; keep deck is still a bare cobble yard.

# R10 Hearthmoor, design-review fixes (HM-D01 .. D22, except D02 open sea and D15 pier rails: sea agent)

Done 2026-12-09 on branch r10-hearthmoor. Shots: /mnt/project-files/r10/hm-fix/ (`OUT=... node e2e/r10-review.mjs hearthmoor 5181 7`, `r10-hm-cottages.mjs`, `r10-hm-buildings.mjs`; all three honour `OUT`).

| ID | Status | What |
|---|---|---|
| D01 glass | fixed | Gable ends carry a dark vent slit with a timber lintel (`extras().rustic`, roof.ts gableFrame), never a window. Wall slits, shutters and the louvre use the unglazed `SLOT.GLASS` (dark brown in the HM palette), so they glow warm at night with the same occupancy mechanism as the Bay windows (D11). |
| D03 keep tops | fixed | `terraceCorner(crenel)` draws no props and puts a flared slate pyramid (`keepRoof`) on every keep vertex inside the parapet, with a dark flagged wall-walk round it. |
| D04 village | fixed | `BuildRules.floorsAt` (generate.ts calls it, Bay absent so unchanged): about 96 percent one storey, a lone two-storey tower house now and then, about one 4x4 region in nine of 2 to 4 storeys (keeps and halls). |
| D05 junction | partial | Bunting is plain cloth pennants in muted dyes (madder, woad, weld, linen, green); festival pole is a plain oak pole on a stone foot. The tan plates and wire arches of the review were not reproduced after the one-storey change (they belonged to the 3-storey tower shop fronts); not specifically fixed. |
| D06 lanes | fixed | Soft earthy blotches on every road quadrant, ruts as tapered-by-shade depressions that run to the cell borders (no sharp points, wobble zero at borders). Cobbled junction squares not done. |
| D07 D08 thatch | fixed | Dense slab (14 x 14 per quadrant) with courses and streaks as vertex colour, a darker under-layer that extends past the cell borders (nothing shows through a seam), eave overhang 0.1 to 0.05, rim 0.055, hip roll no longer tapers to a point. |
| D09 stone | partial | Battered plinth course at the foot of tower and keep walls. Pilaster spacing not changed. |
| D10 ridge | fixed | HM chimney slot is lead grey, so the slate ridge and hip rolls read as ridge tiles, not tan logs. |
| D11 night | partial | Slits, louvres and gable vents glow. Slate roofs at night are still navy. |
| D12 shop | fixed | Counter hatch has loaves, jug and cloth on the counter; the hanging sign is an oak frame with a board painted in the trade colour. |
| D13 trees | fixed | Oaks: 11 jittered lumps, 8 x 16 subdivisions, softer shading, three hue families (deep, olive, yellow-green); orchard trees 6 lumps and two hue families. |
| D14 residents, carts | fixed | New HM figure (closed rounded tunic and skirt tubes, hoods, soft caps, kerchief). The torn hem was an engine effect: the walking sway rotated the two halves of anything below y 0.13 in opposite directions; `ResidentsKit.softSwing` (HM only) shears smoothly across x = 0 (Bay shader text unchanged). Wheels: felloe ring, eight spokes, hub. |
| D16 D17 D18 D20 D21 D22 | not done | |
| D18 | partial | Bunting and pole only. |
| D19 sea | partial | Murky green-blue `sea` and shingle `sand`, `wet` in the palette and `surround`; the shallow band in the shots is still turquoise (render path to check). |
| #151 mill | not done | |

Shared files touched (gated; Bay parity 30 of 30 byte-identical): bay/kit/roof.ts (thatch only, `extras().rustic`), bay/kit/terrace.ts (`crenel` only), bay/kit/walls.ts (rustic only), bay/kit/build.ts (`unpaved` only), bay/kit/extras.ts, render/figures.ts (`softSwing`), town/generate.ts (`floorsAt`), theme/kits.ts, e2e scripts (OUT env).

# R10 Hearthmoor, village pass (separate cottages, mills, cobbled junctions)

Done 2026-12-09 on branch r10-hearthmoor. Shots: /mnt/project-files/r10/hm-final/ (`OUT=... node e2e/r10-review.mjs hearthmoor 5181 7`, plus hm-mill*, hm-junc*).

- Plots: `BuildRules.plots { max: 2, rare: 0.3 }` (Hearthmoor only). `generate.ts` `fits` refuses a generated house whose connected cluster (cells that share a quad) would exceed `max` cells (one more with chance `rare`), so houses are 1 to 3 cells with a free cell between them; keep cells (floorsAt >= 3) are exempt. Top-up builds only spots that still fit, and spur roads are not laid in the gaps when plots are on. Gardens, hurdles, woodpiles and haystacks come from the existing home-garden props. Player-built cottages still merge. Bay unchanged (rule absent).
- #151 mill: `Theme.village` (`VillageKit`, hearthmoor/village.ts) and `render/village.ts` (`millSites`, `createVillageView`, wired in main.ts). Up to 3 per island, 9 apart: a one-storey house with a river cell beside it (not a bridge). Oak undershot wheel (two rims, spokes, 14 paddles, hub, axle), bearing posts and a plank, scaled 1.45, turning slowly with wall time, two detail levels, nothing beyond 50 units; instanced, 4 draw calls. The mill house is the ordinary thatched cottage.
- Cobbled junctions: every lane vertex with 3+ land road arms gets a patch (radius 1.0) of irregular fan-stones in a jittered lattice on a dark bed, one small mesh per junction, shown within 40 units of the camera.
- D19: sea tint pulled further to grey-green (`greyGreen` t 0.82, shallow 0xa2b8a8). D11: night sky keys desaturated (slate roofs read blue-grey, not navy).
- Not done: well or market cross at junction centres (would block carts), D18 wattle detail, D20 smoke wisp, D22 more daub colours, islet hut roof; mill house is not stone; wheel sits at the edge midpoint so it can be off the wall centre.
- Shared files: town/generate.ts (plots, gated), theme/kits.ts, theme/types.ts, main.ts (village view, inert without `Theme.village`).
