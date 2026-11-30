# House variation spec

Owner: Sonnet design agent. Reviewer: Opus. Status: proposal for implementation, 2026-11-30.
Goal: from the same corner-state kit, make every building read as a distinct hand-made cottage, close to docs/style-reference/ (six different houses from one kit of parts). Porchlight stays original: its own palette, shingle forms and proportions; nothing below copies another game's meshes, colours or assets.

## 0. What we found out

### 0.1 How the genre gets variety (principles, our words)
1. **Tiles are corner pieces, not houses.** Each piece is chosen from the occupancy of the 4 corners of a cell, so a handful of canonical pieces yields hundreds of silhouettes. We already do this (21 canonical patterns, `select.ts`). Variety must therefore come from what is layered on top, not from more base patterns.
2. **Selection is priority-ordered, not random.** Each module carries a priority; high-priority modules win where their constraints are met. Special structures (gardens, stairwells, arches) have high priority and only appear where a precise edge condition holds, so players can discover and reproduce them. Large-scale rules are predictable; small-scale detail varies.
3. **Structure first, decoration second.** A decoration pass runs after module selection and places props and openings against exposed surfaces. Windows in the reference game are cut as a screen-space or boolean stencil rather than modelled into tiles, so they never straddle a seam.
4. **Colour is a per-block input with a restrained palette.** Same-coloured neighbours merge into one terrace; a different colour separates buildings and adds walls or fences. A dozen swatches give very different moods per district.
5. **Roof and stair shapes are emergent from height differences.** A one-cell gap gives one stair, a two-cell gap gives two facing stairs, wider gaps none; rooftops of lower sections become walkable terraces; arches appear where upper floors bridge a gap; spires and balconies are chosen by local corner states.
6. **Failures are tolerated.** Unmatched cells are silently left, not retried; stability comes from local re-evaluation.

For Porchlight this means: keep the 81-state corner kit as the structural layer, add a **style layer** (per building), a **shape layer** (roof type from occupancy), and an **opening and decoration layer** (per wall slot), all deterministic.

### 0.2 What Porchlight does today (from the code and the issue screenshot)
- Every roof corner is a height field with one global rise `ROOF_RISE = 1.05` floors; any roof-level corner next to a taller wall still slopes up to the ridge height R. Result in `issue-sloped-low-roof.png`: a low section's roof climbs into the taller wall, producing one huge blue mass with almost no silhouette change. This is the main thing to fix.
- One slate-blue per building, one shingle shape, one roof type per corner state (ridge or hip only), one window family, gables on 3 in 4 lone houses.
- Variation exists only as 3 variants per situation (window style, door, roof detail) from a per-cell hash.

### 0.3 Reference-bar gaps (versus ref-01 and ref-02)
Roof forms (steep A-frame, half-hip, dormer porches), colour contrast between buildings, wall colour changes, porches, bay windows, balconies, arches, and a mixed skyline are all missing.

## 0A. Visual study (issue #6)

Method: 8 official Steam store screenshots of Townscaper (the store page lists exactly 8; no press-kit images were reachable, so the set is 8 not 10), saved outside the repo in the session scratchpad `townscaper-ref/steam00..07.jpg` and each viewed at 1920x1080. Shots: hero island close (00), terrace row of narrow houses (01), dense hillside town (02), houses on stilts with a terrace above (03), curved-street district from above (04), night view (05), small floating island (06), grey clay render (07). Tags used below: **[O]** observed in the screenshots, **[D]** our own design decision, **[I]** inference not directly visible. Counts are by eye.

### 0A.1 Observed facts

**Roof shapes and where they occur**
| # | Observation | Tag |
|---|---|---|
| 1 | Gable roofs dominate: about 70 percent of roofs. A row of houses is a run of gables whose ridges run **across** the street (each house its own small gable, ridge perpendicular to the facade), with a small chimney at the party wall between neighbours. | O |
| 2 | Where the street bends, the roof of a run follows the bend as one **continuous curved ridge** with tile courses fanning; the silhouette is a ribbon, not a chain of boxes. | O |
| 3 | Single-vertex towers use a **hip cone/pyramid** (4 to 8 sided) with a **finial**, about 1 in 8 buildings; heights 3 to 6 floors; wall changes colour or has a thin band every 2 to 3 floors. | O |
| 4 | Gable ends that face the street often have **shoulders**: the end wall rises above the roof edge as a stepped parapet, and the chimney sits on that shoulder. About 1 in 4 street gables. | O |
| 5 | Large wide halls (2 cells wide) get one big gable or a half-hip with a clipped end (shot 04, yellow barn). | O |
| 6 | Hip pyramids appear on 2-cell blocks and corners where two gables meet; a hip ridge line is drawn darker. | O |
| 7 | Flat roofs: **all of them are terraces at the top of a lower part** (shots 00, 02, 03, 06), none are chosen on a lone house. A lone house always gets a pitched roof. | O |
| 8 | Roof colour is nearly one family across a whole town: terracotta oranges in 3 to 4 close shades (orange, red-orange, yellow-orange, pinkish); only the night shot is grey. Variety comes from walls and silhouette, not roof hue. | O |

