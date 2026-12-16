# R14 catalogue review (2026-12-16)

Harness: `e2e/r14-catalogue.mjs` (scenes built by clicking the real tools, near/mid/far/plan shots at 1280x720, day; night for glass and stilt cases) and `e2e/r14-sheet.py` (one contact sheet per case). Shots and sheets live on the project mount in `/mnt/project-files/r14/catalogue/<world>/` (`<case>-<near|mid|far>-a<azimuth>.png`, `_sheet-<case>.jpg`, `_report*.json`); not in the repo.

## Run summary

| World | Mode | Cases | Shots |
|---|---|---|---|
| bay | full (near x4, mid x4, far x2, plan, night x3 for glass/stilt cases) | 79 | 875 |
| reddust, kelp, lantern, hearthmoor, oasis, frostfjord, cloudrest, wildwood | core subset (near a30/a210, mid a120, far a30) plus each world's special cases | 16 to 18 each (134 total) | 64 to 75 each (537 total) |

Building coverage: Bay exercises 17 of the 21 canonical building kinds (kinds 1, 2, 4, 5, 8, 10, 11, 13, 14, 16, 17, 20, 23, 26, 40, 53, 80), 51 ground kinds and about 2250 distinct template keys across both shards; every core world run exercises 12 building kinds. The four unexercised kinds are corner configurations that the click-built layouts never produce (they appear only with unusual vertex mixes); a random fuzz (`e2e/r14-fuzz.mjs`) is the better tool for those.

Case space in Bay: single house 1/2/3/5 floors, max tower, floors 1 to max in a line, mixed-height block, tower among low houses, pair/line3/line5/L3/L5/T/plus/2x2/block7/diagonal/gap/ring courtyards (ring1, ring2, with tree), shops (1f, 3f, row, alternating, stacked mixed, cluster), roads straight/bend (shallow, 90, sharp)/T/X/Y/star5/dead end/loops/roundabout/parallel, each bare and lined with houses, river straight/bend/T/source/lake, bridges (straight, bare, T, double), coast house/row, stilt house/row, piers (straight, T, with road and house, stilt houses), causeway, river mouth, slopes.

Special cases (world extras, 1 to 3 each): kelp tubes L1/L2/cross-levels, Hearthmoor fields, Frostfjord jetty and boats, Wildwood dens and dam river, Red Dust pad and pipeline, Lantern pagoda, Cloudrest rope bridges, Oasis foggara. Not covered (cut for time): kelp tube-over-house, tube-and-road, tube-stack, moon pool; Red Dust greenhouse and reactor; Wildwood dam close-up at night.

## Harness findings (fixed in the harness, not defects in the game)

- The first Bay run (by the previous agent) froze time at the first frame, so build-in animations never finished and houses appeared roofless (for example coast-house, house-gap1, house-diagonal). Fixed: scenes now run live for 3 s after building, then freeze. All shots listed here are from the fixed harness.
- Anchor: the island centre in Bay is already at level 5, so Raise could never apply there. Terrain cases now use a low flat anchor, but the ramp cases still mostly refuse (`noop` in `_report-*.json`): the natural hills break the level rules for a scripted ramp. Result: slope-ramp-*, slope-cliff-wall, slope-junction, slope-river-waterfall, slope-plateau-house, slope-hill-houses are effectively flat scenes. Slopes are still covered indirectly because Bay terrain is hilly (levels 1 to 5) under every scene, and no defects showed on those slopes. Follow-up: build slopes on a pre-flattened map, or drive levels via `occ.raise` before placing.
- `field` clicks are refused in Hearthmoor core runs (noop 12 and 16), so fields-strips and fields-beside-road show no fields. Follow-up: check the Field tool needs a site, or place via `w.fields`.
- Some "lined" cases have 1 to 3 house clicks refused (vertex next to another cell), and road-bend-sharp, road-star5 and road-X lose one or two road clicks (offscreen or rule refusals); road-loop-ring2 uses a non-adjacent ring so it shows isolated road pads. These shrink the cases but do not hide defects. road-Y and road-star5 show four-arm junctions, so a true 5-way junction is not reached on this grid by script.

## Defects by world

Severity: S1 visible at the default camera, S2 visible close-up, S3 minor.

