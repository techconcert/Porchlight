# Porchlight visual guide

Written by Opus 5.6 on 2026-12-22 from fresh shots of all nine worlds, compared with `docs/style-reference/`. This is the only art document. It replaces the design guidelines, art direction, art rollout, house variation and kit v2 specs. Where code and this guide differ, the guide is the target.

Owner: Opus (writes and judges). Sonnet builds to it and proposes changes to it.

## 1. The bar

A stranger who sees any screenshot, at any zoom, in any world, should think: hand-made miniature, warm, expensive, I want to touch it. Three references set the bar:
- `ref-01` and `ref-02` for buildings: fat tiles, bent timber, pillow stones, soft shadow in every crevice.
- `game-icon.jpg` for the whole scene: soft light, leafy trees, tiny round people, glowing windows, a garden at every door.
- Townscaper for finish: at every distance the town is clean, whole and rich, with no holes, seams or bare slabs. We match its finish, never its art.

## 2. What was wrong (2026-12-22 review)

| # | Finding | Seen in |
|---|---|---|
| 1 | **The detail is only within 10 units of the camera.** The normal play view is 25 to 60 units away, so players see the light copy: bare, faceted slabs with no tiles, thatch, stones or planks. Earlier rounds polished close-ups that players rarely see. | every world |
| 2 | **Flat facets.** Roofs and walls show one brightness per polygon, so curved forms look like folded paper. | thatch, turf, domes, towers |
| 3 | **No occlusion between things.** Houses, trees and walls sit on the ground like stickers. Streets between tall walls are as bright as open meadow. | every world |
| 4 | **Neon colour.** Large areas (grass, orange earth, mudbrick, timber) are near full saturation, so nothing stands out. Night turns muddy brown. | Bay, Oasis, Red Dust, Wildwood |
| 5 | **One silhouette.** Buildings share one storey height, one roof form and one colour for a whole district. | Oasis, Red Dust, Lantern |
| 6 | **Empty in between.** Ground is one flat colour. Paths are flat bands. Few gardens, bushes, barrels or fences show from the play view. | every world |
| 7 | **Broken pieces.** Slits in thatch, floating planks, lids that miss the wall below, stepped gables with jagged ends. | Hearthmoor, Lantern, Red Dust |

### The bar inside our own game: Kelp Hollow (user, 2026-12-21)

The user named Kelp's current look as close to the level they want. Every world's models must reach it or better. Why it works, and what the others must copy:
- **One shell per building**, swept along its real outline, with rounded corners, a flared foot and a thick rolled rim. No loose panels, so nothing can gap.
- **The same model near and far.** The play view shows the close-up model with fewer segments, never a stand-in.
- **A story in every building** that reads from the play view: people, furniture, plants, lamps.
- **Few, bold parts** (rim, bands, portholes, hatch) in clear contrast to the shell.
- **A small, related palette** with one warm accent.

## 3. Ten rules

1. **Judge the play view first.** The order of importance is play view, street view, far view, close-up. A change that only helps a close-up comes last.
2. **Every surface has a material.** No large area is one flat colour at any distance (section 5).
3. **One surface, all distances.** Near, mid and far draw the same outline, ridge, eave, tile courses and colours. Moving the camera must never reveal a different building.
4. **Soft forms.** Normals are smooth on anything curved. A crease is allowed only where two real parts meet. Radii: 0.02 on small parts, 0.05 on beams and rims, 0.12 on wall corners, 0.6 on street corners.
5. **Chunky parts.** Fewer, bigger, bolder. A detail that is under 3 pixels in the play view becomes shader detail or goes away.
6. **Everything touches.** Occlusion darkens every contact: wall to ground, eave to wall, tile to tile, tree to grass, person to pavement.
7. **Calm colour, small accents.** Large areas stay muted. Doors, flowers, awnings, lanterns and clothes carry the strong colour (section 4).
8. **Whole or hidden.** No see-through hole, slit, floating part, poke-through or z-fighting. Parts overlap by at least 0.01.
9. **Nothing perfectly straight.** Ridges sag, posts lean, courses wander, by 1 to 3 percent. Never enough to look broken.
10. **Each world is its own place.** Cover the interface: a stranger must name the world from its silhouettes, materials and light alone.

## 4. Light and colour

**Light.** A soft warm key about 40 degrees high from the front left, a cool sky fill and a warm ground bounce. Lit to shadow ratio is about 2:1 by day: shadows are blue-grey, soft-edged and never black. The light side of every roof is clearly brighter than the shaded side.

