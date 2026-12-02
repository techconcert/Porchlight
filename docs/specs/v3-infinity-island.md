# v3 Infinity island: design and architecture (issue #33)

Status: approved by the user 2026-12-01 (decisions in section 10). Author: Sonnet design/architecture agent; reviewer: Opus.
Scope: issues #34 to #41 and #44 (#42, #43 are small bugs handled elsewhere). Prototype (proof of concept only): branch `claude/project-thread-k6p1u1`, `prototypes/infinity-island/`.
Numbers marked **(estimate)** are not measured. Numbers marked **(computed)** come from `src/config.ts`. **(proposal)** is a starting value to tune by eye in the named issue, kept as one config constant.

## 0. What the prototype taught us (and where it must not be copied)

1. Its mask is **smaller than today's island in places**: `shoreRadius` (shape.ts) is 24 on average and `dent(...)` cuts coves 4 to 8 units deep. Today's rim is about 25.4 to 26 (computed: `GRID_RADIUS` 7 x `LATTICE_EDGE` 4.19 = 29.4 hex corner, apothem 25.4, `roundRim` ROUND_RIM 0.85, grid.ts). It violates the #34 hard rule. Production uses a union with the current disc (section 1).
2. Its stilt houses, piers, boats, islands are **free-standing props**, not grid vertices (main.ts `stilts()`). Production shallows must be grid vertices, or occupancy, WFC and pathfinding cannot see them.
3. Its seabed and depth map are derived from the grid's own outline (`shoreLoop`, `makeShore().s`, O(loop) per sample). Good idea (the beach starts exactly at the land edge), but it is too slow to sample freely (section 7).
4. Worth keeping: depth-map water shader (sea.ts `createWater`), seabed heightfield with painted vertex colours (`createTerrain`), fog plus sky dome so no plane edge shows (scene.ts, `FOG`), the `cleanTriangles` and `smoothBoundary` grid fixes (prototype grid.ts), polar mesh islets (far.ts `createIslet`).

## 1. Coastline from a noise mask, inside the existing grid pipeline (#34)

**Decision:** keep `buildGrid` (src/grid/grid.ts) and its four steps (triangulate, pair, subdivide, relax). Only step 1 (which lattice triangles exist) and the rim treatment change.

- New pure module `src/grid/shore.ts`, seeded, no Three.js: one scalar **shore field** `shoreField(x, y)`: signed distance-like, negative on land, 0 at the waterline, growing seaward. It is `min(discField, noiseField)`:
  - `discField = r - R_LAND`, with `R_LAND` = today's rim radius (computed once from the same `roundRim` maths, exported so a test can assert it) plus one lattice edge, so today's unbuildable boundary ring is replaced by a ring of new land and **every vertex that is buildable today stays buildable**.
  - `noiseField` = lobes, coves, a spit and a sandbar from 2 to 3 octaves of value noise on the world angle and position (the prototype `fbm` and `shoreRadius`, rebuilt as a field). `min` guarantees the noise can only add land; it never removes any. Coves are allowed outside the disc only.
- The **grid mask** is `shoreField < S_BAND`, where `S_BAND` is the distance at which the seabed reaches the build limit (section 2), about three quads seaward of the waterline (estimate from prototype profile). So the lattice contains land **and** shallows; deep water is not in the grid. `GRID_RADIUS` is raised (9 in the prototype) so the lattice covers the mask; the radius becomes only a bound. Lattice points outside the mask are skipped in `latticeId`, exactly as the prototype does.
- Fixes ported from the prototype: `cleanTriangles` (drop single-triangle tips and pinch points so the boundary is one simple loop), compact unused lattice points, `smoothBoundary` (3 passes) instead of `roundRim`. Smoothing is clamped never to pull a boundary vertex inside `R_LAND`.
- `relax` is unchanged (boundary fixed).
- The seed that drives pairing also drives the shore (`GRID_SEED` for the first map; Reset map rolls a new coastline with the new grid).
- Quad count: today roughly 500 to 700 (CLAUDE.md, `GRID_RADIUS` comment). Land plus a three-quad shallow ring is about 1000 to 1200 quads **(estimate: area of a radius 34 to 36 disc over QUAD^2 = 3.6)**. This is the single biggest cost driver and is why section 7 has a gate.
- Cost note: `locateQuad` (grid.ts) is brute force and is used by pointer picking and `makeHeightAt` (town/heights.ts). With about 1000+ quads and causeways everywhere, add a uniform-bucket index to `grid.ts` in #34 (cell size about 2 QUAD, about 30 lines), tested equal to the brute-force answer.
- **Camera limits** (scene.ts takes an `extent`): feed it the maximum distance of any non-deep vertex, so pan and zoom follow the shore, not the hex. Fog, dome and shadow window already scale from `extent`.
- **Soil rim removed:** `buildGround` in scene.ts (lip, `GROUND.soil`, soil face, `GROUND.oceanY`) goes; the island edge becomes beach terrain (section 6).

Guarantee tests (all in `src/grid/grid.test.ts` / new `shore.test.ts`): (a) every lattice triangle centroid with `r < R_LAND` survives for 20 seeds; (b) non-boundary vertex count with `r < today's rim` is at least today's count (a recorded constant from the old `buildGrid`); (c) boundary is one simple cycle, quads all counter-clockwise with `quadArea > 0` and bounded aspect after `relax`; (d) deterministic per seed, different shape across seeds.

## 2. Terrain classes and per-vertex depth

**Decision: three classes, depth lives on the `Grid` per vertex, computed once at build time and immutable** (the grid is pure data, one per map, so per-vertex terrain is as cheap as `boundary`).

