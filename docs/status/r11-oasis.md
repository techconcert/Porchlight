# Release 11: Palm Oasis, phase 1 (#154 world data, #158 mobility, first pass of #157 acts)

Branch r11-oasis (worktree /home/user/wt-oasis). Registry entry `oasis` is playable with a lazy loader and `dev: true` (needs `?worlds=all`; the orchestrator flips it at release). WORLDS order untouched.

## Done
- src/theme/oasis/: palette (whitewash, mudbrick, earth, palm, frond, salt, door blue-green, sand, night indigo; warm hemisphere so shadows stay warm), sound (dry wind with sand hiss, channel trickle, far crowd, doves, camel grumble and bell; no sea, no surf, no music), tools (House, Stall, Lane, Foggara, Palm; Pier hidden), text and keeps (invented Saharan/Amazigh/Arabic names), ambience (sandstorm = ochre haze, rare rain, seasons Pollination / Long Heat / Date Harvest / Mild Winter), trades (spice souk, potter, weaver, water seller, lamp maker, date stall: stands and palm-wood hanging boards), mobility (camel with rider or packs, a camel string of two roped nose to tail, donkey with panniers), residents (robed figure with turban, hood or headscarf; acts: nap in the shade at noon, carry a water jar, haggle, weave fronds, dry dates, open a channel gate), props (oil-lamp posts, palm-frond fences, camel rails with troughs in place of painted bays, mud benches, clay jars, stalls with cloth shade, wells, date palms and acacias), kit (flat mud roofs).
- Surround: `plain` with `dunes` (theme-gated in src/render/surround.ts): a displaced polar mesh, salt-flat band at the coast, ridged dunes widening with distance, heat-haze colour. The Bay's sea path and the flat plain of the proof world are untouched.
- Flat roofs: the kit forces every roof corner to a terrace; `extras().mud` (src/theme/bay/kit/extras.ts, terrace.ts) draws a plain earth deck with a low rounded parapet in the wall colour; no coping, rail, bushes, barrels or benches.
- No chimneys (`chimney: 0`), no glass (rustic walls: dark openings with shutters), no kerbs, paint or crossings (`lane.unpaved`).

