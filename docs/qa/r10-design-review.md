# R10 design review: Hearthmoor and Frostfjord

Reviewer: Opus art-director pass, 2026-12-09, branch claude/project-thread-ctouf6. Generated island seed 7 (574 buildings), software GL, 1400x880.
Shots: `/mnt/project-files/r10/review/{hm,ff}-*.png` (about 56 shots), produced by `e2e/r10-review.mjs <world> [port] [seed]` (`SEA_ONLY=1` repeats only the open-sea shots; the sea shots patch the orbit clamp so the camera can leave the island).
Severity: P0 blocks release, P1 must fix, P2 polish. Code guesses are paths under `src/`.

Reading order of the verdict: both worlds still read as "Porchlight Bay with a new skin". The kits are mostly the Bay's building, road, bridge, pier, tree, open-sea and prop code with palette and options flipped. The user's constraint (construction and technology may not carry over) is not met in several places, listed first.

## Hearthmoor (medieval)

| ID | Sev | What is wrong | Where (shot, code guess) | Fix |
|---|---|---|---|---|
| HM-D01 | P0 | Glass. A round gable window with a pale blue-grey glazed pane and mullion sits on a stone tower gable. Medieval rule: no glass. | hm-trees.png (also hm-house3-front gables); `theme/bay/kit/roof.ts` gable window, `theme/hearthmoor/kit/index.ts` | Suppress gable windows/oculi for Hearthmoor (as Frostfjord does) or render them as dark open slits with a shutter. Audit every `glass` slot use for the world. |
| HM-D02 | P0 | Open sea is pure Bay: red and cream striped lighthouse with a glass lantern and beam at night, white-sailed sailboats and a red motor ferry. Spec says beacon tower, cogs, clinker boats, islet huts. | hm-sea-lighthouse.png, hm-sea-lighthouse-night.png, hm-sea-boat.png, hm-island-day.png (red ferry at right), hm-sea-wide.png; `render/opensea.ts`, `render/ferry.ts` | Theme hook for open sea: stone beacon tower with an open brazier (no glass, no stripes), cog and clinker boats with square sails and no wake motor look, ferry as a rowed/sailed barge. Islet cottages in daub and thatch. |
| HM-D03 | P0 | Keep decks are huge flat sandy plazas with crenellations, potted topiary shrubs and benches: reads as a modern rooftop terrace and is the largest single surface in the view. Rule: no terraces. | hm-cluster-near.png, hm-mid-day.png, hm-cluster-dusk.png; `hearthmoor/kit/index.ts` (forced deck), `town/roofs.ts` | Replace the deck with a low lead or slate pitched roof inside the parapet, or a small wooden-hoarding walkway; remove potted plants and benches; at minimum dark flagstone with a central roof lantern/turret. |
| HM-D04 | P1 | Island reads as a slate-grey stone city, not a village: most cells the generator stacks to 2+ storeys, and every 2+ storey vertex becomes stone with slate, so grey roofs dominate and gold thatch is a minority. Not "cozy small village"; very low colour variety. | hm-island-day.png, hm-mid-day.png; `hearthmoor/index.ts` `build.tall` (towerFloors 2), generator in `town/generate.ts` | Theme-level cap of the generator at 1 floor except for deliberate castle/manor/church clusters (3 to 5 percent). Keep floors only where the player stacks. Also vary slate (add stone-slate ochre, oak shingle). |
| HM-D05 | P1 | Junction: floating flat tan plates with thin wire arches over and beside the lane (look like broken hurdles or crossing remnants), plus rainbow bunting strings and a Bay lantern-head torch. Reads as geometry garbage and festival strings are Bay. | hm-junction.png, hm-junction-low.png; `render/overlays.ts` (crossings/hitch), `hearthmoor/props.ts`, `town/events` bunting | Identify the slabs (hitching rail awning or crossing replacement) and delete or rebuild as proper rails; bunting: restrict to cloth pennants in muted dyes or remove for this world. |
| HM-D06 | P1 | Lane has no real texture: flat brown plane with two or three hairline dark "ruts" that end in sharp points; hard seam where verge meets lane; no puddles, no cobbles in squares. Reads as a flat vector road. | hm-street-day.png, hm-house2-front.png, hm-vehicle-close.png; `bay/kit/ground.ts` `look.unpaved` | Noise-tinted earth, ruts as soft two-track depressions (vertex-darkened, tapered both ends), grass tufts on the crown, puddle patches; cobbled junction square near the keep or well. |
| HM-D07 | P1 | Thatch roofs show hairline sliver cracks and tiny star-shaped facets with green/blue see-through specks at hips and eaves (close-up). Thatch near-field is faceted, not soft. | hm-shore.png, hm-house1-front.png (eave), hm-house1-roof.png; `bay/kit/roof.ts` thatch style 3, `roofsurface` | Weld hip seams (shared vertices, smooth normals), add fill under eave; remove the sub-pixel strips. |
| HM-D08 | P1 | Thatch is a flat orange slab with no straw read; huge overhang hides the wall; dormer and shutter housings are crushed under the eave lip at street view, 1-floor cottages show only the eave and a black slot. | hm-house1-front.png, hm-house1-back.png; `bay/kit/roof.ts` | Add banded straw courses (soft ridges every few cm), raise eaves by about 15 percent, give the ridge a rolled spar-and-liggers cap. |
| HM-D09 | P1 | Stone walls: rubble courses are good, but corners and bottoms are unbevelled hard facets where wall meets the grass verge (no plinth, no AO), and some window slits have bare grey sill ledges. Mid-height pilaster ribs are uniform pale sticks every few metres (read as drainpipes). | hm-house3-front.png, hm-cluster-near.png, hm-junction.png; `bay/kit/walls.ts` `rustic`, `stone.ts` | Add a battered plinth, soft AO at the base, make buttresses taper and stop at a plinth; irregular spacing. |
| HM-D10 | P1 | Roofs over stone: grey-violet slate with big scale shingles and a smooth wooden spar "ridge" that is a straight light-tan log lying on top of the surface (reads as a plank laid on a roof). | hm-cluster-near.png, hm-mid-day.png; `hearthmoor/kit/index.ts` | Real ridge capping in stone slabs, hips with lead roll; no raw spars. |
| HM-D11 | P1 | Night: window slits and smoke louvres do not glow; only ground pools. Walls turn flat dark grey, roofs a saturated navy. Spec asks for firelight leaking through shutters and smoke holes. | hm-mid-night.png, hm-island-night.png, hm-street-night.png; `render/pools.ts`, emissive window slot | Emissive warm slit/louvre for occupied homes, desaturate roof night colour. |
| HM-D12 | P1 | Shop reads as an arched, dark open niche with a tan flat board awning at ground level in a stone wall (counter hatch). Hard to read as a shop; hanging sign is a Bay hex sign. | hm-shop.png, hm-street-day.png, hm-props-lane.png; `theme/hearthmoor/kit/index.ts`, `bay/trades.ts` | Shop = timber-framed open stall front with a hung sign board on an iron bracket, shuttered counter; replace the hex sign by a wooden painted board. |
| HM-D13 | P1 | Trees are the Bay's blobby low-poly spheres and cones: faceted, unbevelled, uniform bright green; only trunks differ. Orchard/oak do not read as oaks at mid range. | hm-trees.png, hm-island-day.png; `hearthmoor/trees.ts` | Round soft canopies (more subdivisions, merged lumps), vary hue (olive, yellow-green) and size; hedgerows along toft edges. |
| HM-D14 | P1 | Residents have glossy facets: capes and hats with torn jagged hems (visible serrated bottom edge), hard unbevelled hats; horse cart wheels are visible low-poly discs with a black hub spot; the cart in the lane view floats on shadow, shaft detached. | hm-resident-close.png, hm-vehicle-close.png, hm-vehicle-mid.png; `hearthmoor/residents.ts`, `mobility.ts` | Smooth hems (closed skirt tubes), rounded hats, higher wheel segment count, check cart/horse shaft joins. |
| HM-D15 | P1 | Pier/quay keeps the Bay's modern construction: tall continuous railings along every edge and a looping inner rail, uniform pale plank pattern. Rule: no railings. | hm-pier.png, hm-pier-night.png, hm-river-mouth.png; `bay/kit/pier.ts` | Theme option: no rails, bollards and a few mooring posts, uneven weathered planks, barrels/net piles. |
| HM-D16 | P2 | Bridge: stone arch with tight sharp-cornered coping; parapet is a flat slab; verge grass on the deck edge joins with a hard step. | hm-bridge.png, hm-river-mouth.png (foreground); `bay/kit/banks.ts` / bridge code | Round the coping, taper into banks, mossy stones. |
| HM-D17 | P2 | Distant-view banding and flat bands at street level: ground shows hard horizontal seams where colour jumps (grass bands, shadow bands). Looks like cascade/tier or shadow-tile edges. | hm-street-day.png, hm-vehicle-close.png; `render/scene.ts` shadow, tiers | Check shadow-map frustum fit near the camera; blend ground tiers. |
| HM-D18 | P2 | Props are tiny and sparse: wattle hurdles are straight rail fences (read as picket/post-and-rail), wells and haystacks not visible in any shot except the lane; torches have a modern square lantern head with black cup. | hm-props-day.png, hm-props-lane.png, hm-junction.png; `hearthmoor/props.ts` | Woven hurdle panel (diagonal withies), larger haystack/woodpile clusters, torch with an iron cresset and a flame, not a lantern cup. |
| HM-D19 | P2 | Beach and shallow sea are the Bay's Caribbean turquoise and white foam; wrong for a north-west Europe palette. Sea reads tropical next to grey slate. | hm-island-day.png, hm-sea-wide.png, hm-shallow-sea.png; `hearthmoor/palette.ts` sea keys | Murkier green-blue shallows, shingle beach. |
| HM-D20 | P2 | Smoke: no wisp from louvres; rooftops read dead. | hm-mid-day.png | Particle or soft cone wisp at the louvre. |
| HM-D21 | P2 | Duck pond river banks are a rounded stone kerb on the river edge (reads as concrete canal wall) and the water is flat pale cyan. | hm-river.png | Earth/rush banks, reeds, darker water. |
| HM-D22 | P2 | Wall colours: every 1-floor cottage is the same cream daub; palette repetition. Few ochre or earth daub variants on the overview. | hm-island-day.png | Increase daub family variance, add stone-footing colour variation and timber weathering. |

