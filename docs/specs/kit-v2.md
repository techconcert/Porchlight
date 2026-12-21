# Kit v2: a clean-by-construction building kit (spec, r14-spec, 2026-12-21)

Owner: Sonnet design. Goal (user, 2026-12-16): very high quality at every distance; no gaps, holes or misplaced shapes; transparency only where intended; no bugs at any intersection; Townscaper is the visual-quality benchmark. Two patch rounds (r14l3, r14l4) failed because the kit is a pile of loose pieces that only roughly meet. This spec replaces the assembly model, not the look: palette, scale bible and style target (docs/design-guidelines.md, docs/specs/art-direction.md, docs/style-reference/) stay.

## 1. Diagnosis (how today's assembly makes the defects)

Today a building is a set of cached per-cell templates (`buildingTemplate`, build.ts:36), keyed by the four corner states, authored on a canonical unit quad and warped onto the real relaxed quad by `place` (render/town/place.ts:47). Each cell is split into four roof corners (`roofCorner`, roof.ts:296) and four wall arms (`wallArm`, walls.ts:58). Every piece is generated alone and meets its neighbour only by convention.

| Symptom (evidence) | Cause in code |
|---|---|
| Dark slivers inside roofs, ROOF0 see-through at near and mid (meshcheck, r14-bay-closeups #5) | Tiles are laid per corner quadrant in local (s,t) courses (`tile`, roof.ts:227). Course boundaries, width jitter and tilt of two neighbouring corners never line up on the shared s or t border. The r14l4 `underlay` (roof.ts:286) is a dark double-sided sheet hiding the gap; it adds its own open edges and did not lower the checker count. |
| Ragged ends, scalloped teeth at terrace and verge (r14-bay-closeups #1, #2, open tooth case) | Tiles are clipped by clamping the first/last tile of a course, not by clipping geometry to the outline. After the cell warp, a roof border is a polyline of per-corner segments; terrace deck, rim bead (`rim`, roofparts.ts:59) and tile ends are three independent shapes. The bead is an add-on drawn only if the code knows the edge is free, so edges owned by a different cell piece lose it. |
| Flat grey slabs at gable ends, flat dormer slabs | `dormer` (roof.ts:580) is a box with cheek triangles stitched on by guessing the roof height at two points (`eb`, `er`). It does not intersect the roof; its own roof is a separate slab with a baked tone. Slab pitch 0.14 to 0.20 is nearly flat from above. |
| Hairlines at wall corners and wall to roof (meshcheck bay-hole-seethrough-1576, -3936) | Walls are one arm per quad side (`wallArm`) with posts and half posts per junction (`post`, walls.ts:854) and a skirt (`skirt`, :780). Each arm ends at the cell centre/edge by a convention (`ext`, `flush`, `turn`). Roof eave overhang (`OV` 0.055) is computed per corner and the wall top is a separate ring, so wall top, head beam and eave underside only touch within float error. |
| Dark wedge at bent plinth (STONEB0 flipped normal) | Plinth stones are generated per arm in the canonical frame and bent by the warp; flipped winding follows once the warp mirrors an arm. |
| Poke-through (meshcheck poke classes, e.g. ROOF0>>ROOF0, ROOF0>>TIMBER, CHIMNEY>>ROOF0) | Chimneys, dormers, rims and fascia are placed independently of the tile layer and clipped by a circle (`CellMarks`, 0.28 to 0.5 m "keep clear" spots), not subtracted from the surface. |
| Far tier differs from near | `lod`/`mid` flags (`Kit.mid`, `o.lod`) run separate code paths: roofs get "one flat quad per shingle cell" with baked tone (roof.ts lod branch), posts and stones are different. Silhouette, ridge height and edge positions drift between tiers and pop on tier change. |
| Per-world forks | Look differences are `extras()` branches inside the same functions (roof.ts, build.ts mudBlind/wildBlind, hab.ts, `skirted`), each with its own special cases for tiles, rim, terrace, so every world re-introduces edge cases. |
| Cannot be fixed locally | Cached per-key templates (about 2250 keys in Bay) mean any per-building feature (a roof spanning 3 cells, one ridge, dormer on a long eave) must be reconstructed from the local four-corner state, and neighbours across a cell edge can never agree on anything finer than the shared corner heights. |

Root cause in one line: geometry is authored per cell and corner, but quality problems live on shared edges and across cells.

## 2. Principles

1. **One surface per roof, one shell per wall, computed once.** A building's roof is a single height-field mesh (per connected roof plane group) built from the footprint outline; the tile layer is derived from that mesh, never authored per corner. Walls are one extruded outline.
2. **Shared edges are computed once.** Any edge between two parts (roof/roof, roof/wall, wall/wall, wall/ground, roof/terrace) is a single polyline generated once; both sides take their vertices from it. No tolerance matching, no underlay patch sheets.
3. **Clip, don't clamp.** Tiles, stones and planks are clipped to their outline polygon (Sutherland-Hodgman against the footprint edge offset), so a free edge is an exact cut that a rim, bead or fascia then covers by construction (the bead sits on the cut line, wider than the worst jitter).
4. **Subtract, don't avoid.** Dormers, chimneys, skylights and cupolas cut a hole in the roof surface (outline removed from the tile layer) and add their own shell that continues to the roof plane with cheek walls and a flashing ring that overlaps the hole by 3 cm.
5. **Watertight shells.** Every structural solid (wall shell, roof slab, plinth, chimney) is closed with consistent winding. Detail relief (beams, shutters, rails) is allowed to be open but must be embedded at least 1 cm into a closed shell.
6. **Consistent radii.** Only these fillet radii exist: 0.04 m (small: tile, stone, trim), 0.08 m (medium: wall corner, eave, plinth top), 0.16 m (large: tower, terrace corner). No other value in any part.
7. **Tiers are views of one source.** Near, mid and far are produced from the same roof surface and wall shell by decimating the same data (tile cell size, stone merge, detail dropped), with identical outline, ridge, eave and wall positions, so tier change never moves an edge.
8. **Bake once, consistently.** Colour and AO are baked from the same surface-derived function (cavity from the height field, contact from shell proximity), identical across tiers, so no tone seam appears at tier change or across cell borders.
9. **Worlds are parameters.** A look is a data record (section 4.9) consumed by the same pipeline. No `extras()` branches inside geometry code; a look may swap a profile curve, tile generator, rim profile or palette, never the topology rules.

## 3. Architecture

### 3.1 Building compiler (the change that makes principle 1 possible)

Replace per-cell template assembly with a per-building compiler in a worker:

- Input: the building's cells (quads with real world corner positions, after relaxation), floors per vertex, terrace/tower/gable/valley flags (today's `States`, `terr`, `gable`, `valley` bits), door/garage/blind arms, look, seed.
- Output: one mesh set per building and tier: `{roof, wall, plinth, detail, glass, stilts}` as typed arrays in world space (per-vertex position, normal, colour+AO, slot). `place` no longer warps templates; it only offsets by chunk origin.
- Granularity: per connected building (cells sharing a roof or wall), cached by a content hash of its input. An edit rebuilds the edited building and any building sharing a vertex with the changed cells, not the whole chunk.
- Terrain: the compiler samples the ground height at footprint vertices (today `place` lifts and cuts per cell via `liftGrad`, place.ts:221). The plinth skirt is generated down to `min(ground) - 0.12` once.
- Budget: compile at most 6 ms per frame in the idle queue (today 3 ms for near meshes), near first. Worker is fine since output is typed arrays.
- The key cache (`modules.test.ts`, ~2250 keys) stays only as a source of per-opening/per-stone-run details; it no longer carries roof or wall shells.

Fallback if the compiler slips: keep per-cell templates but enforce principle 2 with an **edge-owned strip** (a canonical function `edgeStrip(edgeKey)` of the two end vertices and flags that both neighbouring cells call and emit once) for roof borders and wall corners. This is the M1b fallback, not the target.

### 3.2 Roof surface

- Input outline: the building's footprint polygon at roof level (union of cells whose corners are 1 or floor-up), including holes (courtyards: the courtyard boundary is an inner outline with its own eave).
- Height field: today's per-corner formulas (`roofSurface`, roof.ts:121, with `G`, `WG`, hip/gable/mansard/gambrel/tower mods) are kept as the source of ridge, hip and valley lines, but evaluated on a **triangulated surface mesh** whose vertices include every ridge, hip, valley, eave and gable-end vertex and a regular interior grid (0.18 m target edge, snapped to the lines). One mesh per building, so a border between cells is just interior edges.
- Pitch and form (scale bible, 1 floor = 0.5 P units, FLOOR_HEIGHT as in config): rise `rules.roofRise` * FLOOR_HEIGHT (keep today's 0.5 to 0.6 of half-span), ridge sag 0.012 m peak across a ridge span (never more than 0.02), eave flare 0.015 m over the last 0.2 m, eave overhang 0.055 m beyond the wall face (thatch 0.10, eastern/Lantern 0.15 with 0.06 m up-sweep, eaves corners curl 0.03). Gable end: rake overhang 0.04 m; shoulder step 0.06 m (0.25 P) above the roof edge; half-hip as today (cut 0.62, len 0.38).
- **Clipped tile layer**: tiles are laid in courses parallel to the eave line, in surface space (u along the eave, v up the slope by arc length), course pitch 0.10 m, tile width 0.14 m (0.11 slate, 0.19 shake), overlap 35 percent. The tile mesh is the roof surface offset by 0.012 m (SLAB_DROP) and thickened by tile thickness 0.018 m, then each course is **clipped** to the roof outline inset by 0.0 m on free eaves and rakes (cut exactly on the outline). The slab below the tiles is the same surface dropped 0.012 m and closed with the rim, so nothing but tile or rim is ever visible through a clip.
- Jitter (tone ±0.06, width ±12 percent, tilt ±2 degrees) is applied to tile interiors only; a tile touching a clip line keeps its width and tilt (cut tile), so jitter can never push past the edge.
- **Rim bead** (eave, rake, verge): a swept tube of radius 0.05 m (lift 0.03 m, centred on the clip line, darker tone 0.9) along each free outline edge, generated from the outline polyline (mitred and filleted at corners with radius 0.05), one continuous sweep per outline loop, with end caps hidden under the ridge cap or gable board. Because it follows the outline, not cells, no edge can miss it.
- **Valley and terrace borders**: where a roof meets a lower roof or a terrace deck, the border is the outline of the higher surface; the lower surface is clipped against it and the border gets a 0.04 m flashing rail (same sweep) and the wall of the higher roof's shoulder is part of the wall shell, so the notch the review found (dark notch where eaves tuck into an upper wall) is filled by the flashing.
- **Ridge and hip caps**: a swept half-round of radius 0.045 m along each ridge/hip polyline, mitred at junctions (3-way hip meets ridge uses a hub cap, radius 0.06 m, as one sphere section), colour = roof colour at tone 0.88 (eastern keeps dark caps). Never a different hue than the roof (the r14l3 stray orange stick).
- Roof colour and tone: one base colour per building from the palette; AO from the height field (cavity under dormers, valleys, chimneys by distance to the cut outlines) baked per vertex.

### 3.3 Dormers

- Eligible only on a roof plane with slope ≥ 0.25 and run ≥ 0.7 m from the ridge and ≥ 0.3 m from any eave end, at most one per 2.4 m of eave, and never against a blind arm (as now).
- Shape: gabled dormer, width 0.46 m, wall height 0.27 m measured at the front, roof pitch 35 degrees (rise 0.20 m over a 0.23 m half-span, no longer 0.14), roof overhang 0.04 m, bargeboards radius 0.02 m, window 0.26 x 0.16 m with 0.025 m frame and glass slot.
- Construction: the dormer **cuts the main roof** (tile layer outline subtracted by the dormer footprint, expanded 0.02 m), the dormer shell is a closed solid whose cheeks are polygons extruded down to the main surface by sampling the main surface along their lower edge (so the cheek bottom lies exactly on the surface, no `eb/er` guess), plus a flashing ring (0.03 m wide, overlapping both). The dormer roof is a mini roof surface from section 3.2 with its own tiles (tile 0.09 m) and ridge cap; same colour as the main roof.
- Skylights and flat-roof boxes: not in scope for Bay.

### 3.4 Chimneys

- Stack square 0.22 m (0.26 with the cap), height 0.36 m above the ridge or 0.62 m on a party wall (as now), flat stacked stone tone matching the building's plinth stone, cap terracotta #B5573F (slot kept; stack cap colour is the only terracotta on a roof).
- Placement unchanged (shoulder, party wall, gable end, hip apex), expressed against the roof mesh: the chimney footprint is subtracted from the tile layer and the stack base goes 0.14 m below the surface (as now) inside a 0.03 m flashing collar. Collision: chimneys never within 0.5 m of a dormer footprint or an eave end (enforced by compiler, not by circles).

### 3.5 Walls

- One continuous extruded outline per building (outer loop plus courtyard loops), per floor, height FLOOR_HEIGHT each, with these rules: convex corners filleted at radius 0.08 m (0.16 m for towers), concave corners 0.04 m; wall thickness is zero in the mesh (a shell) with the inner face closed by a 0.01 m reveal at openings.
- Wall tessellation: panels run in surface space along the outline with vertical edge loops at every opening edge and every corner fillet centre, so openings are real holes in the shell, not decals. Opening rim: recessed 0.04 m, jamb faces closed, sill and lintel blocks as one closed bevelled solid per opening.
- Plaster pillow ±0.006 m, baked AO under eaves (distance to roof overhang), head beam per floor 0.05 x 0.05 m on the outline sweep, corner posts as a filleted vertical sweep at every convex corner (octagonal profile, radius 0.045 m) instead of per-arm half posts. Posts and the beam are part of the same sweep set so they cannot mismatch at junctions.
- Door: 0.30 m wide, 0.50 m (full floor 0.62 P) tall, round arch, step 0.08 m deep; window 0.22 x 0.26 m, sill at 0.28 m, mullion 0.015 m; spacing rule: one opening per 0.55 m of wall run, none within 0.18 m of a corner fillet end; doors only on walls whose outside neighbour is sidewalk, garages on street, windows only on walls facing open space (the CLAUDE.md rules unchanged).
- Wall to roof: the wall top is the polyline the roof eave starts from (same loop), so the eave underside meets the wall exactly; a 0.015 m soffit closes the underside.

### 3.6 Plinth

- A single stone course band (height 0.14 m on flat ground, extending down to ground minus 0.12 m on slopes), generated from the outline, stones laid along arc length with width 0.12 to 0.22 m (jittered), each stone a rounded box (radius 0.04 m), all clipped at fillet corners (stones span a corner as one bent stone, never cut mid-fillet), top ledge a swept half-round 0.08 m. Winding is computed from outward normal at generation, not post-warp. Colour slots from stone families as now.

### 3.7 Terraces and parapets

- A terrace (a lower roof next to a taller wall, issue #8) is a flat deck at the lower wall top, with a parapet swept along the free edges (0.12 m high, 0.05 m coping radius 0.04 m, two-side lip as `parapetSweep`, build.ts:103) built from the deck outline, with rounded convex corners (radius 0.16 m) and the same sweep for the railings. The deck is clipped to the outline, the parapet sits on the clip line. Cobble paving as a tile layer clipped to the deck outline. Crenellations (Hearthmoor keeps) are the same sweep with a merlon pattern.
- Roof meets terrace: the roof outline is the border; the terrace deck extends 0.03 m under it (hidden) and the flashing rail covers the seam.

### 3.8 Piers, stilts, causeways

- Pier deck: one planked slab per pier piece generated from the pier outline (boards are clipped to the outline, board 0.12 x 1 m gap 0.01 m with 0.02 m board thickness, **under-deck base slab 0.03 m below** so the seam shows dark timber, never sea). Edge beam swept along the outline (0.05 x 0.07 m). Posts every 0.9 m along free edges, radius 0.035 m, from deck to 0.35 m below the seabed, closed, with a 0.05 m cap.
- Stilt houses: the plinth is replaced by stilt posts (as `stilts.ts`) under a floor slab generated from the building outline; the same wall shell sits on it. Slab underside is closed.
- Causeway and banks stay with the ground kit (ground.ts, tests in causeway.test.ts), re-expressed on the same sweep helpers in a later milestone.

### 3.9 Look flags in the same pipeline

A look is `{ roofTile, roofProfile, rim, caps, wallSurface, plinth, openings, extras }`. The geometry stage is the same for all; only generators differ:

| Look | roofTile generator | Roof profile | Walls and plinth | Notes |
|---|---|---|---|---|
| Bay (slate, scallop, shake) | scallop/slate/shake clipped courses | gable/hip, sag 0.012 | plaster + timber + stone plinth | the benchmark |
| Thatch (Hearthmoor, Frostfjord, Oasis flat roofs excluded) | bundles: long ribs 0.05 m, courses 0.14 m, clipped | thick slab 0.10 m with 0.10 m overhang, rolled eave | rustic plaster/wattle, rubble footing | rim = rolled bundle sweep radius 0.055 |
| Turf/sod/plank cover (`coverRoof`, roofcover.ts) | solid sheet of slabs, no tiles | same surface | stone or log | snow cap = additive layer via the same clip, never blobs that read as holes (Frostfjord defect): snow is a thickening of the surface (0.03 m), same outline |
| Curved tile (Lantern, `eastern`) | half-cylinder pan and cover tiles, 0.16 m, clipped | up-swept eaves (flare 0.06 m, corner curl 0.03 m), overhang 0.15 m | timber frame, white plaster, stone podium; pagoda stacks use skirt roofs per storey | caps dark |
| Mudbrick (Oasis `mud`) | none (flat plastered roof) with parapet and spouts | flat deck with 0.14 m parapet | one continuous rounded shell, 0.16 m fillet, openings as recessed arches | terrace code path |
| Habitat (Red Dust `hab`) | panel grid, welded seams 0.01 m | dome per building from the outline (not per quadrant), eave radius 0 | capsule shell, no plinth, metal ring base | dome from outline, not per-corner |
| Hull (Kelp `hull`) | steel deck + collar ring | flat | steel shell; glass dome from render/domes.ts rests on the collar | base ring seated 0.01 m into the deck (no gap line) |
| Wild mound (Wildwood `wild`) | turf and root patches | domed mound from outline, no ridge | no walls: den shell with a mouth hole (outline of a filleted hole in the mound) | no windows or garages |
| Viking (Frostfjord) | turf/shingle, tier skirt roofs | steep gable, skirts per storey | log walls, jetty jets | skirt is a swept roof strip from the storey outline |
| Jetty (Hearthmoor) | n/a | n/a | overhanging upper storey as a second outline offset by `jet` | one shell offset, not per arm |

## 4. Tiers and performance budget

Hard budgets at any view, any world: **≤160 draw calls, ≤1.0 M triangles** (today bay max 145 calls / 759k tris, hearthmoor 852k).

- Per-building meshes are produced for three tiers from the same surface:
  - Tier 0 (≤10 world units): full detail. Budget: 22k triangles per 1-floor house, 6k per extra floor (target mean 12k for 5-building views; the cap 36 near building cells holds).
  - Tier 1 (≤28): same outline, ridge, eave and wall positions; tile cell 2x (one tile per 0.28 x 0.20 m, merged pairs), stones merged to one course of larger stones, openings kept as recessed quads without mullions, caps and rim kept, no stitched braces. About 40 percent of tier 0.
  - Tier 2 (far): same outline and heights; roof is the surface mesh itself decimated to ridge/hip/valley/eave vertices plus a baked course pattern as vertex colours (no tile geometry), walls are the shell with baked windows as colour and darkening, plinth is a colour band. About 8 percent of tier 0. The existing far merge per chunk is retained (merged per chunk, tier texture collapses columns, DETAIL_SLOTS stop short).
- Tier change cannot move an edge because outlines and the underlying surface are shared. Colours and AO come from one baked function, so tones differ only by detail removed, never a tone shift.
- Draw calls: one merged opaque mesh per chunk per material class (opaque, glass/alpha, emissive, foliage), far copy 1 call per chunk; building glass and window panes use one alpha-blended draw per chunk, sorted by chunk, with depth write off, and a lit-window emissive channel from the same vertex colours.
- Perf gates per milestone: docs/qa/r12-perf.md method (QUICK frames per world), compile time per building p95 ≤ 3 ms near on desktop, steady-state frame ≤ 16.7 ms at default camera on the reference machine, no regression > 5 percent in calls or tris vs r14.

## 5. Acceptance

1. **meshcheck** (scripts/meshcheck.mjs, src/qa/meshcheck.ts, 5000 windows per world at tiers 0/1/2): zero `hole/seethrough`, zero `crack/gap-seethrough` and zero `degenerate/inverted` for structural slots (roofs, walls, plinths, chimneys, stilts) at any of the 16 camera directions; `hole/hidden` and `gap-subpixel` allowed. Detail relief open edges allowed but must report `embedded` (the checker gains an `embedded-in-shell` classification; a detail part with open edges not embedded counts as a failure). Poke counts for structural pairs must be 0 (relief poking into its host is fine). Float tolerance: all shared-edge vertices are bit-identical (checker adds a bit-identity assertion for shared edges).
2. **Catalogue** (e2e/r14-catalogue.mjs): every case in docs/qa/r14-catalogue.md rerun at near/mid/far; one contact sheet per case reviewed by the design owner with a written verdict per case in docs/qa/r15-catalogue-verdicts.md; no S1 or S2 open; S3 only with a ticket.
3. **Bay audit** (e2e/r5-audit.mjs, 372 shots/run): reviewed shot by shot against the previous baseline; each visible change recorded; no regressions. Zoom sweep (near to far) video-frame test at 30 camera distances per case to catch tier pops and artifacts.
4. **Intersection fuzz** (e2e/r14-fuzz.mjs): 5000 random sessions per world; no error, no checker hit, no refused template; plus a scripted pass for every configuration of road/river/pier/house adjacency.
5. **Each world re-validated** (all nine) after its look milestone: catalogue core subset plus world specials (kelp tubes, Red Dust pad/pipeline, Lantern pagoda, Cloudrest rope bridges, Oasis foggara, Frostfjord jetty and boats, Hearthmoor fields, Wildwood dens), and the perf gate in section 4.
6. **Transparency**: glass and bubble materials rendered with alpha in a dedicated pass; unit test: no building structural slot has alpha; screenshot test for kelp domes and window panes at near/mid/far, day and night.
7. **Look bar**: side-by-side contact sheet of five Bay houses against docs/style-reference/ref-01 and ref-02 and the Townscaper benchmark screenshots held outside the repo; reviewed by Opus; must read as hand-made with no visible joins at 1080p near.

## 6. Rollout (ordered milestones, agent-hours = Sonnet implementation plus Haiku QA)

| # | Milestone | Content | Hours | Exit gate |
|---|---|---|---|---|
| M0 | Foundation | `shell/` helpers: outline sweep (mitred+filleted), polygon clip, tube sweep, closed-solid builder with winding assert, surface mesh from height field, checker extension (`embedded`, bit-identical shared edges). Unit tests. | 14 | helpers pass tests; checker reports on today's kit match r14 numbers |
| M1 | Bay roofs | Building compiler skeleton (per-building cache, worker, place offsets only), roof surface mesh, clipped tile layer, rim sweep, ridge/hip caps, valley/terrace flashing, tier 0/1/2 from one surface. Replace `roofCorner` for Bay. | 40 | meshcheck roofs zero seethrough on 1000 bay windows; r14 closeup defects 1, 2, 5 gone |
| M1b | Fallback (only if compiler slips) | edge-owned strips per section 3.1 | 12 | same gate on roofs |
| M2 | Bay walls, plinths, dormers, chimneys | Wall shell from outline with openings, corner posts and beam sweeps, plinth band, dormers cut into the roof, chimney cuts | 36 | meshcheck zero structural holes/cracks/inverts on 5000 bay windows, catalogue bay reviewed |
| M3 | Terraces, parapets, piers, stilts, causeway edges | outline sweeps for parapets, pier deck plus underslab, stilts with slab, causeway/bank sweeps on the same helpers | 24 | pier/terrace/stilt cases clean at all tiers |
| M4 | Tiers and perf | Tier 1 and 2 decimation tuning, far merge, draw-call and tri gates, compile time; bake AO consistency | 14 | perf gates on all nine worlds |
| M5 | Looks wave 1 | Hearthmoor (thatch, jetty), Frostfjord (turf, skirts, snow as surface thickening), Lantern (curved tile, pagoda skirts) | 36 | each world catalogue + meshcheck clean |
| M6 | Looks wave 2 | Oasis (mudbrick shell), Red Dust (habitat dome from outline), Kelp (hull + collar seating), Wildwood (mounds with mouths), Cloudrest (canvas and timber) | 36 | same |
| M7 | Hardening | 5000-window meshcheck per world, intersection fuzz, audit shot-by-shot, zoom sweeps, README/docs, delete the old per-corner kit and tests | 24 | all of section 5 green |

Total about 224 agent-hours (about 30 percent of that is Haiku QA). Bay milestones M0 to M2 are the user-visible proof and should ship first behind the world's `kit` flag so Bay can be reviewed while other worlds stay on the old path.

### Risks and mitigations

- **Compiler is a large change to the placement pipeline** (place.ts warp, `liftGrad`, tier queue). Mitigate: keep the template path for non-migrated worlds (per-world flag), M1b fallback, snapshot tests on both.
- **Per-building rebuild cost on large edits** (raise/lower, Generate of hundreds of buildings): mitigate with the worker, incremental dirty set, near-first queue, tier 1 pop-in then refine (as today).
- **Triangle budget with true clipped tiles**: tier 0 is capped at 36 near building cells; tier ratios above keep the 1.0 M gate; fallback is coarser tile clip only at the last two courses and ridge.
- **Look parity**: moving to outline surfaces changes shingle layout and roof silhouette slightly; accept after side-by-side review (section 5.7), keep tile jitter amplitude and palette fixed.
- **Terrain interaction**: plinth skirt and slope cutting must match ground meshing; add a shared `groundHeight(x,y)` sampler used by both and test it on the slope cases (the catalogue ramp cases were no-ops: fix the harness first, r14-catalogue follow-up 1).
- **Checker false negatives**: `hole/seethrough` depends on 16 camera directions; add the 1 mm bit-identical edge assertion so the checker is not the only guard.
- **Scope creep**: no new building types, no new palette entries, no new art direction in this effort; look parity first, then polish.
