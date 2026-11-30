# Art direction: rounder, cartoony, characterful buildings (issue #13)

Owner: Sonnet design agent. Reviewed by Opus. Written 2026-11-30. Nothing here is rolled out to the town yet; the hero house (`src/hero/`, `npm run shots:style 1 hero`) is the proof that the target is reachable procedurally. Numbers use the person P = 0.25 world units (docs/design-guidelines.md, Scale).

User verdict that drives this: "too blocky and amateurish, reminiscent of early AI models; lacks character, roundness, cartoony feel and vibe."

References used (files, never copied): `docs/style-reference/ref-01-cottage-kit.png`, `ref-02-cottage-kit.png`, `game-icon.jpg`; Townscaper study images `ts_keyart.jpg`, `ts_04.jpg` (outside the repo). Current game: `docs/screenshots/vis-s4-E.png`, `vis-s4-dense-far.png`, `vis-s3-R.png`, `style-s3-cottage-close.png`.

---

## 1. Diagnosis: why the current render reads blocky and amateur

What the engine does today (read from `src/render/town.ts`, `src/modules/kit.ts`): every part is a triangle soup with one normal per face (flat shading), a `MeshLambertMaterial`, vertex colours carrying a baked occlusion factor, one hemisphere light plus one sun, no tone mapping, no post. Boxes, prisms and slabs built from planar quads.

| Aspect | Current (evidence) | References | Effect on the eye |
|---|---|---|---|
| Silhouette | Hard polygons: straight eaves, straight ridge, vertical walls, rectangular blocks (vis-s4-E, vis-s3-R). Gables are perfect isosceles triangles with a thin trim line. | ref-02: eaves flare up at the tips, ridges sag, rake boards curve outward, the whole mass is a soft, slightly swollen lump. icon: roof planes are wavy and uneven. | The strongest "AI model" tell. Straight lines everywhere say "generated", not "made". |
| Proportions | Eave overhang 0.055 m on a 1.3 m wall (4 %). Roof is thin and low on 2-floor buildings (ROOF_RISE 1.05 floors on 2 floors, about 0.5 of wall height). Posts and beams are thin (0.03 to 0.05 m). Windows are small (0.28 x 0.21 m) in big blank walls. | Overhang about 15 to 20 % of wall height, roof as tall as the wall or taller, beams as thick as a window frame, big chunky windows, tiny person-scale doors. | Wall looks like a box with a lid. References look like a storybook cottage wearing a hat. |
| Edge treatment | Chamfers of 0.01 m (about 0.04 P) on beams, hard 90 degree corners on walls, plinth, steps and chimneys. Rounded only by octagon prisms, which still read as faceted. | Every edge has a visible round-over of 3 to 6 percent of the part size; corners are fat radii. | Hard corners catch hard highlights and kill the clay look. |
| Shading model | Flat shading: every facet its own brightness. Smooth surfaces (the tower cone, curved street bends) show faceting bands. | Smooth normals on all rounded forms; the light rolls across a roof like clay. | Faceted gradients look low-poly-cheap, not stylised. |
| Lighting | Sun 1.7 plus hemisphere 1.55, PCF shadows, no tone mapping. Walls are lit almost evenly so side-to-side value contrast is low; shadows are neutral grey-brown. | Warm key from one side, cool bounce in shadow, soft shadows; strong value structure (light roof top, dark under-eave). | Flat, washed, no volume. |
| Ambient occlusion | Baked per-vertex factors only under eaves and at stones; large planes (walls, roofs) have none, so crevices (roof meets chimney, wall meets ground, jetty, under porch) are not darkened. | Strong soft AO everywhere two forms meet (the grey clay renders show it clearest). | Parts look pasted on rather than grown together. |
| Colour grading | Wall and roof values are close (cream next to desaturated slate) and the ground is olive-yellow. The slate roof is a flat mid-blue with little value variation. Dense far view shows large uniform blue slabs (vis-s4-dense-far). | Roof tile tone varies a lot (light and dark periwinkle), saturated orange timber, cream plaster glowing, sage green background; icon has a lush green island and golden light. | Too even and desaturated at distance; no focal glow, no richness. |
| Detail scale | Details are small and uniform (window 0.28 m, shingle scallops 0.1 m): a mass of tiny equal-size items, then big empty planes. Details are also thin: shutters 0.02 m, rails 0.01 m. | Fewer, bigger, bolder details (dormer, porch, chimney, lantern) at 3 to 4 times current size, each a readable shape. | "Busy yet empty" reads amateur. |
| Line quality and wobble | Perfect straight timber and perfectly parallel courses. A tiny jitter on tiles only. | Beams are slightly bent, courses wander, posts lean; nothing is a ruler line. | No hand-made feeling. |
| Character | One generic window, one door, one roof per type. No lantern, flower box, awning variation, crooked anything. | icon: lantern on the porch, barrels, fences; ref-02: porches, brackets, dormer with bargeboards. | Nothing to look at or love. |