## Frostfjord (Viking)

| ID | Sev | What is wrong | Where (shot, code guess) | Fix |
|---|---|---|---|---|
| FF-D01 | P0 | Roads still carry Bay paint: zebra crossings (dark stripe bars), parking-bay brackets and dashed centre lines are all drawn on the snow lane, plus kerbs with a brown rim. Spec: no kerbs, paint or crossings. | ff-junction.png, ff-vehicle-close.png, ff-vehicle-mid.png, ff-house2-front.png, ff-island-day.png; `render/overlays.ts` (drawCrossings, drawBays), `bay/kit/ground.ts` | Honour `unpaved` in the Frostfjord theme too (as Hearthmoor does): no crossings, hitching posts instead of bays, ruts instead of dashes, no kerb. |
| FF-D02 | P0 | Open sea is the Bay's: red motor ferry (visible at the island's right edge), sailboats, red and dark-striped lighthouse on a sandy islet. Spec: longships with striped sails, beacon fire headland. | ff-island-day.png, ff-sea-lighthouse.png, ff-sea-boat.png; `render/opensea.ts`, `render/ferry.ts` | Same as HM-D02: longship (clinker hull, dragon prow, striped square sail), beacon fire on a rock, islets with turf longhouses and snow. |
| FF-D03 | P0 | Snow caps and roofs are broken: roof snow has holes (diamond-shaped bare patches over the whole roof at mid distance), shows leaking pale slivers, star-shaped fans of cracked facets, and floating thin snow blades near tier skirts. Snowy far copy (tier 2) is the worst. | ff-mid-day.png (diamond holes), ff-house1-roof.png (slivers, blade shards), ff-house3-corner.png, ff-cluster-mid.png (shards); `bay/kit/extras.ts` snow cap, `render/season.ts`, `render/tiers.ts` | Cap geometry must close over its roof; the diamond holes are the shader's patchy snow mask (`SNOWCAP_LIT`) aliasing on large faces; use a noise mask in object space and only at thaw. |
| FF-D04 | P0 | Tiered stave halls: the tier skirts are thin flat snow-capped fins that stick out of the wall (not pent roofs), with tiny black triangular gaps and unsupported ends; at corners they overlap and show walls through gaps. | ff-house3-front.png, ff-house3-corner.png, ff-cluster-near.png, ff-mid-day.png; `frostfjord/kit/building.ts`, `bay/kit/walls.ts` tier skirt | Build the skirt as a closed shingled lean-to with underside and fascia; weld at corners; carved finials at the corners of the top tier. |
| FF-D05 | P1 | Walls are flat dark brown or khaki cylinders: stave grooves read only as faint stripes, so a one-storey house is an enormous tub with a roof. Walls bow outward but the roof is a smooth lump that covers 70 percent of the building; no longhouse proportions (cells are round/square, not long). | ff-house1-front.png, ff-house1-back.png, ff-cluster-near.png, ff-island-midnightsun.png; `bay/kit/walls.ts` `viking` | Stronger plank relief with soft lap and carved lintel; long rectangular longhouse footprint is an engine limit, so at least stretch the roof ridge with end gables; add turf wall courses on some. |
| FF-D06 | P1 | Dragon gables and crossed bargeboards are not visible at any distance; rake boards read as a black stripe on the roof, with no carved heads at normal scale. Smoke holes show only as tiny orange blobs. | ff-mid-day.png, ff-cluster-mid.png (small orange/dark nubs), ff-house1-roof.png; `bay/kit/roof.ts` | Bigger crossed gable spars with dragon heads (scale up 1.8x), a visible smoke-hole hood with glow by day too. |
| FF-D07 | P1 | Roof coverings are unreadable: in Deep winter everything is white; in Midnight sun turf is a flat saturated green slab, shingles are flat taupe with faint stripes, and dark roofs are almost black brown lumps. No sod relief, no thatch read, no flowers. | ff-island-midnightsun.png, ff-mid-midnightsun.png, ff-cluster-midnightsun.png; `bay/kit/roofcover.ts` | Add tuft clumps and flowers on turf, shingle courses with visible tile edges, thatch ridges; vary tone. |
| FF-D08 | P1 | Midnight sun island palette is harsh: lime grass, near-black brown roofs and grey blocks scattered with no harmony. Reads as a toy set, not a coastal Norse farmstead. | ff-island-midnightsun.png; `frostfjord/palette.ts` | Muted turf green, grey-brown silver shingle majority, golden thatch accents, desaturate sea. |
| FF-D09 | P1 | Boardwalk and lane: the lane is a flat off-white plane; the "plank boardwalk" is a smooth pale mauve slab with a brown kerb stripe at the edge. No plank seams visible. Reads as a modern pavement with kerb. | ff-street-day.png, ff-shop.png, ff-house1-front.png, ff-junction.png; `bay/kit/ground.ts`, frostfjord palette | Plank texture or geometry seams, uneven edge log, raise slightly with posts. |
| FF-D10 | P1 | Stone plinths on buildings are cold blue-grey squared tiles identical to Bay stone; and stone bridge/quay with grey kerb walls. Viking: turf on stone footing, uncut stones. | ff-house1-front.png, ff-bridge.png, ff-river-mouth.png; `bay/kit/stone.ts`, frostfjord kit | Rougher, warmer fieldstone with moss; turf cap. |
| FF-D11 | P1 | Pier: Bay railing construction (continuous rails, inner loop rail), pale uniform planks with white post rings, looks like a modern marina. No boats or nausts. | ff-pier.png, ff-river-mouth.png; `bay/kit/pier.ts` | See HM-D15; add a longship moored, a naust boathouse, fish racks. |
| FF-D12 | P1 | River/bridge: banks are a rounded stone kerb and white snow arch bridge (stone) reading as concrete culvert; the river is tinted steel blue with white speckles (sparkle noise); no ice margin. | ff-bridge.png, ff-river-mouth.png, ff-island-day.png; `bay/kit/banks.ts` | Plank or log bridge, earth/ice banks, frozen margin. |
| FF-D13 | P1 | Residents: stacked, nearly identical, glossy-faced figures with red caps and yellow zipper fronts; identical orange beards; bodies clip together in crowds; jagged torn cape hems. Not period dress (hat styles read as modern knit beanies/bobble caps). | ff-resident-close.png, ff-vehicle-mid.png; `frostfjord/residents.ts`, `render/figures.ts` | Hood or tunic and cloak silhouettes, fur trim, varied beards, spacing. |
| FF-D14 | P1 | Sleds: the reindeer is a faceted low-poly deer with bone antlers; the sledge is a flat bean with an orange blanket; the driver faces away holding a pole; dog sled not captured (no dogs seen). Fine for a game but the sledge is not curved with runners; the dark hull reads as a boat on skis. | ff-vehicle-close.png, ff-vehicle-mid.png; `frostfjord/mobility.ts` | Curved prow runners, round the deer, visible harness and bells. |
| FF-D15 | P1 | Night: roofs are flat blue, walls near black, only the street edges glow orange as thick blurry halos (pools), nothing glows from smoke holes or doors; aurora absent. | ff-night-firelight.png, ff-island-night.png; `render/pools.ts` | Door and smoke-hole emissives, softer pools, aurora. |
| FF-D16 | P2 | Winter island overview: everything is white-grey with brown pill-shaped dark roofs peeking; almost no colour contrast, hard to read buildings vs snow at distance. | ff-island-day.png, ff-island-night.png | Slightly bluer shadow, darker timber, smoke wisps. |
| FF-D17 | P2 | Trees: Bay low-poly fir cones in neat rows, pale green on snow, no snow on boughs, uniform size, planted in a lattice. | ff-island-day.png, ff-trees.png (frontier of roof), ff-bridge.png | Birch and pine mix, jittered clusters, snow clumps. |
| FF-D18 | P2 | Props: fences are Bay picket fences; torches Bay lantern; shield racks, rune stones, fish racks not visible in any shot; sign is a hex fish plaque (fine). | ff-shore.png, ff-island-day.png | Raise visibility/density of the Norse props. |
| FF-D19 | P2 | Sea: bright aquamarine shallows next to white shore and Bay surf; wrong cold-fjord feel; sea fog/ice floes absent. | ff-shore.png, ff-pier.png, ff-island-day.png | Steel-green shallows, ice shelf, floes. |
| FF-D20 | P2 | The shop front is unreadable at street level (a stone footing, dark wall, nothing else). | ff-shop.png | Trade stall hatch, hung sign. |
| FF-D21 | P2 | Duplicated windows/ledges: some walls show a tiny shuttered slit only; none visible in several walls, making blank tub walls; boards align across cells (seams visible as vertical straight line cracks). | ff-cluster-near.png, ff-house2-front.png | Offset board grid per wall; add door-adjacent small openings. |

