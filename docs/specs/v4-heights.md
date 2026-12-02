# v4 Heights: terrain levels, a bigger island, Raise and Lower (Release 4, item 2)

Status: approved by the user 2026-12-02 (answers in section 11.3, which override the recommendations below where they differ). Author: Sonnet design/architecture agent; reviewer: Opus. Nothing here is implemented. Backlog: GitHub #48 to #59, milestone Release 4.
Numbers marked **(computed)** come from `src/config.ts` or are arithmetic on it. **(measured)** comes from docs/status/v3perf.md. **(estimate)** is not measured. **(proposal)** is a starting value, kept as one config constant, tuned by eye in the named issue.
Code references are `file:function` against main as read on 2026-12-02 (another session is editing generate.ts, props.ts, ground.ts, sea.ts; line-level facts about those four may drift).

## 0. The request and how it is read

1. Terrain heights on the island, levels **1 to 5**, from noise at Reset/Generate, so that rivers always have a downhill path to the sea.
2. Rivers flow downward. A drop of **3 or more levels** between adjacent river vertices is a **waterfall**.
3. Roads: adjacent road vertices differ by **at most 1 level**.
4. Buildings connect sensibly to terrain, roads and each other.
5. Two new tools. Bottom bar order, exactly: **House Shop | Road Pier | River Tree Raise Lower | Paint Demolish**. "No color for raise / lower": read as **no colour picker and no tool tint** (the hover glow stays the normal ember, not Demolish red). Flagged in section 11 for confirmation.
6. The island is **25 percent larger** after Reset. Read as 25 percent more land **area** (radius factor sqrt(1.25) = 1.118 **(computed)**), not 25 percent more radius (that would be +56 percent area, 1.25^2). Flagged in section 11.

## 1. Current state: what is flat today

### 1.1 Pipeline, in one paragraph

`buildGrid` (grid/grid.ts) takes a hex lattice (`GRID_RADIUS` 14, config.ts), keeps the triangles whose centroid is inside `makeShore(seed)` + the shallows (`keep`, `cleanTriangles`), pairs them into quads, subdivides, relaxes (`RELAX_ITERATIONS` 200), then classifies every vertex LAND / SHALLOW / DEEP (`openLand`, `terrain`, `bed` from `makeSeabed`, grid/seabed.ts). The `Grid` is pure and immutable per map. `Occupancy` (grid/occupancy.ts) is the only mutable state: per-vertex floors, road, river, pier, shop, gap, paint, generated flag, plus derived `coastal_` (land vertex sharing a quad with a non-land vertex) and `tip_`. Module selection is corner-state marching cubes: `groundCode` over `GROUND_BASE` = 9 states (modules/select.ts `pickGround`: empty, house, road, river, bridge, sea, stilt, pier, causeway) and base-3 building cells (`pickModule`). `Town` (render/town.ts) maps a cached `Template` (authored in a flat quad frame, z up) onto each quad in `Town.place`, with y = `Z` for the ground slot and `(level + Z) * FLOOR_HEIGHT` for building cells. There is no terrain height anywhere.

### 1.2 What assumes y = 0 (the flat island)

| Where | Assumption today |
|---|---|
| render/scene.ts `buildGround` | The plinth (the land) is 2 triangles per quad at y = 0, vertex-coloured by `meadowColor`; grid lines at y = 0.01; `setHole` collapses the plinth and line triangles under water cells (fixed 6 vertices per quad, `plinthBase`). |
| render/sea.ts shore plane | A plane at meadow height (y = 0) over all land, cut at the waterline per pixel from the distance texture; seabed mesh and depth texture are sea-level only (`SEA_Y`). |
| render/town.ts `place` | Ground slot: y = Z. Building slot: y = (level + Z) * `FLOOR_HEIGHT`. `buildContact` rings at y = 0.004. `qHalf` = half the stack height. Cache key of ground templates `g{kind}:{lines}:{apron}{pier}{head}` has no height. |
| modules/build.ts `groundTemplate` | Road `ROAD_Z` 0.02, sidewalk `SIDEWALK_Z` 0.07, curb `CURB_Z` 0.06, all relative to a flat ground. `liftAt` (modules/ground.ts) lifts bridge corners by `DECK_H` 0.18 and ramps along the road to 0: **the only slope in the game**. |
| modules/ground.ts `waterLayer` | River water sheet at `WATER_Y` (-0.14), banks are walls from ground (0) down to `WALL_BOT` = `WATER_Y` - 0.03. `SEA_Y = WATER_Y`: river and sea share one plane. |
| town/heights.ts `makeHeightAt` | Returns `() => 0` when no bridge exists; otherwise `liftAt`. Used as `Graph.h` by `buildRoadGraph` (roads.ts) and `buildWalkGraph` (walks.ts); sampled per lane/sidewalk point in traffic.ts (line 122) and walkers.ts (line 62), so **cars and people are already height-aware**. |
| render/props.ts `place` | Trees, lamps, gardens, paths, ponds: `position.set(x, 0, -y)`. render/wildlife.ts, town/wildlife.ts: birds `Spot.z` from roof apex, ducks `DUCK_WATER` = `WATER_Y` - 0.012. |
| main.ts | `pick`: building if `normal.y < 0.9 || point.y > 0.3`; `levelOfHit`/`vertexOfHit` (grid/pick.ts) compare absolute y with `FLOOR_HEIGHT`; `view.follow.surface` = floors * `FLOOR_HEIGHT`; `refreshHover` passes absolute y0/top to `setHover`. |
| render/overlays.ts | Bays, crossings, debug at fixed y (`BAY_Y` 0.03). |

### 1.3 What already works and must not change

