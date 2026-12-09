# Release 10: Hearthmoor and Frostfjord

Picked 2026-12-09 as the two easiest worlds in docs/specs/r9-requirements.md: both keep the sea surround, the dome sky, rivers, piers and trees, and both derive from the Bay's timber-frame cottage kit (no new surround or sky kind, no animal kit, no multi-level network). Milestone "Release 10" (#9): issues #149-#153 (Hearthmoor), #159-#163 (Frostfjord).

## Phases (Sonnet codes, Opus reviews each phase from screenshots)

1. World data (#149, #159) plus mobility (#153, #163) and residents' acts (#152, #162): registry entry playable, `src/theme/<id>/` folder, palette, sky keys, ambience words and dress, sound recipe, tool map, text and keeps, trades data, vehicle builders, acts with props.
2. Buildings (#150, #160): kit variants derived from the Bay kit via options (no copy-paste fork of the whole kit). Hearthmoor: jettied upper storeys, thatch and wood-shingle roofs, stone towers, castle keep for 4+ tall clustered cells. Frostfjord: tall timber houses in red, ochre, white, steep turf or snow-loaded roofs, big chimneys, stilted boathouses.
3. Terrain features (#151, #161): Hearthmoor waterwheel mill on river bends, timber quays with cranes, oaks and orchards. Frostfjord frozen shallow band with fishing huts and holes (melts in summer), ice at river edges, boathouses and fish racks, firs and birches, aurora on clear nights.
4. Critical 3D design review, QA (world e2e like e2e/r9-proof.mjs), Bay parity (e2e/r5-audit.mjs vs release-9), perf (~30 fps target, r7 method), first-load bundle must not grow (worlds are lazy chunks).

## Narrative spec (from the Worlds spec doc)
Hearthmoor (medieval)
A walled market town of half-timbered houses, a mill, and a small castle on the hill.
Resident tasks: draw water from the well, bake bread in a shared oven, herd sheep and geese through the lanes, chop wood, tend the strip fields outside the wall, ring the curfew bell.
Vehicles and mobility: horse carts (car kind) and hay wagons (van kind); a mounted rider now and then; pedestrians on packed-earth lanes with cobbled squares; river barges.
Buildings: jettied half-timbered houses with overhanging upper storeys, thatch and wood-shingle roofs, stone towers for tall buildings, a castle keep when four or more tall cells cluster. Shops become a smithy, a tavern, a baker, a weaver, a chandler and an apothecary; market day becomes a fair with jugglers.
Terrain: keeps sea, rivers and trees; a waterwheel mill appears on a river bend; piers become timber quays with cranes; trees become oaks and orchards; a town wall can follow the coast (later). Raise and Lower make a castle hill.
Tools: House = Cottage, Shop = Workshop, Road = Lane, Pier = Quay, River = Mill race, Tree = Oak.
Sound and music: hooves and cart wheels as traffic, the blacksmith's hammer and church bell as town events, geese and roosters in place of gulls. Music: lute, recorder and hand drum, light and folky.
Palette: daub #EADBB8, timber #5A3E2B, thatch #C9A45C, stone #9C9486, moss #6E8A4E, banner red #A8322D, torch #FFAA4A.
Day and night, weather: torchlit night with fewer, warmer light pools; foggy mornings over the fields. Weather and seasons as today, with harvest festival in autumn.
Feasibility: M to L. Closest to today's cottage kit (timber frames already exist), so the jettied storeys and thatch are the new work. Overlaps the free world in feel; give it strong differences (thatch, wall, castle, carts) so it reads as worth unlocking.
The five added worlds
Frostfjord (winter fishing village)
A red-and-ochre timber village on a fjord, with dog sleds, ice-fishing huts and the northern lights.
Resident tasks: ice-fish through holes in the frozen bay, hang fish to dry on racks, shovel snow off roofs, stack firewood, take a sauna then roll in the snow, tend reindeer.
Vehicles and mobility: dog sleds (car kind) and reindeer sledges (van kind); kick sleds and skis for pedestrians; small fishing boats in open water.
Buildings: tall timber houses in red, ochre and white with steep turf or snow-covered roofs and big chimneys; boathouses on stilts. Shops become a smokehouse, a sauna, a knitting shop, a ski maker, a bakery with cardamom buns and a net mender.
Terrain: keeps the sea but the shallow band freezes into ice with fishing huts; rivers keep running with ice at the edges; piers become stilted boathouses and fish racks; trees become firs and birches. Raise and Lower make steep fjord walls.
Tools: House = House, Shop = Shop, Road = Lane, Pier = Boathouse, River = Stream, Tree = Fir.
Sound and music: crunchy footsteps, sled bells, wind over snow, cracking ice, ravens in place of gulls. Music: soft fiddle and celesta, hushed.
Palette: barn red #A63A2E, ochre #D29A3A, timber white #EFEAE0, snow #F4F7FA, ice #BFD9E6, fir #2E5240, aurora #6EE7B7.
Day and night, weather: a short pale-gold day, a long blue twilight, and northern lights on clear nights. Weather is snow (reuses rain with flakes) and sea fog. Seasons: a short midnight-sun summer when the ice melts.
Feasibility: M. Closest to today's systems: it keeps sea, rivers, piers and trees; snow already exists as a season. New work is the frozen sea band, sleds and the aurora.