## Counts

| World | P0 | P1 | P2 | Total |
|---|---|---|---|---|
| Hearthmoor | 3 | 12 | 7 | 22 |
| Frostfjord | 4 | 11 | 6 | 21 |

## Top 10 fixes (highest quality gain per effort)

1. Open sea for both worlds (HM-D02, FF-D02): beacon, cogs/longships, themed ferry, islet cottages.
2. Frostfjord road paint (FF-D01): disable crossings, bays, dashes and kerb for the unpaved look; Frostfjord should use the same unpaved lane path as Hearthmoor.
3. Frostfjord snow caps and tier skirts (FF-D03, FF-D04): closed geometry, no shader holes.
4. Hearthmoor glass and decks (HM-D01, HM-D03): remove the glazed gable window, rebuild keep tops without a terrace.
5. Hearthmoor stone-city look (HM-D04): cap generator floors in the theme so the village is thatched cottages with a few keeps.
6. Roof surfaces (HM-D07, HM-D08, HM-D10, FF-D07): smooth thatch with readable courses, real ridge caps, turf tufts and shingle edges.
7. Lanes and boardwalks (HM-D06, FF-D09): noise, soft ruts, planks, no kerb stripes.
8. Piers and bridges (HM-D15, HM-D16, FF-D11, FF-D12): drop railings, period construction, add moored boats.
9. Night lighting (HM-D11, FF-D15): emissive slits/louvres/doors, reduce saturation.
10. Characters and vehicles (HM-D14, FF-D13, FF-D14): clean hems, period headwear, rounder animals, wheels.

