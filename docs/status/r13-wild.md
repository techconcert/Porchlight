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

## Gaps (next round)
- Homes (#171: sett, drey, lodge, warren, rock outcrop, hollow tree) are still earth and rock mounds with turf roofs; stilt stairs over water are not hidden.
- Stream banks and wall bases still show the Bay's thin stone kerb and corner posts; trail edges need softer earth.
- Herds are sliding deer (no leg swing in the vehicle shader); moose, bear, bird flocks, beaver ponds and fallen-log bridges are #173.
- Outdoor acts run in the day window only (the engine's `outHour`), so night animals act only at dawn and dusk; squirrel nut burying is not season gated.
- Forest density is the Bay's tree clusters; denser forest and more logs and ferns as free props are next.