**Occlusion** has three layers, all without an extra render pass:
1. *Baked*: in vertex colour, for creases inside a part.
2. *Town height map*: one top-down map of ground and roof heights. Every material samples it to find how much sky a point sees. Streets, courtyards, wall feet and the ground around trees darken by up to 45 percent, softly, over about one storey.
3. *Material*: the joints and lower edges drawn by the surface shader.

**Saturation budget** (HSV, measured on the final picture at noon):

| Area | Saturation | Value |
|---|---|---|
| Ground (more than 25% of the picture) | up to 50% | 55 to 80% |
| Roofs and walls | up to 50%, walls mostly under 35% | roofs 40 to 70%, walls 70 to 92% |
| Accents (under 5% of the picture) | up to 85% | any |

Neighbouring large areas differ by at least 12 points of value. No pure black or white. Each world has one dominant hue, one supporting hue and one accent.

**Hours.** Dawn is peach and misty. Noon is clear and soft. Golden hour is honey with long shadows. Night is readable blue, never brown: unlit walls keep at least 18% value, and windows, lamps and pools of light are the only warm things.

**Air.** Distance fades gently towards the sky colour, so the far side of the island is lighter and calmer than the near side.

## 5. Materials: the surface shader

The big change of Release 14. Tile, stone and plank detail moves from thousands of triangles near the camera into the fragment shader, so it is there at every distance and cannot open gaps.

**Contract.** Building and ground vertices carry `srf`: `u` (metres along the course), `v` (metres up the surface, from the eave or the foot) and a material code. `u` and `v` are continuous over a whole roof plane or wall, across cells. The shader returns three things: a tone, a bend of the normal and a crevice darkening.

**Rules for every material**
- Built from hashes in code. No image files.
- Feature sizes are real (table below) and match any relief geometry shown near the camera, tile for tile.
- As a feature shrinks towards 2 pixels it fades to its own average tone. No shimmer, no moiré, no change in overall colour.
- Course shadows survive longest: from the play view you still read rows on a roof.
- Tone varies per tile or stone by 6 to 10 percent, plus a slow drift of 5 percent over 2 to 4 metres.
- No more than 25 percent extra frame time in the play view.

| Material | Feature size | What makes it read |
|---|---|---|
| Scallop shingle | 0.15 wide, 0.12 course | round lower edges, dark line under each course, staggered |
| Slate | 0.17 x 0.13 | square, slightly uneven lower edges, cool tone changes |
| Shake | 0.08 to 0.2 x 0.16 | uneven widths, long grain, ragged edge |
| Thatch | strands 0.01, layers 0.22 | combed downward strands, soft layer steps, pale cut edge at the eave |
| Turf | tufts 0.05 | grass clumps, small flowers, earth showing at the eave |
| Pan tile (Lantern) | columns 0.11, courses 0.14 | rounded half-pipe columns with shadowed gutters, round end caps |
| Plaster, daub | patches 0.3 to 0.8 | soft trowel clouds, darker foot, faint stain under sills |
| Mudbrick | courses 0.12 | hand-smoothed waves, straw flecks, eroded rounded top |
| Rubble, ashlar | 0.1 to 0.26, 0.3 x 0.14 | pillow stones, deep soft joints, one stone family per building |
| Planks | 0.09 wide | grain, dark gaps, uneven ends, a nail now and then |
| Metal panel | 0.45 x 0.3 | seams, rounded corners, soft highlight, dust at the foot |
| Paving, cobble | 0.12 to 0.25 | rounded setts, sunken joints, worn lighter middle of the lane |
| Earth, sand, regolith, snow | patches 0.5 to 3 | wheel ruts, footprints, ripples, pebbles, feathered edges |
| Grass | clumps 0.1, patches 1 to 4 | tufts, clover patches, mown and wild areas, daisies |

## 6. Buildings

- **Mass before detail.** Judge first in plain grey: a roof as tall as its wall or taller on cottages, deep eaves (0.12 to 0.2), chimneys and dormers that break the skyline.
- **Roof** is one continuous surface per building, with a rounded eave roll, a cap on every ridge and hip, a soft sag, and a visible thick edge. Tile rows run parallel to the eave. Nothing pokes through.
- **Walls** are one shell per building with rounded corners. Storeys may step out. Every wall has a foot (plinth, footing or berm) and a top hidden by the roof.
- **Openings** are recessed at least 0.03, framed, and at least 0.3 wide. Windows glow at night. Doors face the walk, garages face the street. No window faces a touching wall.
- **Variety.** In any view of ten buildings: three silhouettes, three heights, three roof tones and four wall tones from the world's families. Never one colour for a whole district.
- **Life at the wall.** Two out of three buildings show one signature detail that reads in the play view: a porch, awning, flower box, woodpile, sign, bench, climbing plant, lantern.
- Rounded towers use at least 16 sides close, 12 mid and 10 far.