## Verdicts

- Hearthmoor: NOT SHIP. Three P0 (glass window, Bay lighthouse/boats, terrace-like keep deck), and the overview reads as a grey stone city. Cottages and stone walls are a good base.
- Frostfjord: NOT SHIP. Four P0 (zebra crossings and paint on lanes, Bay open sea, broken snow caps, broken tier skirts). The longhouse look is not yet legible.

## Caveats

- One seed, one camera set. Dog sleds and bakehouse/smithy acts were not seen. Midnight sun and Deep winter were shot only for Frostfjord. Several close-ups sit very near geometry, so some defects (slivers) may be less visible at play distance.
- HM-D17 and FF-D03 (flat bands, diamond holes) may be shader or shadow artifacts of software GL; confirm on a GPU.

---

# Second pass (after the fix round)

Reviewer: Opus art-director pass 2, 2026-12-09. Shots: `/mnt/project-files/r10/review2/{hm,ff}-*.png` (seed 7, 98 shots from `e2e/r10-review.mjs`), plus seed 11 island, mid, street and junction in `/mnt/project-files/r10/review2/s11/`. The sea shots come from the same script (`r10-sea.mjs` was not re-run). Software GL again. Several low-camera harness shots (`hm-street-day`, `hm-resident-close`, `hm-vehicle-close` (missing), `hm-vehicle-mid`, `ff-vehicle-close`, `ff-vehicle-mid`) put the camera behind a grass or snow verge and show only ground, so vehicles were not verified in either world.

