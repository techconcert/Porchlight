# Porchlight design guidelines

Owned by the Sonnet agent; reviewed by Opus. Original look: warm, calm, hand-made feeling. Never copy Townscaper's colours, shapes or assets. Every number here matches `src/config.ts` and the code as of the art rollout S7 (2026-11-30); the old flat look and its kit are gone.

## Palette (named, hex)
| Name | Hex | Use |
|---|---|---|
| Sky and water | `SKY_KEYS` | horizon, zenith, fog and water tint per hour (see Lighting) |
| Grass | #7AC04A (warm #92CC50, cool #62AE40, edge #4C9A33) | the bounded town site (top at y = 0), `GROUND` |
| Grid lines | #5A9A36 | meadow grid lines (40% opacity, subtle) |
| Road | #8D8794 | road surface |
| Sidewalk / Curb | #E6DAC6 / #D2C6B0 | strips where road meets house / empty |
| Centre line | #F3DCA0 | road and bridge centre line |
| Cream Trim | #F6ECD9 | zebra stripes, UI-neutral |
| Wall families (stage 4, `WALL_FAMILIES`) | Cream #FBE2AE, Oat #F0D8A8, Chalk #F6F6F2, Pale stone #DCDCDA, Butter #F8D152, Peach #F6A872, Blush #EE8F86, Sage #B4D98A, Sky wash #8EC8E0, Seafoam #7CC4B0, Clay #D98458 | main tone of each; every family has two more close tones, picked per vertex |
| Timber | #D99552 | orange-tan frames, posts, beams, fascia, awnings |
| Stone | #94ADDA (tone 0 of the stone palette, see "Stone walls") | flat stacked stone plinth, tower band, chimney, corner stones, door step |
| Glass | #8FC4DE | light-blue window glass |
| Door / Garage / Rib / Iron | #9A6035 / #C58A4C / #E8B774 / #3C3A48 | oak door planks, garage planks, battens, straps and handles |
| Shutter | #7D9A86 | shutters (sage, rare) |
| Ember | #FFB86B | build glow (UI accent); the Demolish glow is red #FF4A36 |
| Danger | #C4543F | Demolish tool tint, Reset armed state |
| Roofs (`ROOF_COLOURS`) | Slate Blue #6C82BA (25%), Terracotta #B8694F (20%), Brick Red #9A5750 (10%), Moss Green #6D8A58 (10%), Teal #5E8199 (12%), Warm Brown #8A6C4E (13%), Grey Slate #838894 (10%); mid tile tone, lifted 16% in the renderer (slate blue also towards periwinkle) | one roof colour per building |
| Terracotta | #B5573F | chimney caps, small accents |
| Slate Plum / Paper | #6B5B73 / #FFF7EA | UI ink and UI background |
| Awning | #D9694F | defined in the palette; shop awnings are drawn in Timber |
| Bay | #B4ADB0 | parking bay lines |
| Lamp Glow | #FFD98A | lit windows (night, emissive) |

Colours per building (stage 4, `town/palette.ts`, tables in `src/config.ts`): a pure function of the building's anchor, its district and its shape, so it is deterministic and never flickers. Walls carry the variety and cluster by district (68% of a district's non-civic buildings use its dominant wall family, 17% its second, the rest a weighted pick; cool wall families are weighted 0.6). Roofs are one of seven families with a dominant family per district (70%, the rest a weighted pick), the same colour at every distance tier. A roof and a wall family never clash in hue (`COLOUR_EXCLUSIONS`: e.g. terracotta and brick never with Clay or Blush, moss never with Sage, teal never with Seafoam or Sky wash) or sit too close in value (luma difference under `ROOF_WALL_LUMA` 0.1). About a quarter of the buildings are pale civic (Chalk or Pale stone; towers always, tall 35%, others 15%), and 17% of multi-floor buildings change wall family above the first floor (the timber head beam is the band). Neighbouring buildings (within two vertices) never share both roof and wall: buildings are assigned in anchor order and try their picks in hash order until one differs and is allowed. The palette is warmer and more saturated than the first pass, toward the icon (docs/style-reference/game-icon.jpg: cream plaster, orange timber, grey-blue slate). Wall tone per vertex still comes from a hash; every tile, stone and plaster panel carries its own baked tone and occlusion in vertex colours (no textures).

Rules (style pass, 2026-11): cream plaster walls, varied roof families (slate blue the most common), orange-tan timber, blue-grey stone, light-blue glass, terracotta accents (from docs/style-reference/). Asphalt, sidewalks, ground, trees and gardens keep their colours. Keep palette values in `src/config.ts`; no ad-hoc hex in code.