```
Grid (extended):  terrain: Uint8Array   // LAND 0, SHALLOW 1, DEEP 2
                  bed:     Float32Array // seabed height at the vertex, world y (land: >= -0.012)
```
- Order of computation in `buildGrid`: mask and mesh (section 1) -> **land** = vertices with `shoreField < 0` (their dual cells form the land outline) -> `Seabed` (below) -> `bed[v] = seabed.height(x, y)` -> classify the rest: `SHALLOW` if `SEA_Y - bed[v] <= BUILD_DEPTH`, else `DEEP`.
- `Seabed` (`src/grid/seabed.ts`, pure): `height(x, y)` = -0.012 on land; seaward, a beach (steep for about 1.5 units), a gentle shelf through the buildable band, a drop-off to the deep limit (prototype `groundY` profile, `sstep` blends), plus low-frequency noise so sandbars and a spit ridge appear. The beach starts at the true land outline (distance to the dual-cell outline polyline, as in prototype `shoreLoop`), so the seam to the meadow is exact. Distance is evaluated with a precomputed distance grid (section 7), not per-sample loop scans.
- **One sea level:** `SEA_Y = WATER_Y` (-0.14, config.ts), the river surface, so a river mouth meets the sea on the same plane (the prototype used -0.22).
- Constants in `config.ts` next to `WATER_Y`: `BUILD_DEPTH` (houses, piers, stilts) **(proposal)** 0.8 world units (about 3 P, roughly one storey and a bit); `ROAD_DEPTH` (causeway) **(proposal)** 0.4. A road is allowed only where the **seabed itself is high**, which is what makes crossings "where the noise allows" (#37): no second mask, sandbars and spit ridges are the fords.
- Edge cases: boundary vertices stay unbuildable as today (`Occupancy.buildable`: `!boundary`), so every built vertex has a full dual cell. DEEP vertices only occur as the grid's outer fringe, so in practice `boundary` or `DEEP`.

How depth feeds the rest:

| Consumer | Rule |
|---|---|
| `Occupancy` (src/grid/occupancy.ts) | `buildable(v)` = `!boundary && terrain != DEEP`. `canAdd` and `addHouse/addRoad/addRiver` check per kind: house and pier need `LAND` or `SHALLOW`; road needs `LAND`, or `SHALLOW` with `SEA_Y - bed <= ROAD_DEPTH`; river needs `LAND` only (rivers start on land and end at the coast, #38). New array `pier_`. Hover glow already follows `canAdd`, so glow shows only where the build can happen, with no UI change. |
| Ground state (`Occupancy.ground`) | Extended alphabet, section 3. A water vertex with nothing built is `SEA`, never `EMPTY`, so `generate.ts` (`free = ground(v) === 0`) and `isFreeMeadow` (trees) ignore the sea with no change. |
| WFC / module selection | Section 3. Depth is not a state; threshold classes are already folded into the state, and fixed post length removes the need for depth in templates. |
| Render | Seabed mesh vertex colours and the sea shader depth texture are baked from `bed` and `Seabed.height` (section 6). |
| Wildlife, sim | Fish and sea wildlife (#40) use `terrain` and `bed`. Unchanged for #34 to #38. |

## 3. Module selection and the new module sets (#35, #36, #37, #38)

**Decision: extend the ground-slot corner alphabet and keep the layered cell builders; do not hand-author per-pattern meshes.** `pickGround` (src/modules/select.ts) already builds a total canonical table for any base (`table(base)`), and `ground.ts` layers (`waterLayer`, road, ...) filter by state predicate. Today's base 5: 0 empty, 1 house, 2 road, 3 river, 4 bridge.

New states (base 5 -> 9; the table is 6561 entries x 8 symmetries computed at load, trivial, but add a unit test that `pickGround` stays total and record the canonical count **(not measured)**):

| State | Meaning | Predicates |
|---|---|---|
| 5 `SEA` | water vertex, nothing built (shallow or deep) | isWater |
| 6 `STILT` | house stack over shallows | isHouse, isWater |
| 7 `PIER` | boardwalk vertex (over sea, or on shore land) | isPier; isWater only when the vertex is not LAND |
| 8 `CAUSEWAY` | road over shallows | isRoad, isWater |

`isRoad` = {2, 4, 8}, `isHouse` = {1, 6}, `isRiver` stays {3, 4}, new `isWater` = {3, 4, 5, 6, 7, 8 on non-land}. `liftAt` (ground.ts) lifts only bridge corners; causeway is level with land roads (no ramp). `Occupancy.ground(v)` combines occupancy with `grid.terrain`.

Layers (all in `src/modules/`, all rounded per the rounded-edges rule: fillet radius from `round.ts` `ROUND_R`, posts are the existing superellipse `post()` of stilts.ts):

| Piece | Issue | How it is built | Reuse |
|---|---|---|---|
| **Sea cell layer**: a cell with at least one `SEA`-water corner draws land quadrants only for land corners (meadow top at y = 0, rounded beach lip on the seaward side); water quadrants draw nothing (seabed mesh and sea surface are global, section 6). Cell with all four water corners draws nothing. | #34 | extension of `waterLayer`; plinth cut-out through the existing `onHole` / `setHole` path (town.ts `onHole`, scene.ts `setHole`), already used for river cells | `filletOf`, hole mechanism |
| **Stilt foundation** | #35 | A house stack on a `STILT` vertex: ground storey stands on a closed soffit slab with coping at deck height y = 0, plus a deck/porch ring with a thin iron rail where a quadrant has no wall (like terrace deck). Posts at every outline cell like #30, **fixed length to `BUILD_DEPTH`, feet hidden inside the opaque seabed**, so templates stay cacheable by state pattern (no per-vertex depth in a template). Footprints 1x1 to 2x2 and larger come free: the footprint is the connected `STILT`/`HOUSE` corner set, not a template per footprint (same as today's land houses). | `appendStilts`, `terraceCorner`, rail props (modules/stilts.ts, terrace.ts); #30 "post sits on surface" test generalises to the seabed |
| **Pier / boardwalk** | #36 | Arm-based, like roads: from each `PIER` corner an arm to the edge midpoint toward each `PIER` neighbour. Straight, bend, T, cross, end fall out of the corner pattern. Deck width 2 x `SIDEWALK_M` (two people side by side), timber planks (decks) on dark frame (`PALETTE.beam`) posts every cell edge, thin rail, rounded plank ends. **End** variant (ladder or bench) is chosen by a vertex hash, not by a new state. **Shore junction** is the arm toward a `ROAD` or land corner: deck top is `CURB_H`, equal to the sidewalk top, so the join is flush with a threshold plank, no ramp. | arm layer pattern of the road templates (ground.ts); `bar()` for rails |
| **Causeway** | #37 | Road, sidewalks and curbs exactly as on land (same layer), on a rounded stone embankment (retaining wall, `SLOT.STONE`) from y = 0 down to the seabed; wall height is at most `ROAD_DEPTH` + sea, so cheap. No parking bays (section 4). A low arched bridge variant is **not** in v3 (open question 3). | road layer, bank wall from `waterLayer` |
| **Coast end pieces** | #38 | (a) **river mouth**: a `RIVER` corner with `SEA` neighbours: bank walls only along arms facing land; the arm facing the sea has no wall, banks flare to sand fillets, the water vertex shade channel (existing depth value in `waterLayer`) blends the river tint to the sea shallow tint. (b) **roads** that meet a `SEA` corner: kerbed rounded stop (minimum, done in #34); turning circle or slipway variant by vertex hash (#38). (c) **buildings** on the shore: seawall plinth on wall arms that face a `SEA` corner, plus steps or a small quay where the ground storey has a door facing water-side pier/sidewalk. All use `roundCorner` fillets. | `waterLayer`, `round.ts` |

Variation is chosen by `hash(v)`, never by an extra state, so the alphabet stays at 9.

## 4. Pathfinding

Rules (user, CLAUDE.md decision 3: lowest cost and overhead; A* on two graphs, unchanged algorithm in `town/graph.ts`):

- **Road graph** (`buildRoadGraph`, roads.ts): nodes are `hasRoad` vertices, so a `CAUSEWAY` vertex is an ordinary node with no code change. Piers and stilt houses are never road vertices, so **cars cannot reach a pier by construction**. Parking bays: extend the existing `ramp()` skip (roads.ts, "no bays on or next to a bridge") to causeway vertices and their neighbours. Heights: a causeway has height 0, so `makeHeightAt` needs no change.
- **Walk graph** (`buildWalkGraph`, walks.ts): sidewalk nodes along causeways come from the existing arm loop (a road vertex next to a non-road vertex, which may now be sea); `occ.isBridge` exclusions for zebra crossings become `isRaised` (bridge or causeway): no zebra on a causeway. Add **pier nodes** to the sidewalk node range (index below `g.sidewalk`): one node per `PIER` vertex at the arm centre, an edge per pier-pier grid edge. **Pier-to-sidewalk join:** for a pier vertex with a road neighbour (or whose nearest sidewalk node lies within 0.6 QUAD), link to that node, the same nearest-node method already used for doors (O(piers x sidewalk nodes) at rebuild; `TownData.update` rebuilds only when the town changes). Doors then connect to pier nodes as well, because they are in the sidewalk node range.
- **Doors** (`buildings.ts`, "every ground wall facing a land road vertex"): a wall facing a `PIER` vertex is also a door candidate, so stilt houses beside a pier get a door. Garages still face land roads only. Windows rule is unchanged (no window where a wall faces or touches another building).
- **Land and water transitions:** pedestrians go from land onto a pier at the shore junction only and may walk onto a causeway (it is a normal road with sidewalks) or a bridge. They never leave piers except at a junction or a stilt-house door. Cars never leave road vertices. Both agents follow the surface (deck at `CURB_H`, causeway at 0) so there is no vertical pop.
- **Strolls to pier ends** (#36): `walks`/`jobs` already assign routines; add "leisure" targets = pier end nodes (vertices with exactly one pier neighbour), rare, same code path as courtyard/terrace outdoors (`outdoors.ts`).
- Reachability test for #36: a `home` on a stilt vertex has `walks.doors.get(id)` in the same `components()` class as a shop.

## 5. Generate world (#44) and trees (#41)

- **#44 (fill 85 to 90 percent).** Today `generateTown` (town/generate.ts) is probabilistic per vertex (`noise < 0.9 - 0.55 * radius`, `< 0.55 - 0.4 * radius` for the second row) with 4 to 6 hubs, so coverage is incidental. Decision: make coverage a measured goal.
  - Define `coverage = (vertices holding house, road, river, planted tree or garden) / (LAND vertices that are not boundary)`; "buildable area" for #44 means land only (generation does not build stilts or piers in v3, and shallows are not counted: open question 4). Export `coverage()` and unit-test it.
  - Loop: lay the street network until a street is within 2 vertices of nearly every land vertex (add hubs and connect by cheapest path until no land vertex is farther than 2 from a road), then fill blocks (existing steps 3 and 4 with probabilities raised), then top up with house/garden/tree on remaining free vertices until `coverage >= 0.85` with a hard stop at 0.90 (keep a few open spots: parks, a green). Retry budget bounded, seeded, deterministic; player cells and `isGenerated` re-roll semantics untouched.
  - Perf: `path()` is an array-scan Dijkstra, O(V^2) per hub; at 2x the vertices it becomes the cost. Replace with the binary heap already in `graph.ts` `astar`.
  - Must run after #34 (the target area changes). A first pass on today's disc is possible earlier, but the thresholds are tuned once, after #34.
- **#41 (tree clusters).** Place clusters with seeded Poisson-disc (blue-noise) sampling on `isFreeMeadow` vertices (props.ts) with a clearance of one vertex from road, sidewalk (roads' neighbours), river, building, garden, prop and a new "not within 1 vertex of the shoreline" rule; cluster centre, radius and count from the seed (deterministic for Generate). Works for the Tree tool (drag paints a cluster: reuse `planted`). Independent of the rest of the terrain work; do it in parallel with #36. `Planted` and `genTrees` already track generated trees, so re-roll stays correct.

## 6. Art direction (also summarised in docs/design-guidelines.md, "v3: sea and coast")

Look: calm, readable, same soft-lit clay as the town; the sea is a play surface, not a simulation.

- **Beach:** sand strip about one quad wide where land meets sea. Vertex colours: meadow -> dry sand `0xf1dcaa` -> wet sand `0xcfb888` at the waterline -> seabed `0xe9dcb2` with seagrass patches `0xa3c996` (prototype `createTerrain` values, **proposal**, tune against `PALETTE.sidewalk` 0xe6dac6 so sand and sidewalk never merge). Land edge is rounded (fillet), never a straight cut.
- **Shallows to deep gradient:** three bands keyed to depth: turquoise `0x74e2d2` for **exactly the buildable band** (depth <= `BUILD_DEPTH`; it must read as "you can build here"), clear mid blue `0x3fb4cf`, deep blue `0x1c5fae` as the natural limit (prototype `SEA_COLOURS`, **proposal**). Seabed shows through the shallows (alpha 0.45 to 0.78), deep water is opaque. Colour is tinted per time of day by the existing water key in `SKY_KEYS`, as the prototype `setTime` does.
- **Foam:** a white lap line at the waterline (shader, depth near zero, a slow sine so it breathes) and a small ring at every post and pile: one `InstancedMesh` of ring quads for all posts and rocks (one draw call). White foam is dimmed at night (greyed by the daylight water ratio).
- **Horizon fog:** fog colour is the horizon colour of the current sky key (already how the game works: dome is `fog: false`, sea is fogged), `FOG.near` 90 to `far` 640 in the prototype **(proposal, scale with `extent`)**. The sea disc (radius 1000, camera far 1600) and the dome follow the camera, so no plane edge shows at any angle; test at the lowest orbit angle and farthest zoom.
- **Distant islands (#39):** 3 to 8 low rounded islets (polar mesh, vertex colours sand/grass/rock, tiny trees instanced), at varied distances inside the fog, never taller than the town's skyline, unbuildable. Two or three have a handful of tiny cottages whose windows share one glass material that warms at night (prototype `windowMat`).
- **Lighthouse (#39):** one, on an outer islet; at night an additive cone beam sweeps slowly (about one turn per 12 s **(proposal)**), off by day.
- **Boats (#39):** rowboat, sailboat, fishing boat (ferry later), 2 to 6 on slow loops with a faint wake; rounded hulls, palette from `PALETTE.coats`/`cars`. Moor at piers is later.
- **Sea life (#40):** rare and readable. Dolphin pod arcs (one event every minute or two) with a splash, whale spout far out (rarer), gulls on posts and piers, jumping fish, buoys and lobster pots bobbing, sparkle by day and moon glints at night. Build on `town/wildlife.ts` and `render/wildlife.ts`. Never more than a few at once (design pillar: cozy).
- **Piers and stilts:** dark frame `PALETTE.beam` for posts and rails (matches #30 stilts), light weathered planks for decks (new `PALETTE.plank` `0xdcc08e`, proposal), no new orange. Everything rounded.

## 7. Performance budget (desktop and mobile)

**Measured baseline** (docs/design-guidelines.md "Performance budget", `node e2e/rollout-perf.mjs`, dense town of 40 cars and 120 walkers, 1400x880, pixel ratio 2, software GL): far camera 132 calls, 236k triangles, 11.2 ms; street camera 120 calls, 293k triangles, 11.5 ms. Budget: 150 calls, 300k triangles. Headroom at the street camera is therefore only about **30 calls and 7k triangles**, so v3 has to pay for itself.

Proposed allocation (draw calls are **(estimate)** from the prototype structure, unmeasured):

| Item | Calls | Triangles | How it stays cheap |
|---|---|---|---|
| Sea surface | 1 | about 200 (disc 64 segments) | one shader, per-pixel depth |
| Seabed + beach | 1 | **about 12k (estimate)** | variable resolution: fine step 0.9 inside radius about 34, coarse step 4 out to about 90, nothing beyond (prototype is a uniform 0.7 step over +-60 = about 58k triangles, computed 171^2 x 2, too much against a 7k headroom) |
| Foam rings (instanced) | 1 | small | `InstancedMesh`, one ring per post/rock |
| Distant islands | 1 to 2 | 3 to 8 islets x about 1k | merged into one mesh each with vertex colours; houses/trees instanced |
| Lighthouse + beam | 1 to 2 | small | merged |
| Boats | 2 to 3 | small | one `InstancedMesh` per boat kind |
| Sea life | 2 to 3 | small | instanced, only while an event runs |
| Plinth, soil face, old ring water | -3 | about -1k | removed (scene.ts `buildGround`, `buildWater`) |
| Pier, stilt, causeway | 0 | grows with content | part of the existing merged town chunks; counted in the 300k triangle cap by the tier system (`TIERS.cap0/cap1`) |

Net **(estimate)** +8 to 12 calls at the street camera, which fits inside 150 but leaves little; **the first gate is a real measurement after #34, not this table.**

- **Depth texture:** bake once per grid from `Seabed` at 512x512 R8 (desktop), 256x256 (mobile). Distances come from a precomputed distance grid over the land outline (one pass, O(N) per cell rather than the prototype's O(outline) per sample), then the seabed mesh and texture sample it. Rebake only on Reset map. Target: bake under 200 ms desktop **(estimate, to be measured in #34)**.
- **Quad count:** 1.6 to 2 times today (section 1). Occupancy arrays, `vertexQuads`, chunk structure scale linearly; the town only builds geometry for cells with content; water-only cells build nothing. Watch: `locateQuad` (add the index), `generate.ts path()`, `buildWalkGraph` doors/piers nearest-node scan.
- **Mobile (web wrapper, later):** not measured at all today. Proposed targets **(proposal, not measured)**: 100 calls, 150k triangles; pixel ratio cap 1.5; shadow map 2048; depth texture 256; seabed fine radius 26 and step 1.2; 3 distant islands, 2 boats, no whale; fewer lit windows. Implemented as one `QUALITY` config object read by the renderer pieces, so desktop is the default and mobile is a switch later.
- **Shadows:** the sea and seabed do not cast; the sun shadow window (scene.ts) is unchanged.
- **Dispose** every new geometry and texture on Reset map (as `Town.dispose` does).

## 8. Order, effort and milestones

Effort is Sonnet implementation plus tests, in agent-days **(estimate; the prototype's own figure for the #34 mask alone is about half a day)**.

| # | Issue | Depends on | Effort | Milestone |
|---|---|---|---|---|
| 1 | **#34 Coastline** in two commits: 34a shore field, grid mask, classes, `Occupancy` rules, `SEA` state with minimal coast cells, locate index, tests; 34b seabed, sea shader, beach, foam, fog, camera limits, soil removal | #33 approved | 3.5 | **V3-A Coast** |
| 2 | **#35 Stilt houses** | #34 | 2.5 | **V3-B Stilts and piers** |
| 3 | **#36 Pier tool** (toolbar slot and key next to Road, per #32) | #34, #35 (doors) | 3 | V3-B |
| 4 | **#41 Tree clusters** (parallel, independent of terrain; can start any time after #34's shore rule) | none hard | 1.5 | V3-B |
| 5 | **#37 Causeway roads** | #34 | 2 | **V3-C Coast complete** |
| 6 | **#38 Coast end pieces** (river mouths, slipway, seawall, quay) | #34, #37 | 3 | V3-C |
| 7 | **#44 Generate fills 85 to 90 percent** | #34 (and #41 for trees) | 2 | V3-C |
| 8 | **#39 Distant islands, lighthouse, boats** | #34 (sea, fog) | 2.5 | **V3-D Open sea** |
| 9 | **#40 Sea life** | #39, #34 | 2 | V3-D |

Total about 22 agent-days **(estimate)**. #42 and #43 are handled separately. Rationale: #34 unblocks everything; stilts before piers because stilt doors need a walkable surface and piers are the clean way to give them one; #37 and #38 after the pier/stilt kit since river mouths and slipways join all of them; #44 after the final island so thresholds are tuned once; #39 and #40 are pure decoration and last, so a perf gate can drop them first. **Gate after each milestone:** `rollout-perf.mjs` (new `e2e/v3-perf.mjs`), tests green, Opus review of shots, user approval before the next milestone.

## 9. Test plan

Unit (Vitest, same style as `src/grid/*.test.ts`, `src/town/*.test.ts`):
- shore/grid: the four guarantee tests of section 1; classes (`DEEP` never buildable, `LAND`/`SHALLOW` boundary matches the threshold, `bed` monotone away from shore on a ray); locate index equals brute force; determinism.
- occupancy: `canAdd` per kind per class (house on shallow ok, river on shallow not, road beyond `ROAD_DEPTH` not, deep never); generated/player semantics unchanged.
- modules: `pickGround` total at base 9 and symmetric; every layer builder produces closed geometry for all 625-of-6561 relevant patterns (reuse `bounds.test.ts` / `modules.test.ts` approach); shared edges between neighbouring coast cells agree (as for roofs); rounded-edges check (no sharp convex corners at junction, as existing tests).
- stilts: every post base lies on or below the seabed within tolerance and above it nowhere in the visible band.
- graphs: a pier component joins the sidewalk graph only at junctions; **an A* on the road graph never returns a node on a pier**; a stilt home's door node is in a component with a shop; causeway road node gets no bay and no zebra.
- generate: `coverage()` between 0.85 and 0.90 for 20 seeds (land only); player cells kept; `clearGenerated` then re-roll is deterministic; no vertex outside `LAND` is written.
- trees: no tree within clearance of any blocker across 20 seeds; deterministic.
- perf smoke: grid build + bake time under budget (the numbers measured in #34, then asserted with margin).

E2E (playwright-core scripts in `e2e/`, outputs `docs/qa/v3-*.png`, following `e2e/v2-stilts.mjs` and `e2e/rollout-perf.mjs`):
- `v3-coast.mjs`: far, mid, street, **lowest-angle horizon** (no plane edge), three seeds, day and dusk, night.
- `v3-stilts.mjs` / `v3-piers.mjs`: stilt house 1x1, 2x2, house plus pier, pier shapes (straight, bend, T, cross, end, shore junction).
- `v3-causeway.mjs`, `v3-mouth.mjs` (river mouth with a bridge near it, road end, seawall).
- `v3-open-sea.mjs`: islands, lighthouse night beam, boats, a sea-life event (forced by a debug hook).
- `v3-generate.mjs`: coverage read-out and shot on three seeds.
- `v3-perf.mjs`: calls, triangles, ms at far/street vs the baseline above, plus a mobile-quality run.
- Haiku QA reviews the shots against this spec; Opus signs off each milestone.

## 10. User decisions (2026-12-01)

1. **Island size:** land plus a **three-quad** shallow ring (accept the cost; the perf gate after #34 still applies).
2. **Reset map** rolls a **new coastline** every time.
3. **Roads on water:** the **level causeway** is enough; no raised bridge.
4. **Generate builds on land and a bit on the shallows** (a few stilt houses and short piers). #44's 85 to 90 percent coverage counts land; shallows get a small, seeded share (tuned in #44, after #35 and #36).
5. **Mobile:** the proposed targets are accepted (100 calls, 150k triangles, fewer boats and islands).

Status: approved by the user; implementation starts with #34.

## 11. Implementation notes for #34 (deviations from sections 1 to 7, with the reason)

- **Land margin:** the land is the v2 disc plus one quad (`LAND_RIM` in grid/shore.ts), not one lattice edge: the v2 vertex count is still reached on every seed (tested) at fewer quads.
- **Round, smooth coast (user rule, 2026-12-01):** the land set is opened and closed (no neck, spike or sliver under three vertices wide), and the shore is one smooth signed distance (grid/seabed.ts: distance to the union of the land vertices' dual cells, rasterised, blurred near and far, pushed seaward by `SHORE_OFFSET`), tested for coverage of every dual cell and for a bounded turning angle on four contours. The visible land edge, beach and waterline are drawn per pixel from that field by a flat shore plane (render/sea.ts), so no mesh facet or cell outline shows. This replaces the "coast cells draw their own meadow" idea: `Town` draws no ground in the sea; the plinth is cut out under every quad with a water vertex and the shore plane is the meadow there.
- **Ground alphabet** is base 6 (SEA only); the rest of the base-9 alphabet arrives with #35 to #37.
- **Buildable** is land only until stilts and piers exist; a spit tip (the only land corner of a quad) and a vertex beside water are not buildable for river/tip reasons (Occupancy).
- **Cost measured** (software GL, dense town, seed 1): the sea, seabed and shore plane add 3 calls and about 15k triangles, ~0 ms; the rest of the growth against the v2 baseline is the bigger island under a town that fills every vertex.

## 12. Implementation notes for #35 (stilt houses), deviations from section 3 and 4

- **Alphabet** is base 7: `STILT` (6) is a house stack on a non-land vertex. The ground layer maps 6 to 1, so the paving beside a stilt house is that beside a land house. `PIER`, `CAUSEWAY` (7, 8) arrive with #36 and #37.
- **Buildable:** `Occupancy.buildable()` stays land only (roads, rivers, the generator); `shallow(v)` is the class check, and a house or shop needs `buildable || shallow`. Deep water and the outer boundary never; roads and rivers never on the shallows.
- **Open stilt storey (revised after review):** over water, level 0 is an open stilt storey, a level-0 gap as in #30, and the house body starts at level 1, so floor lines match land neighbours. The first `addHouse` on a non-land vertex sets `floors = 2` with gap bit 0 (the stilt storey counts in the floor cap `MAX_FLOORS`). `stilted(v, 0)` marks it: it is never refilled (`fillGap` refuses; a click on the posts adds a floor on top) and `removeAt(v, 0)` does nothing. A hit on the posts or soffit (level 0) resolves upward to the first floor (`storeyAt`), so demolish there removes that floor; `removeTop` takes the last floor and the stilts with it (the gap under the top floor goes, as in #30).
- **Frame:** the #30 frame (soffit and coping at the first floor line, girders, knee braces) with `sink` on every non-land corner: posts are one fixed length from `STILT_DEPTH` below the floor line (sea level + `BUILD_DEPTH` + 0.25) up to the soffit, so templates never depend on the depth and every foot is inside the opaque seabed (tested against `grid.seabed.height`), and every post stands at least 0.6 above the water. There is no plinth, no cobble band, no deck ring. Walls above the frame are ordinary upper-storey walls.
- **Foam:** a soft ring at the sea surface under every wet post, one instanced draw (`sea.setPosts`, fed by `Town.wetPosts()`).
- **Doors:** unchanged rule, and a stilt house has none: its first floor is level 1, which nothing walkable reaches until piers (#36).
- **Dry beach:** the inner shallows have the seabed above sea level; a house there gets the same open stilt storey with its posts on the sand (the posts end below the shore plane).

## 13. Implementation notes for #36 (piers), deviations from sections 3 and 4

- **State and rules:** `PIER` (7) makes the ground alphabet base 8. `Occupancy.addPier` / `canAdd(v, 'pier')`: a wet vertex (shallows with the seabed at least `PIER_WET` = 0.2 under the sea), or, as the one shore joint, a dry sandy vertex of the shallows (seabed under `JOINT_BED` = -0.04, so never up on the grass) that has a wet vertex in one of its quads, with nothing else on it. Land vertices never take a pier. A deck edge joins two piers only if one of them is wet (two joints never join), or a pier and a land road. The tests sample the deck over every wet vertex and edge for three seeds: nothing lies over dry ground except the joint edges. A pier vertex takes no house, road or river; demolish (`removeTop`) removes the floors, then the road, then the river, then the pier. Generate never places piers (#44 will).
- **Deck:** per pier corner (a quadrant), a strip along each deck edge (pier to pier, or pier to a land road, the shore joint) of two sidewalk widths, plus a disc at every vertex, so the ends and the outside of bends are round; an inner corner (bend, T, cross) gets a fillet. Straight, bend, T, cross, end and joint all come from the corner pattern. Only the end detail (a lantern post or a mooring bollard) is chosen by the vertex hash, and drawn by the first quad of the end vertex. The top is the sidewalk top (`DECK_Z` = `SIDEWALK_Z`, 0.07), not `CURB_H` (0.05), because the sidewalk strip beside a road is `SIDEWALK_Z` in the ground layer; a road beside a pier uses the sidewalk strip (a pier counts as a house for the paving), so the joint is flush.
- **Kit (revised after review):** every board has a groove each side, tone by board index only, so no seam shows where two cells meet; rail and posts are round (superellipse exponent 2, rail section nearly a stadium); the stair has a landing at the sill, thin treads over water on two stringers, solid treads over the deck, and the deck is the last step down. Planks (`PALETTE.plank`, `SLOT.PLANK`) with dark gaps, a bevelled edge and skirt on a closed slab; a chamfered top rail and a slim mid rail in `PALETTE.beam` on round-square posts that run the fixed `STILT_DEPTH` to the seabed (same parts, `bar` and `post`, as the stilts); a foam ring at every post (`Town.wetPosts`); a newel where the rail stops; a gap in the rail where a stilt house's stair comes down (`PierOpts.gates`) at a shore joint.
- **Pedestrians only:** the walk graph gets one node per pier vertex (index below `sidewalk`), an edge per pier-to-pier edge, and a link to the sidewalk node on the edge toward each land road beside a pier. Nothing in the road graph reads piers (tested).
- **Stilt house doors (decision):** the first floor of a stilt house is level 1, so its door sits at that floor line and a short stair (six plank treads on two dark stringers, 0.84 m run, down to the deck height) runs from the sill outward to the pier beside the wall. `deriveBuildings` considers walls of level-1 cells on a stilt storey that face a pier vertex as door candidates when the unit has no ground door of its own (`Door.level = 1`); the door is keyed to the level-1 cell and `wallArm` draws the stair when the door is above the ground. Garages stay on land roads only. A stilt house with no pier beside it has no door, as before.

## 14. Implementation notes for #37 (causeways), deviations from sections 3 and 4

- **State and rules:** `CAUSEWAY` (8) makes the ground alphabet base 9. A road goes on a shallow vertex only where the seabed is at most `ROAD_DEPTH` under the sea (`bed >= SEA_Y - ROAD_DEPTH`) and the vertex passes the same site rule as a pier: wet (`PIER_WET`), or the one dry sandy shore joint beside the water (`JOINT_BED`). The joint is needed because the shallows between the land and the first wet vertex are dry beach, which is not wet; without it no causeway could ever start at a land road. Deep water, the outer boundary, a vertex with a house, pier or river never take one; a house is refused on a causeway (demolish first). The check lives in `Occupancy.causewaySite`; `addRoad` and `canAdd(v, 'road')` use it, so the hover glow follows it. Measured over six seeds: about 170 eligible vertices per island, 100 to 120 of them wet, and spits and sandbars give chains of up to 11. `Occupancy.isCauseway(v)` is a road on a non-land vertex; to the graphs it is an ordinary road vertex (`isLandRoad` is true), so cars and pedestrians need no new code.
- **Generate** places no causeways (#44).
- **Paving:** a strip beside a causeway is a sidewalk whatever lies beside it (a land road's strip on an edge that leads to a causeway too), so the paving is flush where they meet: same road height (`ROAD_Z`) and sidewalk top (`SIDEWALK_Z`) as land. No ramp (`liftAt` gives a causeway corner 0). Dashed centre line as on land.
- **Embankment** (build.ts `embank`): replaces the plain curb drop where the paving edge faces the sea or a pier. Profile from the sidewalk edge outward: a rounded bullnose (quarter circle, 5 cm), a stone wall down to a ledge 4 cm under the road level, a 5 cm step out, and a darker wet wall down to `CAUSEWAY_FOOT` = `SEA_Y - ROAD_DEPTH - 0.35`. The foot is one fixed depth under the deepest seabed a causeway may stand on, so the template never depends on the depth and every foot is inside the opaque seabed (tested for every foot of a causeway on every eligible vertex over three seeds). Same `SLOT.STONE` and shades as the river bank. Both ends of every wall run are closed by a cap (a wall that stops against the beach or a pier shows a solid end; where two walls join, the caps face each other inside the stone). Bends and dead ends follow the existing quarter-circle arcs, so the outer side is round; the **inner corner of a bend** (two walls meeting at a right angle with the sea in the notch) is filled with a sidewalk fillet of radius `FILLET_SEA` and the embankment runs round it.
- **Foam:** the template lists points along the waterline of the wet wall (`Template.foam`, spacing `FOAM_STEP`); `Town.wetPosts()` adds them to the post rings, one instanced draw (`RING_MAX` raised to 8192).
- **No bays, no zebras:** `buildRoadGraph` skips bays on or next to a causeway (the bridge rule), and `buildWalkGraph` makes no crossing on a causeway or its leg. Pedestrians walk the sidewalks on both sides, joined to the land street's by the same arm loop.
- **Joints, no new special cases:** a pier next to a causeway vertex is a deck joint exactly as next to a land road (`isLandRoad` holds; deck top equals the sidewalk top), and the pier rail stops at a newel there. A stilt house beside a causeway has no door (its doors face a pier only, section 13); a land house beside the causeway's land end uses its ordinary ground door onto the sidewalk.

## 15. Implementation notes for #39 (distant islands, lighthouse, boats), deviations from sections 6 and 7

- **One module, five draw calls** (`src/render/opensea.ts`, hooked only in `main.ts`; `scene.ts` untouched): merged static (islets, trees, cottages, lighthouse), glass (windows and lantern, one unlit material that warms at night), beam (additive, hidden by day), boats (all boats in one dynamic buffer re-posed per frame, not one instanced mesh per kind: fewer calls), halo (turquoise shallows and foam round each islet, and the boat wakes). Measured with and without the group in the same frame (software GL): +5 calls, about 15k triangles. `OPENSEA_CALL_BUDGET` is 6 and tested.
- **Placement:** `planOpenSea(seed, grid, maxDistance)` is a pure function of the map seed. Islets lie on a ring outside the camera's play area (farthest buildable vertex plus the camera's maximum orbit distance, about 178 for the default island), never overlapping, beyond the deep-water limit (`DEEP_LIMIT`, found from the bed profile). The first two sit in the default view's direction. Boats get concentric, non-crossing wobbly loops that are pushed outward until every sample is at the deep limit plus 4 and clear of every islet; the test also samples 3000 s of motion.
- **Own haze:** the scene fog is full at about 5.5 extents, which would hide anything past the play area, so these materials use a longer fog (`near` 0.6, `far` 3 play radii, same fog colour), and everything below a few units of height also takes at least the scene's own fog (the sea's mist), so a beach melts into the horizon exactly where the sea does and only hills, trees and the lighthouse rise out of it.
- **Quality:** `OPENSEA_QUALITY` (desktop 5 islets and 4 boats; mobile 3 and 2) read through the single switch `OPENSEA_PROFILE`.
- **Day and night:** `setLight` uses `Daylight.sunI` (lamp and windows on as the sun fades, off by day); the beam turns once in about 12 s. Foam is dimmed at night.

## 15. Implementation notes for #38 (coast end pieces), deviations from section 3

- **River mouths.** `Occupancy.mouthSea(v)` is the rule: a land vertex with exactly one non-land edge neighbour `w` (a straight stretch of shore), every quad of it either holding `w` or all land, and nothing built on the water vertices of those quads. `addRiver`/`canAdd` allow a river there (the old "no river beside the sea" rule stays for every other coastal vertex: a corner, a neck, a spit). A pier, stilt house or causeway is refused on a water vertex that shares a quad with a river vertex (`riverNear`), and the last river vertex of a mouth takes no bridge, so the cells beside a mouth always draw open sea. Generate is unchanged (its river may now end at a mouth).
  - **Level.** `SEA_Y = WATER_Y` (-0.14): the river tiles and the sea are one plane (tested on every water triangle of the mouth cells).
  - **Cells** (`waterLayer`): a river corner treats an `SEA` neighbour as open water: no bank wall toward it; the water shade falls to a pale value (`MOUTH_D`) by the edge midpoint, where the river's own water ends. The lateral bank (land on one side, sea ahead) curves in by `MOUTH_TAPER` of the half edge over the last 70 percent of the arm, with a rim of sand (`SLOT.SAND`, the shore's sand colour) between the bank and the cell's edge, so the banks taper and round into the beach; the rest of that strip is meadow. A cell is never built from a hand-authored mouth piece: it is the ordinary river corner with one open side.
  - **Channel** (`render/mouth.ts`, `render/sea.ts`): beyond the river's end the water is a rounded trapezoid (a capsule whose radius opens out past the sea vertex), cut off at the chord between the centres of the two quads that hold the edge. Both the shore plane and the sea read it (a uniform array, up to 16 mouths): the shore plane is discarded inside it and the sea is drawn over what the land field calls dry, joined to the open sea by a smooth maximum, so the sand strip and the foam round into the banks with no grass, sand or gap across the mouth. The river's colour fades into the shallow tint over the first 3 units (`uFresh`, riverTint at `MOUTH_D`), and the water over the old land is opaque. The shore plane is cut out only under the quadrants of river corners (not the whole quad, and without the old one-texel spill, which would show seabed beside a coast quad whose plinth is cut too); the seabed mesh under the land is grass coloured so a texel of spill shows meadow, not wet sand. The Town reports each rebuilt quad's mouths through `onMouth` (wired in `world.ts` through `scene.userData.sea`).
- **Road ends.** A land road that stops at the shore (a dead end or a lone vertex, no pier beside it) gets, by `hash(v, 83)`: a **turning head** (a paved roundel of radius 0.5 half edges flush with the end of the road, one quarter in each quadrant of the end vertex, with a painted ring), or, when the sea vertex ahead of it could carry a causeway (`canAdd(w, 'road')`, nothing built beside it), a **quay head**: that sea vertex is drawn as the rounded end of a causeway (the stone embankment, kerbs, foam and round end of #37) though the occupancy holds nothing there (`Town.quayOf`, `refreshEnds`; a pier, house or real causeway on that vertex replaces it; nothing walks or drives out on it). **Deviation:** the spec's slipway is not built; the quay head reuses the causeway kit (no new geometry, one fixed foot depth inside the seabed), and a sloping ramp would need per-vertex waterline data in the template key. The asphalt of a land road and of a turning head always lies inside the smooth land edge (tested over four seeds); the quay head is the one end piece that goes out over the sand and the water. `Town.endPieces()` lists them for tests and scripts.
- **Buildings at the coast.** Checked, nothing to fix: every dual cell of a land vertex (where a house's walls and plinth stand) lies inside the smooth land edge, 0.4 to 0.6 units inside for almost all vertices and 9 cm at the tightest of six seeds (tested), so a house never floats over sand or cuts into the beach, and the shore plane's grass reaches its plinth. No seawall or quay edge is added; section 3's "seawall plinth on wall arms that face a `SEA` corner" is not needed.
- **Meadow tint (follow-up):** the Town's meadow and sand tops (`lit` = `GROUND_LIT`) are multiplied in the fragment shader by the very Color object the scene tints the plinth and the shore plane with (`scene.userData.groundColor`, `uGround`), and take the ground colour field at every vertex like the shore plane does per pixel, so river cells match their surroundings day, dusk and night (tested: one shared Color for any sun value).
- **Mouth seam (follow-up):** the channel starts on the V where the river tile ends (two half-planes through the edge midpoint and the two quad centres), 0.3 behind it, and its start colour is the river tile shader itself (`riverFx` at `MOUTH_D` + 0.14), fading into the shallows over 4.5 units; the bank taper is 0.3 and the sand rim widens to the whole strip and runs a little past the edge midpoint over the shore plane's sand, so no meadow tip or open gap is left.
- Measured: `e2e/v3-coastends.mjs`, docs/qa/v3-coastends-*.png (river mouth, turning head, quay head, house on the shore; street, sea side, mid, far; day and night).
