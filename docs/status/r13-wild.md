# R13 Wildwood, phase 1 (#169, #170, first pass of #172)

Branch r13-wild. Wildwood is registered `playable` with a lazy loader and stays `dev: true` (needs `?worlds=all`). WORLDS order untouched.

## Done
- src/theme/wildwood/: palette (moss, earth, rock, bark, fern, berry, firefly; dawn mist, dappled noon, amber dusk, moonlit night, no window pools), strong seasons (red autumn leaves, snow winter), sound (leaves, stream, songbirds, woodpecker, owl, crickets, beaver slap, stag roar; no bells, doors or music), tools (Den, Feeding spot, Trail, Dam, Stream, Tree), words, feeding-spot trades (berries, acorn oak, fishing pool, beehive tree, mushroom ring, sunning rock).
- Animal figure kit (animals.ts): fox, rabbit, badger, hedgehog, squirrel, beaver, deer; three LODs; trot leg swing from each species' hip height plus body bob (render/figures.ts).
- Residents ARE animals: one species per household (`ResidentsKit.species`), each with its own day shape (foxes, badgers, beavers dusk; hedgehogs night; squirrels day; rabbits dawn and dusk). Acts: beaver drags a branch, squirrel buries a nut, badger drags bedding, deer grazes, hedgehog forages.
- Deer (common) and foxes walk the trail graph as the vehicles; never park.
- Nothing human: dens use the gated `wild` extras look (no windows, doors frames, chimneys, porches, dormers, timber; turf roofs; dark den mouth); trails are unpaved earth; `props.wild` makes the engine place no lamps, wall decor, strings, stalls, window boxes or festivals; no lighthouse, boats, ferry or islet cottages; gardens become ferns, logs, stumps, boulders and mushrooms; fireflies are the tree night glow.

## Shared files touched (Bay parity checked)
src/theme/kits.ts (SpeciesKit, ActDef.species), src/theme/types.ts (Palette.noPools, PropKit.wild), src/theme/bay/kit/{extras,walls,build}.ts (wild look), src/render/figures.ts (per-species meshes and shader; default text identical), src/render/pools.ts, src/town/{jobs,walkers,outdoors,props,events}.ts, src/theme/registry.ts and its test.

## Round 2 (#171 first pass, #173 bits)
- Homes: `src/theme/bay/kit/wild.ts` (gated on `extras().home`, set only by Wildwood). The engine picks a home type per building vertex (`homeOf` in render/town/specs.ts: lodge beside water, else sett, warren, drey, hollow tree, rock outcrop by hash) and the roof corners grow its parts: dark mouths with spoil heaps, grassy hummocks with holes, trunk with twig ball and leaves, mud dome with crossed sticks, hollow trunk with dark opening, stacked boulders with a cave. Stilt stairs and shop awnings are off.
- Stone kerb and corner posts removed on dens (earth ledge in the wall colour); stream banks and wall bases are earth (`GroundLook.earth`).
- Fireflies bigger and more numerous. e2e/r13-wild.mjs takes p2 close-ups of each home type (day, night) and of walking species.

## Round 3 (Opus review: houses with grass roofs -> mounds)
- Dens are no longer houses. `src/theme/wildwood/kit/mound.ts` builds each den cell as a low (0.46 storey) cosine dome of earth and grass that falls to the ground at lesser neighbours (neighbouring mounds merge into rolling ground); no walls, gables, braces, plinth or ridge. Stacked floors make one taller knoll drawn by the top cell (`BuildingOpts.level`). Home features sit at ground level on the mound: sett mouths with spoil heaps, warren holes, beaver stick dome by water, gnarled hollow trunk with roots, drey in a leafy crown, rock outcrop with a cave. `bay/kit/wild.ts` and `Extras.home` removed; Bay code paths untouched.
- Denser forest: extra tree clumps and undergrowth (ferns, logs, stumps, boulders, mushrooms; home -1 gardens) on free meadow, Wildwood only (`placeProps`).
- #173: deer and fox swing their legs (VehicleKind.hip, per-kind leg material, phase from distance travelled; rigid vehicles keep the shared material); birds live in flocks of five and take off together, twice as many perches used.
- e2e/r13-wild.mjs: home close-ups pick the clearest of eight angles; animal close-ups re-read the live walker.