## 7. Ground, streets and water

- Ground is a material with patches, never one flat colour. No visible polygons in shading.
- Streets have a crown, a worn middle, soft edges and a real kerb or verge. Junctions, bends and dead ends flow in one curve. Markings are slightly worn. Every world has its own street.
- Where a building meets ground there is always a transition: paving, soil, flowers, drifted sand or snow.
- Gardens and yards fill leftover ground. An empty patch wider than 3 metres near houses gets something: bush, fence, crate, path, tree.
- Water has a shallow edge, a soft foam line, and calm movement. Banks are rounded and look built or natural, not extruded.

## 8. Trees and plants

- A tree is a leafy mass, not balls on a stick: one lumpy crown with leaf clumps on its outline, bright warm top, dark cool underside, and a trunk that flares into the ground and forks into the crown.
- Leaves come from the shader and a ragged outline, so a crown looks leafy at every distance.
- Three shapes, three sizes and a range of tones per species. Neighbours are never identical.
- Trees stand in groups with bushes and flowers at their feet.

## 9. People

- About 2.6 heads tall, head round, clear hair shape, dot eyes with a highlight, blush, simple smile. Rounded limbs, mitten hands, proper shoes.
- **Read from the play view**: two or three flat blocks of clothing colour, light against dark, plus one shape that names the world and the job (straw hat, helmet, hood, basket, hoe). Faces are for close-ups.
- Movement: feet do not slide, arms swing, the body bobs slightly. Standing people shift, look around, and face each other to talk. Work movements match the tool in hand. Everyone turns smoothly and never walks through a wall or another person.
- Every age and many skin tones, with even treatment.

## 10. Animals and vehicles

- Animals: one strong shape each (long ears, big tail, hump, antlers), rounded body, expressive head, short legs that meet the ground. Smooth fur or feather shading with a lighter belly. Each kind has its own walk, idle and rest pose, and lives in small groups.
- Vehicles: toy-like and chunky, big wheels that turn, a driver where it makes sense, rounded bodies, one accent colour. They lean slightly in bends, and slow down before stops.

## 10a. Story props

- Same bar as buildings, people and animals: smooth forms, smooth-skinned actors, no facets at 4 units; camp fires use `theme/fire.ts`, shining parts set `Builder.glow`, puffs are small soft wisps.
- Heights (a person is 0.38): bear 0.6 on four legs, fox 0.2 at the shoulder, gull 0.13, rabbit 0.13, owl 0.15, hen 0.12, hedgehog 0.09, songbird 0.05 to 0.06.

## 11. World sheets

Each sheet gives the promise, colours (dominant, support, accent), what must read in the play view, and the main faults to fix. Building facts and never-lists stay in `docs/specs/world-references.md` and `docs/specs/r10-references.md`.

