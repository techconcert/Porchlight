# Porchlight design guidelines

Owned by the Sonnet agent; reviewed by Opus. Original look: warm, calm, hand-made feeling. Never copy Townscaper's colours, shapes or assets.

## Palette (named, hex)
| Name | Hex | Use |
|---|---|---|
| Dawn Sky | #C4DDE0 | horizon colour, fog |
| Sky Top | #A5C9D8 | zenith of the sky dome |
| Lagoon | #A3D0D6 | calm water around the site |
| Meadow | #CBD6A4 | the bounded town site (top at y = 0) |
| Sand | #F0DFBF | bank around the meadow, UI-neutral |
| Grid Ink | #B4BE8E | meadow grid lines (60% opacity, subtle) |
| Road | #8D8794 | road surface |
| Sidewalk / Curb | #E6DAC6 / #D2C6B0 | strips where road meets house / empty |
| Cream Trim | #F6ECD9 | zebra stripes, UI-neutral |
| Plaster: Cream / Parchment / Ivory / Oat | #FFF3D6 / #FBEACB / #FFFAEA / #F6E4C0 | upper walls (per-vertex hash) |
| Timber | #D99552 | orange-tan frames, posts, beams, fascia, awnings |
| Stone | #94ADDA | blue-grey cobble plinth, chimney, corner stones, door step |
| Glass | #8FC4DE | light-blue window glass |
| Door / Garage / Rib / Iron | #9A6035 / #C58A4C / #E8B774 / #3C3A48 | oak door planks, garage planks, battens, straps and handles |
| Shutter | #7D9A86 | shutters (sage, rare) |
| Ember | #FFB86B | hover and selection highlight |
| Slate Blue | #6C82BA / #6076B0 / #7A8EC4 | shingle roofs (one per building, by hash) |
| Terracotta | #B5573F | chimney caps, small accents |
| Slate Plum | #6B5B73 | UI, shadow tint |
| Lamp Glow | #FFD98A | lit windows (night, emissive) |
| Night Blue | #26304A | night sky |

Roof colour comes from the building (one slate blue per connected building); wall colour from a per-vertex hash; every tile, stone and plaster panel carries its own baked tone and occlusion in vertex colours (no textures).

Rules (style pass, 2026-11): cream plaster walls, slate-blue roofs, orange-tan timber, blue-grey stone, light-blue glass, terracotta accents (from docs/style-reference/). Asphalt, sidewalks, ground, trees and gardens keep their colours. Keep palette values in `src/config.ts`; no ad-hoc hex in code.