### bay
No S1 found. The kit reads clean at all distances: roofs close on every footprint (L, T, ring, 2x2, plus), stilts, piers, banks, bridges, courtyards and the tower look tidy, and glass cases look right at night (pier-stilt-houses-night, stilt-house-night).
- S3: house-heights-mixed-block-near-a210 and -a30: the blue roof of a low block sits slightly proud of the terrace edge and has a hard corner where it meets the neighbour's terrace rail.
- S3: house-ring-courtyard-near-a210 and house-ring2-courtyard-near-a210: the courtyard is not visible from low azimuths (walls and roofs hide it), so only plan shots verify it.
- S3: road-two-parallel-near-a210: kerb and house terrace corners meet with a visible seam where two bends run side by side.
- S3: tube-less water cases (river-source, river-bend near-a210): bank stone height steps at the house corner meeting the water; not a gap.
- Not testable (harness): slopes under houses and roads, 5-way junctions (see above).

### reddust
- S2: coast-house-near-a30: the coast scene has no water (sand plain); the black glass windows read as solid black rectangles on the drum (very high contrast to the white roof).
- S3: pier-straight-near-a30: a bare thin copper plank on a flat tan plain with no landing, reads unfinished.
- S3: road-*-lined-near-a30: white roofs blow out to almost flat white at mid and far (house-L3, road-T-lined mid views), losing shingle and panel detail.

### kelp
- S2: tube-L1-near-a30 vs tube-L2-near-a30: both read at the same height over the sand, so the level difference is not legible from the default camera; tube-cross-levels shows the junction without a visible connector between level 1 and level 2.
- S3: house-1f-near-a30: the glass dome sits flat on a hard-edged slab roof; the dome base ring shows a thin gap line with the roof.
- S3: night shots of tubes (tube-L1-night, tube-L2-night): tube glass is nearly invisible against the dark sand, only ribs read.

### lantern
No S1. Curved tile roofs close on L, T, ring and block footprints; pagoda-tall and house-tower-max read well.
- S3: house-L3-near-a30 and house-ring-courtyard-near-a30: where two roof planes of different heights meet, the lower eave tucks into the upper wall with a visible dark notch.
- S3: pier-straight-near-a30: very pale water with the pier posts having no reflections or foam, reads flat.

### hearthmoor
- S2: fields-strips and fields-beside-road: no fields built (harness refusal, see above); unverified.
- S3: coast-house-near-a30: the stone wall courses end at the coast without a plinth against the beach.
- S3: house-1f-near-a30: thatch roof panels show a visible vertical seam through the middle.

### oasis
- S2: house-1f-near-a30: the parapet and wall stack is a bare box with almost no windows; at mid and far, the single-floor house reads as a flat slab on the ground.
- S3: pier-straight-near-a30 and coast-house-near-a30: no sea or pier is drawn (pale void plane); expected for a desert world but the void is washed out to near white.
- S3: house-tower-max-near-a30: the tower wall is one unbroken red cylinder with tiny dots; the top is cut by the frame at near distance, which is a camera issue.

### frostfjord
- S2: house-1f-near-a30, house-1f-near-a210, house-3f-near-a30: the white snow patches on the roof are large irregular blobs that read as holes through the roof, and the thatch/turf surface looks semi-transparent against the wall seams. Visible at mid (house-1f-mid-a120). Likely S1 if the default camera is this close.
- S2: house-3f-near-a210: the third floor is a flat dark box and the overhanging tier roofs are plain stripes; the upper tier has no windows.
- S3: coast-house-near-a30: the green turf roof reads very saturated against the snow.

### cloudrest
- S2: pier-straight-near-a30: no pier is built; the coast cliff edge is a rough brown wall that is not rounded or capped (hard sheared polygons), visible near the edge.
- S3: house-1f-near-a30: the grey roof is a single flat plane with no ridge cap; house-L3 shows the same.
- S3: rope-bridges-near-a30: the bridge deck is a flat tan strip over a flat blue pool with no ropes visible at this distance.

### wildwood
- S2: every near shot (house-*, road-*, den-cluster): dense trees and bushes sit between the camera and the dens or paths, hiding the scene content; den-cluster and house-1f barely show the animal dens (burrows are small mounds). Because the harness does not clear trees, dens and dam are hard to review.
- S3: bridge-straight-near-a30 and road-T-lined-near-a30: the stump-like tower at the bridge end has a flat top cut with no rounding.
- S3: dam-river-near-a30: the dam reads as a brown scribble beside the pond, no clear structure.

## Follow-ups
1. Make the harness clear trees (`planted` and scatter) for Wildwood, and add slope, field and 5-way junction cases that actually apply.
2. Add the missing special cases (kelp moon pool and tube over house, Red Dust greenhouse and reactor).
3. Game fixes for Opus to schedule: Frostfjord roof snow patches, Cloudrest cliff edge rounding, Kelp tube level legibility.