| World | Promise and colours | Must read from the play view | Fix first |
|---|---|---|---|
| **Porchlight Bay** | A harbour town at the end of a good day. Grass `#86A95B`, slate `#6F82AE`, plaster `#F1DDB8`, timber `#B9793F`, accent terracotta and lit windows. | tiled roofs with dormers and smoking chimneys, half-timber, stone feet, gardens behind fences, boats | terraces cover too much of the town: at most a third of roofs, and dress them; too many bare tan slabs; neon grass and orange |
| **Hearthmoor** | Smoke over thatch on a soft green morning. Thatch `#C9A562`, daub `#E6D6B8`, stone `#8E8B86`, meadow `#8AA05A`, accent madder red cloth. | shaggy thatch with thick cut eaves, oak frames, one stone keep over low cottages, strip fields, wattle fences, sheep | thatch is a smooth yellow lid with slits; walls too bare; towers lack stone and battlements; no yards |
| **Frostfjord** | Warm halls in blue snow. Snow `#E6ECF0`, turf `#6F8456`, tarred timber `#5A4636`, accent shield red and hearth amber. | long bowed halls with turf and drifted snow, crossed dragon boards, longships, racks, spruce with snow | camouflage snow patches; faceted turf; blank walls; pale empty ground |
| **Lantern Valley** | Lanterns over a canal at dusk. Tile `#59636B`, plaster `#EEE6D6`, cypress `#7A4E33`, moss `#7F9560`, accent lacquer red and lantern gold. | sweeping pan-tile roofs with lifted corners and ridge ends, tiered pagoda, lattice glow, stone bridges, pines, blossom | flat blue lids with jagged stepped ends; grey lanes; pagoda lost; add bamboo, garden walls and gates |
| **Palm Oasis** | Shade and water in a hot, pale land. Sand `#E3CFA3`, mudbrick `#C08C62` to `#D9B48A`, lime `#EFE7D8`, accent indigo and turquoise doors, palm green. | tapered walls with eroded rounded tops, tower houses, roof terraces with awnings and rugs, dense palm garden along the channel, camels | saturated orange boxes with empty cream lids; almost no palms; tiny windows; no shade |
| **Red Dust Outpost** | Small lit homes under a huge sky. Regolith `#B07A58`, hull `#D8DBDC`, graphite `#4B5157`, accent safety orange and warm light. | rounded modules with ribs, seams and panoramic windows, airlocks, glowing greenhouses, solar rows, masts, rovers, astronauts | faceted drums with paper lids; saturated ground; no equipment; more shapes: capsule, dome, stack, corridor |
| **Kelp Hollow** | A lamp-lit reef. Water `#2F6E86`, sand `#D9C9A0`, hull `#E3DCC8` and `#5E8C8A`, accent coral and lamp gold. | clear domes with rooms and people inside, walk-through tubes, tall swaying kelp, coral gardens, fish shoals | bare sand floor; little reef life; rigid ribs; furniture still simple |
| **Cloudrest** | A string of islands in the morning sun. Cloud `#F3EEE8`, sky `#9DBFD9`, meadow `#93B07A`, larch `#A8774E`, canvas `#E9DCC0`, accent signal red. | **many islands** at different heights with rock undersides and hanging roots, rope-and-plank sky bridges, waterfalls into cloud, balloon and windmill | only one island; looks like the Bay |
| **Wildwood** | An old forest that belongs to its animals. Moss `#6F8F4E`, bark `#6B5140`, fern `#8CA860`, accent berry red and mushroom cream. | layered woodland with huge old trees, light shafts, ferns and logs, each den recognisably different, animals in view | open lawn instead of forest; lime crowns; smooth mounds; muddy night |

### Cloudrest: islands and bridges
The world starts as one main island and four to eight smaller ones, 0.5 to 2 storeys apart in height, with clear gaps of cloud. The player can **make land** (grow an island or start a new one), **break land** (split an island: each part floats on its own), and **stretch a sky bridge** between two islands. Bridges sag, sway a little, have rope rails, lanterns and planted posts, and people cross them. Removing the land under a bridge end removes the bridge. Every island has a finished underside from any angle. Docks and houses over the edge hang from brackets and small striped balloons; nothing stands on legs through the cloud.

## 12. Performance

The budget is part of the look: a stutter breaks the charm.
- About 30 fps on a mid-range laptop at 1080p. At most 160 draw calls and 1.0M triangles in every measured view.
- Prefer shader detail to triangles, and a better shape to more parts.
- Worlds open in under 5 seconds on that laptop. The software-rendered test browser must reach a playable town within 60 seconds.

## 13. How we judge

**Fixed views** for each world, same town, same seed: play (34 units), street (12), close (4), far (whole island), plus golden hour and night at 12 and 34, and a phone portrait play view.

**Score** each from 1 to 5 against the references:

| Criterion | 5 means |
|---|---|
| Form | soft, chunky, varied silhouettes; good even in plain grey |
| Material | you can name every material in the play view |
| Light | grounded, soft, clear light side and shade side |
| Colour | calm large areas, clear accents, fits the world sheet |
| Life | people, animals and small stories visible without zooming |
| Finish | no hole, seam, slit, poke, shimmer or pop |

**Pass:** no criterion under 4 in the play and street views, none under 3 elsewhere, and Finish 5 in all. Any see-through hole or floating part is an automatic fail. The builder scores first, then Opus scores alone from the raw shots. Opus's score counts. Shots are taken after detail has finished loading, and also once right after opening, because players see that too.

**Also required:** mesh check with no visible hole, all street and roof intersection cases reviewed, budgets met, unit tests green, and building tested in landscape and portrait.
