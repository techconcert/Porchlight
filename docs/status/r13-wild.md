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

## Remaining gaps
- The log bridge reads as a timber deck with side logs, not yet a single fallen trunk; moose and bear not done; dam pieces for the Dam tool; hollow and drey trunks thin.
- Engine terrain (levels) is still faceted at ridges (shared with every world).
- Outdoor acts run in the day window only; squirrel nut burying is not season gated.
