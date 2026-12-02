# Art rollout plan: bringing the hero kit onto the irregular grid (issue #13, plan only)

Owner: Sonnet design agent, 2026-11-30. Reviewed by Opus. **Status: rolled out (S0 to S7, 2026-12-01); this is the historical plan.** The prototype is `src/hero/` (not imported by the game). Inputs: docs/specs/art-direction.md (target look, section 4.4 budgets, section 8 and 9 results), docs/specs/house-variation.md (archetypes, roof plan), the town code (`src/modules/*`, `src/town/roofs.ts`, `src/render/town.ts`).

Numbers marked "measure in S0" are things I have not measured; they are called out so nobody builds on a guess.

## 1. What the prototype proves and what it does not

Proved: the look (smooth normals, rolled slabs, sculpted tiles, bent timber, domed cobbles, deep frames, golden grade), three silhouettes, three levels of detail with stated triangle counts, trees, people and cars.

Not proved: everything that makes the town hard. The hero houses are hand-placed rectangles on a regular footprint with one global warp. The town has irregular relaxed quads (twisted, unequal edges), buildings assembled per (quad, level) cell from 21 canonical corner patterns (`modules/select.ts`), merged blocks, rows with party walls, terraces where a lower part meets a taller wall, a roof plan per vertex (`town/roofs.ts`) whose border heights must match between cells, and live editing (pop-in, partial rebuilds, picking on the light copy, window glow via `lit` and `bid` attributes).

## 2. Architecture: keep the selection, replace the part generators

The corner-module system decides what exists (walls here, roof surface there, deck here). The new kit only changes how each decided thing is built. Three passes replace the old per-cell templates, in the same chunk pipeline:

| Pass | Input (already exists) | Output |
|---|---|---|
| Shell, per cell | canonical pattern of the (quad, level) cell, roof plan heights, deck flags | wall panels, roof patches, plinth, rolled rims, deck slab; smooth normals; baked AO |
| Facade, per exterior wall edge | wall edge between two building vertices, doors and garage rules (`facade.test.ts`), window rules (no window on a wall touching another building) | windows, doors, shutters, boxes, timber beams, posts, lanterns, awnings |
| Accents, per building | existing hooks: chimney slot (`marks`), shoulder, party wall, tower finial, dormer slot | chimney, dormer, porch, cupola, bargeboards, ridge caps, pendants |

`Template` (pos, slot, shade) gains a `normal` attribute; `slot` still selects the building's wall, upper and roof colour at merge time (`town/palette.ts`), so district palettes and the roof colour families (issue #14, spec section 7) keep working. Tile tone variation and AO stay baked into `shade`.

## 3. Mapping the freeform parts onto irregular quads

### 3.1 Walls
Every exterior wall is a segment between two vertices at some level. Its frame: origin at one vertex, u along the edge (length L), n outward, v up. All wall parts are authored in (u, v, w) and placed by this frame, so a twisted quad cannot distort them; only L varies.
- Spacing by L: window count = floor((L - 0.5) / 0.7), centred; door and garage by the existing facade rules; beams are sweeps along u (any length); corner posts are round-section sweeps at the vertex (independent of the corner angle).
- Bulge and wobble are defined in the edge frame: `bulge(u, v) = 0.022 * (1 - (2u/L)^2) * sin(pi v / H)`. It is zero at both ends of the edge, so neighbouring edges meet at the corner without a crack by construction (the hero formula already has this property). Wobble is a function of world position, so it is continuous across edges.
- Sampling: the wall mesh needs rows at most 0.5 m apart along u, because the hand-made wobble has a 1.4 m period. The prototype showed what happens otherwise (glass buried in the wall). Rule: wall rows every 0.5 m or fewer; openings sit 0.012 m proud of the true wall.
- Floors stack in v; the head beam between floors is the visual divider. Wall height at an edge follows the existing rule (standing on the half-line between the taller and the lesser corner).

### 3.2 Roofs
The roof plan (kinds, ridge directions, shoulders, row gables, cone, terraces) and its corner heights stay exactly as they are, including the border-height continuity tests.
- Each roof cell is a quad of known corner heights; it is split into at most two facets (a trapezoid, or a triangle when two corners share a height), which is what the prototype's `Facet` already supports (hips use degenerate ridge ends).
- Tiles are laid per facet in (eave to ridge) by (along-eave) coordinates with the tile count per row taken from the actual row width, so irregular quads simply get slightly wider or narrower tiles. Adjacent facets share the border: the course heights are the same function of the shared corners.
- Slab patch per cell on a 4 x 4 grid (T0), 2 x 2 (T1) and 1 x 1 (T2). Interior borders get no rim; free borders (`ends`, outer edges) get the rolled rim strip. Normals at shared borders come from the analytic height-field gradient, not from each cell's own triangles, so there are no creases between cells (the prototype welds by position inside one slab; the town cannot, because chunks are built per cell).
- Sway, flare and ridge sag are functions of the facet's own (eave, ridge) parameters, so they are identical on both sides of a border.
- Terraces: the deck keeps its layout (`terrace.ts`); the coping becomes the same rolled rim primitive in the roof colour, the rail stays sweeps, flagstones become domes at T0 and painted vertices at T1, props become domes and blobs.