## Lighting and look
- Light and tone: Khronos Neutral tone mapping (exposure 1.05 day, 1.15 night), `PCFShadowMap` with shadow radius 5 on a 4096 map, keys `SKY_KEYS`: warm key #FFE2BC intensity 2.5 (3.0 at golden hour 17 to 19, #FFB06E), lavender-blue fill #BCD2F0 over peach ground bounce #F6DCC0, teal-violet dusk, moonlit night (R5 #87 lighting rules: night is a cool, gently desaturated blue key (moon #BCC6E0 at 1.25, fill #8C98B4 over a neutral slate ground bounce #565B68, exposure 1.2), never purple or magenta; dusk is amber and golden (sun #FFB070, fill pale blue-grey, ground bounce warm tan), never pink or mauve; no light colour or ground tint may push sand, stone or asphalt towards magenta, so the ground night tint stays near neutral (0.88, 0.95, 1.15) and the road base is a neutral grey #8A8A90; sand and stone stay lighter than grass at every hour) (the moon takes the sun's place; lit windows, lanterns and lamp halos use Lamp Glow, no real lights). Town and ground are `MeshLambertMaterial` (Standard at roughness 0.85 cost 0.7 ms per frame at the street camera for no visible gain on matte vertex colours).
- Sky: dome with a warm horizon (#F3E2C4 at noon), a light blue mid stop and a blue zenith (#5F9FE0); the dome skips tone mapping because fog colour is applied after it, so dome horizon and fogged sea meet exactly. From a high camera the fog turns towards sky blue so no empty sky shows.
- Shadow: the window follows the camera target (half size 0.9 x camera distance, clamped 9 to island size), snapped to whole texels in light space (about 1 cm texels at street zoom). Only the far copy and the instanced props cast; the near meshes do not.
- Ground: saturated grass with a soft warm and cool drift; the island rim is a soil cross-section (grass lip, brown face that bulges and tapers in, darker with depth) down to the sea at y = -0.8. Contact shadows: a soft dark ring (alpha 0.55 to 0) around every built vertex's footprint on the grass, one extra draw call.
- Sea: shaped rings around the island, light shallows with a foam line at the rim fading to deep blue, tinted by the daylight water colour.
- Rivers and bridges (issue #11): water surface at y = -0.14; banks are a stone wall down to a lit ledge at y = -0.04, then a darker wet wall to the bed; water colour from per-vertex depth (shade channel): warm turquoise shallows with a pale foam line at the bank, deep blue mid-stream; bridge fascia arches carry a voussoir ring and a barrel-vault soffit, and bends and dead ends get a full arch over the quarter circle plus a parapet (`ground.test.ts` checks that ground cells meet at their edges for all 625 corner combinations).
- Props and people: three tree types in three sizes and three detail levels, home gardens (beds, fences, barrels, benches), street lamps with a night halo, hero people and cars (`render/props.ts`, `render/figures.ts`), all instanced; detail rings in `PROP_RINGS` (trees 9 and 24, gardens 10, people 5 and 12, cars 8 and 18 world units).

- Night light (R7 #92): lamps, strings, porches and ground-floor windows lay soft amber pools (`palette.pool`) on ground, walls and water through one top-down map (`render/pools.ts`), never real lights. A new lit material takes them with `withPools`.

- Weather (R7 #85): rain and sea fog change looks and sound only; colours in the theme's `ambience.weather`, night weather stays as dark as the hour. Asphalt is marked `ROAD_LIT` and puddles live in `render/wet.ts`.

- Seasons (R7 #84): summer is the everyday look; the others are shader tints and snow on what faces the sky (`render/season.ts`), never new town geometry. Colours and worn things in the theme's `ambience`; a new outdoor material takes the season with `withSeason`.

## Outlines and edges
- Primary definition comes from flat shading and value contrast between faces, not black outlines.
- Ground grid lines are not drawn (R5 #90: on open meadow they read as hairline seams; `scene.ts` builds them but does not add them, add `gridLines` to the scene to bring them back). The meadow is plain colour drift. Never add a line, outline or lattice texture to open grass.
- Optional later: inverted-hull or normal/depth post outline, 1px at 1080p, a darker tint of the surface colour (not black). Budget one extra pass at most.

## Procedural kit (style pass)
Parts are generated in code (`src/modules/kit.ts`, `roof.ts`, `walls.ts`), authored in metres, seeded by cell position (16 stable jitter seeds per cell), baked into vertex colours (per-vertex `shade`: occlusion below 1, tone above 1). No textures; form carries the look. Flat shading with chamfers and domes for softness.
- **Roofs**: height field per vertex corner, corner heights decide the shape so neighbouring cells meet exactly (tested). Hips are straight pyramids; ridges sag 0.012 m between vertices; eaves flare 0.015 m and overhang 0.055 m. Shingles are thick, rounded-corner tiles in overlapping courses (9 per quad half-edge, four quads per tile; two at tier 1) with jitter in tone, size and tilt; ridge and hip caps, timber fascia, rake boards, gable ends (3 in 4 lone houses, and the open end of a straight row), occasional dormers (framed window, gabled slate roof).
- **Walls**: ground floor has a flat-stone plinth up to the window sill (see "Stone walls"), a ledge and stacked-stone corner drums; plaster panels with slight pillow and baked occlusion under the eaves; timber head beam per floor, one post per junction (octagonal at corners), knee braces; recessed framed mullioned windows (plain, shutters or stone sill), arched plank door with iron straps and a stone step, garage door 1.3 P tall in timber planks with battens, shopfront window and a timber awning built from non-overlapping slabs (no coplanar edges, so nothing z-fights).
- **Chimney**: stone stack of flat stacked stones with a terracotta cap. Placement (never mid-slope): on every shoulder, on the party wall of a row (every second wall), on a plain gable end (`CHIMNEY_GABLE_CHANCE`, 50%), or near the apex of a hip-only building (`CHIMNEY_HIP_CHANCE`, 25%); a gabled building that did not roll a chimney has none. Tower cones carry a finial instead.
- **Distance tiers** (`render/tiers.ts`, `TIERS`): every quad column (a quad and the floors on it) is shown at tier 0 (full detail, within 10 world units), tier 1 (mid: coarser tiles and posts, one course of larger flat stones, round arches and full lanterns kept, no mullions or braces, up to 28) or tier 2 (far: flat tiles with baked tone, plinth band, flat frames), by camera distance with 12 percent hysteresis and caps of 36 and 300 building cells. The far copy is merged per chunk and never rebuilt for a tier change (the tier texture collapses the columns shown finer in the vertex shader); near meshes are built nearest first in an idle queue (3 ms per frame). An edit pops in at tier 1 and refines to tier 0. Picking uses the far copy.
- Budgets: see Performance budget (dense town: 112 draw calls, about 234k triangles).

## Roofs and terraces (visual round, stages 1 and 2)
Code: `src/town/roofs.ts` (roof plan, pure function of heights and ring neighbours plus vertex hashes), `src/modules/terrace.ts` (deck), `src/modules/roof.ts` (surfaces). Choices never depend on neighbours' choices, only on occupancy and hashes, so nothing flickers.
- **Terraces (step rule)**: a lower section against a taller wall gets a flat cobble deck (flagstones, darker against the wall), a rounded coping band in the roof colour with a cream line under it, a thin iron rail on every open side (`SLOT.RAIL`, kept on twisted quads) and about one prop per quadrant (potted bush, barrel or bench). The highest level of a building and any section with no taller neighbour is never a deck. Per building (seeded by its anchor vertex) the deck covers the strip against the wall (50%), the whole lower wing (35%) or every lower section (15%); annexes of 2 vertices or fewer are fully deck; beyond the strip decks stay under 60% of the roof area (`DECK_CAP`); short pitched runs between decks merge into one deck; a deck with no path to the wall goes back to pitched. The pitched remainder ends in a gable wall facing the deck.
- **Shingle styles** (stage 3, three only): 0 rounded scallop (rounded cap ridge, timber fascia), 1 square slate (tight joints, wider tiles via `SHINGLE_COLS`, segmented terracotta ridge and hip caps, thin cream eave line instead of the fascia), 2 rough wood shake (irregular width and length, ragged lower edge, thick, uneven tone, thick rolled ridge, no fascia: a soft edge). Same tile layout and cost for all. Assigned per district (`town/district.ts`: hash of the coarse `DISTRICT_SIZE` square of the building's anchor vertex, weights `SHINGLE_WEIGHTS` 45/35/20), never per building at random, so a street reads coherently; one style per building. The light copy keeps each style (slate: finer even cells and a terracotta ridge strip; shake: coarse cells with strong course contrast and a lighter rolled ridge strip). Dormers take the building's style (slate: terracotta ridge cap) and have cheeks, a mullioned window with sill, a baked-shingle gable roof and timber bargeboards. A cell holds at most one dormer and none beside a chimney, so footprints never overlap (tested via `Template.marks`).
- **Roof types** (per vertex): row gables (a straight row of 3+ same-height houses, 6 rows in 10: each house its own gable across the row, valleys at party walls, chimney on every second party wall); shoulder gables (1 gable end in 4: wall stepped above the roof edge in two steps under a rounded cap, chimney on the shoulder); tower cone (lone vertex of 2+ floors, 1 in 7: steep flared roof, finial, stone band every second floor); lone gables with steep (1 in 5) and low (1 in 6) pitch; ridge along a straight run (bends with the relaxed grid); hip otherwise. A block interior cell is crowned (never a flat plateau). Per-vertex rise 0.9 to 1.2; border ridge heights use the mean rise of the two vertices so seams stay crack-free (tested).
- Gaps: tower cones are 4-sided (flared) because walls are square cells; wide halls, half-hip, mansard, gambrel and lean-to are not built.


### Roof calm and terrace paving (R5 #88, #89)
- **Shingles are courses, not noise**: one tone per roof with a small per-tile variation (scallop plus or minus 6%, slate 5%, shake 12%), small width and length jitter, tiny tilt. Strong per-tile tone read as blotches and, with the lifted palette, as saturated red.
- **Warm roofs are dusty, not saturated**: Terracotta, Brick Red and Warm Brown were toned (see the palette table) because lighting and the 16% lift push red and brown towards pure red.
- **Large merged roofs stay calm** (`town/roofs.ts`, `BIG_FROM` 6 to `BIG_FULL` 20 vertices in the connected block): the random per-vertex rise spread goes to zero (one pitch along the whole block, so ridges stay level), the overall rise eases by up to 20%, and bell and lantern hub peaks drop from 3.2 and 2.2 to 1.12 and 1.08 times the rise (never a peak above its neighbours by more than a little). Block interior cells are crowned by 1.1 (was 1.4). Sag stays the fixed 1.2 cm (it was never the lumpy part).
- **Terraces are warm sand-stone**: 5 x 5 slightly irregular flags per quadrant (interior grid nodes nudged by 15% of a flag, borders straight) in `SLOT.PLANK` (tone 0.94 to 1.04) on a mortar bed of the same sand-stone at 0.66 (joints only a little darker, no saturated grout), never the slate/stone periwinkle. Coping stays in the roof colour. Rails (R5 #93) are dark timber brown (`PALETTE.beam`, slot RAIL), slightly thick (posts 1.8 cm, bars 1.8 x 1.3 cm, rounded), and absent from the far copy, where they only read as thin black outline strokes.
- **Light wells** (courtyard decks ringed by pitched roofs): same paving, darker (0.78) towards the surrounding roofs so the deck reads as sunk between them, and the same dark timber rail.

## Art direction overhaul (issue #13, 2026-11-30)
Spec: docs/specs/art-direction.md (diagnosis of the blocky look, soft-lit clay shading with smooth normals, proportions and radii, character details, model variety archetypes, roof colour families, triangle budgets per level of detail). Prototype: src/hero/ (not in the game). The kit rewrite is done (art rollout S0 to S7); the sections below describe the game as it is.

## Rounded edges (rule, user 2026-11-30)
Nothing in the town has a sharp edge; every new part follows this. Radii are tied to the person P = 0.25:
- Tiles and stones: rounded outline with at least 0.04 P (1 cm) softening; wall stones are low-relief painted polygons with smooth pillow normals (see "Stone walls"), never domes.
- Timber beams: chamfer 0.04 P on the front edges; corner posts are octagonal prisms (chamfer 0.09 to 0.1 P); plinth corner stones are stacked round courses (`stoneDrum`).
- Roof edges: rounded tile corners, bevelled ridge and hip caps, fascia boards with chamfered edges.
- Street: the outer curb of a bend or dead end is a quarter circle of radius half a grid edge (3.4 P) round the road vertex, tangent to the straight curbs at both edge midpoints; the sidewalk is a concentric ring of 1.2 P. Inner (concave) corners of a bend get a fillet of 0.6 x the sidewalk width (about 0.7 P). Walkers follow the middle of the curved sidewalk (the walking line is the quarter circle of radius SC); lanes, bays and crossings are unchanged (tested: door-to-door walks never touch asphalt, bays clear of lanes).

## Stone walls (R4 #47, 2026-12-02)
Painted low-relief stone replaces the old domed cobbles on the plinth, the tower band, the corner stones and the chimney. It is a texture, not a sculpture, like the roof shingles (reference: docs/style-reference/stone-wall.png: many irregular rounded shapes, tight dark joints; reference only).
- **Construction** (`src/modules/stone.ts`, `stoneWall`): a strip of any plane (`at(s, z, o)`, outward normal, s and z range, seed) is laid in courses of uneven height with wandering boundaries; stones 0.10 to 0.26 m long (scale `len`), 10% short blocks, aspect capped at about 4:1, 12% of cells hold two stacked stones. Each stone is a rounded superellipse polygon (8 corners, 5 at tier 1) filling its cell, drawn as a triangle fan from a centre raised about 4 mm (relief capped at 6 mm), with smooth pillow normals and a baked shade lighter at the top and darker at the foot. Stones pack to about 85 to 90% of the wall; the gaps are thin joints of the dark plane behind (`PALETTE.mortar` #75737F, `SLOT.MORTAR`: baked shade darkens only 20 to 34%, so a joint needs its own dark colour). Tier 1 (`K.mid`): fewer, bigger 5-gon stones; the far copy keeps banded quads.
- **One family per building**: a building takes one stone family from a stable hash of its anchor corner (`stoneFamily(r)` in kit.ts, weights 30% pale grey, 22% slate, 18% deep slate, 12% grey-lilac, 10% warm buff, 8% ochre: mostly cool). Within a building every stone, corner stone, step, sill and chimney uses that family and varies only about plus or minus 6% in value (no warm and cool mixing). Neighbouring buildings differ. Implemented with `SLOT.STONEB + owner` (slots 41 to 44, the corner's building colour, like the wall and roof slots); `render/town.ts` resolves the colour per building (`stoneRgb`). Geometry templates stay cached and shared.
- **Reusable**: `stoneWall(K, {...})` builds a course strip for any wall (foundation skirts, waterfall cheeks, river banks: pass `at`, `row`/`len`, `proud`, `mortar: false` when the surface behind is already dark). Without `slot`, stones mix the whole palette per stone (`stoneSlot`, banks and cheeks); with `slot`, one colour. `stoneDrum` is the matching painted corner stone: tapered round courses with a light rounded top and dark foot (tier 1: a toned post).
- **Palette** (`PALETTE.stone`, `PALETTE.stones`, `SLOT.STONE` and `SLOT.STONE1..5`): slate #94ADDA, pale grey #A9B9D0, deep slate #7E93C0, grey-lilac #B0B4C4, warm buff #C9BDA2, ochre #BC9F7A.
- Smooth stone normals have length 3 in the templates so the `sm` flag (1 roof slab, 2 tile) never takes them for roofs.

## Terrain levels (R4 #47 to #61, 2026-12-02)
- **Levels**: `LEVEL_H` 0.325 (one person high), `MAX_LEVEL` 5. Adjacent vertices differ by at most one level (rule R1); a road edge steps at most `ROAD_STEP` 1 and is a ramp. Ground between corners rides the smooth `groundField`; anything on the ground follows the plinth's lattice (`latticeField`), so nothing floats or sinks.
- **Rivers on levels**: a drop under `WATERFALL_DROP` (3) is rapids; 3 or more is a waterfall with a plunge pool and stone cheeks (render/falls.ts).
- **Stone rule**: painted low-relief flagstones everywhere stone shows (see "Stone walls"), one stone family per building. The far copy draws the plinth as a single toned quad.

## Module footprints and variation
- The implemented unit is the (quad, level) cell with 4 corner states; shapes such as 2x1 or 2x2 emerge from merged corners, not from separate footprint modules. The variation plan (shape vocabulary, openings, roofing, palettes) is in docs/specs/house-variation.md.
- Variant choice is deterministic from a hash of the cell (stable, never flickers on neighbour edits), never from neighbours.
- No dead ends: all 3^4 corner states map onto the canonical patterns (tested), so every edit has a valid result.
- Decoration (flowers, lamps, chimneys, flags) is a separate pass from structure.

## Animation feel
- Pop-in: scale from base, 220 ms, easeOutBack (overshoot about 10 percent). Removal: 120 ms scale-down, easeInQuad.
- Neighbour re-selection after an edit: stagger 20-40 ms per ring, max 3 rings.
- Camera: damped orbit; no snapping. Hover highlight is instant.
- Nothing animates faster than 100 ms or loops loudly; motion is calm.

## UX rules
- No fail states, no score, no timers. Every action is reversible (right-click / long-press removes, or the Demolish tool).
- Life never blocks building: cars and pedestrians yield to or re-route around edits, never refuse a build.
- Input: tools House 1, Road 2, Shop 3, River 4, Demolish 5 (bottom-centre toolbar, keys, clock beside it). Click or tap builds; right-click or long-press (500 ms) removes the top floor, road or river whatever the tool; drag orbits; right-drag or two-finger drag pans; wheel or pinch zooms; G toggles the debug overlay.
- Hover glow shows exactly what a click will change: a soft warm rim volume over the floor that a build adds, a red one over the top floor, road or tile that Demolish removes (Road and River: a flat tile), and nothing where the tool cannot apply (Road and River only on unbuilt ground; Demolish only on something removable). It is one additive, depth-tested draw over the dual cell (a vertex's share of every quad around it), slightly wider than the cell so it clears the swollen walls. On touch it shows while the finger is down.
- **Demolish tool**: a normal tool button with a red tint; a click removes the top floor, else the road, else the river tile, exactly like right-click. It exists so touch users need not long-press.
- **Reset map** (top right): destructive, so two taps. The first arms it ("Sure? Tap again", Danger tint), a second tap within 3 s clears the town, builds a new random grid, resets the clock to 10:00 at 1x; otherwise it disarms itself. The old world is disposed first (no leaks).
- Camera is clamped so the player cannot get lost: polar angle limited (never below the horizon), zoom limited (min 5, max 3x the island extent), damped orbit.

## Performance budget
- Target 60 fps on a mid-range laptop (integrated GPU), 1080p, pixel ratio capped at 2.
- Budgets: draw calls <= 150, visible triangles <= 300k. Current, measured by `node e2e/rollout-perf.mjs` with the dense town (40 cars, 120 walkers) at 1400x880, pixel ratio 2: far camera 132 calls and 236k triangles (11.2 ms), street camera 120 calls and 293k triangles (11.5 ms); the village at the street camera is about 290k.
- Town structure: a far copy merged per 7-unit chunk (`CHUNK_SIZE`) plus two near meshes (tier 0 and tier 1), all vertex-coloured; trees, gardens, lamps, people and cars are InstancedMeshes. Only dirty quads rebuild.
- One shadow-casting light, one 4096 shadow map that follows the camera. Water and window glow are shader tweaks in the town material, not extra passes. Dispose geometry on removal and on reset.
- Grid is fixed per map (hex radius 7, roughly 500-700 quads); MAX_FLOORS (3) is one config value and must work up to 10.

## Scale (M4.5, bible v2 from the art rollout S1)
One person's height P is the unit; all values live in `src/config.ts` as ratios of `P` = 0.25 world units. Bible v2 (art-direction spec section 9): the old person (1 P) was only half a door, so the person, door and car grew while P stayed.

| Thing | Size |
|---|---|
| Person | 1.3 P (0.325) |
| Car (hatchback) | 2.3 P long, 0.98 P wide, 0.8 P high |
| Van | 2.65 P long, 1.09 P high, same width as the hatchback plus 5% |
| Lane | 1.2 x car width (1.18 P) |
| Sidewalk | 1.3 P (two people side by side), raised 0.2 P by a visible curb |
| Door / garage door | 1.1 P x 1.9 P / 2.2 P x 1.9 P (garage head level with the door head) |
| Ground-floor window | 1.3 P x 1.1 P, sill 0.8 P (head level with the door head); upper floors centred in the storey |
| Parking bay | car footprint plus margin (car width + 0.04 wide, van length + 0.08), fully outside both lane footprints (tested) |
| Floor height | 2.6 P (door is about three quarters of a storey: chunky, stylised) |
| Quad edge | 7.6 P (1.9), median after relaxing; `LATTICE_EDGE = QUAD / 0.453` (was 6.8 P: the wider cars need a wider street between the building walls) |

Why the grid is scaled: a street needs two lanes, two sidewalks and a bay on each side between building walls. Crossings: zebra stripes 0.16 apart across a 0.4 wide strip, at most one per junction approach and none across all-road quads. Real grid edge range (S0): 0.51 to 1.67 of the quad, median 1.0 (docs/status/rollout-s0.md).

## Facades (M4.5)
- Doors only on a ground wall with a road vertex across it (the sidewalk strip). No frontage means no door and the building cannot be reached on foot.
- A home whose household owns a car and has a long enough straight road edge beside it gets a garage: wide timber plank door (2.2 P x 1.9 P, head level with the front door) with battens on a different wall slot from the front door, with a dropped-curb apron (the sidewalk ramps down to the asphalt). The car parks inside (shrinks into the door, grows out of it); bays serve everyone else. Bays are not placed on a lane a garage opens onto.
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
- Shop tool (key 3): kind is per cell (vertex x level). A shop is just the floor placed with the Shop tool; houses and shops mix freely in one stack or block, and a shop never turns its neighbours into shops. Only shop cells get shop glass, and ground-level shop cells a wide shopfront and a timber awning. Bay lines use Bay (#B4ADB0), subtle on Road.
- `src/town/`: buildings are units: connected groups of same-kind cells (a block can hold a home unit and a shop unit; id = lowest cell index `level * V + vertex`; roofs, terraces, chimneys and colour stay per connected block of vertices); one door each (a unit with no ground cell, such as a shop on a 2nd storey, shares the door of the unit under its lowest cell), capacity = filled cells of the unit capped at `BUILDING_CAPACITY_CAP`, road graph (nodes at road vertices, right-hand lanes at 25% of the half-width, parking bays on straight edges beside buildings), sidewalk graph (nodes at quad centres and road/non-road edge midpoints, crossings at intersections, door link only when the door opens onto a road), generic A* with a binary heap. Graphs rebuild at most once per frame after edits.
- Day: 240 s per game day (`DAY_SECONDS`), starting at 10:00 (`START_HOUR`); the clock panel has pause, 1x and 4x. Keyframes in `SKY_KEYS` drive sun/moon, hemisphere, sky dome, fog and water; the moon takes the sun's place at night. Windows glow Lamp Glow via a per-vertex threshold and one shader tweak (no extra draw calls): homes light after 18:20 and stay on to dawn, shops light at dusk, fade out from 20:00 and are dark by 21:00.
- Debug (key G): both graphs, bays, and a counts panel.

## Pedestrians (M3)
- Residents = home capacity; each gets the nearest reachable workplace with a free job (door distance, lowest id), kept across edits while valid; no reachable job = stays home (`town/jobs.ts`). Schedule is a list of `{hour, place}` stops per resident (leave home 07:00-09:00, leave work 16:30-18:00, hash-staggered), so shop visits are just more stops.
- Walking (`town/walkers.ts`): A* door to door on the sidewalk graph, route shifted right of travel and corner-cut once. `WALK_SPEED` 0.8 units/s at 1x with +/-10% per person (scaled by clock speed), no agent collision. Grow/shrink at doors. After an edit every walker re-paths from where it stands; if the target is unreachable it fades out (0.4 s) and waits at home.
- Figure (`render/peds.ts`): 92 triangles (hex torso, icosahedron head, box legs and arms), 0.36 tall; coat, trousers and skin from `PALETTE` by hash; one InstancedMesh (plus shadow pass), at most `MAX_VISIBLE_WALKERS` (120) visible; bob and limb swing in the vertex shader from a per-instance phase.
- Home windows light at night only while a resident is home (occupancy texture indexed by unit id, sized vertices x floors; homes without residents always light).
- Debug (G): walking / at work / at home counts and the route of one walker (random, kept until it arrives). Overlay is depth-tested, drawn just above the ground.

## Streets, cars and traffic (M4)
- Street section (sizes now follow the Scale section): sidewalk strip `SIDEWALK_W` = 1.2 P as a fraction of the quad edge (raised 0.07 over the 0.02 asphalt, curb step visible), asphalt in between. Cars only on asphalt, pedestrians only on sidewalks; pedestrians cross only on zebra crossings (cream stripes, `PALETTE.trim`) which exist where the walk graph has a crossing edge (every intersection leg, and across full-road quads). Crossing edges cost 8x their length in A*, so people cross only when the destination needs it.
- Walking line = the middle of the strip, shifted to the right of travel (`OFFSET` in `town/walkers.ts`); a test samples door-to-door routes and requires zero points on asphalt outside crossings.
- Lanes: right-hand, lane centre half a lane width (`LANE_W / 2`) from the road centre line. Bays are asphalt between the lane and the sidewalk: centre = side asphalt edge minus half a car, only on straight edges (both ends degree 2, at least 0.6 long) with a building beside and wide enough that the parked footprint stays clear of both lane lines (tested). One bay per eligible side. Painted with 3 lines (`PALETTE.bay`).
- Cars: sizes from the Scale section (hatchback 2.3 P long, 0.98 P wide, 0.8 P high; van 2.65 P long, 1.09 P high), original low-poly, body colour from `PALETTE.cars` by hash, dark glass and wheels, head and tail lights emissive at dusk and night (`uNight`, no real lights). Two InstancedMeshes (hatchback, van), at most `MAX_CARS` (40) cars.
- Households are 2 residents of a home; one household in 3 owns a car (hash), driven by its first resident with a job; car id = driver key. The driver walks to the car's bay, drives to the free bay nearest the workplace (within 3 units, else walks the whole way), parks and walks in; reverse in the evening.
- Rules v1 (`town/traffic.ts`): right lane; all-way stop at every intersection (stop line up to 0.9 before the node, 0.7 s at the line, one car in the junction box, earliest arrival first, earliest waiting car goes after 6 s whatever the box says); yield to pedestrians on crossings (they are obstacles in the look-ahead and block the box); following gap of one car length plus 0.2; park only in bays or garages. Speeds: cruise 1.8, turns 1.0, u-turns 0.65, acceleration 1.4, braking 2.6 (units/s at 1x). Constants live at the top of `town/traffic.ts`.
- Edits: a car whose road ahead is removed re-paths from where it stands; with no route it fades and the driver walks home. A house placed on a parked car's bay makes it fade and relocate to the nearest free bay. Nothing blocks building.

## Rivers, lakes and bridges
- **River** is a ground corner state like Road (key 4). Adjacent river vertices merge into one body of water; a cluster is a lake. Ground slot states are 0 empty, 1 house, 2 road, 3 river, 4 bridge (road on river); selection uses the same canonical corner-pattern table, now base 5 (`pickGround`).
- Water edges are rounded like roads: a river corner with no river neighbour is a quarter disc of half an edge (round pond, river end); land corners between two river corners get a fillet arc (radius 0.4 of a half edge); straight banks follow the dual-cell arms.
- **Sunken bed**: water surface at `WATER_Y` (-0.07, below the meadow at 0), banks are stone walls (`SLOT.STONE`, light top, dark waterline) from ground down. Cells that hold water draw their own meadow top; the scene's plinth and grid lines are cut out under them (`view.setHole`).
- **Water look**: one flat sheet per cell, colour `PALETTE.water` tinted with the sea by time of day, and a slow three-sine brightness wobble (2.2%) in the town shader (`lit >= 100` marks water vertices). No extra pass or draw call.
- **Bridge**: a road on a river vertex. The deck rises to `DECK_H` (0.18) over the vertex and ramps along the road to 0 at the neighbouring land road (`liftAt`, road corners only, so cells always agree). Deck: asphalt with centre line, sidewalks, 0.035 stone parapet 0.05 high, 0.07 slab with underside, stone fascia with an elliptical arch per vertex (crown over the vertex, springing at the water between vertices and at the banks).
- Agents follow the same height (`makeHeightAt`; routes carry per-point heights). No zebra crossings or parking bays on or next to a bridge.
- Rules: houses cannot be built on water; doors and garages face land-road sidewalks only (never water or a deck); walkers and cars cross water only on bridges (graphs are built from road vertices, a river vertex is never a node).

## Direction from the visual study
Issue #6: eight official Townscaper store screenshots were studied (outside the repo, not stored here); principles only, never shapes or colours. Full findings (32 observations, tagged observed, decision or inference) are in section 0A of docs/specs/house-variation.md, and the staged plan is its section 9. In short:
- Variety is structural at the silhouette scale (gable runs with ridges across the street, hip towers with finials, shoulders and chimneys at gable ends); detail variation (window type, shingle style) is deliberately low.
- A lower part beside a taller one never slopes up into it: it is a flat terrace with a thin iron rail and a rounded coping band, and the tall wall stands out of the deck. Flat roofs only occur as terraces, never on a lone house (issue #8).
- Windows: one small family with a restrained rhythm (2 to 3 per floor per street facade on wide rows), aligned floor to floor; door plus a window and a wall lamp at the ground floor; diamond window in about half of the gables.
- Colour is clustered by street or district, one roof family per town (ours stays slate blue), some two-tone floors and pale civic buildings; trim stays one neutral.
- Props at ground level (bushes, benches, fences, courtyards) carry detail instead of window furniture.

## v3: sea and coast (art direction, proposal 2026-12-01; full spec: docs/specs/v3-infinity-island.md)
- **Coastline is one smooth, round curve** (user rule, 2026-12-01): the grass and beach edge, the waterline, the edge of the shallows and the foam are level sets of one smooth distance field (grid/seabed.ts), never the staircase of the grid cells; every coast contour turns by at most 1.1 rad per 0.6 units (radius of curvature of at least about 0.55, rounder than the river banks); land features are at least three vertices wide (no necks, slivers, lone trees on specks).
- **Beach:** a narrow sand strip (about a quarter of a quad) that rounds with the coast (dry sand 0xf1dcaa, wet sand 0xcfb888, clean seabed 0xe9dcb2; proposed, keep clear of the sidewalk 0xe6dac6). No seagrass patches or darker bands in the shallows: they read as ghost shorelines.
- **Sea gradient:** turquoise 0x68ddd0 over roughly the buildable depth (R5 #91: the colour band is not a uniform halo; its width follows the coast, wider in bays and off beaches, narrower off headlands, from the baked curvature in the depth texture's B channel plus a slow noise, and it grades softly into the deep; the buildable limit itself is unchanged), clear blue 0x3fb4cf, deep blue 0x1c5fae as the natural limit. Seabed shows through the shallows; deep water is opaque; tinted by time of day from `SKY_KEYS.water`.
- **Foam:** soft white lap line at the waterline, a small ring at every post and rock (one instanced draw), dimmed at night.
- **Horizon:** fog colour is the sky horizon key; sea disc and dome follow the camera, so no plane edge shows at any angle. Distant islands are low, rounded, hazed, unbuildable; a few have tiny houses whose windows warm at night. One lighthouse with a slow night beam. A few boats on slow loops.
- **Sea life:** rare and readable (dolphin pod, whale spout, gulls, jumping fish, buoys); never busy.
- **Stilt houses (v3 #35):** over water, level 0 is an open stilt storey: the #30 dark timber frame (full-height rounded posts from the seabed to the soffit, girders, knee braces, coping band), the house body starting at level 1; a soft foam ring where each post meets the water. No plinth, no cobble band in the water.
- **Piers, stilts, causeways:** dark `PALETTE.beam` frames and rails, light weathered planks (proposed `PALETTE.plank` 0xdcc08e), stone embankment for causeways (the river bank's blue-grey stone: bullnose coping, wall to a ledge above the water, a step, a darker wet wall to the seabed, a foam line at the foot; road and sidewalks level with land streets); everything follows the rounded-edges rule; deck top equals the sidewalk top (`CURB_H`) so a pier joins a sidewalk flush.
- **Coast end pieces (v3 #38):** a river that reaches the coast opens into the sea at one level with no wall or step: its banks curve in and round into sand rims, the water runs on as a channel whose sand strip and foam round into the banks, the river tint fades into the shallow turquoise. A road that stops at the shore ends in a turning head (paved roundel with a painted ring) or a stone quay head (the causeway kit, rounded end); houses keep a strip of grass between plinth and sand.
- **Budget:** v3 additions must fit the existing 150 calls and 300k triangles (about 30 calls and 7k triangles of headroom at the street camera today); see the spec, section 7.

## Residents' life (R6 #67 #68 #69 #75)

- Bubbles over residents (render/bubbles.ts): rounded cream bubble with a small tail, one flat rounded icon in two or three theme palette colours, about 30 px on screen, at most 6 at once, fading between 14 and 24 world units. One bubble per greeting, never two overlapping.
- A mood must follow what the sim says the resident is doing (`moodOf` in town/life.ts); no mood for an activity the sim does not have.
- Residents' extra life (chats, strolls, outings) is visual only on top of the schedule: it never changes routes, occupancy or traffic, and ends or is removed when the resident or home changes. Evening strollers are home before 23:00; lanterns use an unlit material plus a soft additive halo that fades in with the night.
- Words (names, activity sentences) come from the theme text (`text.life`), never from code.
- The follow card matches the clock pill (cream, blurred, soft shadow), 40 px touch targets; Esc, the close button or a click on empty ground stops following.

## Shop trades (R6 #70; spec docs/specs/r6-70.md)
- A shop's trade comes from the engine's rules (town/trades.ts) and the theme's list (`theme.trades`); colours, names, icons and goods are theme data. The default six: bakery (golden awning), cafe (coffee brown), grocer (green), florist (pink), bookshop (plum), fishmonger (sea blue); the cream stripe stays on every awning.
- The awning stripes take the trade colour through the `SLOT.AWNINGB + owner` slots; the hanging sign (cream pillow board, timber rim, iron bracket, a soft relief icon in the trade colour) and the stand of goods by the door are instanced street props in the wall frame of the street decor (nothing deeper than 0.09 for a stand, 0.12 for a sign), rounded, with two levels of detail and nothing drawn beyond 14 (stands) and 24 (signs) world units.
- Signs and stands go on the door wall of a ground-floor shop when it is level and road-facing and not an inside corner. The renderer draws every building's door (a cell keeps one door per building, R6 #70 fix; before, one per quad and storey, so some doors were drawn as windows).

## Occasions (R7 #71; spec docs/specs/r7-71.md)
- Squares (open ground inside a complete road loop) are paved in sidewalk-stone flags with rounded outer corners; stalls and crowds appear only on them.
- Everything an occasion adds is temporary, decorative and off the asphalt: people come over sidewalks and marked crossings and stand on paving, grass, sidewalks or piers; schedules, routes, traffic and building are never affected. Stalls and goods are theme data (`theme.events`), rounded, two detail levels.

## Beach finds (R7 #81)
- Small things that lie on the sand are drawn about 1.5 times life size with a slow pale ring under them (`theme().finds.glint`), so they can be spotted and tapped without any HUD. Never more than four at once; nothing expires or is scored.
- Window boxes (R7 #72): under ground-floor home windows on the street, in the wall frame of the street decor; growth is a stage a day (sprouts, leaves, buds, bloom), never wilts, drawn within 20 world units. Gardening hours only change who steps outside first.

## Panels and the island menu (R7 #74 #80 #78 #77)
- A new feature joins the island menu (`ui/menu.ts`) instead of adding a pill to the top row, and its panel is `ui/sheet.ts`: one rounded paper card at a time, 40 px targets, words in `theme().keeps`. Player text is only ever set as text, never as HTML. Anything the game offers unasked is a small dismissible card that never covers the work.

## Ferry and islet village (R7 #82)
- The ferry is double-ended (it never turns round), cream hull with a blue band, red cabin roof and funnel; it waits for boats ahead. Its islet gets a plank jetty and three cottages in the islet cottage style, merged into the open-sea meshes (no new draw calls).
- Festivals (R7 #86): evenings only, now and then; floating lanterns on open water or bunting and lights over a square or shop street, taken down by 22:00. Halos are soft additive sprites that grow with the night; nothing blinks or flashes.

## Hearthmoor (medieval village, R10)

Real history, not the Bay in brown: one-storey wattle-and-daub cottages (limewash or ochre, hand-plastered, dark box frame, low rubble footing), steep thatch low over the walls with a ridge smoke louvre and no chimney, small unglazed openings with plank shutters (never glass), plank doors. Anything of two or more storeys is stone throughout (tower house, keep, castle cluster) with slate; no timber upper floors, no jetties, no terraces or railings: a lower roof against a taller wall is a pitched lean-to. Lanes are packed earth with ruts and trodden verges (no kerbs, paint, crossings; bays are hitching rails with a trough). Props: torches and braziers, wattle hurdles, log benches, stone well, woodpiles, haystacks. Spec: docs/specs/r10-references.md.

## Frostfjord (Viking Age fjord settlement, R10)

Real-history references live in docs/specs/r10-references.md. Rules: no technology of Porchlight Bay (no glass, chimneys, white trims, terraces, decks, kerbs, street lamps, awnings, flower boxes). Walls are vertical staves (dark tarred or silver-grey timber) bowed outward on a stone footing with slanting buttress posts; one or two tiny shuttered openings under the eaves; carved red-ochre door frame; torches. Roofs are huge and steep: green turf, wooden shingles or golden thatch under a snow cap, smoke hole on the ridge, gables with crossed bargeboards ending in dragon heads. Stacked floors are stave halls: a shingled tier skirt roof at every floor line. Lanes are trodden snow or earth with ruts, walks are plank boardwalks with a log edge. Colour only on carvings, door frames, shields and textiles (red ochre, yellow, black, woad blue). Props: torches, braziers, woodpiles, fish racks, shield racks, rune stones.