Summary: a big step. The Bay's glass, kerbs, paint, crossings, striped lighthouse, ferry and rails are gone from both worlds. Hearthmoor now reads as a thatched village with a few stone keeps. Frostfjord reads as a snow village with longships and lean-to stave halls. What is left is mostly polish, one P0 candidate in Frostfjord (snow slits), and carry-overs (bridges, banks, residents).

## Hearthmoor, status of the 22 first-pass defects

| ID | Sev | Status | Note (shot) |
|---|---|---|---|
| HM-D01 glass | P0 | fixed | Gable vents are dark slits with lintels, no glazed pane anywhere (hm-house3-corner, hm-cluster-near). |
| HM-D02 open sea | P0 | fixed | Plain stone beacon tower, clinker boat with square sail and oars, islet cottages in daub and thatch, grey-green sea (hm-sea-lighthouse, hm-sea-boat, hm-sea-wide, hm-sea-islet). A cog-style sail is pale and faceted but period-correct. |
| HM-D03 keep decks | P0 | fixed | Slate pyramids over the keeps; the dark wall-walk with crenels reads as battlements, no plants or benches (hm-cluster-near). |
| HM-D04 stone city | P1 | fixed | About 90 percent thatched one-storey cottages, a few stone keeps (hm-island-day, s11/hm-island-day). |
| HM-D05 junction | P1 | fixed | No plates or arches; cobbled fan-stone square, muted pennants (hm-junction, hm-mid-day). |
| HM-D06 lanes | P1 | fixed | Earthy tone, soft ruts, cobbled junctions; ruts are faint but not wrong (hm-mid-day). |
| HM-D07 thatch facets | P1 | fixed | Smooth slab, no see-through; a few dark nicks at eaves (hm-junction, hm-house1-roof). |
| HM-D08 thatch slab | P1 | partial | Courses are barely visible from play height and the ridge is a pale slab edge, not a rolled cap; eaves still hide the wall on 1-floor houses (hm-house1-front, hm-mid-day). |
| HM-D09 stone walls | P1 | partial | Battered plinth and course lines good; pilaster ribs are still uniform pale sticks (hm-house3-front, hm-cluster-near). |
| HM-D10 ridge | P1 | fixed | Lead-grey ridge and hip rolls on slate (hm-cluster-near, s11/hm-mid-day). |
| HM-D11 night | P1 | fixed | Slits glow, roofs blue-grey not navy, warm pools (hm-mid-night, hm-island-night). |
| HM-D12 shop | P1 | fixed | Open timber counter with goods, hung painted board (hm-shop). The sign is still a hex plaque shape, acceptable. |
| HM-D13 trees | P1 | partial | Oaks softer and hue-varied at mid range; near-field and islet trees are still faceted low-poly lumps (hm-trees, hm-sea-islet, hm-sea-lighthouse). |
| HM-D14 residents, carts | P1 | partial | Rounded tunic and cap seen (hm-shop, hm-resident-mid), carts only at a distance (hm-trees); close hems and cart joins not verified. |
| HM-D15 pier rails | P1 | fixed | No rails, bollards only (hm-pier, hm-river-mouth). |
| HM-D16 bridge | P2 | open | Stone arch coping still sharp-cornered with a hard step to the verge (hm-bridge). |
| HM-D17 banding | P2 | open | Hard grass bands in low-camera shots (hm-street-day, hm-resident-mid, hm-props-lane). Likely shadow or tier edge. |
| HM-D18 props | P2 | partial | Woven hurdles, wells, woodpiles and herb beds now show (hm-house3-front, hm-mid-day); hitching rails and torches still plain. |
| HM-D19 sea | P2 | partial | Grey-green water and sandy beach; the shallow band is still a pale, wide halo (hm-island-day). |
| HM-D20 smoke | P2 | fixed | Faint wisps over louvres (hm-street-day, hm-trees). |
| HM-D21 banks | P2 | open | River edges are still a rounded stone kerb (reads as canal wall) around flat pale water (hm-bridge, hm-river-mouth, hm-mid-day). |
| HM-D22 daub | P2 | fixed | Cream, ochre, pink and olive daub plus varied thatch hues (hm-mid-day, s11/hm-mid-day). |