## Lighting
- One directional sun (warm white #FFF0D6), one hemisphere light (sky #FBE3C8 over ground #B9A58C). Tiny ambient only.
- Soft shadows from the sun only; shadow map 2048, bias tuned, no per-object lights.
- Day/night: rotate and re-tint the sun and hemisphere, swap sky to Night Blue; lit windows use Lamp Glow emissive, not real lights.
- Fog in the sky colour hides the ground edge.

## Outlines and edges
- Primary definition comes from flat shading and value contrast between faces, not black outlines.
- Ground grid lines are 1px, Grid Ink, low contrast; they must never fight with buildings.
- Optional later: inverted-hull or normal/depth post outline, 1px at 1080p, a darker tint of the surface colour (not black). Budget one extra pass at most.

## Procedural kit (style pass)
Parts are generated in code (`src/modules/kit.ts`, `roof.ts`, `walls.ts`), authored in metres, seeded by cell position (16 stable jitter seeds per cell), baked into vertex colours (per-vertex `shade`: occlusion below 1, tone above 1). No textures; form carries the look. Flat shading with chamfers and domes for softness.
- **Roofs**: height field per vertex corner, corner heights decide the shape so neighbouring cells meet exactly (tested). Hips are straight pyramids; ridges sag 0.012 m between vertices; eaves flare 0.015 m and overhang 0.055 m. Shingles are thick, rounded-corner tiles in overlapping courses (5 per quad half-edge) with jitter in tone, size and tilt; ridge and hip caps, timber fascia, rake boards, gable ends (3 in 4 lone houses, and the open end of a straight row), occasional dormers (framed window, gabled slate roof).
- **Walls**: ground floor has a cobble plinth up to the window sill (packed domed stones in two courses, dark mortar plane, ledge, octagonal corner stones); plaster panels with slight pillow and baked occlusion under the eaves; timber head beam per floor, one post per junction (octagonal at corners), knee braces; recessed framed mullioned windows (plain, shutters or stone sill), arched plank door with iron straps and a stone step, garage door 1.3 P tall in timber planks with battens, shopfront window and a timber awning built from non-overlapping slabs (no coplanar edges, so nothing z-fights).
- **Chimney**: stone stack of domed cobbles with a terracotta cap, one per building (lowest roof-corner hash).
- **LOD**: every render chunk keeps a detail mesh and a light copy; beyond `LOD_DISTANCE` the light copy draws (flat tiles with baked tone, plinth band, timber bands, flat window frames, door patch), so the town reads the same from far. Picking uses the light copy. The simplified roof matches the detail silhouette and colour.
- Budgets: draw calls <= 150, visible triangles <= 300k; dense town (40 cars, 120 walkers) is about 250k triangles and 112 calls at the default far camera and street level.

## Rounded edges (rule, user 2026-11-30)
Nothing in the town has a sharp edge. Radii are tied to the person P = 0.25:
- Tiles and stones: rounded outline with at least 0.04 P (1 cm) softening; stones are domes with baked dark rims.
- Timber beams: chamfer 0.04 P on the front edges; corner posts and plinth corner stones are octagonal prisms (chamfer 0.09 to 0.1 P).
- Roof edges: rounded tile corners, bevelled ridge and hip caps, fascia boards with chamfered edges.
- Street: the outer curb of a bend or dead end is a quarter circle of radius half a grid edge (3.4 P) round the road vertex, tangent to the straight curbs at both edge midpoints; the sidewalk is a concentric ring of 1.2 P. Inner (concave) corners of a bend get a fillet of 0.6 x the sidewalk width (about 0.7 P). Walkers follow the middle of the curved sidewalk (the walking line is the quarter circle of radius SC); lanes, bays and crossings are unchanged (tested: door-to-door walks never touch asphalt, bays clear of lanes).

## Module footprints and variation
- Footprints: 1x1, 2x1, 1x2, 2x2 (in quads). Larger shapes are made from these.
- Every footprint has at least 3 variants (shape, roof, colour) by M1; more for 1x1.
- Variant choice is deterministic from cell position (stable, never flickers on neighbour edits); priority-based selection, not weighted random.
- Every module has no dead ends: a valid neighbour exists on every side, or a local repair rule.
- Decoration (flowers, lamps, chimneys, flags) is a separate pass from structure.

## Animation feel
- Pop-in: scale from base, 220 ms, easeOutBack (overshoot about 10 percent). Removal: 120 ms scale-down, easeInQuad.
- Neighbour re-selection after an edit: stagger 20-40 ms per ring, max 3 rings.
- Camera: damped orbit; no snapping. Hover highlight is instant.
- Nothing animates faster than 100 ms or loops loudly; motion is calm.

## UX rules
- No fail states, no score, no timers. Every action is reversible (right-click / long-press removes).
- Life never blocks building: cars and pedestrians yield to or re-route around edits, never refuse a build.
- Input: click or tap to add, right-click or long-press to remove, drag to orbit, two-finger or right-drag to pan, wheel or pinch to zoom.
- Hover highlight shows exactly what a click will change. Touch targets are whole quads.
- Camera is clamped so the player cannot get lost: polar angle limited, pan limited to the grid, zoom limited.

## Performance budget
- Target 60 fps on a mid-range laptop (integrated GPU), 1080p, pixel ratio capped at 2.
- Draw calls <= 150 in a full town; triangles <= 300k visible.
- Use InstancedMesh per module variant and material; merge static structure per region once M1 lands (placeholder prism-per-block is M0 only).
- One shadow-casting light, one shadow map. No per-frame allocations in hot loops; dispose geometry on removal.
- Grid size cap is fixed (about 400-800 quads); MAX_FLOORS is one config value and must work up to 10.

## Scale (M4.5)
One person's height P is the unit; all values live in `src/config.ts` as ratios of P. P = 0.25 world units.

| Thing | Size |
|---|---|
| Person | 1.0 P |
| Car (hatchback) | 2.0 P long, 0.85 P wide, 0.7 P high |
| Van | 2.3 P long, 0.95 P high, same width |
| Lane | 1.2 x car width (1.02 P) |
| Sidewalk | 1.2 P (two people side by side), raised 0.2 P by a visible curb |
| Door / garage door | 0.9 P x 1.3 P / 1.9 P x 1.3 P (garage head level with the door head) |
| Ground-floor window | 1.1 P x 0.85 P, sill 0.45 P (head level with the door head); upper floors centred in the storey |
| Parking bay | car footprint plus margin (0.85 P + 0.04 wide, van length + 0.08), fully outside both lane footprints (tested) |
| Floor height | 2.6 P (door is half a storey: chunky, stylised) |
| Quad edge | 6.8 P (1.7), median after relaxing; `LATTICE_EDGE = QUAD / 0.453` |

Why the grid is scaled: a street needs two lanes (2.04 P), two sidewalks (2.4 P) and a bay on each side (2 x 0.9 P) between building walls, about 6.2 P. At the old quad (about 4 P) no sane person size fits, so the grid, floor height, doors and windows were scaled around P instead of shrinking people and cars. Crossings: zebra stripes 0.16 apart across a 0.4 wide strip, at most one per junction approach and none across all-road quads.

## Facades (M4.5)
- Doors only on a ground wall with a road vertex across it (the sidewalk strip). No frontage means no door and the building cannot be reached on foot.
- A home whose household owns a car and has a long enough straight road edge beside it gets a garage: wide timber plank door (1.9 P x 1.3 P, head level with the front door) with battens on a different wall slot from the front door, with a dropped-curb apron (the sidewalk ramps down to the asphalt). The car parks inside (shrinks into the door, grows out of it); bays serve everyone else. Bays are not placed on a lane a garage opens onto.
- Windows only on walls facing open space: none on a wall whose empty neighbour vertex touches another building at that level (about one cell). Walls onto roads and meadow keep windows.

## Occupancy and module selection (M1)
- Occupancy lives on grid vertices x levels (empty / house stack / road at ground). The player clicks the dual cell of a vertex (its share of every quad around it). Boundary vertices are not buildable.
- A module slot is (quad, level), plus one ground slot per quad. Its 4 corners give 3^4 = 81 states; all are rotations/mirrors of 21 canonical patterns, computed in `modules/select.ts` (no gaps by construction, unit-tested).
- Building cell corner: 0 empty, 1 roof level, 2 wall continues. Walls stand on the half-line between a full corner and a lesser one; roofs cover roof-level corners and dip to the eave only toward empty neighbours (hip ends, ridges between merged vertices). Roof rise is one shared constant so neighbours always meet.
- Ground slot corner: 0 empty, 1 house, 2 road. Road surface over road corners; sidewalk (0.16) beside houses, curb (0.08) beside empty; pocket fill at diagonal corners.
- Variants (3 per situation): window style (plain / shutters / sill), ground-floor door (1 in 4 ground cells; 3 door styles), roof detail (plain / chimney / finial). Chosen by hash of (quad, slot), never by neighbours.
- Render: all cells merged per 7-unit chunk (one mesh, vertex colours, one material); only dirty chunks rebuild. Cells an edit changes animate as a small separate mesh (pop-in 220 ms easeOutBack, pop-out 120 ms) about the vertex, then merge back. Edits only change the quads around one vertex, so ring staggering is not needed.
- Scene: sky dome (Dawn Sky horizon to Sky Top), Lagoon water fogged to the horizon colour, Meadow plinth with a sloping Sand bank dipping under the water. Default camera is low enough to show the horizon; polar angle still clamped.
- Draw calls: about 26 for a village, about 38 fully built (including the shadow pass).

## Town data and day cycle (M2)
- Shop tool (key 3): a shop vertex stacks floors like a house; a connected building with any shop vertex is a workplace. Ground floor gets a wide shopfront and a timber awning. Bay lines use Bay (#B4ADB0), subtle on Road.
- `src/town/`: buildings (connected components, one door each, capacity = filled cells capped at `BUILDING_CAPACITY_CAP`), road graph (nodes at road vertices, right-hand lanes at 25% of the half-width, parking bays on straight edges beside buildings), sidewalk graph (nodes at quad centres and road/non-road edge midpoints, crossings at intersections, door link only when the door opens onto a road), generic A* with a binary heap. Graphs rebuild at most once per frame after edits.
- Day: 240 s per game day (`DAY_SECONDS`). Keyframes in `SKY_KEYS` drive sun/moon, hemisphere, sky dome, fog and water; the moon takes the sun's place at night. Windows glow Lamp Glow via a per-vertex threshold and one shader tweak (no extra draw calls): homes light after 18:20 and stay on to dawn, shops light at dusk, fade out from 20:00 and are dark by 21:00.
- Debug (key G): both graphs, bays, and a counts panel.

## Pedestrians (M3)
- Residents = home capacity; each gets the nearest reachable workplace with a free job (door distance, lowest id), kept across edits while valid; no reachable job = stays home (`town/jobs.ts`). Schedule is a list of `{hour, place}` stops per resident (leave home 07:00-09:00, leave work 16:30-18:00, hash-staggered), so shop visits are just more stops.
- Walking (`town/walkers.ts`): A* door to door on the sidewalk graph, route shifted 0.03 right of travel and corner-cut once; sidewalk nodes sit on the strip centreline (0.06 off the wall). 0.6 units/s at 1x (scaled by clock speed), no agent collision. Grow/shrink over 0.2 units at doors. After an edit every walker re-paths from where it stands; if the target is unreachable it fades out (0.4 s) and waits at home.
- Figure (`render/peds.ts`): 92 triangles (hex torso, icosahedron head, box legs and arms), 0.36 tall; coat, trousers and skin from `PALETTE` by hash; one InstancedMesh (plus shadow pass), at most 120 visible; bob and limb swing in the vertex shader from a per-instance phase.
- Home windows light at night only while a resident is home (occupancy texture indexed by building id; homes without residents always light).
- Debug (G): walking / at work / at home counts and the route of one walker (random, kept until it arrives). Overlay is depth-tested, drawn 0.1 above the ground.

## Streets, cars and traffic (M4)
- Street section (sizes now follow the Scale section): sidewalk strip `SIDEWALK_W` = 1.2 P as a fraction of the quad edge (raised 0.07 over the 0.02 asphalt, curb step visible), asphalt in between. Cars only on asphalt, pedestrians only on sidewalks; pedestrians cross only on zebra crossings (cream stripes, `PALETTE.trim`) which exist where the walk graph has a crossing edge (every intersection leg, and across full-road quads). Crossing edges cost 8x their length in A*, so people cross only when the destination needs it.
- Walking line = the middle of the strip (edge nodes at 0.4 of the edge from the road vertex, quad nodes where a quad's strips meet), shifted 0.025 right of travel; a test samples door-to-door routes and requires zero points on asphalt outside crossings.
- Lanes: right-hand, centre at 0.19 of the road half-width. Bays are asphalt between the lane and the sidewalk: centre = side asphalt edge minus half a car, only on straight edges (both ends degree 2, at least 0.6 long) with a building beside and wide enough that the parked footprint stays clear of both lane lines (tested). One bay per eligible side. Painted with 3 lines (`PALETTE.bay`).
- Cars: 0.11 wide, 0.24 long (hatchback 0.165 high, van 0.225), original low-poly (about 150 triangles each), body colour from `PALETTE.cars` by hash, dark glass and wheels, head and tail lights emissive at dusk and night (`uNight`, no real lights). Two InstancedMeshes (hatchback, van), at most 40 cars.
- Households are 2 residents of a home; one household in 3 owns a car (hash), driven by its first resident with a job; car id = driver key. The driver walks to the car's bay, drives to the free bay nearest the workplace (within 3 units, else walks the whole way), parks and walks in; reverse in the evening.
- Rules v1 (`town/traffic.ts`): right lane; all-way stop at every intersection (stop line 0.62 before the node, 0.7 s at the line, one car in the junction box, earliest arrival first, earliest waiting car goes after 6 s whatever the box says); yield to pedestrians on crossings (they are obstacles in the look-ahead and block the box); following gap of one car length plus 0.12; park only in bays. Speeds: cruise 1.3, turns 0.7, u-turns 0.45, acceleration 1.0, braking 1.8 (units/s at 1x).
- Edits: a car whose road ahead is removed re-paths from where it stands; with no route it fades and the driver walks home. A house placed on a parked car's bay makes it fade and relocate to the nearest free bay. Nothing blocks building.

## Rivers, lakes and bridges
- **River** is a ground corner state like Road (key 4). Adjacent river vertices merge into one body of water; a cluster is a lake. Ground slot states are 0 empty, 1 house, 2 road, 3 river, 4 bridge (road on river); selection uses the same canonical corner-pattern table, now base 5 (`pickGround`).
- Water edges are rounded like roads: a river corner with no river neighbour is a quarter disc of half an edge (round pond, river end); land corners between two river corners get a fillet arc (radius 0.4 of a half edge); straight banks follow the dual-cell arms.
- **Sunken bed**: water surface at `WATER_Y` (-0.07, below the meadow at 0), banks are stone walls (`SLOT.STONE`, light top, dark waterline) from ground down. Cells that hold water draw their own meadow top; the scene's plinth and grid lines are cut out under them (`view.setHole`).
- **Water look**: one flat sheet per cell, colour `PALETTE.water` tinted with the sea by time of day, and a slow three-sine brightness wobble (2.2%) in the town shader (`lit >= 100` marks water vertices). No extra pass or draw call.
- **Bridge**: a road on a river vertex. The deck rises to `DECK_H` (0.18) over the vertex and ramps along the road to 0 at the neighbouring land road (`liftAt`, road corners only, so cells always agree). Deck: asphalt with centre line, sidewalks, 0.035 stone parapet 0.05 high, 0.07 slab with underside, stone fascia with an elliptical arch per vertex (crown over the vertex, springing at the water between vertices and at the banks).
- Agents follow the same height (`makeHeightAt`; routes carry per-point heights). No zebra crossings or parking bays on or next to a bridge.
- Rules: houses cannot be built on water; doors and garages face land-road sidewalks only (never water or a deck); walkers and cars cross water only on bridges (graphs are built from road vertices, a river vertex is never a node).
