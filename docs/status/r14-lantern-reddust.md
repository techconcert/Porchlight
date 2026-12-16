# R14 Lantern Valley (#198) and Red Dust (#199) tier pass (branch r14-lantern-1)

## Lantern (eastern look, walls.ts, props.ts)
- Mid tier: flat-bar lattice in windows (2 vertical, 2 rails) and studs every 0.4 m over the plank skirt and rail.
- Far tier: dark eave beam, edge posts, plank skirt (skips doors) and a rail as flat quads; window lattice (3 bars, 2 rails) over the paper. Walls are no longer plain cream.
- Festival strings: hemp cord, wider and longer streamers, bigger lanterns (read as strings, not stray lines).
- Not done: tile gap at a hip edge (one small cream sliver seen at a hip corner, not root-caused); pagoda lower storeys keep the house footprint (pent skirts step visually).

## Red Dust (hab && !hull only)
- setRoundR(0.9) for the world; far copy gets true arc corners (tangent cut), mid a finer cut: capsule plans at every distance.
- Lid rings 2->3 (far), 3->4 (mid); softer baked shade contrast (less lumpy facets).
- Vertical panel seams now also at mid tier.
- Cool fresnel rim in town shader (reddust only, sloped metal only; flat ground, flat tops, roads excluded).
- Known: some mid-distance modules on irregular quads still show faint lid facets.

## Checks
- Perf: lantern max 812k tris, 149 calls; reddust max 909k, 139 calls.
- Bay parity 30/30 vs r13m9 (r14l1 deleted). tsc clean; vitest src/theme/reddust, lantern pass.
- Zoom shots (6 levels, day/night, landscape/portrait) read via contact sheets: no popping, gaps or z-fighting seen. e2e/r13-reddust.mjs now takes --port and OUT.