### 3.3 Merged blocks, rows, towers
Rows: party walls get no windows (existing rule), a chimney on every second party wall (existing hook); each house keeps its own gable. Towers: the cone roof is a sweep with the same sag and flare terms. Gambrel, half-hip and lean-to are new height fields added as archetype E and H later, not in the first rollout.

## 4. The 8 archetypes on the existing roof plan

A table of parameters, chosen per building by hash of the anchor vertex among the archetypes legal for its shape (spec 6.1), weighted by district:

| Archetype | Roof plan kind it uses | Parameters that differ |
|---|---|---|
| A cottage | lone gable or ridge, normal and low pitch | rise 0.8 to 1.0 of wall height, overhang 0.27, dormer allowed, stone plinth 0.2 |
| B townhouse | row gables or lone steep gable | rise 1.1 to 1.25, tall floors, stone ground floor, porch allowed |
| C tower | cone | taper, ring balconies, finial |
| D hall or shop | hip, low | rise 0.55, deep eaves, awning, cupola, ground-floor shopfront |
| E barn | gambrel (new) | double door, loft opening, very deep eaves |
| F stepped | terrace rule | rails, stairs, pots |
| G civic | pale walls, hip with turret | clock or round window |
| H stilts | lean-to (new) | posts, ladder, lantern |

Stage S4 builds A, B, D (the three prototype houses) on the real roof plan; C and F exist as roof-plan kinds already and are re-skinned; E, G, H come last.

## 5. Budget: how the town stays inside 300k triangles and 150 draw calls

### 5.1 Per-floor-cell part budgets (measured from the prototype, per vertex x floor cell)
The hero cottage is about 4 floor cells (2 vertices x 2 floors), the townhouse 6, the hall 2 (one floor, heavier roof and cupola share). Per floor cell, including the share of roof and accents:

| Tier | Triangles per floor cell | Hero totals behind it |
|---|---|---|
| T0 detail (stamped) | 3.6k to 6.4k (cottage 4.5k, townhouse 3.6k, hall 6.4k) | 17.9k, 21.8k, 12.8k |
| T1 mid | 0.4k to 1.3k (cottage 0.6k) | 2.3k, 2.2k, 2.7k |
| T2 far | 0.08k to 0.27k (cottage 0.11k) | 0.44k, 0.46k, 0.53k |

T0 detail composition for the cottage (spec 4.4): shingles and slab 5.3k, dormer 2.5k, plinth 2.6k, openings 2.6k, walls 1.6k, chimney 1.3k, ridge and bargeboards 0.8k, timber 0.8k. Cuts available if needed (about 5k): drop the dark tile lip, one cobble course, chimney stones, sills.

### 5.2 Where each tier is used (distance rings from the camera, with hysteresis)
| Tier | Ring | Cap |
|---|---|---|
| T0 | within 10 world units of the camera target or camera, nearest first | 60k triangles per frame, at most 12 floor cells |
| T1 | 10 to 28 units | 120 floor cells |
| T2 | everything else | all |
| Trees | T0 within 14, T1 14 to 32, T2 beyond | by instance |

The rings are by building (not by 7-unit chunk), which is also the fix for the street-level triangle overshoot (513k at street camera today, docs/status/visual2.md). Switch distances are chosen so a tier boundary falls where a house is under about 60 px tall (T1 to T2) and under about 220 px tall (T0 to T1) at 1080p; confirm in S6 with side-by-side shots.

### 5.3 Expected totals (estimates from the table, upper bounds because they ignore culling)
Dense town: about 1000 floor cells, 15 percent of the town is within the near rings at the street camera.

| Camera | Buildings | Ground, roads, props, cars, walkers | Total | Today |
|---|---|---|---|---|
| Street | T0 12 cells x 4.5k = 54k; T1 60 cells x 0.6k = 36k; T2 830 cells x 0.11k = 91k; sum 181k | about 80k (trees 20 x ~1k mixed tiers, 120 walkers about 10k, 40 cars about 8k, ground and street about 40k) | about 260k | 513k at 97 calls |
| Default overview | T2 all 1000 cells x 0.11k = 110k (T1 only if any building is within 28 units) | about 80k | about 190k | 237.6k at 116 calls |

Walkers: 15 at T0 (326 to 362), 45 at T1 (86), 60 at T2 (20) = 10k, against 120 x 92 = 11k now. Cars: 6 T0 (638), 14 T1 (230), 20 T2 (32) = 7.7k.