## Round 4 (Opus review of round 3)
- Dens: `mound.ts` now builds a round dome per den vertex (cosine ramp, zero slope at crest and ground, over half an edge from the vertex and from ridge segments towards neighbouring den vertices), in the meadow colour so it blends into the ground; coarse tiers 3 and 5 segments per quadrant, no cell-aligned plateaus or peaks. (The big faceted hills in the shots are the engine terrain levels, unchanged.)
- Stream banks (Wildwood only, `GroundLook.earth`): a rounded grassy slope into the water instead of a vertical wall, with reed clumps and small stones (`bay/kit/ground.ts`).
- Forest: trees may stand beside dens (never beside a trail or stream), 85 percent of such vertices, clumps of 3 to 6 with a random main kind (broadleaf, conifer, blossom): 120 -> about 970 trees on seed 7.
- No piers in Wildwood (`generate.ts`): the dark fence-like structure on the far shore was a generated pier with stilt houses.
- Fallen-log bridges: a bridge cell is a laid-log deck with a thick log along each outer edge, no parapet or stone arch (`bay/kit/build.ts`, `logBridge`).
- Flocks: followers land on the free perch nearest their leader's destination, so the five fly together as a moving group.
- e2e/r13-wild.mjs: close-ups failed because `view.follow` eases the orbit target down to y = 0 (SURFACE ease in render/scene.ts); `aim()` pins `follow.surface` to the target height. Deer are herd vehicles and are aimed at via the traffic car. Setts: four low views round the mound. Shots are p4-*.

## Round 5 (Opus review of round 4)
- Overview lattice: cause was the contact-shadow rings (`town.ts buildContact`, ink alpha 0.55 round the dual cell of every built vertex), drawn for mounds that have no walls, so every den cell got a dark outline. New palette flag `noContact` (Wildwood only); Bay unchanged. This also removed most of the faceted look on hills in the trail shot (the dark ring edges), so no separate smooth-normal gate was needed (the plinth normals were already smooth).
- Dens read from the overview: features are now built in the far tier too (thinned: no sticks or roots, halved dome rings and segments), a worn earth apron (lobed disc on the ground) at every entrance, bigger sett mouths, lodge, rock outcrop and hollow trunk.
- Lodges: smooth ellipsoid dome with smooth normals and six neat staggered courses of tangential sticks (no random crossing sticks); spoil heaps are smooth domes (no jitter). All domes and hole hoods now carry analytic smooth normals.
- Perf (WORLD=wildwood QUICK=1 frames): 859k to 938k triangles, 89 to 118 calls.
- e2e: shots are p5-* (new p5-mid), squirrel uses a wider higher view with a re-pin; the squirrel close-up still lands off-centre in some runs (the walker is at the bottom edge behind the toolbar): unresolved.

## Remaining gaps
- The log bridge reads as a timber deck with side logs, not yet a single fallen trunk; moose and bear not done; dam pieces for the Dam tool; hollow and drey trunks thin.
- Engine terrain (levels) can still look faceted at steep ridges (shared with every world); much milder now the contact rings are gone.
- Outdoor acts run in the day window only; squirrel nut burying is not season gated.