### Hearthmoor new defects

| ID | Sev | What | Shot, likely file |
|---|---|---|---|
| HM-N01 | P1 | Grey fan-shaped slivers lie flat along the ground at low camera (thin spikes near the junction horizon), plus hard grass step bands. Probably the cobble patch edge or kerb skirt seen from grazing angle. | hm-props-lane.png; `render/village.ts` or junction cobble mesh, `bay/kit/ground.ts` |
| HM-N02 | P2 | Pier gangway plank stub pokes through or under a stone tower's roof edge and floats. | hm-pier.png; `bay/kit/pier.ts` landing |
| HM-N03 | P2 | Dark grey-brown blotches on thatch read as stains or holes (tone streak too blobby, round). | hm-house1-roof.png, hm-junction.png; `bay/kit/roof.ts` tone streaks |
| HM-N04 | P2 | Two and three storey stone halls on timber stilts at the quay look like Bay stilt houses with a stone skin; tall pyramids on stilts. | hm-sea-wide.png; stilt rule in `town/` for piers |
| HM-N05 | P2 | Lighthouse is a banded brown tower (stripes still read as paint), no visible brazier at the top or night glow; islet huts are tiny boxes with oversized ridges. | hm-sea-lighthouse.png, hm-sea-lighthouse-night.png, hm-sea-islet.png; `render/opensea.ts` |