- **Template cache and the corner alphabet.** Templates are authored flat and mapped by `place`; the cache key has no height. Keeping it that way is the central decision of this study (section 2.3).
- **Coast, sea, piers, stilts, causeways, river mouths** all live at sea level and are all non-land or `coastal` vertices. They stay at level 1 (section 2.4).
- **Rivers today** (`Occupancy.addRiver`, `riverSite`, `mouthSea`; `waterLayer`; render/mouth.ts `mouthChannel`; render/bend.ts `bendField`; sea.ts `setMouth`/`setRiverQuad`) are undirected water tiles: no flow direction, no level.
- **Roads today** are level; the walk graph has sidewalk nodes per arm (walks.ts) and the road graph lanes per arm (roads.ts); both are A* (`astar`, graph.ts) with Euclidean cost.
- **Doors and stairs**: ground-floor doors face sidewalks (buildings.ts); the door step is two small SLOT.STEP boxes 0.092 and 0.114 high (modules/walls.ts, around line 238); stilt-house stairs onto decks are modules/pier.ts `stairFrame` and town/stairs.ts `stairLands`. The ground-floor wall has a **stone plinth up to `WINDOW_SILL`** (0.2, config.ts; modules/walls.ts header).
- **Tools** (ui/tools.ts `TOOLS`): House 1, Shop 2, Road 3, Pier 4, River 5, Tree 6, Paint 7 (divider before it), Demolish X (Backspace, Delete). Number keys follow bar order. Input is click only (input/pointer.ts: click adds, right-click or long-press removes, drag is the camera), so there is no "river drag".
- **Reset** (main.ts `resetMap`) disposes the world, builds a new seeded grid via `createWorld` (world.ts), calls `view.setGrid`, rebuilds open sea and sea life, refreshes props. **Generate** (`generate`) runs `clearGenerated` + `generateTown` (town/generate.ts) on the current grid.

## 2. Data model

### 2.1 Where a level lives

**Decision: `Occupancy` owns `level_: Uint8Array` (value 1..`MAX_LEVEL`), initialised from a pure `makeTerrain(grid, seed)` and mutable through `raise(v)` / `lower(v)`.** The `Grid` stays immutable (it already holds the immutable `terrain`, `bed`). Reasons: Raise/Lower edit it; every consumer of "what is at vertex v" already goes through `occ`; `Occupancy` already carries `coastal_` and the rules that decide where things may go.

New in `Occupancy` (grid/occupancy.ts):

```
level(v): number            // 1..MAX_LEVEL; always 1 for non-land, coastal, tip and boundary vertices
groundY(v): number          // (level(v) - 1) * LEVEL_H
raise(v) / lower(v): boolean            // one step, clamp, refuse per section 8.3
canRaise(v) / canLower(v): boolean      // same checks without writing (hover glow)
relief: boolean             // any vertex above level 1 (lets flat towns skip all height work)
```

Pure helpers in new `src/grid/terrain.ts` (no Three.js): `makeTerrain`, `groundField` (section 2.3), `levelsOk` helpers. The constructor takes the initial levels: `new Occupancy(grid, MAX_FLOORS, levels)`; `createWorld` (world.ts) calls `makeTerrain(grid, seed)`.

### 2.2 Constants (config.ts, next to `MAX_FLOORS`)

| Constant | Value | Note |
|---|---|---|
| `MAX_LEVEL` | 5 (user) | The only place the number lives, like `MAX_FLOORS`. Min is the literal level 1. |
| `LEVEL_H` | `PERSON_H` = 0.325 (**user decision**, 11.3) | One level = one P (the scale bible unit, 1.3 P = a person). See below. |
| `WATERFALL_DROP` | 3 (user: "over 2") | Drop in levels between adjacent river vertices that makes a waterfall. |
| `ROAD_STEP` | 1 (user) | Max level difference between connected road vertices. |
| `ISLAND_SCALE` | sqrt(1.25) = 1.118 **(computed)** | Section 9. |
| `TERRAIN_SEG` | 4 **(proposal)** | Plinth subdivisions per quad edge (section 7). |
| `FALL_BAND` | 0.16 **(proposal)** | Width of a waterfall's drop as a fraction of the edge (section 5.4). |