## Shared files touched (all gated, additive)
src/theme/kits.ts (`SurroundKit.dunes`), src/theme/types.ts (`Palette.contactInk`, optional), src/render/town.ts (contact-shadow ink reads it; default is the Bay's green, unchanged), src/render/surround.ts (dune mesh behind `dunes`), src/theme/bay/kit/extras.ts and terrace.ts (`mud`), src/theme/registry.ts and registry.test.ts.

## Known gaps (phase 2 and 3)
- Buildings are the Bay cottage kit in mud (no corner towers, covered lanes, palm-trunk beams, carved screens, agadir): #155. Wall bands and corner posts are a pale earth, still a visible frame.
- Gardens, foggara shaft lines, seguia gates, shaduf wells and three-layer gardens (#156). The River tool draws the Bay's blue river water (not an earth channel yet).
- Camel string is two animals (vehicle API has one position). Acts are spot acts like the Bay's; real job sites come with #176.
- Nap act did not show in the 24 h e2e run (its window is 12 to 15, terrace or garden spots only); the other five acts did.
- Palm placement "only near water" is not enforced by the generator yet; palms follow the Bay's tree placement.

## Phase 2, round 1 (#155 first pass; look gated behind extras().mud)
- Done: no timber head band, edge posts, corner posts, knee braces or foot sill on mud walls; palm-trunk beam ends (small stubs) under the roof line; fewer (38% of window walls are blind) and smaller openings; carved-spindle grilles on 40% of windows, the rest plank shutters in door blue-green; palm-wood timber is now dark (oasis palette only); wall families re-weighted to mudbrick/rammed earth/ochre (whitewash 5); roof parapet horns (stepped corner merlons), water spouts, stair huts / upper rooms, drying mats. Shared files touched (all gated by mud): bay/kit/walls.ts, build.ts, terrace.ts, oasis/palette.ts. Bay parity: 30 of 30 shots byte-identical to docs/qa/r5-audit/po-base (r10final absent).
- Shots: e2e/r11-oasis-p2.mjs -> /mnt/project-files/r11/oasis/p2-*.png.
- Remaining: wall colour still reads pale beige at noon (family tones do not seem to reach the walls strongly; needs a look at town/palette wall tinting or a mud-specific wall shade/tone), taper/batter of walls, arched doors, corner towers, covered lanes, door lintel; all of #156 (foggara shaft lines, seguia gates, shaduf, three-layer gardens, palms only near water, River tool as earth channel).

## Phase 3, round 1 (art director verdict on p2)
- Cause of the pale walls: the oasis palette inherited the Bay's `paleChance` (towers always, tall 35%), so most tall blocks were pale civic. Now `paleChance` {tower 0, tall .04, other .02}, whitewash/salt weights 2/1, and the families are real ksar earth (#b8734a to #c98a5a mudbrick, rammed earth, ochre, rose clay, dark earth; sand plaster #d9b27c). Paint swatches follow (earth tones). Parapets take the wall colour (they were pale for the same reason).
- Floor band lines: they were the per-floor wall bulge (pillow banding); off for mud (walls.ts `bulge`). Roof decks are lighter dusty earth than walls (roofColours #d2ae7e/#dcb98c/#cba878).
- Blind walls: 38% to 10% of window walls (terrace-level work exempt as before). Not a guarantee of one opening per street wall.
- Stair huts: rounded prism room with a doorway, palm-wood lintel and an overhanging flat slab, wall colour.
- Shots: e2e/r11-oasis-p3.mjs -> /mnt/project-files/r11/oasis/p3-*.png. Bay parity 30/30 byte-identical to r10final.
- Remaining: corner towers, a hard guarantee of an opening on every street-facing home wall, wall batter, arched doors, covered lanes, all of #156 (water as earth channel, foggara, seguia, shaduf, gardens, palms near water). Wall tone may be a touch saturated in shade; tune if the director wants it lighter.

## Phase 4 (#155 finish, #156 first pass)
- Corner towers (terrace.ts, mud only, 30% of outer roof corners, near and mid tiers): tapered two-stage shaft, overhanging gallery course, ring of crenellation merlons (4 at mid), dark slit windows on four faces. Arched doors already existed; mud doors now carry a palm-wood lintel (walls.ts).
- Water: oasis river water is muddy green (palette `sea`, `water`, sky-key water); banks stay earthen stone.
- Palms only near water: new optional `PropKit.waterTrees` (3 hops, oasis) in town/props.ts: palm and fruit-kind trees outside it are dropped (acacias stay anywhere); free vertices 1 to 2 hops from a river get a layered grove (tall palm over two small fruit trees, 40%). Vegetable beds are the existing home gardens.
- Shaduf (counterweighted pole, mud pillars, bucket) added to the well prop.
- Shots: e2e/r11-oasis-p4.mjs -> /mnt/project-files/r11/oasis/p4-*.png (street, island-mid, tower, channel, dusk). Old p2/p3 shots and scripts removed. Bay parity 30/30 byte-identical to r10final.
- Remaining: the water is still full cell width (a narrow seguia needs a ground-kit change in waterLayer); sluice gates at lane crossings; foggara shaft-mound line along the river (not started); vegetable layer under palm groves (beds only by homes); hard "palms only near water" is done for generator and clusters but a player-planted palm is also filtered; covered lanes and wall batter still open.

## Phase 5 (art director verdict on p4)
- Bug fixed: player-planted palms away from water stay (town/props.ts filter only drops the generator's).
- Narrow seguia: `GroundLook.narrow` (bay/kit/build.ts, ground.ts `waterLayer(..., narrow)`): in oasis the water and banks of a river quadrant sit in the inner 38% (SEGUIA) with meadow earth either side. Bay unchanged (flag off). Known: small notches at some bends and fillets where the narrowed bank does not meet the corner wedge.
- Foggara: PropKit `shaft?` plus feature kind `shaft`: one spoil ring with a dark hole beside each of the first 6 river vertices downstream of a river's source (town/props.ts, render/props.ts instanced).
- Sluice gates: PropKit `gate?` plus feature kind `gate` where a river vertex meets a land lane or splits (3+ river neighbours), 70% of them.
- Stair huts larger (r .125, rim, taller doorway); deck life: mats, rug, jars, palm stack (terrace.ts mud only).
- Not done: a guaranteed opening on every street-facing home wall (facing logic not cheap). Vitest full run too slow in the time box (tsc clean, Bay audit 30/30 byte-identical to r11m4).
- Shots: e2e/r11-oasis-p5.mjs -> /mnt/project-files/r11/oasis/p5-*.png (p4 shots removed).

## Phase 6 (release-blocking review of p5)
- Seguia (bay/kit/ground.ts, narrow only): bends are now an L of two arm bands with a rounded earth fillet (same width as the arms, no wedge), channel ends are a seguia-width quarter disc, land corners beside the channel are plain earth (no fillet/ring water), banks 26 percent darker earth. Bay unchanged (flag off).
- Mud footing (walls.ts, MUD only): the stone plinth and hillside foundation bands are a darker earthen quad in the wall colour.
- Sluice gates (town/props.ts): stand on the river vertex, width across the first arm's flow.
- Not fixed: cream bank slabs at terrain steps of the channel and the pale lower band on some walls (source not found in the time box, not the wall() or plinth quads); opening on every street-facing wall (P1-4); vitest not run. e2e r11-oasis ALL OK. Shots e2e/r11-oasis-p6.mjs -> p6-*.png (p5 and p1 shots removed).

## Phase 7 (the two P0 defects)
- Cause of the pale band: not terrain steps. Oasis inherited the Bay's `roofWallLuma` 0.1 (wall must be lighter than roof by 0.1), which excluded every mud family (darker than the earth roofs), so only the pale families (Whitewash, Salt plaster, Sand plaster) survived the colour repair; and the Bay's 17 percent two-tone put a pale ground floor under an orange upper. Found by painting slots magenta in place.ts (stone, wall level, bank slots), debug reverted.
- Fix (src/theme/oasis/palette.ts only): `roofWallLuma: -1`, `twoToneChance: 0`, `paleChance` tall/other 0.01.
- Cream bank slabs: bank ledges and walls use SLOT.STONE, BANKMIX and BANKWET; oasis now sets them to dark earth 0x9a7550 (they feed only banks, caps and the channel mixes in oasis).
- Checks: tsc clean, vitest (oasis, ground, banks, props, registry) 25 passed, Bay parity r5-audit --dry 30 shots byte-identical to r11m6, e2e r11-oasis ALL OK. Shots e2e/r11-oasis-p7.mjs -> p7-*.png (p6 and p1 shots removed).