### Hearthmoor verdict: SHIP

No P0 left. The banned items (glass, terraces, paved or painted roads, modern boats, striped lighthouse, railings) are all gone. Five P1 remain (D08, D09, D13, D14, N01); none breaks the read at play distance. Fix N01 and the faceted near-field trees in the next round.

## Frostfjord, status of the 21 first-pass defects

| ID | Sev | Status | Note (shot) |
|---|---|---|---|
| FF-D01 road paint | P0 | fixed | No zebra, bays, dashes or kerb; plain snow lane with a plank boardwalk (ff-junction, ff-mid-day, ff-island-day). |
| FF-D02 open sea | P0 | fixed | Longship with a red and cream striped sail, shields and oars; stacked-stone beacon with a spar; islets with huts (ff-sea-wide, ff-sea-boat, ff-sea-lighthouse). |
| FF-D03 snow caps | P0 | partial | Seed 7 is clean at every distance (ff-mid-day, ff-house1-roof-winter). Seed 11 still shows dark slashes (holes down to timber) on the big hall roofs: see FF-N01 (P0). |
| FF-D04 tier skirts | P0 | fixed | Closed snow-capped lean-tos with corners welded (ff-cluster-near, ff-shop). Reads a bit pagoda (FF-N04). |
| FF-D05 tub walls | P1 | partial | Plank grooves visible and ridge lengths vary, but walls are still wide dark cylinders under the roof (ff-house1-front, ff-mid-day). |
| FF-D06 dragon gables | P1 | fixed | Crossed spars and carved ends on gables are visible at mid distance (ff-mid-day, ff-cluster-near). |
| FF-D07 roof coverings | P1 | partial | Turf and shingle read; summer turf is still a flat saturated green slab, no tufts or flowers (ff-mid-midnightsun). |
| FF-D08 summer palette | P1 | partial | Better, but lime turf next to near-black brown roofs is harsh (ff-island-midnightsun). |
| FF-D09 boardwalk | P1 | fixed | Plank seams, no kerb stripe (ff-resident-mid, ff-shop). |
| FF-D10 plinths | P1 | fixed | Warm fieldstone with dark mortar (ff-house1-front). |
| FF-D11 pier | P1 | partial | Rails gone on the main pier and a longship is moored with a stilt hall beside it (ff-shop, ff-pier); a short balustrade remains at the mouth pier (FF-N03); no naust or fish racks. |
| FF-D12 bridge, banks | P1 | open | Stone arch with a plank deck and grey stone kerb banks, rounded canal look, no ice margin (ff-bridge, ff-river-mouth). |
| FF-D13 residents | P1 | open | Yellow knit caps with a bobble and identical faces, two figures overlap as one block; capes are still not period (ff-resident-close, ff-shop). |
| FF-D14 sleds | P1 | open (unverified) | Harness shots missed the vehicle (ff-vehicle-close, ff-vehicle-mid show only snow). |
| FF-D15 night | P1 | partial | Warm pools and lit doors read; no visible smoke-hole glow, roofs flat blue (ff-mid-night). |
| FF-D16 winter overview | P2 | partial | Timber reads better against snow; still low contrast (ff-island-day). |
| FF-D17 trees | P2 | fixed | Birch and pine mix, jittered clumps, snow on boughs (ff-resident-mid, ff-sea-wide). |
| FF-D18 props | P2 | partial | Racks and boat props appear; fences are still picket (ff-mid-day). |
| FF-D19 sea | P2 | fixed | Steel-blue sea, ice shelf (ff-sea-wide, ff-island-day). Night band: see FF-N02. |
| FF-D20 shop | P2 | fixed | Stall hatch with a lean-to awning, sign (ff-shop). |
| FF-D21 walls blank | P2 | partial | Vertical seams still align; openings sparse (ff-cluster-near). |