**Why `LEVEL_H` = 0.25, not larger (computed):** the terrain at a house wall can differ from the floor by up to 3/4 of a level (the quad centre is the mean of four corners, one house and three neighbours 1 lower or higher): 0.75 * 0.25 = **0.1875**, just under `WINDOW_SILL` 0.2, so the worst-case foundation or buried wall is still hidden by the existing stone plinth band. At `PERSON_H` (0.325) it is 0.244, which would bury windows. Consequences at 0.25: total relief 4 levels = **1.0** world unit = 4 P = 1.54 floors; steepest road grade for a one-level step 19.7 percent (section 5.2); a waterfall of 3 levels = 0.75 = 2.3 persons high, of 4 levels 1.0. **User chose 0.325** (11.3): relief 1.3, steepest road step 25.7 percent, 3-level waterfall 0.975; the worst-case uphill wall burial 0.244 exceeds `WINDOW_SILL`, so R4.9 must keep every window and door clear (levers: flatten G to the house level over the house's own dual cell, or grow the plinth and ground-floor sill; R4.9 picks one by eye).

**Level 1 = today's ground** (y = 0). Level L ground is at y = (L - 1) * `LEVEL_H`. Sea level stays `SEA_Y` = -0.14 (14 cm under level 1). Beach, seabed, shallows, piers, stilts, causeways, sea vertices: level 1, unchanged.

### 2.3 The height field, and why levels are not in the module state

**Decision: levels are a per-corner vertical offset applied in `Town.place`, not part of the WFC/corner state.** Computed (4 corners x 9 ground states x 5 levels = 45 symbols): 45^4 = 4,100,625 table entries x 8 symmetries at load, against 6,561 now (`table(GROUND_BASE)`, select.ts). Not viable, and it would also multiply the template cache by the number of level patterns. With an offset the cache keys and templates are unchanged and heights are free for every template: meadow, roads, kerbs, sidewalks, curbs, water, banks, bridges.

The offset is one pure function of the four corner heights h0..h3 (template corner order = `vid` in `place`):

```
S(t)  = t*t*(3 - 2t)                          // smoothstep
G(x,y) = bilinear(h0,h1,h2,h3 ; S(x), S(y))   // x,y in [0,1] cell coordinates
```

Properties **(computed by inspection)**: (a) on any quad edge it depends only on that edge's two corners, so neighbouring quads agree (continuous); (b) S'(0) = S'(1) = 0, so the normal derivative at every edge is 0 and the surface is **C1 across quad edges**: no creases, no sharp edges (rounded-edges rule, for free); (c) the gradient is 0 at every vertex: a flat spot where a house or an intersection stands; (d) along an edge it is a smoothstep between the two heights, steepest at the midpoint, 1.5 * delta-h per edge length; (e) within 0.2 of an edge the cross-edge change is at most S(0.2) = 10 percent of the far corners' difference: a road along the edge stays within about 0.05 of level across its width when its uphill and downhill neighbours differ by one level (a natural camber).

Everything the renderer and the simulation need about height is `G`. `place` adds it; `makeHeightAt` uses it (plus `liftAt` for bridge decks); props, picking, hover and the camera use it through one exported `groundAt(x, y)` of the world (`locateQuad` + `quadParams`, grid.ts, as `makeHeightAt` does today). Fast path: if the four levels are equal the offset is the constant (L - 1) * `LEVEL_H`, and if `occ.relief` is false the whole thing is skipped.

### 2.4 Pinned levels

Land vertices that are `coastal_`, `tip_` or `boundary`, and every non-land vertex, are **always level 1** (Raise/Lower refuse them, `makeTerrain` pins them). Consequences, all good: the shore plane, beach, seabed, foam, river mouths (`mouthSea`), the shore joint of a pier and the causeway embankment need no change; every coast quad is flat at y = 0; a river mouth is a level-1 vertex whose water is at `SEA_Y`, so mouths meet the sea exactly as today.

## 3. Initial terrain on Reset and Generate (`makeTerrain`)

Pure, seeded, deterministic per (grid, seed); runs in `createWorld` after `buildGrid`. About O(V log V).

1. **Distance to coast.** For each land vertex v: `inland(v) = -grid.seabed.dist(x, y)` (smooth signed distance, already rasterised, seabed.ts `Seabed.dist`), normalised by the largest value: t in [0, 1], 0 at the shore, 1 at the island's deepest inland point.
2. **Raw height** (levels as a float): `h = 1 + 4 * (0.7 * S(t) + 0.3 * n(x, y))`, with `n` in [0, 1] two octaves of low-frequency value noise (same style as `makeShore`'s `octave`, shore.ts, so no new noise code), plus an optional **highland**: one seeded disc of radius about 0.25 of the island, centre in the inner half, rim blurred over half a quad, adding +2 levels (a mesa with a cliff edge, the natural source of 3-step drops; section 3.3). Weights are **(proposal)**; the issue tunes them to the targets in 3.4.
3. **Drainage guarantee: priority-flood from the coast.** Seed a min-priority queue with the pinned level-1 coastal vertices. Pop the lowest vertex u; for each unvisited land neighbour n set `level(n) = clamp(round(h(n)), level(u), level(u) + STEP_MAX)` and push n, remembering `parent(n) = u`. Because the queue pops in non-decreasing level, every land vertex gets a **parent chain to the coast along which the level never increases going downstream**: pits are filled up to their spill level (a flat lake plateau at worst), so a monotone downhill path exists from **every** vertex. `STEP_MAX` = 3 **(proposal)**: the natural terrain may contain a 3-step cliff (waterfall-capable) but never more. This is a priority-flood fill with a slope clamp; it is the whole "fill/breach pass".
4. Level 1 for coast ring, then clamp to [1, `MAX_LEVEL`].

### 3.3 How Generate's rivers use it (town/generate.ts `generateTown`, step 1)

Today a river goes from a mouth to a spring at a random inland point (`nearest(...)`, `path(...)`). New rules, all expressed in the existing structure:
- **Spring = a high vertex**: pick the spring among the top 15 percent of levels among free inland vertices near the random point (the same `nearest` call with a level filter). Rivers then have the longest gradient.
- **Route cost per edge, not per vertex**: `path()` (array-scan Dijkstra) takes an `edge(prev, next)` cost. Going from the mouth inland the next vertex must have `level(next) >= level(prev)` (never uphill from the sea's point of view, i.e. water always runs downhill). Existence is guaranteed by step 3 above (the parent chain reversed is a non-decreasing inland path), so a route exists unless the other Generate constraints (free, inland, not beside another river) block it; the existing retry loop (`tries < 16`) covers that.
- `occ.canAdd(u, 'river')` already appears in the route cost, so the level rules of section 8.3 apply automatically.
- Drops of 1 and 2 between river vertices become rapids, 3 and more a waterfall (section 5): no special casing in the generator.
- **Generate never edits levels.** Terrain belongs to Reset (and the player). Generate adapts to it: roads use `edge` cost Infinity when `|level difference| > ROAD_STEP`; house sites use `occ.canAdd` (rules in 8.3) and prefer a same-level road neighbour for the door (section 6.3). Coverage 85 to 90 percent (#44) must still hold: the acceptance test runs `coverage()` over 20 seeds. If the noise starves coverage, the fallback is a terraform-to-fit pass in Generate (move a refused neighbour one step toward the site, within the rules), not flatter terrain.

### 3.4 Targets for the terrain tuning (tests in the issue)

(proposal) Over 20 seeds: every land vertex has a non-increasing parent chain to the coast (property test, exact); coastal ring all level 1; at least 90 percent of adjacent land-vertex pairs differ by 0 or 1 (so towns are buildable); levels 1..`MAX_LEVEL` all used on most seeds; at least 60 percent of seeds contain at least one adjacent pair with difference >= 3 (a possible waterfall); deterministic per seed.

## 4. Rivers

### 4.1 Flow direction and water level

- A river vertex at level L has water surface y = (L - 1) * `LEVEL_H` + `WATER_Y` = **ground minus 0.14, at every level**. Banks stay 0.14 high stone walls: the look of a river is the same at any level. Because water is ground-relative, it needs no template change: `place` adds `G` to water, bank walls and bed alike (section 2.3). At level 1 the surface is `SEA_Y`, so a mouth meets the sea.
- **Direction is derived, not stored**: along an edge between two river vertices water runs from the higher to the lower; equal levels are still water (a pond or lake plateau); a river vertex with no lower or equal river neighbour is a pond end (already how a lone river vertex renders: the quarter-disc end, waterLayer). No new occupancy state, no direction field in `Occupancy`.
- **River tool rule: none about direction.** With click-by-click input an "uphill drag" does not exist, and with derived orientation every shape is valid (a crest becomes a spring flowing both ways, a dip a pond). "Rivers flow downward" is delivered by the **terrain** (section 3: guaranteed drainage, Generate routes downhill) and by the **level rules** (8.3) that stop a river sitting on a ridge. Considered and rejected: refusing river vertices that would be local sinks, because it makes click order matter and stops players drawing from the source.

### 4.2 Steps in the river

Between adjacent river vertices a and b with drop d = |level(a) - level(b)| (river-to-river is the only unconstrained height pair besides meadow-to-meadow):

| Drop | Treatment (recommended) | Why |
|---|---|---|
| 0 | Still water. | |
| 1 to 2 | **Rapids**: the water sheet follows `G` (a smooth slope, steepest at the edge midpoint, 1.5 * d * `LEVEL_H` per edge: 20 percent at d = 1, 39 percent at d = 2 **(computed)**), with foam where the surface is steep. | Allowed, not forbidden: forbidding steps of 1 and 2 would force the generator and players to cut every river to exact plateaus, and the 3-drop waterfall needs the same edge to exist. |
| >= 3 (`WATERFALL_DROP`) | **Waterfall**: water follows a narrow profile (band `FALL_BAND` of the edge, about 0.3 world units) so it drops almost vertically (3 levels = 0.75 over 0.3 = about 68 degrees **(computed)**), a plunge pool at the lower level, stone cheeks (bank walls are taller there because their tops follow the gentle terrain and their bottoms follow the water), white foam, optional mist puffs. | |

**Foam from slope, no new attribute**: the river fragment shader (town.ts `riverFx`, `RIVER_TINT`) gets `n = normalize(cross(dFdx(vWp), dFdy(vWp)))` and mixes foam by `smoothstep(0.08, 0.35, 1 - n.y)`. It lights rapids and falls and is zero on flat water. (WebGL2 derivatives; the project already runs WebGL2 through Three.)

### 4.3 Implementation of the waterfall profile

A ground template cannot know `G`. In `place` the vertex class is chosen by template Z: vertices of `SLOT.WATER` and bank-wall vertices at or below the water line (`Z <= WATER_Y + 0.001`) use `G` with band `FALL_BAND` **only in quads flagged `fall`**; all other vertices use the normal `G`. The flag is a 4-bit edge mask appended to the ground key in `Town.groundSpec` (the key already carries `lines`, `apron`, pier, `head`; a river-river edge with drop >= `WATERFALL_DROP` sets the bit in both quads that hold the edge). This is the riskiest step of the release (bank wall rows between the terrain-class and water-class vertices stretch over the drop); it is **spiked first** (backlog R4.10) with a fallback: no flag, plain rapids at any drop with extra foam. Mist: reuse the puff meshes in render/sealife.ts (polish, not required).

### 4.4 Mouths, lakes, bridges

- **Mouths**: unchanged (level 1, section 2.4). A river climbs one level at its first inland step as rapids.
- **Lakes**: a connected river region at one level is flat water; nothing to add.
- **Bridges** (`Occupancy.isBridge`: road on a river vertex): deck = `G` + `liftAt` (DECK_H 0.18), i.e. the deck rises over the water at the vertex's own level and ramps down to the neighbouring road at its level. The bridge vertex is a road vertex, so the road rule of section 5 applies to it; the river rule does not stop a bridge over a rapid.

## 5. Roads

### 5.1 The rule

**Connected road vertices differ by at most `ROAD_STEP` = 1 level**, enforced in `Occupancy` at placement time (section 8.3): `canAdd(v, 'road')` and `addRoad` refuse a vertex whose existing road neighbours would differ by more than 1, and Raise/Lower refuse a change that would break it. The invariant is never violated, so `buildRoadGraph` and `buildWalkGraph` can assume every road edge is traversable (add a debug assertion and a test). Causeways are over sea (level 1): unchanged. A road next to a house or a river vertex is also within 1 (rule R1, 8.3).

### 5.2 What a one-level step looks like

No steps, no stairs for cars: the **road surface is on `G`**. Between two road vertices one level apart the asphalt, kerbs and sidewalks rise a smooth S-curve over the edge: 0.25 over 1.9 (`QUAD`), steepest at the middle, **19.7 percent (11 degrees) at the steepest, 13 percent on average (computed)**. The intersection around a vertex stays flat (gradient 0 at every vertex), which is what keeps junction geometry (fillets, crossings, bays) correct. This generalises the existing bridge ramp (`liftAt`, 9.5 percent average on a bridge) rather than adding a second mechanism.

### 5.3 Details on slopes

- **Sidewalks and curbs** are templates at `SIDEWALK_Z`/`CURB_Z` over `G`: they ramp with the road, no stair needed between sidewalks of different levels along a road. Stairs exist only at doors (6.3).
- **Crossings** (walks.ts, crosswalk between two quad centres) sit where the road is at most slightly tilted: allowed on slopes (the drawn zebra is thin, `render/overlays.ts` takes `h`).
- **Parking bays** (roads.ts `ramp()`, `BAY_MIN_EDGE`) are rigid rectangles: no bay on an edge whose two vertices differ in level (same style of rule as the existing "no bays on or next to a bridge").
- **Lanes and cars**: lane polylines are sampled with `r.h` already (traffic.ts:122). Cars follow height with yaw only; on a 20 percent grade the wheels clip by a few millimetres. Pitch from consecutive samples is polish (R4.14).
- **Graph cost**: make `link()` (graph.ts) use the 3D edge length `hypot(dx, dy, dh)` where the graph has `h`. Effect is under 2 percent on a one-level edge, the Euclidean A* heuristic stays admissible, so this is correct and free; no uphill penalty (a toy town, design pillar "mini and simple").
- **Causeways and bridges**: see 4.4 and 2.4.

## 6. Buildings and how they connect

### 6.1 Rules (all enforced in `Occupancy`, section 8.3)

- **A building block shares one level.** Two house vertices that share a quad (adjacent or diagonal) must be on the same level. So a connected block of houses (`deriveBuildings`, town/buildings.ts) lies on one level, its floor lines align, and terraces (roofs.ts) and floors work exactly as today. Different blocks may be on different levels.
- **Neighbours within one level**: any vertex adjacent to a house, road or river vertex differs from it by at most 1 (R1), except meadow-meadow and river-river pairs. This is what bounds the foundation skirt (2.2: 0.1875 worst case).
- Houses on a level: the stack starts at that level's height. Building geometry uses the **constant** base of its corners: `y = groundY(level) + (floor + Z) * FLOOR_HEIGHT` for slot >= 1, where level is the common level of the house corners of the cell (`sv` in `place`, the first solid corner, already computed). `MAX_FLOORS` (10) counts floors, not absolute height; a 10-floor tower on level 5 is 1.0 taller than on level 1 (about 14 percent of its 7.2 total with roof). No change to `MAX_FLOORS`.
- **Stilts and piers** over the sea: level 1, unchanged. Stilt gaps higher up a land stack (`Occupancy.isGap`) are above the base, offset constant, unchanged.

### 6.2 Foundation skirt (the plinth grows)

The ground-floor stone plinth already runs to `WINDOW_SILL`. Where the ground at a wall is **lower** than the floor (downhill side), the wall base must reach down to meet it: in `place`, for building cells at level 0, template vertices at Z = 0 on wall and plinth slots drop to `G(X, Y)` when `G` is below the base (max 0.1875 below). Where the ground is **higher** (uphill side) nothing is needed: the wall is buried behind the terrain, within the plinth band. This keeps the template cache as is. Fallback if stretching the first vertex row distorts the plinth band: an explicit skirt strip in walls.ts keyed by a 1-bit flag. The stone material follows issue #47 (new stone look); R4 must land after or share #47's stone helper.

### 6.3 Doors, garages, stoops

- **Doors face sidewalks only** (user rule, unchanged). A door toward a road vertex is allowed when `road level - house level` is **0 (flush) or -1** (road one level below the house: the sidewalk at the wall is 0.125 below the sill, so the existing two-box SLOT.STEP stoop, walls.ts line 238, is built taller, one extra key bit in the building key like the door arm). For **+1** (road above the house) no door is drawn toward that road (sunken entrance is later, R4.14). Generate prefers same-level road neighbours for house sites; players see no door where it cannot be, and `walks.doors.get(id)` is absent exactly as today for a house with no sidewalk door.
- **Garages face streets only** (user rule) and need the same level as the street vertex (a driveway has no height step: cars would pop at the door). In buildings.ts the garage candidate test gains `level equal`.
- **Windows**: unchanged rule (no windows on walls that face or touch another building); the skirt plinth keeps the first window row above ground (2.2).
- A **retaining wall** is not a separate object: the stone skirt (6.2), the river bank walls (5/4) and, for the waterfall cheeks, the bank walls cover every case where stone meets a slope. Roads do not need cutting walls because the terrain beside them follows the same smooth field (2.3, property e).

## 7. Terrain mesh and look

The land is the **plinth** (scene.ts `buildGround`) plus cell ground in river and coast cells (meadow tops in `place`, `SLOT.MEADOW`).

- **Plinth**: `TERRAIN_SEG` x `TERRAIN_SEG` cells per quad, vertex y = `G` at the sample (the same function, so road templates, which sit on `G` in `place`, never sink into or float over it). Colours unchanged (`meadowColor`). At seg 4 that is 32 triangles per land quad against 2 now: about **+30k triangles for ~1000 land quads (estimate)**, plinth only receives shadow (no shadow-pass cost). Normals are recomputed from the mesh (smooth, C1 field, so the shading shows no seams). Fallbacks if it costs too much at the street budget: seg 3 (18 triangles), or variable topology where flat quads stay at 2 triangles (more bookkeeping because `setHole` addresses fixed 6-vertex slots per quad).
- **Cut-outs**: `setHole` keeps its fixed-slot scheme (each quad's slot grows from 6 to 6 * `TERRAIN_SEG`^2 vertices, still a constant); river cells, coast cells keep their own ground. River quads' own meadow tops get `G` in `place`. The shore plane (sea.ts) stays at y = 0: it only matters over coast quads, which are level 1 by 2.4; inland it sits under the hills (polygon offset already pushes it back).
- **Grid lines**: `TERRAIN_SEG` segments per edge, y = `G` on the edge + 0.01 (edge points are `lerp` with S, cheap); about 2800 edges x 4 segments **(estimate)**.
- **Cliffs vs slopes**: one mechanism, a smooth slope. A 1-level step reads as a gentle terrace, 3 or more as a steep rounded bank (a 3-level difference between adjacent vertices peaks at 1.5 * 0.75 / 1.9 = 59 percent grade). No hard cliff geometry, no sharp edges. A grade-based rock tint on steep meadow (stone colour above about 45 percent) is polish (R4.14): the plinth and `place` meadow both sample `meadowColor(x, z)`, so the tint must be a function of position shared by both.
- **Seabed and beach continuity**: unchanged and exact, because every vertex that touches the sea is level 1 and `LAND_BED` = 0 (config.ts).
- **Hills cast no shadow** (plinth stays receive-only; Lambert shading on 1.0 of relief is enough). Option later.

## 8. Raise and Lower

### 8.1 What one click does

Raise: `level(v) + 1`, clamp to `MAX_LEVEL`. Lower: `level(v) - 1`, clamp to 1. **One vertex, one step**; the smooth field spreads the change over the vertex's dual cell and a half-edge ramp into the neighbours. Right-click or long-press with Raise is Lower and the reverse (the existing "remove" gesture becomes the inverse, an easy undo; Demolish keeps X).

### 8.2 Edit path

`town.edit(v, 'add', () => occ.raise(v), now)` (town.ts `edit`) already marks the quads around v and two rings of neighbours dirty and rebuilds the data graphs through `version`. Added: `view.setTerrain(quads)` rewrites the plinth and grid-line positions of `vertexQuads[v]` (plinth quad q depends only on its own four corners) and recomputes normals; `refreshProps()` re-seats trees, lamps, wildlife on the new ground; hover refresh. No pop animation (the ground changes in place); the instant swap is the "ground cell changed shape" case `edit` already handles.

### 8.3 Rules: one predicate, one place

Level rules live in `Occupancy`, so tools, Generate, `canAdd` and tests share them. After a tentative change at v, `levelOk(v)` checks, for every grid neighbour n of v: pair rule; and for every quad of v: house-sharing-a-quad rule.

| Rule | Statement |
|---|---|
| R0 pins | coastal, tip, boundary and non-land vertices are level 1. |
| R1 pair | `|level(a) - level(b)| <= 1` for any adjacent pair unless both are free meadow (no house, road, river, pier) or both are river. |
| R2 road | covered by R1 (road-road <= `ROAD_STEP` 1). |
| R3 block | house corners that share a quad are on the same level. |
| R4 river | river-river unconstrained (steps are rapids or waterfalls). |

**Raise/Lower refuses**: a vertex with a house stack (floors > 0), a pier, or R0; any change that makes R1 or R3 fail at v or its neighbours. **Allowed on**: free meadow, planted-tree vertices, roads (this is how ramps are made), river vertices (R1 vs their land neighbours), bridge vertices. **On houses (user decision, 11.3): lift the block.** Raise/Lower on a house vertex moves every house vertex of its connected block (`deriveBuildings`, town/buildings.ts) by one level together, as one atomic edit; refused if any vertex of the block is pinned (R0), would leave 1..`MAX_LEVEL`, or would break R1 against the block's neighbours (roads, rivers, other blocks). Floors, roofs, paint and residents move with it; the block's quads and neighbours are rebuilt like any edit. **Also gated**: `canAdd(v, 'house' | 'road' | 'river')` checks R1/R3 against the current levels, so the same invariants hold from both directions; `addHouse` on a vertex whose same-quad house neighbours are on another level is refused. Tree planting needs nothing (trees follow `G`, `canPlant` in town/props.ts unchanged).

### 8.4 Hover, UI, keys

- **Glow**: only where the edit can happen (`canRaise` / `canLower`), as the build tools already glow only where `canAdd` holds. Standard ember `PALETTE.hover` (`setHoverColor(false)`), flat tile like Road (`setHover(v, 0, 0.12)`), **lifted by `groundY` and following `G`** (scene.ts `setHover` gets a `groundAt` so its flat top does not cut into a slope). No colour picker (`colours.show` stays false for both).
- **Icons** (24 px line icons, ui/tools.ts `ICONS`): Raise: ground line and an up arrow, `<path d="M4 19h16M12 15V5M8 9l4-4 4 4"/>`; Lower: ground line and a down arrow, `<path d="M4 19h16M12 5v10M8 11l4 4 4-4"/>`.
- **Order and dividers** (exact): `House, Shop | Road, Pier | River, Tree, Raise, Lower | Paint, Demolish`: separators before Road, River and Paint (the `divider` flag exists, tools.ts).
- **Keys** (number keys follow bar order, existing rule): House 1, Shop 2, Road 3, Pier 4, River 5, Tree 6, **Raise 7, Lower 8, Paint 9** (was 7), Demolish X (Backspace, Delete) unchanged. The only renumbered key is Paint. No clashes (g toggles debug in main.ts; no other key handlers).
- **Width**: 10 buttons + 3 separators is about 700 px on desktop (64 px min per button, index.html `#tools`) and overflows a 375 px phone (44 px min, 8 buttons today are already near the limit). Recommended: below 520 px wrap into rows by group (`flex-wrap`), labels kept.
- `Tool` type adds `'raise' | 'lower'`; `main.ts` branches: `onAdd` -> raise or lower; `onRemove` -> the inverse; `refreshHover` -> `canRaise`/`canLower`.

## 9. Island 25 percent larger on Reset

**Decision: 25 percent more land area, linear factor `ISLAND_SCALE` = sqrt(1.25) = 1.118 (computed).** The first map at startup uses the same `buildGrid`, so it is also larger: there is no separate "reset size".

- **Where**: scale the whole coastline field, so lobes, bays and the spit scale together and the field stays distance-like: in grid/shore.ts `makeShore`, `return (x, y) => s * field(x / s, y / s)` with `s = ISLAND_SCALE`. `LAND_RIM` 27.9 -> 31.2, `EXTRA_MAX` 7 -> 7.8, `SPIT_LEN` 13 -> 14.5 **(computed)**. The never-smaller-than-v2 invariant (shore.test.ts, `LEGACY_RIM`; grid.ts `openLand`) still holds (the island only grows).
- **`GRID_RADIUS`** (lattice bound, config.ts): today the spit tip is at about rim + spit + half-width + reach = 27.9 + 13 + 2.1 + 8.1 = 51.1 against a hex apothem of 14 * 4.194 * 0.866 = 50.85 **(computed)**, i.e. already at the bound. New tip 57.1, so **`GRID_RADIUS` 14 -> 17** (apothem 61.7, **computed**). It is only a bound; extra lattice points outside the mask cost nothing (skipped by `keep`).
- **Counts**: today 1395 quads on seed 1 **(measured, v3perf)**. Land x 1.25, shallow ring x 1.118: about **1700 quads (estimate, +22 percent)**; land and ring split is an estimate (about 1000 + 400). Occupancy arrays, `paint_` (V x `MAX_FLOORS`), `peds` arrays scale linearly; chunks (`CHUNK_SIZE` 10) 63 -> about 78 **(estimate)**.
- **Camera and sun**: `extentOf` (scene.ts) follows the land automatically (fog, dome, shadow window, `controls.maxDistance`, start distance). The 4096 shadow map covers a window 1.118 wider: texel size +12 percent, acceptable, check at golden hour. `reachOf` (render/opensea.ts) and `seaLife.set` read the grid, so islets and boats move out with it; verify no islet overlaps the new shallows.
- **Perf (the real cost)**: v3perf already misses the street triangle target (563k against 350k, **measured**) and sits at 118 calls street, 135 far (budget 150). More chunks means far calls about 135 -> 165 and far triangles 416k -> about 520k **(estimate)**: far budget is exceeded. Mitigation in the island issue: `CHUNK_SIZE` 10 -> 11.2 keeps the chunk count; the tier caps (`TIERS.cap0/cap1`) already bound street cost. Generated coverage is a percentage, so content grows with area; the user accepts that cost by asking for the island (open question 1 keeps this visible). The island change ships alone first (R4.1) with a measured gate before heights add their cost.
- **Generate time**: `path()` is an array-scan Dijkstra (O(V^2) per route, generate.ts); 1.22x vertices is about 1.5x time; replace by the binary heap already in graph.ts `astar` (also noted in the v3 spec).
- **Tests**: 35 test files build a grid or world (`buildGrid`, `createWorld`); any constants recorded from the seed-1 grid are re-baselined in R4.1, structural assertions are untouched.

## 10. Module selection, picking, props, wildlife

- **WFC / module selection**: unchanged. Levels stay a **separate per-corner offset** (2.3). New per-cell extras ride on the existing key mechanism with a few bits: ground key gains the 4-bit `fall` edge mask (4.3); the building key gains a 1-bit door-step lift (6.3). Both are bounded (rare).
- **Picking** (main.ts `pick`, grid/pick.ts): rays already hit the sloped plinth and town meshes, so a ground hit is correct. Three absolute-y assumptions break and are replaced by values relative to the ground: the "building" test `normal.y < 0.9 || point.y > 0.3` (a 59 percent grade has `normal.y` 0.86, and any hill is above 0.3) becomes `point.y - groundAt(x, y) > 0.3`; `levelOfHit(y, ny)` and `vertexOfHit(... h ...)` get `y - groundY(v)` (`floors * FLOOR_HEIGHT + ROOF_RISE` comparison is relative to the base); `refreshHover`'s y0/top add `groundAt`. `view.follow.surface` (camera target) adds `G`.
- **Trees, lamps, gardens, paths, ponds, fountains** (render/props.ts `place`, `o.position.set(x, 0, -y)`): `y` becomes `groundAt(x, y)`; instances are re-seated by `refreshProps`, which already runs after every edit. Trees stand upright on slopes (no tilt), which is fine at grades under 60 percent. Gardens and courtyards sit on the house level (R3 makes the ring of a courtyard one level, so a court floor is flat).
- **Wildlife** (town/wildlife.ts `buildHabitat`, render/wildlife.ts): every perch `z` and tree-top gets `+ groundAt`; ducks on a river use the water surface (`groundAt + WATER_Y - 0.012`, i.e. `DUCK_WATER`) of their vertex; fish `WATER_Y`-relative likewise; ducks do not cross a waterfall edge (their trail skips river edges with drop >= `WATERFALL_DROP`).
- **Contact shadows, `qPos`, `qHalf`** (town.ts): add the ground height of the quad. **Overlays** (bays, crossings, debug): `h` parameter.

## 11. Perf and risks, open questions

### 11.1 Risks (ordered by severity)

1. **Budget** (not measured for R4): +30k plinth triangles (estimate), +22 percent quads and content, far calls above 150 (9). Gate: `e2e/v3-perf.mjs` after R4.1 (island alone), after R4.4 (plinth) and at the end; the plinth fallbacks in 7 and `CHUNK_SIZE` are the levers.
2. **Waterfall profile** (4.3): bank wall rows stretch over the drop; spike first, plain-rapids fallback.
3. **Foundation skirt in `place`** (6.2): relies on a vertex row at Z = 0 on wall and plinth slots; fallback an explicit skirt strip.
4. **Generate coverage** (3.3): the level rules block sites; mitigated by gentle terrain (3.4), edge costs, same-level preference, terraform-to-fit fallback. Coverage test on 20 seeds is the gate.
5. **Picking/hover regressions on slopes** (10): three assumptions replaced; covered by tests that pick on a level 5 hill.
6. **Hole/plinth slot scheme** (`setHole`, scene.ts): slot size changes with `TERRAIN_SEG`; unit-test that a river quad on a hill shows water and no grass.
7. **Mobile toolbar** (8.4): wrap.
8. **Cars and people clip on 20 percent grades** by millimetres; accepted, pitch is polish.
9. **Test churn**: re-baselining seed-1 constants (35 files touch a grid).
10. **Interplay with #47** (stone walls look change): the skirt and cheeks use its stone; order R4.9 and R4.10 after #47 or code against its helper.

### 11.2 Open questions (each with a recommendation)

1. **Island size**: 25 percent more **area** (radius x 1.118, recommended; about 22 percent more quads) or 25 percent more radius (+56 percent area, far over the perf budget)? The area reading costs far-view triangles even so (9).
2. **Hill height**: one level = P = 0.25, total relief 1.0 (recommended: keeps the foundation under the window sill, steepest road 20 percent) or one level = 0.325 (relief 1.3, steepest road 26 percent, needs a taller skirt and windows raised)?
3. **Reset gives a hilly island by default** (recommended: that is what the feature is for, Generate and the player work with it) or flat with hills only by hand?
4. **Raise/Lower on a built house**: refuse, demolish first (recommended) or lift the whole building block?
5. **Doors below the street**: no door toward a road one level above the house in v1 (recommended; sunken entrances in R4.14) or build that stair now (larger)?
6. **"No color for raise / lower"**: read as no colour picker and the standard ember glow (recommended reading); confirm.

### 11.3 User answers (2026-12-02)

1. Island: **25 percent more area** (radius x 1.118).
2. Level height: **0.325** (Opus recommendation, accepted).
3. Reset gives a **hilly island by default**.
4. Raise/Lower on a built house: **lift the whole block** (8.3).
5. **No door** toward a road one level above the house.
6. Raise/Lower: **no colour picker**; normal hover glow.

## 12. Consumers summary

| Consumer | Change |
|---|---|
| grid/terrain.ts (new) | `makeTerrain`, `groundField`, rule helpers. |
| grid/occupancy.ts | `level_`, `level/groundY/raise/lower/canRaise/canLower/relief`, R0 to R4 in `canAdd/addHouse/addRoad/addRiver`. |
| grid/shore.ts, config.ts | `ISLAND_SCALE`, `GRID_RADIUS` 17, new constants. |
| world.ts | `makeTerrain` into `new Occupancy`. |
| render/town.ts | `place` offset (+ skirt, + fall water class), `groundSpec` bits, contact shadows, `qPos/qHalf`, `riverFx` slope foam. |
| render/scene.ts | `buildGround` subdivision, `setTerrain`, `setHole` slot size, `setHover` on slopes. |
| render/sea.ts, seabed.ts | none (coast is level 1). |
| modules/build.ts, ground.ts | none for height (templates stay flat); `waterLayer` unchanged. |
| modules/walls.ts, town/buildings.ts | door step lift, door and garage level rules. |
| town/heights.ts | `makeHeightAt` = `G` + `liftAt`, early-out on `!relief`. |
| town/graph.ts, roads.ts, walks.ts | 3D `link` cost; no bay on a level change. |
| town/generate.ts | `path` edge cost, high springs, road step rule, house door preference, heap Dijkstra. |
| render/props.ts, town/wildlife.ts, render/wildlife.ts, render/overlays.ts | ground height. |
| main.ts, grid/pick.ts, ui/tools.ts, index.html | tools, picking, hover, keys, toolbar wrap. |

## 13. Backlog breakdown (release R4 height items; #47 stone walls already exists)

Each issue is sized for one Sonnet agent: S under a day, M about 1 to 2 days, L 2 to 3 days **(estimate)**. Gate after each group: tests green, perf script, Opus review of shots.

| # | Title | Scope and files | Acceptance | Depends | Size |
|---|---|---|---|---|---|
| R4.1 | Island +25 percent on Reset | `ISLAND_SCALE`, `makeShore` scaling, `GRID_RADIUS` 17, `CHUNK_SIZE` tune, re-baseline tests, camera and open-sea checks (config.ts, grid/shore.ts, tests) | Land area 1.25x +- 3 percent over 20 seeds; v2-disc invariants pass; no clipped spit; v3 perf measured and recorded | none | M |
| R4.2 | Level data model and rules | `LEVEL`/constants, `Occupancy` level API and R0 to R4, `canAdd` and `addHouse/Road/River` gating, pure `groundField` (grid/terrain.ts, occupancy.ts, tests) | Property tests: rules never violated by any sequence of ops (fuzz); `groundField` continuity across shared edges; relief false is a no-op | none | M |
| R4.3 | Terrain generator | `makeTerrain` (distance, noise, highland, priority-flood), `createWorld` wiring (grid/terrain.ts, world.ts) | Section 3.4 targets over 20 seeds; deterministic; every vertex has a non-increasing chain to the coast | R4.2 | M |
| R4.4 | Terrain rendering: plinth, grid lines, `place` offset | `buildGround` subdivision and slots, `setTerrain`, `place` adds `G`, contact shadows, `qPos/qHalf`, `TERRAIN_SEG` (render/scene.ts, town.ts) | Roads, meadow, sidewalks sit on the terrain with no gaps, floats or z-fights from far, mid and street on 5 seeds; no sharp edges; perf gate | R4.2, R4.3 | L |
| R4.5 | Raise and Lower tools and toolbar | `Tool` type, icons, new order and dividers, keys 7 8 9, inverse on right-click, hover glow (no colour), mobile wrap (ui/tools.ts, main.ts, index.html) | Bar order exactly House Shop, Road Pier, River Tree Raise Lower, Paint Demolish; keys; refused edits show no glow; edit updates mesh, graphs, props | R4.4 | M |
| R4.6 | Picking and camera on slopes | `pick` relative building test, `levelOfHit`/`vertexOfHit`, `follow.surface`, hover on slopes (main.ts, grid/pick.ts, scene.ts `setHover`) | Picks hit the right vertex and storey on a level 5 hill; hover glow follows the slope | R4.4 | S |
| R4.7 | Agents, props and wildlife on slopes | `makeHeightAt` = `G` + `liftAt`, 3D `link` cost, no bay on a level change, props, lamps, gardens, wildlife, overlays heights (town/heights.ts, graph.ts, roads.ts, render/props.ts, wildlife files, overlays.ts) | Cars and walkers follow height; reachability test across one-level road steps; props and perches on the ground at 5 seeds | R4.4 | M |
| R4.8 | Roads, bridges, sidewalks on slopes: polish | Visual pass on ramps, junctions, crossings, bridge over a rapid, causeway at the coast; fixes (modules/build.ts as needed, tests) | Shots of a 1-level street step, a hillside junction, a bridge; no kerb or curb gaps; max grade per section 5.2 | R4.4, R4.7 | M |
| R4.9 | Buildings on levels | per-cell base level in `place`, foundation skirt, door and garage rules, taller door step (render/town.ts, modules/walls.ts, town/buildings.ts), uses #47 stone | Houses on levels 1 to 5 with skirt under the sill; terraces unchanged; door only per 6.3; shots of a hillside row | R4.4, #47 | L |
| R4.10 | Rivers on levels, rapids and waterfalls | water class in `place`, `fall` key bits, slope foam in `riverFx`, optional mist, mouths at level 1 (render/town.ts, modules/ground.ts only if needed, tests). Spike the waterfall first | River at any level has the right surface and 0.14 banks; drops 1 to 2 rapids, >= 3 fall with pool; mouth meets the sea; river quad on a hill shows water | R4.4, #47 | L |
| R4.11 | Generate on terrain | `path` edge cost, high springs and downhill routes, road step rule, house door preference, heap Dijkstra (town/generate.ts, tests) | Coverage >= 85 percent over 20 seeds; every generated river drains downhill to a mouth; no rule violations; Generate never edits levels | R4.3, R4.9, R4.10 | M |
| R4.12 | R4 perf pass and QA | `e2e/v4-perf.mjs`, measure far, mid, street on seeds 1 and 2, apply levers (plinth seg, chunk size, tiers), docs/status, QA shots | Recorded numbers against budget; Opus review; user approval | all above | M |
| R4.13 | Docs | design-guidelines (terrain, levels, rules), README, backlog, CLAUDE.md status | Guides updated | R4.12 | S |
| R4.14 | Polish (later, user decides) | Grade rock tint, sunken entrances (road above house), car pitch, waterfall mist, hills casting shadow | Per item | R4.12 | S each |

Order of execution: R4.1 and R4.2 in parallel; R4.3; R4.4; then R4.5, R4.6, R4.7 in parallel; R4.8, R4.9, R4.10 in parallel (R4.10's spike first); R4.11; R4.12; R4.13.