Conclusion: the biggest wins in order are (1) smooth normals plus round-overs, (2) overhang, roof mass and chunkier proportions, (3) lighting and AO, (4) bigger, bolder, character details, (5) wobble and colour grade. Texture is not needed: ref-01 and ref-02 clay renders look good with form alone.

---

## 2. Target look (concrete)

### 2.1 Proportions (2-floor cottage, wall height H = 1.3 m = 2 floors)
| Item | Target | Note |
|---|---|---|
| Roof height above eaves | 0.8 to 1.0 H for steep cottages (50 to 55 degrees); 0.55 H for low roofs | currently about 0.5 H; shown in the hero at 0.8 H |
| Eave overhang | 0.22 to 0.28 m (about 1 P), rake overhang 0.2 to 0.25 m | currently 0.055 m |
| Roof slab thickness | 0.08 m (0.3 P) at the eave, rolled lip radius 0.04 m | thick, soft edge |
| Eave flare (upturn at the tips) | 0.04 to 0.06 m rise over the last 0.2 m | ref-02 |
| Ridge sag | 0.02 to 0.03 m dip at the middle of a 3 m ridge | currently 0.012 |
| Slope sway (concave profile) | 0.04 m below the straight line mid-slope | hero value |
| Wall bulge | walls swell 0.025 m outward at the middle of the face (about 2 percent), 1.5 degree lean in at the top | applied as one smooth warp to the whole house so details stay attached |
| Jetty (upper floor overhang) | 0.04 m on the street sides when the floor changes | optional per building |
| Posts and beams | beams 0.045 to 0.06 m wide and 0.03 m proud; corner posts 0.08 m square with a tapered, bent line | currently 0.03 to 0.05 |
| Window | 0.34 m wide x 0.30 m tall (1.4 P x 1.2 P), sill at 0.20 m above the floor line; arched head optional | up from 0.28 x 0.21 |
| Door | 0.28 m wide x 0.40 m tall with a round arch (1.1 P x 1.6 P), stone step 0.04 m | up from 0.22 x 0.33 |
| Chimney | 0.26 x 0.22 m footprint, 0.50 m above the ridge, cap 0.32 x 0.28 m | currently thin |
| Plinth | 0.20 m, stone pillows 0.10 to 0.16 m, protruding 0.03 m | tied to P: about 1 P tall |

### 2.2 Edge radii (tied to P)
| Part | Radius |
|---|---|
| Walls, plinth, step, chimney body | 0.04 P x 2 = 0.02 to 0.04 m round-over (never below 0.02 m) |
| Beams, posts, braces | 0.012 m on a 0.045 m beam (about 25 percent of the width) |
| Shingles | corner radius 0.02 m, lifted lower edge 0.012 m |
| Roof lip | semicircle, radius = half the thickness (0.04 m) |
| Ridge and bargeboards | full round (radius 0.015 m) |
| Stones | domes: squashed spheres, 0.03 m protrusion |

Rule: no mesh edge the camera can see at street level has a dihedral angle sharper than about 60 degrees, except tile lower edges (which are shadow lines).

### 2.3 Shading: soft-lit clay, not toon (decision)
Evaluated:
- **Toon ramp** (2 to 3 bands): reads cartoony at a glance and is cheap, but ref-01 and ref-02 and the icon are soft (continuous gradients, AO) and the user wants "roundness"; banding on small rounded stones looks noisy. Needs outlines to look finished (an extra pass).
- **Soft-lit** (smooth normals, standard diffuse with a warm key, cool fill, baked AO, mild tone mapping): matches all three references, cost is the same as today.