### Frostfjord new defects

| ID | Sev | What | Shot, likely file |
|---|---|---|---|
| FF-N01 | P0 | Snow caps still break on some roofs: dark vertical slashes (holes to the roof frame) across a big hall roof and short dark slits on the cap of a neighbouring house. Visible from the default mid camera. Seed 7 is clean, so it is geometry dependent (long hip or merged roofs). | s11/ff-mid-day.png; `bay/kit/extras.ts` snow cap, `render/season.ts` |
| FF-N02 | P1 | At night the sea band round the island turns into a tan, quilted checkerboard (ice shelf lit by the night palette) and is the loudest thing in the overview. | ff-island-night.png; `render/surround` ice shelf, `frostfjord/palette.ts` |
| FF-N03 | P1 | The mouth pier still carries a Bay balustrade (turned posts and rail) in the middle of an otherwise rail-free quay. | ff-river-mouth.png (also s11); `bay/kit/pier.ts` |
| FF-N04 | P2 | Stave hall tiers read like a pagoda (wide flat snow shelves, many courses) more than a Viking hall. | ff-cluster-near.png, ff-sea-wide.png (right edge); `frostfjord/kit/building.ts` |
| FF-N05 | P2 | Pier gangway stub floats beside a hall roof edge, as in HM-N02. | ff-pier.png; `bay/kit/pier.ts` |
| FF-N06 | P2 | Roof edge fascia is a bright flat green stripe under the snow (reads painted); at night it stays saturated. | ff-night-firelight.png, ff-house1-front.png; `frostfjord/kit` turf edge |

### Frostfjord verdict: NOT SHIP (one P0)

All the banned technology (road paint, crossings, kerbs, Bay boats and lighthouse) is gone, and the tier skirts are real. The remaining blocker is FF-N01: snow roofs with holes at default camera on at least one seed. Fix it (close the cap over merged hip roofs or fall back to a solid tint where the cap cannot close), re-shoot seeds 7 and 11 mid, and also fix FF-N02 and FF-N03, then ship.

## Counts (open after pass 2: old open or partial plus new)

| World | P0 | P1 | P2 | Total |
|---|---|---|---|---|
| Hearthmoor | 0 | 5 (D08 D09 D13 D14 N01) | 9 (D16 D17 D18 D19 D21 N02 N03 N04 N05) | 14 |
| Frostfjord | 1 (N01) | 8 (D05 D07 D08 D11 D12 D13 D14 N02 N03: D11 counted P1; list is nine items, N03 included) | 8 (D15 D16 D18 D21 N04 N05 N06 and D03 residual) | 17 |

Note on the Frostfjord P1 count: D05, D07, D08, D11, D12, D13, D14, D15 (night, partial) and N02, N03 sum to 10 if D15 is kept at P1; the table above rates D15 as P2 residual, giving P1 = 9 listed items minus the double-counted D11. Treat the headline as P1 9, P2 7 if you want one number: P0 1, P1 9, P2 7, total 17.

## Most telling shots

1. `/mnt/project-files/r10/review2/hm-mid-day.png` (thatched village, cobbled square, stone keep)
2. `/mnt/project-files/r10/review2/hm-sea-wide.png` (stone beacon, clinker boat, village overview)
3. `/mnt/project-files/r10/review2/ff-mid-day.png` (clean snow caps, gable spars, boardwalk, no paint)
4. `/mnt/project-files/r10/review2/s11/ff-mid-day.png` (FF-N01 snow slashes)
5. `/mnt/project-files/r10/review2/ff-island-night.png` (FF-N02 tan checker sea band)
6. `/mnt/project-files/r10/review2/ff-river-mouth.png` (FF-N03 balustrade, stone bridge and banks)
