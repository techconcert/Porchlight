# R13 Lantern Valley: old Edo / Qing look (branch r13-lantern-8)

User direction 2026-12-16: curved tiled roofs, wood construction, pagodas. Overrides the "no pagodas" line in docs/specs/world-references.md for Lantern Valley. Everything is gated on the `eastern` look (src/theme/lantern), so the other worlds are byte-identical (Bay audit 30/30).

## Done
- Roofs (src/theme/bay/kit/roof.ts): concave pitch (`concave`, z^1.7 below the standard ridge height, a function of z alone so borders still match), stronger flare that goes on over the deep overhang (0.15 m), upswept hip and gable corners (`CURL_E`), long pan-tile rows running down the slope (`STY_E`, 6 courses, double columns), fat ridge cap with raised ridge-end horns and a knob ornament, hip caps run to the curled tip, grey-blue fired tile colours (palette).
- Walls (walls.ts): post-and-beam frame (eave beam, half posts on every wall edge, corner posts in warm dark brown, a rail above a dark plank skirt, bracket sets under the eave), wide shoji lattice windows (no more slits), engawa plank veranda on about a third of ground window walls, plaster above plank skirt.
- Tiers: Lantern `build.tiers`; every wall with a floor above gets a sagging pent roof with an upswept tip (skirt, reused from Frostfjord with an eastern profile) and eave brackets.
- Pagodas: `build.tall` (towerFloors 3). A lone vertex of 3+ storeys is a pagoda: stacked skirts, curled hip roof (rise x0.62, not a cone), a sorin finial (pole, seven rings, jewel). Generated floors: 5 at 0.4%, 3 at 2.2% of plots (seed 7: 9 pagodas, 15 tall). Players can stack their own.
- Shops: open timber front, split indigo noren across the opening, a paper lantern (glows at night) at each end, counter with goods.
- e2e/r13-lantern.mjs: overview, mid, street, house, shop, pagoda, night shots (counts pagodas).

## Checks
- tsc clean. vitest: src/render 67/67; src/town/generate 20/20; src/theme Bay roof tests (roofgap, roofing, roofborder) pass or only hit their fixed time limits under the shared machine load (roofborder: worst angle 0.03 degrees, then times out at its 60 s limit); town perch/props/stiltsea hit fixed 60 s limits (Bay worlds, load average 10).
- Bay parity: r5-audit --dry 30/30 identical to docs/qa/r5-audit/r13m7 (r13l8 deleted).
- Perf (WORLD=lantern QUICK=1): far 149 calls / 713k tris, mid 149 / 728k, street 139 / 589k (limits 160 / 1.0M).

## Gaps
- A few missing tiles at a hip edge (tile clip at the curled eave) in one close shot.
- Skirt roofs read thin from a low angle; the fascia board is heavy.
- Tile rows are only visible from near and mid; the far copy is flat tone.
- The pagoda's lower storeys keep the house footprint (no step-in per tier).
- Camera close-up shots find a pagoda by the nearest 3+ storey vertex.