**Pick: soft-lit.** Material `MeshStandardMaterial` (roughness 0.85, metalness 0) with vertex colours, smooth normals on every rounded part, flat normals only where a real crease exists (roof tile lower edge, door plank gaps). A Lambert material also works (the hero uses Standard because the soft specular on the glass and wood gives the toy look, and the cost on an integrated GPU is small for one material).

### 2.4 Outline and rim (decision)
- **No inverted-hull outline** for buildings. References 1 and 2 have none, and soft AO plus value contrast is enough. An outline would double draw calls (the hull) or need a post pass.
- **Rim light**: one cheap term in the material (fresnel pow 3, 12 percent, cool sky colour) so silhouettes pop against the sky. Zero extra passes. Not in the hero iteration 1; tried in iteration 3 (see docs/status/art.md).
- Optional later: 1 px darker-tint edge from a depth/normal post pass, for far views only, if silhouettes mush together in dense areas (one extra pass; measure first).

### 2.5 Ambient occlusion
1. **Baked vertex AO, mandatory** (free at runtime): ground contact (darken the lowest 0.12 m of walls by 30 percent), under eaves (the 0.2 m below the eave line on walls by 30 percent), beneath jetties, in every crease between parts (stones, beams, chimney base on the roof), top rows of each shingle course (shadow of the course above), and window reveals. Each vertex colour is multiplied by the AO factor in the builder.
2. **Contact shadow blob** under each building footprint on the ground (a soft rounded quad, 4 percent opacity gradient; one merged mesh per chunk, no extra draw call if merged into the ground mesh colour).
3. **Optional GTAO/SSAO** (three's `GTAOPass`): adds roughly one full-screen pass at half resolution. Cost on an integrated GPU is **not measured**. Do not enable by default; test on a real integrated GPU with the dense town at the 150 call / 60 fps budget and ship only if it fits. Baked AO must carry the look alone.

### 2.6 Lights, grading, mood
| Item | Day | Evening/night |
|---|---|---|
| Key (sun) | warm #FFE2BC, intensity about 2.4, from the front-left at 40 degrees elevation, soft shadows | moon: cool #7C8FC8, intensity 0.6 |
| Fill (hemisphere) | sky #BCD2F0 over ground bounce #F1CFA2 (cool above, warm below), intensity 1.2 | sky #3B4B7A over ground #4A3C4A, 0.9 |
| Tone mapping | Neutral (Khronos PBR neutral), exposure 1.0: keeps saturation and avoids the washed look | exposure 1.15 |
| Palette push | wall plaster slightly warmer (#FBE2AE keep), timber more saturated (#E08A3C), slate more value variation (light #8A9DD0, dark #5A6EA2 per tile), glass lighter #A6D8EC | windows emissive #FFC870 with a halo; lantern glow is the warmest, brightest thing in the frame |
| Grade | golden-hour feel by lighting, not by a filter | ground and sky go teal-violet, windows and lanterns amber: the complementary pair from the icon |
| Ground | saturated grass #7DBE4E to #5FA03C with soil rim, as in the icon (outside the building scope, noted here so the grade is judged on the right background) | |

Shadow tinting: the cool fill is the shadow colour. No light is added per building; lit windows and lanterns are emissive plus an additive halo sprite, and the warm light pool on the ground is a baked decal tinted by the night uniform.

---

## 3. Character-detail list
Each detail is bigger and bolder than today, one or two per building, chosen by hash per building (stable, never flickering). Sizes in metres (P = 0.25).

| Detail | Size | Notes |
|---|---|---|
| Crooked shutters | each 0.075 x 0.30 x 0.02; hinged at the outer edge, rolled 3 to 6 degrees, one leaf open 15 degrees | sage, teal or terracotta paint |
| Flower box | 0.40 x 0.07 x 0.07 under an upper window, 6 to 9 foliage and bloom blobs 0.04 to 0.06 | colour accents: pink, yellow, white |
| Wall lantern by the door | iron bracket arm 0.10 m, glass body 0.06 x 0.10 m, cap, additive halo 0.28 m wide | the hero of the night mood; emissive at night |
| Arched door | 0.28 x 0.40 m with round head (radius half the width), 5 domed planks, 2 iron straps, knob, stone surround arch | doors face sidewalks only (rule) |
| Arched window head | stone or timber arch over a 0.34 m window | per building, 1 in 3 |
| Stepped / shoulder gable | steps 0.07 high x 0.08 deep, rounded cap | already in the roof plan (R-series), re-skinned |
| Chunky chimney | see 2.1; stone pillows in 3 rows per face, a flared base, terracotta cap with a flue pot 0.07 m | one per building as now |
| Gable window | round, 0.14 m, timber ring, glow at night | in about half of the gables |
| Porch / awning | 0.50 m deep timber awning on two thick posts for shops | existing shop awning rebuilt in the same round language |
| Dormer | 0.34 m wide window, gabled roof overhanging 0.06 m, cheeks, rolled lip | existing, restyled |
| Bargeboards | 0.05 x 0.06 m, curled out at the lower end | on every gable |
| Stone step and boots | 0.40 x 0.14 x 0.04 m step; one bush or barrel per building at the door | |

---

## 4. Technical plan

### 4.1 Where the cost and the problems are
- **Budget:** under 150 draw calls and 60 fps on a mid-range laptop. Today the dense town costs 112 calls and about 234k triangles (measured, `docs/design-guidelines.md`).
- **Street-level triangle overshoot (measured in the stage 3 and 4 runs, docs/status/visual2.md):** dense town, street camera: 513k triangles at 97 calls against the 300k budget; far camera: 237.6k at 116 calls. Likely cause from the code: LOD is decided per 7-unit chunk against `LOD_DISTANCE` (town.ts, `c.far = d > LOD_DISTANCE ...`), so a whole chunk stays on the detail copy when only part of it is near the camera, and the detail copy of every visible chunk is drawn. Fix proposed in 4.4: LOD per building run and a per-frame cap on detail triangles, nearest first. Phase B re-measures with the new kit.
- **Smooth normals:** the town mesh is triangle soup with flat normals already stored in the `normal` attribute (town.ts builds it from per-face normals), so smooth normals are a pure kit change: parts emit per-vertex normals instead of face normals. Chunk merging, vertex colours, window glow (`lit`, `bid` attributes) and picking are unchanged.

### 4.2 New kit (replaces `Tris`/`Kit.box` primitives in `src/modules/kit.ts`)
The hero prototype (`src/hero/geo.ts`) is the reference implementation. Every part is a **grid surface** (rows by columns of points) from which normals are smoothed by accumulating adjacent face normals:
1. `surface(grid, colour(i, j), opts)`: smooth normals, per-vertex colour with baked AO. 
2. `sweep(path, section)`: a rounded-rectangle or circle section swept along a polyline with frames; closed ends by two collapsing rings. Used for beams, braces, posts, ridge caps, bargeboards, arches, shutters, rails, flower boxes. 
3. `blob(centre, radii, rotation)`: squashed UV sphere for stones, chimney cobbles, foliage, knobs. 
4. `roofSlab(topFn)`: one cross-section loop (top, rolled lip, bottom) swept along the eave with the rake ends rounded by collapsing the section: a closed thick shell with no seam. 
5. `tiles(topFn, courses)`: each shingle a 3 x 4 vertex pillow with a lifted lower edge, 12 triangles (budget below).
6. One global **warp** applied to a whole building (bulge, lean, low-frequency wobble of 6 mm) before normals are computed, so every attached part follows.

### 4.3 What changes where
| Area | Change |
|---|---|
| `src/modules/kit.ts` | add the primitives above beside the old ones; old ones removed only when the last module moves over |
| `src/modules/roof.ts`, `town/roofs.ts` | roof plan is unchanged (it decides kinds and heights); the surface builder switches from planar faces to `roofSlab` plus `tiles`; heights stay the same so borders still match (tested) |
| `src/modules/walls.ts` | walls become warped rounded shells; beams and windows become `sweep`; plinth stones become `blob` rings |
| `src/render/town.ts` | material becomes `MeshStandardMaterial` (or Lambert) with the same `onBeforeCompile` window glow; per-building LOD chunking |
| `src/render/scene.ts` | renderer tone mapping (Neutral), light colours and intensities per 2.6, tight shadow frustum (see below), ground colours per the icon |
| `src/config.ts` | `STYLE` constants: overhang, thickness, radii, bulge, wobble (single place) |
| Tests | border-height tests unchanged; add a triangle-budget test per part and a "no NaN normals" test |

Shadows: the current shadow frustum covers the whole island (about 2 x extent x 1.2) at 2048 px, so a house gets about 1.5 px per 10 mm: contact detail is mush. Plan: a shadow camera that follows the orbit target, a 40 m x 40 m (world units) window at 2048 (about 2 cm per texel), `normalBias` 0.01 (the hero uses 4096 and a 10 unit window for stills only).

### 4.4 Budget (measured on the hero prototype, see section 8)
Triangles per building, counted after dropping degenerate triangles (`npm run shots:style 1 hero` prints them; `src/hero/hero.test.ts` guards that every level is finite):

| Level | Cottage (2 floors, 3.0 x 1.9 m) | Townhouse (3 floors, stone ground floor, porch) | Shop hall (hip roof, awning, cupola) | Target |
|---|---|---|---|---|
| 0 detail | 17.9k (with dormer) | 21.8k (with porch) | 12.8k | 6k to 10k asked; **missed by 30 to 120 percent** (round 2 sculpted tiles, dormer and porch added about 5k) |
| 1 mid | 2.3k | 2.2k | 2.7k | 1.5k to 2k asked; over by 15 to 35 percent |
| 2 far | 0.44k | 0.46k | 0.53k | 300 to 500: met |

Props (round 2, same counting): round or blossom tree 1.9k / 0.63k / 0.10k; conifer 432 / 114 / 24; person 326 to 362 / 86 / 20; hatchback and van 638 / 230 / 32. The plan for staying inside the town budget with these numbers is in docs/specs/art-rollout.md section 5.

Where the detail triangles go (cottage, level 0, round 2): shingles and roof slab 5.3k, dormer 2.5k, plinth skirt and cobbles 2.6k, windows, shutters, boxes and door 2.6k, walls 1.6k, chimney 1.3k, ridge and bargeboards 0.8k, timber 0.8k, gable windows 0.2k. Cuts still available to reach 10k at level 0 without changing the silhouette: drop the dark tile lip (about 1k), one cobble course (0.7k), no sills under flower boxes, fewer chimney stones (0.5k). I have not done them; the 13k look is what the screenshots show.

Town budget plan (numbers from the table, not guessed): per frame at most 4 buildings at level 0, 20 at level 1, the rest at level 2. For the dense-town scene of about 120 buildings that is 4 x 13k + 20 x 2.2k + 96 x 0.5k = 52k + 44k + 48k = about 144k triangles, against 513k at the street camera and 237.6k at the far camera today (docs/status/visual2.md). The detail ring is chosen by distance to each building (not each 7-unit chunk), nearest first, capped at 4 per frame; picking uses level 2. Not measured on the real town: the kit is not integrated, so this is a plan with measured per-building inputs.

Instancing: the town is one merged mesh per chunk (draw calls stay at about 112). Windows, doors, cobbles, tiles, chimney stones and flower boxes are **stamped** into the chunk buffer at build time from precomputed templates (a template is a small grid with a baked colour per vertex; stamping is a transform plus a colour multiply), so build cost is a memcpy rather than a re-triangulation. GPU `InstancedMesh` is kept for cars and walkers only; per-building instancing would add a draw call per building type and break the single shadow and glow path.

Mid and far levels: level 1 has no tile geometry (courses are painted into a 12 x 12 roof grid), flat timber and glass plates for openings, posts and head beams only, a skirt plinth with painted stones, a plain chimney. Level 2 is a coarse extruded body, a 7 x 7 roof grid, a box chimney and stone colour on the lowest 0.2 m of the wall. The swap is by distance with hysteresis, and the same chunk buffer layout is used (positions, normals, colours), so the town shader and window glow do not change.

Triangle overshoot fix, concretely: (a) LOD by distance to each building run's centre rather than per chunk, (b) cap detail meshes per frame, nearest first, (c) no tile geometry on the back slope beyond 45 degrees off-axis (optional).

### 4.5 Risks
- Warp plus smooth normals on shared borders between neighbouring cells: seams must match exactly; keep border rows identical by deriving them from the same vertex function (the existing roof border-height rule).
- Standard material cost on integrated GPUs: measure; fall back to Lambert with a soft spec term if above 1 ms.
- Rollout is a rewrite of the kit; the prototype proves the look, not the module-selection integration.

---

## 5. Mood board (described, with source files)
1. **ref-02-cottage-kit.png, top right crop (large roof with a dormer):** shingles are fat rounded tiles in two or three periwinkle tones, each with a lifted lower edge; the roof plane sags and its tip flares up; the dormer has curled timber bargeboards and a thick cream window frame; chimney is a stack of round stones with a red cap. Take: tile size (0.13 x 0.11 m equivalent), tone variation, flare, curled bargeboards.
2. **ref-02, middle row (six houses in colour):** every house reads as a lump: soft eaves, steep roofs, orange timber bands, cobbled ground floor. Take: roof-to-wall ratio about 0.8 to 1, cobble ground floor, chunky timber.
3. **ref-02, bottom row (white clay):** shows the AO and soft shading we need; all silhouette is carried by form. Take: AO everywhere, smooth normals, no outlines.
4. **ref-01, top right (close cottage):** fat orange posts with bent lines, brace brackets, a thick cream plaster panel between them, cobble stones as big pillows, a gable porch on two posts. Take: beam thickness, plaster panels.
5. **game-icon.jpg, centre house:** lantern on the porch as the brightest warm accent, golden evening grade, grey-blue tiles in irregular courses, grass island with soil rim, round fluffy trees, fenced garden patches. Take: lantern, night mood, ground.
6. **Townscaper ts_keyart.jpg / ts_04.jpg (study only):** silhouette variety from block-scale shapes, saturated, clustered colour, thin dark outline helping reading at small scale, tall chimneys. Take: clustered colour, readable chimney, silhouette first; but not its flat voxel look.
7. **Current game, vis-s4-E.png (annotated in words):** the right wing's deck is a big flat plane; the green house's roof is a faceted blue lump; posts are thin sticks; window glass is a flat teal rectangle. The gap to crop 1 and 4 above is the work of this spec.

---

## 6. Model variety (user, 2026-11-30: the town is "same-y")

Evidence: `vis-s4-dense-far.png` shows a ring of near-identical long slabs: same wall height, same hip roof, same colour band, windows as repeat stamps. Townscaper (`ts_04.jpg`) differs at the silhouette scale: tall narrow towers with spires, wide low halls, stepped terraces, arcades, stilted houses, water towers, houses with a different roof form every few cells. Recolouring does not fix this; the **body, roof form and proportion** must differ, readable at the default camera (about 30 px per house).

### 6.1 Archetype set (the kit's building bodies)
Each archetype is chosen per building (a connected block of vertices) from its shape (cell count, heights, straightness) plus a hash, never at random per frame. Shape rules decide what is legal; the hash picks among the legal ones. Variety is spent on the silhouette first, details second.

| # | Archetype | Body and silhouette | Roof | Proportion | Characteristic details |
|---|---|---|---|---|---|
| A | **Cottage** | low, wide, 1 to 2 floors, bulging plaster | steep gable, 0.9 H, big overhang, curled bargeboards | wide and squat (W:H about 2.3:1) | porch awning on two posts, dormer, round gable window, lantern |
| B | **Tall narrow townhouse** | 2 to 3 floors on a small footprint, slight lean, jettied upper floor | steep gable facing the street, stepped shoulders | tall (H:W about 1.6:1) | arched ground window, timber face, flower boxes, crow-step gable |
| C | **Tower** | 3 floors, tapered, round-over corners, stone ground floor | tall cone or onion cap with finial | very tall, slim | slit and round windows, balcony ring, banner pole |
| D | **Long hall / shop row** | 1 to 2 floors, long, ground-floor arcade or awning | low hipped or half-hipped, 0.55 H, deep eaves | long, low | wide shopfront, hanging sign, barrels and crates |
| E | **Barn / workshop** | 1.5 floors, big double door, hay loft opening | gambrel (two-slope) roof, very big overhang | boxy but rounded | pulley beam over the loft door, lean-to shed |
| F | **Stepped house** | 2 floors on one half, 1 on the other, a terrace between | two roofs at different heights, one with a chimney stack on the shoulder | asymmetric | outside stair, rail, pot plants (existing terrace rule) |
| G | **Mill / civic house** | pale stone, 2 to 3 floors, arched ground floor | big roof with a clock or bell turret | wide and tall | clock face, round window, flag |
| H | **Stilt / water house** | on posts at the river bank | lean-to or single slope | light | ladder, boat hook, lantern |

Rules that keep it playable and cheap: (1) shape decides the legal set (a lone 1-vertex building may be A, B or C; a straight row of 3+ same-height vertices is a row of B or D; a tall block takes C or G; heights that step take F); (2) every archetype reuses the same primitives (sweep, blob, roofSlab, tiles) so the kit stays small; (3) per-district weights (4 districts, `town/district.ts`) so a street has a theme, but at least 3 archetypes appear in any view of 10 buildings (tested on the dense town); (4) each archetype carries at most 2 signature details, hash-chosen.

### 6.2 Silhouette variety levers, by priority
1. Height ratio (wall height 0.8 to 2.6 floors by archetype), 2. roof form (steep gable, low hip, cone, gambrel, half-hip, lean-to), 3. footprint proportion, 4. roof height to wall ratio (0.55 to 1.1 H), 5. chimney and turret as skyline accents, 6. overhang and jetty. Colour is the last lever.

### 6.3 Hero set (Phase B)
Three distinct heroes on the same 3.2 x 2.0 m footprint (cottage A, townhouse B on a narrower tall body in the same footprint area, hall D) show the range; see docs/status/art.md.

---

## 7. Roof colour families (issue #14)

Roofs stop being 94 percent slate blue. Families (one per building block, chosen per district with a 70 percent district bias like walls, and a different family from each neighbour within two vertices as today):

| Family | Tile tones (light, mid, dark) | Pairs best with walls | Share target |
|---|---|---|---|
| Slate blue | #8A9DD0 / #6C82BA / #5A6EA2 | cream, butter, sage, blush | 25 % |
| Terracotta | #D77A5A / #B5573F / #8E3F2E | cream, chalk, sage, sky wash | 20 % |
| Brick red | #C75B56 / #A33F3D / #7C2E30 | cream, pale stone, butter | 10 % |
| Moss green | #8EB06A / #6D8A58 / #52703F | cream, peach, clay | 10 % |
| Teal | #6FA7A5 / #5E8199 / #4A6E86 | blush, butter, peach | 12 % |
| Warm brown (wood shake) | #A88460 / #856442 / #614830 | chalk, sage, sky wash | 13 % |
| Grey slate | #A6AAB4 / #838894 / #626874 | butter, peach, seafoam | 10 % |

Rules: per-tile variation is +/-8 percent value and +/-3 percent hue inside the family (tone ramp light-mid-dark), brightest at the tile centre and darkest in the crease under the course above (baked AO). Ridge caps are the dark tone plus 12 percent. A family never matches the wall family hue (no red roof on a clay wall, no green on sage); contrast is enforced as a value difference of at least 0.2 between wall and roof. Night and far views: roof luminance stays the family's mid value so districts read as colour patches from the default camera. The clustering rule from the Townscaper study (colour by district) stays: one dominant roof family per district, a second at 20 percent, rare accents at 10 percent. The existing `ROOF_COLOURS` / `town/palette.ts` tables are extended in rollout; tests keep determinism and the neighbour rule.

---

## 8. Hero prototype result (Phase B)

Code: `src/hero/` (geometry kit `geo.ts`, parts `parts.ts`, houses `houses.ts`, scene `index.ts`; nothing in the game imports it). Shots: `npm run shots:style 1 hero` writes `docs/screenshots/art-hero-*.png` (old style `art-hero-old-three-quarter.png`; new `art-hero-new-{front,three-quarter,close,roof,night}.png` for the cottage; the three-house set `art-hero-new-set-{three-quarter,far,night,mid,lod}.png`). The prototype goes through the game's own renderer, sky, day cycle and sun; it adds tone mapping, a tighter 4096 shadow map, a grass diorama and a lantern point light for the stills only.

What changed from iteration to iteration is in `docs/status/art.md`.

### Honest assessment against the references
Where it now matches or beats the old game by a wide margin: swollen, hand-bent walls; thick rolled roof with 0.27 m overhang, flared eaves and sag; bent timber; chunky chimney; arched plank door with a stone surround and stoop; shutters with cut-out diamonds, flower boxes, wall lantern; three clearly different silhouettes (low long cottage, tall narrow steep-gable townhouse with stone ground floor, hip-roofed shop with cupola and awning) on one footprint size; mid and far levels that keep the silhouette and colour of each house at the default camera.

Where it still falls short of ref-02 and the icon (the next iteration would work on these, in this order):
1. **Shingles:** flat plates with a dark lip, not sculpted fat tiles with a visible thickness and per-tile curl. At close range it reads as scales, not slate.
2. **Walls:** plain plaster with weak baked AO; the references show panels, uneven plaster and strong contact shadows; windows sit on the wall instead of being recessed, so there are no reveals.
3. **Roof features:** no dormer, no porch on posts with carved brackets for houses A and B, no valleys; bargeboards are straight, not curled with brackets as in ref-02.
4. **Light and ground:** the sun is flatter than the references (no GTAO, no cool bounce on walls), the grass is a flat saturated green, trees and bushes are plain blobs, the teal sky and water band is not the sage backdrop of the references.
5. **Night:** the lantern and windows work and the halo is soft, but the roof goes saturated blue and the point light is a prototype shortcut (production needs a baked light pool and a halo sprite per lantern).
6. **Budget:** level 0 is 11 to 16k triangles, over the 6k to 10k target.

Verdict: it would not yet pass next to ref-02 at the same camera distance (1 and 3 are the visible gaps), but it is clearly in the same family and well past the "blocky, early-AI" read; the icon's lantern and evening mood is closest.

---

## 9. Round 2 results (hero scene, trees, people, cars; user approved the direction)

Shots: `docs/screenshots/art2-{set-three-quarter,set-close,set-close-porch,set-roof,set-night,people-cars,people-close,trees,trees-close,props-lineup,lod}.png`, produced by `npm run shots:style 1 art2` (code in `src/hero/`). What closed from section 8: fat sculpted tiles with a rolled nose and baked AO between courses (4 columns by 5 bands, 24 triangles each), deep window frames (0.075 m) with a shadowed lintel on the glass, AO spots on the roof around chimney, dormer and porch, a dormer on the cottage and a gabled porch on posts on the townhouse, curved chunky bargeboards with an apex pendant, a golden-hour grade (warm key 2.8, lavender fill, peach horizon over blue water) and a lusher ground with a street, lamps, fences, a vegetable bed, flowers and barrels.

Real geometry faults found by looking at the close shots and fixed: (1) window glass sat behind the wall in places because the walls were sampled every 1.5 m while the hand-made wobble has a 1.4 m period (wedge-shaped holes in the glass); fixed with five interior wall rings and a lifted glass plane; (2) the pillow on the gable end faces poked through the windows; end faces are now flat (puff 0.004 m); (3) the townhouse stone band ended in a visible diagonal where the cobbles stopped; the cobbles now cover the whole band. `src/hero/hero.test.ts` guards finite geometry and the per-level triangle budgets.

Scale note: the new style needs the scale bible revisited. Doors are 0.5 m (2 P) and floors 0.65 m, so the bible person (1 P, 0.25 m) is only 50 percent of the door. In the hero scene people are scaled 1.3 (0.33 m, 65 percent of the door) and cars 1.15 (hatchback 0.575 m) so they read at the default camera; the proposal is person 1.3 P, door 1.9 P, hatchback 2.3 P.

Still short of ref-02 and the icon: tiles have no individual thickness on their sides, only the rolled nose; walls have no recessed reveals (the frame depth and the lintel shadow fake it); the vans and hatchbacks show visible creases on the body; trees are clean but simpler than the icon's leaf clusters; the sky is a dome gradient, not a painted backdrop. Tree and car levels: round-tree mid level is now 630 triangles because the coarser version showed faceted silhouettes at the back rows.