**Lower part next to taller part (the user's rule)**
| # | Observation | Tag |
|---|---|---|
| 9 | A lower section next to a taller one **never slopes up into it**. The lower top is a flat **terrace**: stone-paved floor, a **thin dark metal railing** on open sides, and a **coping band** (a thick rounded cap in the roof tile colour with a thin white line under it) all round the edge. The tall wall stands out of the deck. | O |
| 10 | Terrace decks carry props: round topiary bushes in pots, benches, barrels, a mailbox, a lamp on the wall. About 1 prop per cell of deck. | O |
| 11 | Stairs: stone stairs with dark rail climb the wall of a lower part to the terrace, often a switchback of 2 flights; wide ones lead to the terrace over arched ground rooms. | O |
| 12 | The ground floor under a big terrace is often a **long arched stone wall** (arcade) with 2 to 4 arches and a few tiny windows, plain on top. | O |
| 13 | The same coping band runs round the base of the whole island where the water meets the houses. | O |

**Windows, doors, density**
| # | Observation | Tag |
|---|---|---|
| 14 | One window type covers nearly everything: small, squarish, white frame, 2x2 panes, clearly smaller than a door; plain stone sill, no shutters in the day. | O |
| 15 | Density: **2 to 3 windows per floor per street facade** on 2-cell terrace rows, 1 per floor per 1-cell narrow house, towers 1 to 2 per floor per visible face; windows line up vertically floor to floor and are evenly spaced in rows. | O |
| 16 | Ground floor of a house: **a door plus one window**; door is small, white or cream, beside it a **round wall lamp**. Door may sit up 1 to 2 stone steps. Only about 1 in 3 buildings shows a door in a given view (others face away). | O |
| 17 | Gable ends carry a **diamond (rotated square) window** in the peak, or a small round one; about half of the gables. | O |
| 18 | Arched passages (door-tall, 1 cell wide, dark inside) cut through ground floors of larger stone-coloured buildings, 1 per 6 to 10 cells of frontage. | O |
| 19 | Window openings are sparse on stone buildings: row of tiny dark squares high on the wall; the wall surface itself is filled by brick or stone **course lines with per-block tone variation**, so plain walls still read as textured. | O |
| 20 | At night windows glow warm yellow with **thin red shutter slits** at the sides (a colour accent seen only here). | O |
| 21 | Hardly any window furniture: no flower boxes, no awnings, no mullions beyond the 2x2 cross. Detail is moved to the ground: bushes, benches, fences, courtyards. | O |

**Colour**
| # | Observation | Tag |
|---|---|---|
| 22 | Walls: saturated flat hue per building (red, yellow, green, teal, blue, purple, orange) or white/stone. About 25 percent of buildings are white or pale stone (towers, halls, civic buildings). | O |
| 23 | Colour is **clustered**: in 02 and 04 whole streets are red/orange, a district is teal/blue, a block is yellow; mixed rainbow streets exist (01) but read as a deliberate rainbow, not noise. Neighbours in the same colour fuse into one long terrace. | O |
| 24 | Upper floors can differ from the floor below (yellow over red, green over teal): about 1 in 6 multi-floor buildings are two-tone, split at a band. | O |
| 25 | Within one wall, per-block tone variation of about 10 percent (brick courses) keeps flat hue alive. | O |
| 26 | Trim is almost always one neutral (white frames, white thin eave line) plus a darker tone of the wall hue for bands. | O |

**Other parts**
| # | Observation | Tag |
|---|---|---|
| 27 | Chimneys: small square stacks, 1 per 1 to 2 houses, always at a gable-end wall or ridge end, in wall colour, with a thin cap; none in the middle of a roof slope. | O |
| 28 | Bridges: houses linked over a gap by an enclosed bridge room with an arch beneath and a clothes-line or bunting under it; also stilt-supported floating houses (shot 03; not for us). | O |
| 29 | Props near houses: round trimmed bushes, hedges and low stone walls forming courtyards inside blocks, benches, pigeons on ridges, birds in the air. | O |
| 30 | Wall shape follows the relaxed grid: walls curve gently and meet at soft chamfered corners, so no building is a box. | O |
| 31 | The clay render (07) shows silhouette variety alone carries the town: gable end plus chimney plus eave line, tower cone, arch, rail; windows are shallow recessed rectangles, doors darker slots. | O |
| 32 | Most variation is **structural at the silhouette scale**; detail variation (window type, shingle style) is deliberately low so the eye reads colour and shape. | I |

### 0A.2 What the study changes (summary of revisions below)
| Finding | Revision (section) |
|---|---|
| 1, 2, 4, 6 | Gable run with perpendicular ridge, continuous bend ridge, shoulder gable, hip rules (2.1, 2.2) |
| 3 | Tower is a first-class building type with cone/octagon and finial (2.1, 2.2) |
| 7, 9, 12, 13 | Terrace gets a coping band and thin iron rail as default; arcade wall piece; flat roofs only as terraces; never chosen on a lone house (2.3) |
| 11 | Stair spec: switchback, rail, 2 flights (2.6) |
| 14 to 21 | Window rhythm: counts per facade per floor, diamond gable window, round wall lamp, tone-varied wall courses to avoid bare walls (3) |
| 8 | Roof colour guidance: keep one dominant roof family per town; our own family is slate blue; accent roofs are rare (5) |
| 22 to 26 | Wall hue: clustering by district bias, two-tone floors, white civic buildings (5, 6) |
| 27, 29 | Chimney at gable-end shoulders; courtyard props (4.3, 7) |
| 30 | Chamfered corners as a rule for new parts (2.5) |
| 5 | Wide hall rule (2.2) |

Everything adopted is re-expressed in Porchlight's own proportions, materials (slate shingle, timber, cobble plinth) and palette. We take the **principles** (silhouette-first variety, terrace rule, colour clustering, restrained trim), not the shapes.

### 0A.3 Extended sample (addendum, same day)

**What was gathered.** About 40 files were downloaded to the scratchpad (never the repo) from Steam, GOG, the Raw Fury page, townscapergame.com, PC Gamer, Game Developer and Nintendo. Honest count: **11 distinct Townscaper images were studied**, not 50. All official storefronts and the publisher and developer pages (Steam, GOG, Raw Fury, townscapergame.com) serve the **same 8 screenshots** (at different sizes; verified by viewing each set); extra unique images are only the website key art (`ts_keyart`, a roof and facade close-up) and 2 shots from the PC Gamer review (`pcg_2`: dusk view of a large stone tower block; `pcg_3`: street-level close-up of a coloured row with arcade). The rest were unrelated (other games, hardware, a different game by the same developer, a Nintendo page), viewed and discarded. Eurogamer, Rock Paper Shotgun, Nintendo Life, App Store, Google Play and the developer's personal page returned no usable images (blocked or script-rendered), and Wikimedia has none. Percentages below therefore come from about 11 images with several hundred buildings in view, by eye, and are tagged **[O2]**; treat them as +/- 10 points.

**New observations**
| # | Observation | Tag |
|---|---|---|
| N1 | Windows (key art close-up): white or pale grey frame, thick sill, 2x2 dark panes, almost square. The small attic or half-storey window is a 2-pane slit with a sill. | O2 |
| N2 | Street-level close-up shows more window variety than the wide shots: **2x2 square about 75 percent, tall narrow 1x2 about 10 percent, diamond about 8 percent, small slit or door glass about 7 percent**. Doors carry a 2x2 glazed upper half in the street shot (cream door, mailbox beside it). | O2 |
| N3 | **Arcades and recessed arch loggias**: tall stone tower faces have rows of tall arched niches, each holding a small balcony with a red cap and iron rail, stairs inside the arch, and windows above and between. This is the observed form of a "balcony": a **recess in the wall under an arch**, not a platform hanging out. | O2 |
| N4 | **Shoulder gables are common at street level**: in the close-up, 3 of 4 street-facing gables had a stepped shoulder; in wide shots about 1 in 3 of visible gables. Firm value: **1 in 3 overall, up to 3 in 4 where the building is a narrow 1-cell house on a street** (see revision R2). | O2 |
| N5 | Roof tiles are flat rectangular tiles in a jittered grid (per-tile light and dark), courses clearly visible, tiles about 1/6 of a cell wide; gable edges carry a darker red cap strip, a thin white line sits under the eave then a brown shadow band. Pure orange family with **ochre-yellow variants about 15 percent** and pinkish-red variants about 20 percent. | O2 |
| N6 | Chimneys are 1-cell-wide square stacks in the wall colour of the house beneath, red cap, set on the party wall; in the row close-up there were 3 chimneys in 7 houses (about 40 percent of row houses, not every house). | O2 |
| N7 | Bridges: an enclosed bridge room joins two row houses at roof-eave height; underneath is a dark steel beam with diagonal braces; a clothes line hangs under the span. The gap is exactly one street-width. | O2 |
| N8 | Towers: tall tower faces carry **4 to 5 window columns** and a window every floor; tower shafts are 1 to 2 cells wide, pale grey stone, with a coping band at each terrace level they stand on. | O2 |
| N9 | **Terraces stack**: terrace on an arcade on a terrace (3 levels visible in the dusk shot), each with its own coping band and rail; stairs run between levels inside the arches. | O2 |
| N10 | Roof ribbons: rows on bends and on the island rim have one continuous roof strip whose ridge turns with the street; party-wall gaps appear as notches at the eave only, not the ridge. | O2 |
| N11 | Round topiary bush on a pot, bench, iron railing with a coping band, mailbox: the street-level props are the same 4 in every image; nothing else was seen more than twice. | O2 |
| N12 | Colour at dusk and in shade stays hue-stable (red stays red, purple stays purple); walls get darker and bluer, roofs keep warm. | O2 |

**Firmed-up numbers (replace the estimates in 0A.1 where they differ)**
| Item | Earlier (8 images) | Now (about 11 images) |
|---|---|---|
| Gable share of roofs | about 70 percent | about 65 percent |
| Hip, cone and half-hip | not counted | about 20 percent (cones on towers about 8 percent of buildings) |
| Terrace tops (flat) | "all flat roofs are terraces" | **confirmed**: 0 lone flat roofs in 11 images |
| Windows per floor per street facade | 2 to 3 on 2-cell | 2 to 3 on 2-cell, **1 on a 1-cell house, 4 to 5 on a tower face** |
| Shoulder gables | about 1 in 4 | **1 in 3** (N4) |
| Chimneys per row house | 1 per 1 to 2 houses | **about 40 percent of row houses** (N6) |
| White or pale stone buildings | about 25 percent | about 25 percent (towers and civic), confirmed |
| Two-tone floors | about 1 in 6 | unchanged, weak evidence (about 3 clear cases) |
| One window type dominates | yes | **partly**: 2x2 about 75 percent, not about 100 percent (see contradictions) |

**Contradictions with the first 8-image findings**
1. *Window variety.* The study said one window type; the street-level images show about 25 percent other types (narrow, diamond, slit, glazed door). Window weights revised (R4).
2. *Balcony form.* The spec had balconies as projecting timber platforms. The evidence is **recessed arch niches with an iron rail and a red cap**, no projecting slab. Revised (R5).
3. *Roof hue.* "One warm family" holds, but the family includes ochre and pinkish variants at about 35 percent combined, so the roof palette is a family of 3 to 4 close shades, not a single shade (already in 5.1a, now firmed).
4. *Chimneys.* The earlier text implied most houses; it is closer to 40 percent.
Everything else in 0A.1 stands.

### 0A.4 Revisions from the larger sample (tagged R1 to R7)

**IMPACT FLAGS for Stages 1 and 2 (another agent is implementing them now):**
| Rev | Change | Stage affected | What to do |
|---|---|---|---|
| R1 | **Terraces stack and may sit at any level** (N9). The step rule in 2.3 already works per height difference, but the acceptance test must also cover a terrace on a terrace: lower-of-two at level 1 and level 2 both flat, and the deck of a terrace may have a taller wall of the same building on one side and a still lower terrace on another. | **Stage 1** | Add a test case: 3-level staircase of heights 1, 2, 3; every lower section flat with coping band and rail; no sloped roof touches a taller wall. No change to the data model. |
| R1b | Terrace edge: coping band (cap), then a thin white line, then the rail; rail is iron, thin, one top rail plus posts (already in 2.3 rule 3). No new geometry beyond the earlier spec. | Stage 1 | Confirm only. |
| R2 | **Shoulder gable frequency raised to 1 in 3**, and **3 in 4 for a narrow 1-cell street-facing gable end** (was 1 in 4). | **Stage 2** | In the 2.2 table change row 75 to: `hash % 3 == 0` (any) or `hash % 4 != 0` (1-cell house with street frontage). Shoulder stays an addition to the existing gable-end wall, not a new corner pattern. |
| R3 | Chimney density 40 percent of row houses (N6): one stack per 2 to 3 houses of a row, on the party wall. | Stage 3 (not yet started) | 4.3 text updated. |
| R4 | Window weights: 2x2 W1 40 to **55**, tall narrow W2 15 to **10**, diamond W13 12 to **8**, slit W6/W10 8 to 7; arched W4 stays 10; remove nothing. Door D4 (glazed) weight 12 to **20**. | Stage 5 | Table 3.1 and 3.3 edited. |
| R5 | **Balcony = recessed arch niche with rail and cap** (N3): replace the projecting platform. Needs an arch opening in the wall at floor >= 2; keep the old projecting balcony only as a rare timber variant (10 percent). | Stage 6 | 2.6 row edited. |
| R6 | Towers: 1 to 2 cells wide, 4 to 5 window columns per face on wide tower faces, coping band at each level a tower stands on (N8). | Stage 2 (tower cone) and 5 | 2.1 tower row: add "wall bands every 2 floors, 4 to 5 window columns per face if the face is 2 cells wide". |
| R7 | Arcade (2.4a) confirmed: stacked under terraces (N9); allow the arcade piece on any level that supports a terrace, not only ground. | Stage 1 optional, Stage 6 | Note only. |

**Nothing in the larger sample changes**: the terrace rule (flat deck, coping band, rail, never sloping into the taller wall), the occupancy table order in 2.2, the border-continuity rule, palettes, or selection logic.

## 1. Data model: three layers

```
cell state (corner states, 81 -> 21 canonical)      existing, unchanged
  + BuildingStyle   (per connected building)         new: roof family, palette, shingle, wall mode
  + VertexStyle     (per vertex, hash of vertex id)  new: rise, ridge height, tint
  + SlotDecor       (per wall slot / roof corner)    new: openings, props
```

`BuildingStyle` is derived from the **anchor vertex** of the building (see 5.1) so editing a neighbour does not reroll it unless the connected component changes (then only the component is re-derived, with the rule in 5.3).

## 2. Shape vocabulary

All shapes are variations of the existing roof height field `h(s,t)` per corner: a roof corner k has border heights fB, fC, fD (0 eave, R ridge) and an eave or rake mode per border. New shapes change those numbers and the profile function; they never change the footprint, so neighbouring cells still meet exactly as long as **border heights are a symmetric function of the two vertices that share the border** (rule 2.4).

### 2.1 Roof types

| Type | Profile | Rise (floors) | Pitch | Built from |
|---|---|---|---|---|
| Gable (A) | ridge along the long axis, vertical gable wall at both ends | 0.9 to 1.2 | ~45 deg | existing `gable` bits |
| Steep gable | same, tall | 1.5 to 1.9 | ~60 deg | rise multiplier |
| Hip | pyramid or ridge with hip ends | 0.8 to 1.05 | ~38 deg | existing |
| Half-hip (jerkinhead) | gable with a small hipped triangle clipped off the top 30 percent of the gable end | 1.0 | mixed | gable end wall truncated at 0.7 R; hip plane from the cut down to eave |
| Flat terrace | flat deck at floor level +0, parapet 0.35 P high (or rail), optional hatch or chimney | 0 | flat | new `terrace` mode, see 2.3 |
| Lean-to (shed) | one slope rising towards a taller wall; only allowed against a taller wall | 0.5 to 0.7 | ~25 deg | single plane: border towards the taller wall at height h_wall - 0.25 floors, eave on the opposite border |
| Spire (tower) | pyramid with rise 1.8 to 2.6 over a 1-vertex footprint | 1.8 to 2.6 | ~65 deg | hip with raised apex, only for isolated top vertices, see 2.2 |
| Mansard | two-pitch (steep lower band, shallow upper); lower band 0.55 floors at 70 deg, upper 0.3 at 25 deg, flat cap optional | 0.85 | mixed | piecewise profile in `h` |
| Shoulder gable [O study 4] | gable whose street-facing end wall rises 0.25 P above the roof edge as a stepped parapet (two steps), chimney stands on the shoulder | 1.0 | ~45 deg | gable end wall extended; parapet cap in ridge-cap material |
| Tower cone [O study 3, R6] | 6- or 8-sided cone over a one-vertex tower, finial on top; wall gets a thin band every 2 floors; a 2-cell-wide tower face carries 4 to 5 window columns | 1.6 to 2.2 | ~60 deg | spire row; roof is built from the corner heights of the 4 cells around the vertex |
| Bend ridge [O study 2] | on a curved run, ridge follows the relaxed grid line; courses fan with the cell width | as gable | | inherent in the per-vertex height field, just keep the per-vertex ridge, do not straighten |
| Gambrel (barn) | gable with a break at 50 percent of width, outer 70 deg, inner 30 deg | 1.1 | mixed | piecewise profile along the cross-section |

Pitch is the same for all roof corners of one building, with one exception: dormer roofs and lean-tos.

### 2.2 When each type is chosen
Use **local occupancy** of the building's vertices, evaluated at the top level of each vertex (top floor count `H(v)`) and the 4 neighbour states. Evaluate in this priority order (first match wins; priority numbers are explicit so they can be re-tuned in one table).

| Pri | Condition (at a roof corner of vertex v with height H) | Result |
|---|---|---|
| 100 | A neighbouring building vertex in the **same building** has height H+1 or more on the border (a taller wall will stand there) | **Terrace**: flat deck, coping band and thin iron rail along the open sides; never a slope into that wall (rule 2.3). [O study 9] Terrace is **only** chosen by this row; a lone building never gets a flat roof [O study 7] |
| 90 | Lone vertex (no building neighbours at this level) and `hash(v) % 7 == 0` and H >= 2 | **Tower cone with finial**; wall bands every 2 floors; 1-cell tower of 3 to 5 floors is a first-class type [O study 3] |
| 80 | Lone vertex or end vertex of a straight run (1 neighbour) | **Gable** along the run axis (steep gable if `hash(b) % 5 == 0`) or half-hip if `hash % 4 == 0` |
| 70 | Corner vertex of an L (2 perpendicular neighbours) | **Hip ridge**: the two ridges meet at the corner with one hip line running outwards |
| 60 | Interior vertex of a straight run | **Ridge** continuing the neighbours' ridge (same type as the run) |
| 50 | T or X junction | Hip on the arms, ridge on the main axis; pick the longest run as main (tie broken by lower vertex id) |
| 85 | Wide hall: 2 cells wide, run >= 2 [O study 5] | one wide **gable** (ridge along the long axis) or half-hip |
| 75 | End vertex of a row on a street side [O study 4, revised R2]: `hash % 3 == 0`; for a 1-cell house with street frontage `hash % 4 != 0` (3 in 4) | **Shoulder gable** |
| 72 | A row of 3+ 1-cell houses on a street, each its own vertex [O study 1] | **Perpendicular gables**: each cell gets its own small gable with ridge across the run, chimney on every second party wall |
| 40 | 2x2 block of vertices (all four same height) | **Hip pyramid** (or mansard if building style says mansard) |
| 30 | Otherwise | Hip |

Building style (section 4.4) may override the family: a `cottage` building uses gable/half-hip, a `townhouse` uses mansard and terrace, a `barn` uses gambrel. Families only replace the type in rows 80 to 30; rows 100 and 90 always win.

### 2.3 The step rule (user requirement)
> Where a lower section meets a taller one, the lower roof is flat or a terrace (with parapet or rail), never sloping up into the taller wall.

Definition: a **step edge** is a border between two vertices u, v of the same building (or of different buildings sharing a wall) where `H(u) < H(v)`, measured as the number of floors. Rules:
1. The cell level that is the top floor of u is the **terrace level**. Its roof corner towards v uses `mode = terrace`: the deck is flat at the floor ceiling height (z = H(u) * FLOOR_HEIGHT), no shingles; the tall wall of v rises straight out of the deck.
2. The whole roof corner of u becomes a terrace when **any** border of that corner is a step edge (a terrace is flat all over, so there is no discontinuity inside the corner). Neighbouring corners of u with no step edge keep their own roof; the seam between a terrace corner and a sloped corner of the same vertex row is closed by a short rake wall (gable end wall, existing `gableWall`) or by the parapet.
3. **Coping band [O study 9, 13]**: every terrace edge facing open space gets a rounded cap band (0.1 P high, 0.14 P overhang) in the roof-cap material, a thin cream line under it, then the railing. Default is railing (70 percent); parapet (30 percent) is our variant [D]. Parapet: 0.35 P high, 0.05 P thick, plaster with a rounded timber or stone cap, only on borders towards **empty** space or lower roofs. No parapet on the border to the taller wall. Rail (default, thin dark iron posts and one top rail in Iron #3C3A48 [O study 9]; timber variant in 30 percent [D]): posts every quarter border with a top and mid rail, thin so it costs about 40 triangles per border.
4. Terrace props [O study 10]: about 1 per cell of deck (hash): potted topiary, bench, barrel, mailbox, hatch box, chimney stack, clothes line (decoration pass, section 7). The deck itself is cobble paving (our plinth stone), not plaster.
5. Where the tall wall of v borders the terrace, one door-height opening (balcony door) is allowed on the tall wall at the terrace level (section 3.3). Stairs between terrace levels: see 2.6.
6. Terrace overrides roof type, rise and gable bits. Tests (section 8, stage 1): for every cell pair with `H(u) < H(v)`, no roof triangle of u rises above `z_deck(u) + parapet`.

Sketch (side view):
```
before (bug)              after
      /|                        |  tall wall
     / |                  ______|
    /  |  low roof       |__\_/_|  low = flat terrace with parapet
   /___|
```

Arcade piece [O study 12]: the ground floor under a terrace whose lower section is 2+ cells long may be built as an **arcade wall**: 2 to 4 rounded arches (1 cell wide, door tall, dark recess), a few small windows, plain plaster above. Weight 25 percent for such sections.

### 2.4 Border-height continuity rule (no cracks)
Per-vertex rise and per-building pitch are allowed if and only if every shared border is built from a symmetric function:
- ridge height at border (u,v): `R(u,v) = 0.5 * (rise(u) + rise(v))`
- eave: 0, flare unchanged; terrace: `Z = H(u) * FLOOR_HEIGHT` (identical from both sides, because only the lower vertex builds a deck)
- the ridge position (fB, fC, fD) tables stay as in `roofSurface`; only `RM` becomes `R(u,v)` per border.
- `rise(v) = ROOF_RISE * lerp(0.8, 1.2, hash(v, 'rise'))` for gable/hip; steep gable and spire use their own `rise` table and must equal for both vertices of a ridge (a ridge run takes the minimum of its vertices' rises, computed on the building graph so it is symmetric).

### 2.5 Overhangs, eaves, jetties
| Feature | Rule |
|---|---|
| Eave overhang | 0.055 m now. Vary per building: 0.04 to 0.10 m (`style.eave`). |
| Jetty (upper floor overhang) | Optional on townhouse style: floor 2+ wall pushed out 0.07 P on **street-facing** walls only, supported by 3 timber brackets per cell edge. Skip when the wall below has a door. |
| Chamfered corners [O study 30] | rule for all new parts: wall corners, tower shafts, terrace edges are bevelled or rounded to follow the relaxed grid; never a sharp box corner | |
| Rake board / bargeboard | gable ends: plain board, notched board, or carved scalloped board (3 styles, hash) |
| Dropped eave over a porch | see 3.3 |

### 2.6 Stairs, balconies, arches and bridges
All four are **occupancy-driven add-ons** run in the decoration pass (priority-based, deterministic), not new corner-state patterns. Each needs only the existing occupancy lookup.

| Add-on | Condition | Form |
|---|---|---|
| Outside stair | Two adjacent vertices differ by exactly 1 floor on a wall facing the open meadow or street (not road) and the lower one is the terrace (2.3) | Stone stair [O study 11] along the wall, 0.9 P wide, rail in Iron; a switchback of two flights when the rise is more than 0.9 floor, otherwise one straight flight; ends on the terrace edge through a gap in the rail (not a timber stair). Not allowed over a door; the door of the lower floor moves to the next free slot |
| Balcony [R5, O2 N3] | Upper-floor wall (floor >= 2), facing open space or road, no building within one cell on that side, `hash(slot) % 3 == 0`, width >= 1 cell | **Default (90 percent): recessed arch niche** cut into the wall (1 cell wide, 1.5 P high, 0.35 P deep), small deck inside, iron rail, cap band at the sill, balcony door at the back; **rare variant (10 percent): projecting timber platform** 0.55 P deep, slab 0.07 P thick, 2 brackets, rail. Balcony door replaces the centre window |
| Arch bridge | Two buildings of the same style group separated by exactly one **non-road** empty vertex at level 2 or higher, both with height >= 3, and the gap is not a street | Upper floors continue across the gap as a half-timber bridge with an arch underneath (arch opening 1.4 P wide, 1.8 P high, rounded stone voussoir ring). Skipped over roads (walkers need clear sidewalk) |
| Covered passage (road arch) | A building cell sits over a road vertex at level 2+ (only if the editor lets the player build above roads; otherwise skip) | Same arch, wider |
| Awning arch | Shopfront door | Existing awning, plus round-topped variant |

Initial scope: stairs and balconies in stage 4; arch bridge in stage 5 (needs occupancy rule for gaps).

## 3. Openings

All sizes are in P (person height 0.25 m) and clamp to the floor height 2.6 P. Windows are placed in a **wall slot** (one wall arm of one cell, width about 3.4 P half-edge). A cell wall of width w has `n = max(1, floor(w / 1.6 P))` positions.

### 3.1 Window catalogue

| Id | Name | Size W x H (P) | Frame and glazing | Weight | Notes |
|---|---|---|---|---|---|
| W1 | Cross-mullion | 0.8 x 0.95 | timber frame, 2x2 panes | **55** (R4: about 75 percent of windows in the larger sample are 2x2 [O2 N2]) | default |
| W2 | Tall narrow | 0.5 x 1.1 | 1x3 panes | 10 (R4) | used in pairs |
| W3 | Wide ribbon | 1.5 x 0.75 | 4x2 panes, timber mullions | 8 | ground floor and shops |
| W4 | Arched | 0.75 x 1.15 | round top, stone ring, 2x3 panes with a fan light | 10 | ground floor; matches arched doors |
| W5 | Round (porthole) | 0.55 dia | timber ring, 4 spokes | 5 | gables and attics |
| W6 | Small square | 0.45 x 0.45 | 1 pane, thick sill | 8 | stair landings, bathrooms |
| W7 | Bay window | 1.3 W x 0.95 H, projects 0.4 P | 3 faces (front, two 45 deg sides), small hip roof | 6 | ground and first floor, needs 1+ free cell side |
| W8 | Oriel | as bay, on first floor, corbelled | upper only | 3 | |
| W9 | Shuttered | W1 or W2 with 2 shutter leaves each 0.25 wide | shutter from palette (Shutter sage, Terracotta, Slate) | 12 | |
| W10 | Attic | 0.45 x 0.45 under the roof, in a dormer or gable | round or small square | 8 | gables and dormers |
| W11 | Skylight | 0.7 x 0.5 on the roof | flat in the plane, timber frame | 3 | |
| W13 | Diamond | 0.45 x 0.45 rotated 45 deg, 1 pane, timber frame | 8 (R4) | gable peak on about half of street gables [O study 17] |
| W12 | Display (shop) | 1.9 x 0.95 | big pane, 2 mullions, timber sill with crate | n/a | shop ground floor |

Study note [O study 21]: flower boxes, awnings and mullion variety are **not** observed; they are our own additions [D], kept at lower rates (flower box 20 percent, not 35) so the wall rhythm stays readable. Night shutter slits [O study 20]: render a thin shutter colour strip beside lit windows at night only.

Add-ons for W1, W2, W4, W9 (independent hash): flower box (0.12 P high, along the sill, 35 percent on first floor and above, 15 percent on ground), window head (timber lintel or stone arch, 50 percent), stone sill (existing), lit curtains (night glow colour per window, see 6).

### 3.2 Placement rules
1. **Per floor family.** Each building picks a **window rhythm** (see below); every floor uses the same rhythm family with stagger (x-offset up to 0.2 of the spacing) on upper floors for a hand-made feel.
2. **Per wall width.**

| Wall slot width | Ground floor | Upper floors |
|---|---|---|
| < 1.6 P (narrow) | door or one W6/W2 | one W2 or W1 |
| 1.6 to 3.2 P (one cell) | door + window, or 1 wide window (W3/W4/W7) | 1 window (W1/W2/W9) or pair of W2 |
| 3.2 to 5.0 P (wide) | door + window, or two windows with centre door | 2 windows, or W3 ribbon |
| >= 5 P | door centred + two windows (symmetrical), or shop | 3 windows (W1/W9) or 2 + balcony |

3. **Observed baseline [O study 14, 15]:** one window type dominates; spacing is regular and aligned across floors; 2 to 3 windows per floor per facade of 2 cells, 1 per narrow house, towers 1 to 2 per visible face. Use it as the default, then layer rarer types on top by weight (our variety, [D]). **Density: no bare walls.** Every wall slot of every floor that faces open space or road must contain at least one **feature**: a window, door, shutter pair, plaque, fake window (painted shutter on plaster for walls that must stay blind), vent, lantern bracket, or flower trellis. Minimum features per metre of facade: ground floor 0.35 per 1 P of width, upper floors 0.3 (rounded up). Test in stage 2: for every exposed wall slot, `features.length >= 1`.
4. **Wall course texture [O study 19, 25]:** the study shows plain wall areas stay alive through brick or stone course lines with per-block tone variation. Porchlight plaster panels are flat, so add a subtle **plaster block tone** (vertex-colour variation +/- 6 percent in 0.4 P patches) and an optional timber band per floor; this lowers the feature minimum from the rule below by one on ground floors. [D]
4a. **Blind rules (existing, keep).** No windows on walls that touch or face a building within one cell. Blind walls instead get one of: a **chimney breast** (stone column projecting 0.08 P), a **timber frame diagonal**, a **fake shutter**, a **plaque**, or a **ladder or trellis**. Never an empty wall.
5. **Gables.** Every gable end gets exactly one of W5 (round), W10 (attic), or a louvred vent triangle; a gable on the street side gets a second feature (small balcony or hay door) with probability 0.2.
6. **Alignment.** Upper-floor windows may centre over ground windows (60 percent) or be offset (40 percent), never over a door in the same slot unless it is a balcony door.
7. **Window rhythm families (per building style)**:
   - *Ordered*: windows centred, equal spacing (townhouse, shop row).
   - *Cottage*: mixed widths, one big, one small, staggered (default).
   - *Gabled*: single window per floor, centred, with attic round on the gable.

### 3.3 Doors and shopfronts

| Id | Name | Size W x H (P) | Detail | Weight |
|---|---|---|---|---|
| D1 | Plank door | 0.9 x 1.3 | existing arched plank with straps | 25 |
| D2 | Double door | 1.5 x 1.35 | two leaves, stone arch above | 6 (cell width >= 5 P) |
| D3 | Half door (Dutch) | 0.9 x 1.3, split | top and bottom leaf | 5 |
| D4 | Glazed door | 0.9 x 1.3 | 4-pane window in the upper half | 20 (R4, seen in the street-level shot) |
| D5 | Porch door | D1 + gabled porch on 2 posts (1.5 P wide, 0.7 P deep), stone step, roof in shingle style | 12 | |
| D6 | Stoop door | D1 with 2 to 3 stone steps (0.4 P high) and iron rail | 8 | |
| D7 | Round-top door in a stone surround | for ground floors with stone plinth | 8 | |
| G1 | Garage | existing 1.9 x 1.3 | keep | per household |
| S1 | Shopfront | existing | with awning | shops |
| S2 | Shopfront arched | big arched window and half-round awning | 40 percent of shops |
| S3 | Shop with sign | S1 or S2 plus hanging sign bracket (see 6) | 60 percent of shops |

Round wall lamp [O study 16]: every ground-floor door gets a round lamp bracket on the wall beside it (emissive at night). Arched passage [O study 18]: a door-tall dark arch cut through the ground floor, 1 per 6 to 10 cells of frontage on buildings with 2+ cells of width, replaces the door slot.

Balcony door (upper floors, 0.8 x 1.25 P) used only with a balcony or terrace. Doors face sidewalks only; garages street only (existing rule).

## 4. Roofing

### 4.1 Shingle styles
Each building gets one shingle style (rarely a different style on dormers or porches, see 4.4). All use the existing `tile()` function with different outline rings and layout parameters, so the cost per tile stays the same (about 14 triangles; the overhang counts).

| Id | Style | Outline | Layout | Course exposure | Weight |
|---|---|---|---|---|---|
| T1 | Scalloped (current) | rounded lower corners | straight courses, 5 per quad | 1.0 | 22 |
| T2 | Fish scale | round semicircle bottom | alternate courses offset by half a tile | 0.9 | 18 |
| T3 | Square slate | square, small chamfer | straight, tight joints, wider tiles (0.8x count) | 1.1 | 20 |
| T4 | Rounded tile (barrel) | half-pipe ridges: 2 triangles per tile with a bump profile (z + 0.01 sin) | columns of curved pan tiles | 1.0 | 15 |
| T5 | Wood shake | irregular width and length, ragged bottom edge (3 jitter points), thicker, less uniform tone | straight with 20 percent jitter | 1.2 | 15 |
| T6 | Diamond | rotated square | 45 deg lattice (courses at half-offset in both axes) | 0.9 | 5 |
| T7 | Mossy slate | T1 with moss tint on 15 percent of tiles | | | 5 |

Fish scale and diamond need only a different `ring` array and an offset per course (`(course & 1) * 0.5 * width`). Barrel uses the same ring with an extra middle vertex lifted by 0.012 m.

### 4.2 Ridge and edge treatments (one per building)

| Id | Ridge | Edge (rake and eave) |
|---|---|---|
| R1 | Rounded cap (existing) | timber fascia (existing) |
| R2 | Overlapping cap tiles (each tile cap is a separate small dome, spacing 0.1 P) | plain thin eave line |
| R3 | Crest board with notches (zigzag) | notched fascia |
| R4 | Straw-like roll (thicker rounded cylinder, 8-sided) | none (soft edge, for shake roofs) |
| R5 | Finial at each gable apex (small turned post and ball) | carved bargeboard |
| R6 | Terracotta ridge cap (in Terracotta, on slate roofs) | stone verge |

Hip lines use the same cap as the ridge. Terrace: parapet cap in the same material as the ridge cap.

### 4.3 Chimneys
Current: 1 per building. New: count `1`, plus `1` when the building has 4 or more cells; position at a **gable-end wall or shoulder, or a party wall between row houses** [O study 27], never mid-slope; about 40 percent of row houses, so 1 stack per 2 to 3 houses [R3, O2 N6]; chimney takes the wall tone with a thin cap.

| Id | Shape | Cap |
|---|---|---|
| C1 | Stone stack (existing) | terracotta cap |
| C2 | Brick stack, wider, 3 setback courses | slab cap with two pots |
| C3 | Tall thin stack with 2 flue pots (cottage) | |
| C4 | Gable-end chimney (stone breast up the whole wall, stepped weathering at the roof) | |
| C5 | Cylindrical pot stack on terrace | |
Smoke: only at night/evening (later; hook in section 6).

### 4.4 Dormers

| Id | Type | Roof | Face width | Notes |
|---|---|---|---|---|
| M1 | Gabled (current) | gable | 0.6 P | |
| M2 | Hipped | hip | 0.6 P | |
| M3 | Shed | one slope | 0.8 P | wide |
| M4 | Eyebrow | curved (3 courses) | 1.0 P | no window frame, just a slit |
| M5 | Wall dormer | vertical continuation of the wall with its own gable (gabled, 1.2 P) | on steep and gable | |
| M6 | Skylight | W11 | | no mass |

Placement: only on slopes of area >= 1 cell facing open space; spacing at least 1.4 P between dormers; at most one per cell edge, at most two per building side; types by building style; probability by roof pitch (steep: 0.5, gable: 0.35, hip: 0.25, terrace: 0).

## 5. Colour and material

### 5.1 Variation scopes (per building, block, random)

| Scope | What varies | Source |
|---|---|---|
| **Building** (connected component, key = anchor vertex id) | roof family, shingle style, ridge treatment, wall palette, roof colour, shutter colour, timber tone, window rhythm, chimney type, building style | hash(anchorVertex, tag) |
| **Group / block** (connected buildings after merging same-palette neighbours, or buildings within 2 cells of each other: a "street group") | palette ensemble: all buildings in a group pick from a shared **ensemble** of 3 palette rows, so a street is harmonious; a block repeats the roof colour at most twice | hash(groupId, tag), groupId = min anchor vertex id of buildings within the group |
| **Per vertex** | rise, ridge height (within +/- 20 percent), wall plaster tone (existing), timber tone offset | hash(vertex id) |
| **Per cell / slot** | window and door type, flower boxes, small props, stone tone, tile tone | hash(quad id, slot id) |
| **Random** | rare accents: a pink shutter, a green door, a moss roof; each accent needs a gate (weights in 5.3) | hash(anchor vertex, 'accent') |

The existing "one slate blue per building" becomes "one roof colour per building from a weighted palette".

### 5.1a Study guidance on colour [O study 8, 22 to 26]
- The reference game keeps **roofs in one warm family** and moves all variety into walls. Porchlight's roof family is slate blue (our own direction), so: **roof palette is dominant-plus-accents**: Slate Blue family (3 shades: Slate Blue, Deep Slate, Teal Slate) about 70 percent of buildings, other roofs (terracotta, clay, plum, moss, shake) about 30 percent total, concentrated in accent districts. This is less random than the table weights below suggest; apply the district bias in 5.3 first.
- **Walls carry the variety**: weight toward our existing cream family (45 percent) and add accent hues in soft versions of the study's rainbow (Butter, Peach, Blush, Sage plaster, Sky wash, Clay). We do not use the study's fully saturated hues; keep value within our soft palette.
- **Civic/white**: 20 to 25 percent of tall or wide buildings (towers, halls, arcades) use the Chalk or Cream wall with stone-coloured banding [O study 22].
- **Two-tone floors**: 1 in 6 multi-floor buildings change wall family at a band above floor 1 [O study 24] (already 25 percent below; lower it to 17 percent).
- **Trim**: one neutral (cream trim and cream thin eave line) plus a darker tone of the wall for bands; timber stays our orange. [O study 26, D for our timber]
- **Clustering [O study 23]**: see 5.3, district hue bias.

### 5.2 Named palettes
All values are Porchlight's own and stay within the existing style direction: cream plaster, orange timber, slate-blue and stone-grey, small terracotta accents. A palette row = wall family, trim (timber), roof colour, accent (door and shutters). Roof colours are three tones (main, light, dark) for the per-tile jitter.

**Wall families** (replace per-vertex hash among 4 tones; each family has 3 tones within 6 percent value of each other):

| Name | Tones | Notes |
|---|---|---|
| Cream (existing) | #FFF3D6 / #FBEACB / #FFFAEA | default, weight 40 |
| Oat | #F6E4C0 / #EED9AE / #FAEBCE | weight 15 |
| Chalk | #F4F1E6 / #E9E6D8 / #FBF8EE | cool white, weight 10 |
| Butter | #FBE8A6 / #F5DC90 / #FFF0B8 | weight 8 |
| Peach | #F6D2B0 / #EEC09A / #FBDFC4 | weight 8 |
| Blush | #EFC6BD / #E6B2A8 / #F6D6CE | weight 5 |
| Sage plaster | #D5DDB8 / #C7D1A6 / #E0E7C8 | weight 6 |
| Sky wash | #CFE0E4 / #BDD3DA / #DCEAEE | weight 5 |
| Clay | #E6B891 / #D9A579 / #EEC8A6 | weight 3 (accent) |

**Roof colours** (3 tones each: main / light / dark):

| Name | Main | Light | Dark | Weight |
|---|---|---|---|---|
| Slate Blue (existing) | #6C82BA | #7A8EC4 | #6076B0 | 30 |
| Deep Slate | #55658F | #657699 | #485680 | 12 |
| Teal Slate | #5E8E94 | #6EA0A6 | #507C82 | 10 |
| Terracotta | #B5573F | #C46A50 | #A04A34 | 14 |
| Sunbaked Clay | #CC7A4A | #D88C5C | #B8693C | 8 |
| Moss Green | #6D8A58 | #7D9C68 | #5E7A4A | 6 |
| Plum | #7A5F7A | #8A6F8A | #6B526B | 6 |
| Ochre Shake (shake only) | #A8895A | #B89A68 | #957849 | 6 |
| Weathered Grey (shake only) | #8A8A8C | #9A9A9C | #7A7A7E | 4 |
| Honey Thatch (roll ridge) | #D4A859 | #E0B96C | #C09646 | 4 |

Harmony rules:
- Hard exclusions: Plum roof never with Blush or Peach walls; Terracotta roof never with Clay walls; Moss never with Sage walls.
- Weighted pairing matrix: cool roofs (Slate, Deep Slate, Teal) pair with warm walls (Cream, Oat, Butter, Peach, Blush) at weight x1.5, and with cool walls (Chalk, Sky wash, Sage) at x0.6; warm roofs (Terracotta, Clay, Honey) pair with Cream, Oat, Chalk, Sky wash, Sage at x1.5 and with Peach, Blush, Clay at x0.4.
- Shake and thatch shingle styles restrict roof colours to Ochre Shake, Weathered Grey, Honey Thatch and Moss.

**Timber tones** (per building): Timber (#D99552), Honey (#E8B774), Walnut (#9A6035), Slate-painted (#6C7E9C, with cool roofs only), Cream-painted (#F3E6C8). Weights 50 / 20 / 15 / 8 / 7.

**Accent (door and shutters)**: Sage #7D9A86 (30), Terracotta #B5573F (20), Oak #9A6035 (20), Slate #6C82BA (12), Mustard #D8A94B (8), Rose #C9776E (6), Teal #4E8A8E (4).

**Stone**: Stone (#94ADDA, existing), Warm stone #B8AE9A (weight 20, with warm roofs), Dark river stone #7C8CA8 (weight 10).

### 5.3 Choosing colours: ensembles
- A **group ensemble** is a list of 3 roof colours, 3 wall families, 2 timber tones chosen by `hash(groupId)` through the pairing matrix.
- Each building in the group then picks from the ensemble by `hash(anchor)`, with the rule that two **adjacent** buildings (shared wall or across a sidewalk) must differ in roof colour OR wall family (not both equal). Resolve by trying the picks in hash order until the rule holds; if none, accept the first.
- Same colour allowed when buildings are connected in the same component (one building).
- **District hue bias [O study 23]**: partition the map into districts by coarse cell hash (cells of about 5 x 5 vertices, key = hash of the coarse cell). Each district picks a dominant wall family and roof colour; 65 percent of its buildings use them, 35 percent pick from the group ensemble. This gives clustered streets (a red street, a blue street) that still change at district edges, with no dependence on neighbours' choices. District borders are fixed by coordinates, so editing never recolours a district.
- Accent roll: 6 percent of buildings get a random accent (swap one element for a palette entry outside the ensemble).
- Night: windows keep Lamp Glow; wall tones don't change.

## 6. Selection logic (deterministic, flicker-free)

### 6.1 Seeds
- `anchor(building)` = lowest vertex id in the connected component of building vertices (3D: any level in the stack at that vertex). Vertex ids are fixed by the grid, so the anchor is stable unless the component changes.
- `hash(a, b)` = existing `grid/rng.hash`; `rnd(a,b)` in `kit.ts`. Introduce tag constants (`TAG.ROOF`, `TAG.SHINGLE`, ...) mixed into the second argument so unrelated choices are independent.
- **Rule: no choice depends on a neighbour's choice**, only on (a) occupancy (heights and corner states, which are inputs to the kit anyway) and (b) hash seeds from anchor, vertex, group and slot ids. The exceptions are the explicit repair rules (adjacent roof colour or wall family, 5.3), which depend only on **anchors**, not on mutable state.

### 6.2 Allocation per scope

| Choice | Scope | Key |
|---|---|---|
| Building style (cottage, townhouse, barn, tower) | building | hash(anchor) and occupancy (height >= 3: townhouse or tower, long run >= 4: barn or townhouse, else cottage) |
| Roof type family | building, overridden by occupancy | 2.2 |
| Roof colour, shingle style, ridge treatment | building | hash(anchor) via ensemble |
| Wall family | building | hash(anchor), plus 17 percent chance (1 in 6 per study 24) that the building has a second wall family from a band above floor 1 (two-tone houses), by hash(anchor, floor) |
| Ground-floor treatment (stone plinth or plaster ground floor or brick) | building | hash(anchor) |
| Window type, door type | slot | priority list below |
| Rise, tone jitter | vertex | hash(vertex) |

### 6.3 Priority-based opening choice
Within a wall slot, evaluate **candidate features in priority order**; each candidate has a condition (geometry and occupancy) and weight; choose the best passing candidate whose deterministic roll succeeds, else fall to the next. Example for an upper-floor slot of width one cell facing open space:

| Pri | Candidate | Condition | Roll |
|---|---|---|---|
| 100 | Balcony door | terrace or balcony present at this floor and slot | always |
| 90 | Bay or oriel | free side, ground or first floor, width >= 3.2 P | hash % 100 < 8 |
| 80 | Pair of W2 | width >= 3.2 P | < 20 |
| 70 | W9 shuttered | building accent palette has shutters | < 30 |
| 60 | W1 | | always |
| 10 | Fake window or plaque | fallback if geometry fails | always |

Rolls use `rnd(hash(slotId), TAG.OPENING)`, so a given slot never flickers. A change of a neighbour that makes a wall blind simply switches that slot to the blind list (4 in 3.2) and back; nothing else changes.

### 6.4 Reroll stability tests
1. Changing a vertex outside a building's component never changes that building's style, colours or slot features.
2. Adding a vertex to a building changes only: anchor-derived choices when the anchor changes (the new vertex has a lower id), and slots whose geometry changed. To limit visible rerolls, the **anchor of a component is the lowest vertex id but the style hash uses the anchor only when the component is created**; on merges the merged component keeps the style of the **older** (larger or earlier) component, defined as the one with the smaller anchor. Test: build one house, record style, add a neighbouring house (higher id anchor): first house's style unchanged.
3. Removing a vertex keeps the component's style if the anchor survives; if the anchor is removed, the new anchor's hash applies (accepted rare reroll).

## 7. Detail density and decoration hooks
A separate pass produces a list of `Decor { kind, slotRef, anchor point, normal, size, seed }` from the final structure. Later work (lighting, animation, sound) subscribes by `kind`.

| Kind | Placement | Material and size | Hook |
|---|---|---|---|
| FlowerBox | below window sill | 0.12 P high; flower tufts, 3 colours from Blush, Mustard, Rose; 12 tris | sway shader later |
| PottedPlant | terrace corners, door step | cone pot + sphere leaves, 24 tris | |
| WallLamp | beside door, 1 per building | bracket + glass sphere, emissive at night | `LAMP` night glow; point lights are never used |
| HangingSign | shops, bracket at first floor | sign board 0.5 x 0.3 P, simple icon by shop type | text later |
| Washing line | between terrace parapets or wall to pole | 8 tris | gentle sway |
| Trellis and vine | blind walls (3.2 rule 4) | lattice quad + 12 leaf blobs | |
| Window curtain | in glass | light-yellow plane behind glass at night | night glow |
| Hatch / skylight | terrace | 12 tris | |
| Weather vane | spire or steep gable apex | 14 tris | rotate later |
| Bunting | between two buildings across a road/side street | line of triangles, 3 colours | festive hook |
| Bench or crate | by door, 1 in 8 | 20 tris | |
| Chimney smoke | chimney top | quad sprite (later) | at night |

Density rule: each building has a **decoration budget** of `ceil(area / 2)` items, filled in priority order: lamp, flower boxes, sign (shops), plant, other. Never place a decor over an opening, a stair or a crossing.

## 8. Performance budget

Current budget: draw calls <= 150, visible triangles <= 300k; dense town 250k triangles and 112 calls. The new features must fit with at most **+15 percent triangles** at street level.

### 8.1 Triangles per part (detail copy)

| Part | Triangles |
|---|---|
| Shingle tile (T1, T3, T5) | 14 |
| Fish scale (T2) | 18 |
| Barrel tile (T4) | 16 |
| Diamond (T6) | 12 |
| Ridge cap piece | 16 |
| Parapet per border | 40 |
| Rail per border | 40 |
| Terrace deck per corner | 8 (no tiles: saves about 150 per corner vs a shingled roof) |
| Window W1 | ~60 (existing) ; W4 arched ~90; W7 bay ~160; W5 round ~70 |
| Door D5 porch | ~220 |
| Balcony | ~120 |
| Stair (6 steps) | ~100 |
| Arch bridge | ~400 |
| Flower box | 12 |
| Dormer | ~300 (existing) |

Terraces replace shingled roofs for one corner of the lower building, so they reduce the count in the issue case (hundreds of tiles go away).

### 8.2 Rules
1. Everything stays in the per-chunk merged vertex-colour mesh (one material). New shapes are procedural parts in `kit.ts`/`roof.ts`/`walls.ts`; no textures.
2. **Instancing candidates** (only if the triangle budget breaks): chimney, flower box, lamps, pots, finials, and weather vanes are the same geometry repeated; these can move to InstancedMesh with per-instance tint. Not before.
3. **LOD**: the light copy gets for each new feature: terrace = flat quad plus parapet band (2 quads per border); shingle styles = flat cells with baked tone, row offset applied (fish scale rows alternate a half-cell); dormers = tinted wedge; bay windows and balconies = a slab quad; stairs = a ramp quad; arch bridge = box with a dark arch patch; window types = flat frames (as now); decor drops entirely except lamps.
4. Border continuity holds in the LOD copy (shared function).
5. Chunk rebuild cost: no feature may scan outside the chunk and its one-cell halo.
6. Budget gate: after each stage, run the dense town scene; fail if triangles > 300k or draw calls > 150, or frame time on the reference laptop > 16.6 ms at the default camera.

## 9. Implementation plan

Order is by visual payoff per effort. Each stage is small, tested, and ships with screenshots. The coding agent should keep the existing unit tests (`modules.test.ts`) green, add the tests listed, and put every new numeric value in `src/config.ts`.

Standard screenshot set (from the existing style-shots script): **A** lone house, **B** 2x1 row, **C** L-shape, **D** a 3-floor tower with a 1-floor annex (the issue case), **E** a street of 8 mixed buildings from the default camera, **F** same street at street level, **G** same street at night. A stage lists which of A to G must be re-shot and compared with the previous stage.

### Stage 1: Step rule and terraces (user requirement, highest priority)
**Addendum R1 (larger sample): terraces stack.** Add the 3-level staircase test (heights 1, 2, 3): both lower levels flat with coping band and rail, no sloped roof touching a taller wall. No other change.
- Also add the coping band, thin iron rail, cobble deck and 1 prop per cell (study 9, 10, 13). Implement `terrace` mode in `roofSurface` and `roofCorner` (flat deck at floor height, parapet or rail), selected by the step-edge rule (2.3); roof corner heights unchanged elsewhere; add symmetric border heights (2.4) with per-building rise still constant.
- Acceptance: (1) test: for every cell where a neighbour vertex at the same building is taller, no roof geometry above the deck plus parapet; (2) test: border heights match between neighbouring cells (existing continuity test extended); (3) the issue screenshot scene (low annex beside a 2-3 floor block) shows flat terraces with parapets, no sloped roof touching the tall wall; (4) triangle count of scene D goes down.
- Screenshots: D before and after, A, B, C unchanged, E.

### Stage 2: Roof type variety
**Addendum R2 and R6 (larger sample): shoulder gables 1 in 3 overall and 3 in 4 on narrow 1-cell street houses; tower wall bands and 4 to 5 window columns on 2-cell faces.**
- Add roof families (shoulder gable, perpendicular row gables, wide hall, tower cone with finial, half-hip, steep gable, mansard, gambrel, lean-to) and the occupancy table (2.2); per-vertex rise; building style selection. Priority order inside this stage, by study frequency: shoulder gable and perpendicular row gables first, tower cone second, wide hall third, rest last.
- Acceptance: 8 lone houses in a row show at least 4 distinct silhouettes; a row of 4 houses on a bend shows a continuous curved ridge and perpendicular gables with chimneys at party walls; a 1-vertex tower of 4 floors gets a cone with finial and bands; no lone building has a flat roof; every roof type appears in the test scene at least once; continuity test passes with varied rise; a lean-to never appears without a taller wall; a spire only on lone vertices; no cracks at any seam (render an edge-seam debug view).
- Screenshots: A (x8 variants), B, C, D, E.

### Stage 3: Shingle styles, ridge and edge, chimneys, dormers
- T2 to T7, R2 to R6, C2 to C5, M2 to M6.
- Acceptance: a test street shows all 6 shingle styles; per-style triangle count is within the table in 8.1; LOD copy keeps each style's character (course offset and tone); dormers never overlap each other or chimneys (test: footprint disjoint).
- Screenshots: close crop of each shingle style at street camera, E and F.

### Stage 4: Palettes and ensembles
- Named palettes and pairing matrix (5.2), ensembles and district hue bias (5.3), two-tone floors at 17 percent, dominant slate-blue roof family (5.1a); move palette data to `src/config.ts`.
- Acceptance: determinism test (same layout gives identical colours across two builds); neighbour rule test (no adjacent buildings with identical roof and wall); distribution test over 1000 random anchors lands within 15 percent of the weights and shows at least 65 percent of buildings in a district with its dominant wall family; exclusions hold; harmony check by eye on E, F, G.
- Screenshots: E (day), G (night), a table of 12 houses.

### Stage 5: Openings and density
- Window catalogue (W1 to W13), door catalogue (D1 to D7, S2, S3) with round wall lamp and arched passage, plaster block tone, priority-based opening choice (6.3), blind-wall fillers. Baseline first: W1 dominant, regular rhythm, 2 to 3 windows per floor on 2-cell facades; rarer types second.
- Acceptance: no exposed wall slot has zero features (test over 200 random towns); no window on blind walls; every door faces a sidewalk, every garage a street; each window type appears in the sample street; triangle budget holds (8.2 gate).
- Screenshots: F (street level), close-ups of bay, arched, round, shuttered, porch, shop.

### Stage 6: Balconies, stairs, bridges, overhangs
- Add-ons from 2.6 with their conditions (switchback stairs, arcade piece), plus jettied townhouse floors.
- Acceptance: stair never starts over a door; balcony only with a free side; arch bridge only over a non-road gap and keeps the sidewalk clear (walkers' tests still pass); unit tests for each condition.
- Screenshots: a 3-floor townhouse row with balconies; stair beside a terrace; arch bridge.

### Stage 7: Decoration pass and polish
- Decor list and hooks (section 7), courtyard props (hedge, low stone wall, bench) [O study 29], night glow integration, LOD of decor, performance gate.
- Acceptance: decor never overlaps openings or stairs; per-building budget respected; draw calls and triangles within limits; 60 fps check on the dense town; lit-window and lamp glow look fine in G.
- Screenshots: E, F, G, plus a close-up of a decorated door.

## 10. Open questions (for Opus or the user)
1. Can the player build over roads at level 2+ (covered passages)? Stage 6 assumes not.
2. Should the player be able to choose the colour (as the reference genre allows) or stay automatic? This spec assumes automatic ensembles with a later per-building override.
3. Is a gambrel or mansard acceptable stylistically next to the slate-cottage reference? Weights can drop to 0 in one config table.

## Sources
- Extended sample: same 8 official screenshots mirrored on https://www.gog.com/en/game/townscaper, https://rawfury.com/games/townscaper/ and https://www.townscapergame.com/ (key art and screenshots); 2 review images from https://www.pcgamer.com/townscaper-review. Not stored in the repo.
- Visual study images: official Steam store screenshots via https://store.steampowered.com/api/appdetails?appids=1291340 (screenshots list), page https://store.steampowered.com/app/1291340/Townscaper/. Not stored in the repo.
- How Townscaper works: a story four games in the making (Game Developer): https://www.gamedeveloper.com/game-platforms/how-townscaper-works-a-story-four-games-in-the-making
- Using wave function collapse algorithm for dioramas (80.lv, Bad North talk summary): https://80.lv/articles/using-wave-function-collapse-algorithm-for-dioramas
- Townscaper review (PC Gamer): https://www.pcgamer.com/townscaper-review
- Townscaper beginner tips (GameRant), stair rules: https://gamerant.com/townscaper-beginner-tips/
- Townscaper on Steam (store description): https://store.steampowered.com/app/1291340/Townscaper/
- WFC and marching cubes for procedural buildings (HAW Hamburg thesis): https://users.informatik.haw-hamburg.de/~infwrb267/abschlussarbeiten/ba_westfalen.pdf
- Local: docs/style-reference/README.md, ref-01-cottage-kit.png, ref-02-cottage-kit.png, issue-sloped-low-roof.png