### 5.4 Draw calls
Today: one detail mesh and one light mesh per chunk, about 112 calls. New plan keeps one mesh per chunk (T2 only, always resident) and adds two merged meshes for the near rings (one T0, one T1), each with a shadow pass: about +4 calls. Promotion without double drawing: the existing `bid` attribute (building id) already feeds the window glow texture lookup; add a second byte per building (tier) to the same small texture and `discard` in the fragment shader when the building is promoted, so T2 geometry never has to be rebuilt when the tier changes. Trees, people and cars go into one `BatchedMesh` each (all kinds and tiers in one geometry set, one call, plus one shadow call each: about 6 calls, against 6 now for peds and cars). Fallback if `BatchedMesh` misbehaves on the target browsers: one `InstancedMesh` per kind at T1 and T2 only (about 12 calls). Total estimate 120 to 125 calls, under 150.

### 5.5 Stamped detail
T0 and T1 buildings are assembled from precomputed templates (window, door, shutter, box, cobble, tile, chimney stone) with a transform and a colour multiplier, written straight into the merged buffer; the part geometry is built once at startup. This makes a T0 building a copy job rather than a triangulation. Edit latency (not measured, S0): T2 builds immediately on an edit (cheap), the pop-in animation uses the T1 build of the changed cells, T0 is built in an idle queue of at most one building per frame.

## 6. Staged plan

Each stage shipped behind a flag (`STYLE_V2`); the flag and the old kit were removed at S7. Sizes are agent-day estimates (guesses, not measurements).

| Stage | Content | Exit criteria | Size |
|---|---|---|---|
| S0 spike | measure: edge length min, median, max on the real grid; build time per building at each tier; tier-texture discard cost; BatchedMesh versus InstancedMesh; shadow frustum that follows the camera | numbers in docs/status; go or no-go on the tier texture and BatchedMesh | 1 d |
| S1 look | material (standard), tone mapping, lights, golden grade, sky and water, lusher ground, shadow follow, contact shadows into ground colours | all existing tests green; screenshot set vs vis-s4 shots; frame time not worse by more than 1 ms | 1 d |
| S2 roofs | slab patches, rolled rims, sculpted tiles per facet, analytic border normals, AO spots; roof plan untouched | border tests green; new test: border normal angle under 5 degrees; T0 roof cost per cell recorded | 3 d |
| S3 walls | wall shell in edge frames, plinth and domed cobbles, timber sweeps, facade pass for windows, doors, shutters, boxes, lanterns; keep `lit` and `bid` for window glow | facade tests green; no glass or frame buried (visual check at 6 cameras); per-cell budgets met | 4 d |
| S4 accents and archetypes | chimney, dormer, porch, cupola, bargeboards, ridge caps; archetype table A, B, D; selection by hash and shape | determinism test; mixed street shot shows at least 3 silhouettes per 10 buildings | 3 d |
| S5 props | trees (3 types x sizes), people, cars, lamps, fences, beds; gardens; ground colours | counts per tier as in 5.3; walkers and cars keep their tests | 2 d |
| S6 tiers | distance rings per building, tier texture, near-ring meshes, T1 and T2 builds, hysteresis, idle queue | street camera at or under 300k with the dense town; calls at or under 150; 60 fps check on an integrated GPU | 3 d |
| S7 variety and polish | archetypes C, F restyled, E, G, H; roof colour families (#14); QA pass; remove old kit | QA report; user review against ref-02 and the icon | 2 d |

About 19 agent-days. S0 is the gate: if the tier texture or the near-ring merging is too slow, S6 changes to chunk-level tiers with smaller chunks (4 units) near the camera.

## 7. Risks

1. Seams between cells (normals, borders): mitigated by analytic border normals and edge-frame warps that vanish at corners; needs the new continuity test. If it fails visibly, fall back to a single slab per connected roof.
2. Triangle budget: T0 houses are 13k to 22k now. If S6 misses 300k at the street camera, take the cuts in 5.1 first, then shrink the T0 ring.
3. Edit latency: building 18k-triangle houses on click could stutter. Mitigation in 5.5; measure in S0.
4. Twisted or very short and very long edges: rules by L (window count, tile count) but extreme edges may need special cases; S0 measures the real range.
5. Picking and shadows: picking keeps using the T2 copy; shadow casting uses T1 or T2 for everything beyond the near ring to keep the shadow pass cheap.
6. Window glow, shop awnings, garage aprons and the river and bridge cells use slots and attributes the new kit must keep emitting (`lit`, `bid`, `SLOT.*`); each stage runs the existing glow and facade tests.
7. The scale bible changes (doors 1.9 P, people 1.3 P, hatchback 2.3 P, spec section 9): graphs, bays and lanes are sized from these ratios, so the change must be made in `config.ts` first with the traffic tests re-run, not patched in the renderer.
8. Browser support for `BatchedMesh` and the fragment discard cost on integrated GPUs are unmeasured (S0).