## Round 6 (Opus review: animal models were crude)
- `src/theme/wildwood/animals.ts` rebuilt: smooth ellipsoid bodies (10 x 18 at the near level, 6 x 11 mid, 4 x 7 far), distinct round head with muzzle, dark eye dots, nose, soft ears (flat swept leaves), and legs as short capsule tubes that start inside the belly and hang straight from the hip (the trot swing from `HIP` is unchanged; tails and ears stay above the hip). Species: fox (orange, white chest, cheeks and tail tip, dark socks, bushy tail), rabbit (haunch, long leaning ears with pink inside, cotton tail), badger (grey wedge, white face with two black stripes painted per vertex), hedgehog (dome with 40 soft cream-tipped cones, pale face), squirrel (red, ear tufts, big plume tail), beaver (chunky brown, orange teeth, flat dark tail), deer (slender, long neck, big ears, soft white rump faded in per vertex, dark socks).
- Stags: the herd gets a third vehicle kind `stag` (`mobility.ts`, share 20, deer 60, fox 20) with antlers; resident deer are does.
- e2e/r13-wild.mjs: close-ups frame the animal by its live position (re-read each try) from a steep side view, check its screen position (and raycast occlusion by hills) and re-aim; `ANIMALS=1` runs only the species shots; shots are p6-*. Cause of the old squirrel miss: the close-up re-read picked a fading (scale 0) squirrel; it also keyed deer and the resident species '6' alike.
- Checks: tsc clean, vitest src/theme 141 and src/town 359 pass, Bay parity 30/30 identical, perf wildwood frames 88 to 118 calls and 861k to 936k triangles (was 938k), no console errors.
- Gaps: the resident deer (species 6) never walks in the 08:00 to 16:00 quick window, so only the herd deer and stag are shot; tails show mild facets; deer legs swing a wide 0.55 rad (shared shader).

## Round 8 (user direction 2026-12-16: no humans, no buildings; only animal dens for 10 to 12 species)
- Twelve species (kit/animals.ts, same soft toy style, three LODs): the seven old ones plus otter (sleek, cream throat, tapering tail), owl (upright bird, facial discs, yellow eyes, ear tufts, folded wings, two legs), mole (velvet body, pink snout and spade hands), wild boar (heavy wedge, back ridge, snout disc, tusks) and brown bear (barrel, shoulder hump, tan muzzle). Each has its own day rhythm (otter midday, owl night shift, mole small hours, boar dusk to dawn, bear late morning) and an outdoor act with a prop (fish, pellet, molehill, wallow, scratching a trunk).
- Den matches the household: `SpeciesKit.den` (species to home type), species of a building = `of(building id)` (weighted bag: otter, beaver, bear rarest), den of every vertex of that building = `den[species]` (`homeOf` in render/town/specs.ts now looks the building up through `ctx.unit`), so resident and den always agree. Home bits are 5 per corner (31 none). Dens: 0 badger sett, 1 rabbit warren, 2 squirrel drey, 3 beaver lodge, 4 owl hollow tree (hole high up, perch), 5 bear cave (rock outcrop), 6 fox earth under roots, 7 otter holt (bank hole, stones, reeds, mud slide), 8 mole hills, 9 boar wallow and branch nest, 10 hedgehog leaf pile by a log, 11 deer bed in a ring of bramble.
- No buildings: a Feeding spot (shop cell) is drawn by the mound kit as nature only, on a low swell of its own with no ridge to dens: 12 berry bushes, 13 acorn oak with acorns, 14 fishing pool ringed with stones and reeds, 15 beehive tree (hanging comb, bees), 16 mushroom ring, 17 sunning rock. Colours come from the trade (`SLOT.AWNINGB + corner`). Engine signs and stands are not placed in Wildwood (`props.ts`). Audit of the rest (lamps, decor, strings, boxes, festivals, piers, boats, lighthouse, ferry, window boxes, chimneys, windows, doors, awnings, porches, bridge parapets) was already gated in rounds 1 to 4; bridges are laid logs.
- e2e/r13-wild.mjs: `--port=`, shots are p8-*; den close-ups by den type and feeding spot (other seeds fill missing trades), `ANIMALS=1` shoots each new species at any hour in daylight (hour restored after).
