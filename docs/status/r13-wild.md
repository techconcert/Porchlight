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

## Remaining gaps
- Fallen-log bridges over streams not done; moose and bear not done; hollow tree and drey sometimes pick the small stump variant.
- Home type is per building vertex, not per household species (a template cannot know the resident); no dam pieces for the Dam tool yet; hollow and drey trunks are thin and the dens' timber X braces on gables still show.
- Herds still slide (no leg swing in the vehicle shader); no bird flocks, fallen-log bridges, denser forest or extra logs and ferns; moose and bear (#173).
- Animal close-up shots frame badly (camera lands on the trail, animals tiny); rabbit and deer were not caught in the scan.
- Outdoor acts run in the day window only; squirrel nut burying is not season gated.
- Perf run for Wildwood not repeated this round.
