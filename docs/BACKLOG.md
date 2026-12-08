# Backlog

Tracked as GitHub issues on techconcert/Porchlight (labels: foundation, visual, fun).

## Done
#1 trees, #2 home gardens, #3 ground colours, #4 reset map, #5 rivers/lakes/bridges, #6 variation study, #7 shingles and colours, #8 terraces, #9 demolish, #10 glow hover, #11 bridge and river polish, #12 roof types, #13 art overhaul (rollout S0-S7), #14 roof colours, #15 wildlife, #16 tree planting, #17 wildlife polish, #18 toolbar, #19 placement flash, #20 water animation, #21 10 storeys, #22 colours and Paint, #23 courtyard gardens, #24 residents outdoors, #25 water redesign, #26 hub roof variants, #27 roof gaps and camera, #28 rounder walls/kerbs/banks, #29 terrace detail, #30 stilts (timber post-and-beam frames, soffits, bridges), #31 Generate world, #32 toolbar icons. Release 2 = v2 items. #33-#46 v3 "Infinity island" (coastline island, stilt houses, piers, causeways, river mouths and quay heads, distant islands, sea life, tree clusters, Generate 85 to 90%, fixes, perf pass). Release 3 = v3 items. #47-#61 v4 "heights" (levels 1 to 5 with Raise and Lower, hilly island, rivers downhill with rapids and waterfalls, roads, sidewalks and buildings on slopes, painted stone walls, river mouths into the beach, Generate on terrain, far-view perf). Release 4 = v4 items. #62-#66, #87-#93 v5 (visual audit and fixes, theme foundation, fun brainstorm). Release 5 = v5 items. #67, #68, #69, #70, #73, #75, #79, #83 v6 (follow a resident, mood bubbles, greetings, shop trades, porch and street decor, evening walkers, photo mode and postcards, ambient soundscape). Release 6 = v6 items. #71, #72, #74, #77, #78, #80, #81, #82, #84, #85, #86, #92 v7 (shop signs and house names, light pools, market day, island codes, beach finds, weather, memory book, optional ideas, window boxes, ferry, festivals, seasons), with a performance review (docs/qa/r7-perf.md). Release 7 = v7 items.

#95 garage used without being drawn: not reproducible (a test pins it).

#76 soft milestone cards: closed as not planned.

## Open
- Release 9 worlds: see docs/specs/r9-requirements.md (issues #104-#173, labels by world, milestones Release 9 and Future worlds).
- Street perf: triangle count at street level is above budget (docs/status/v3perf.md).
- River mouth seam: faint seam where a river tile meets its mouth channel.
- Slipway variant of the coast end pieces (not done in #38).
- Sea life not done: buoys, lobster pots, shore wave lines, sparkle and moon glints.

No fun items are open.

## Known minor leftovers (for a future polish pass)
- Faint pale facet in the water at dead-end river arcs; slightly knobby bank bulge at house corners in water.
- Very large merged roofs (dense blocks) still undulate slightly with the irregular grid (residual of #88).
- Bank ledge narrows to half width for ~0.14 cell where a river arm meets a swelling house ring (#62).
- Roof tile facets at 10 to 15 m; distant trees simplify past about 24 m; some details simplified on strongly twisted quads.
- Islets are not buildable: the ferry's islet is scenery (differs from #82).
- Island codes are only checked in Chrome, and the town does not persist across a page reload.
- Sound keeps playing in a background tab.
- Older per-frame garbage (walkers, distant boats, wildlife) and a bundle over the 500 kB warning (docs/qa/r7-perf.md).
- Not tested on a real phone or low-end GPU.
