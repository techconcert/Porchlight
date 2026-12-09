# R10 Frostfjord: progress log (Sonnet)

## Phase 1 (#159 #162 #163), 2026-12-09

Done:
- Registry: `frostfjord` is playable (`load` lazy chunk), still `dev: true` (needs `?worlds=all`, hidden from the picker; the orchestrator flips it at release). WORLDS order untouched. Registry tests updated.
- `src/theme/frostfjord/`: `index.ts` (bayTheme plus overrides), `palette.ts`, `ambience.ts`, `sound.ts`, `tools.ts`, `trades.ts`, `text.ts` (text and keeps), `mobility.ts`, `residents.ts`, `props.ts`, `frostfjord.test.ts`.
- Palette and light: falu red dominant walls, ochre, timber white (civic), fjord grey; dark turf/charcoal/peat roofs; white trims, teal doors, fir shutters; snow-pale ground with grey-green base; steel sea; frosty shingle beach; sky keys short pale-gold day, long blue twilight, deep blue night; cold photo grades.
- Seasons: snow is per-season data already (`SeasonLook.snow`, any 0..1). Names Deep winter / Thaw / Midnight sun / First snow, weather words Snow / Sea fog, flakes dress. The `auto` year order was an engine constant (summer, autumn, winter, spring), so one optional field `AmbienceKit.year` was added (`town/season.ts` reads it, falls back to the old order): Frostfjord = winter, winter, spring, summer, autumn (starts in Deep winter, 3 of 5 seasons snowy). The Bay has no `year`, so it is unchanged.
- Sound: wind airier and stronger, night whistle replaces crickets, snowfall hush replaces the rain patter, ravens replace gulls and songbirds, sled bells replace the church bell, cracking ice event. Sea, surf, river layers kept. No music.
- Mobility: dog sled (share 80, two pairs of dogs on a gangline, driver at the back, lantern) and reindeer sledge (share 20, antlered reindeer, curved sledge, rider), three LODs each, about 0.67 and 0.63 long (a car is 0.58, the van 0.66).
- Residents: knit coats, acts ice-fish (rod), shovel snow (shovel), sauna (towel), hang fish (fish), stack firewood (log), tend reindeer (bucket); Bay read, chat, stroll kept.
- Trades: smokehouse, sauna, knitting shop, ski maker, cardamom bakery, net mender, via `tradeKitFor` (new export in `bay/trades.ts`; the Bay's own kit is the same output).
- Tools House, Shop, Lane, Boathouse, Stream, Fir; every tree is a fir; Nordic island names and resident names.

Engine facts found: islet cottages index wall families 0..5 and roofs 0..4 (`render/opensea.ts`), so a world needs at least 6 and 5.

Known gaps (later phases): buildings are still the Bay's kit (colour only), no frozen band, no aurora, no birches, no stilted boathouse look, ice-fish spots are terrace/garden only, no footstep sound, sled colour tint comes from the engine's fixed car palette (figures.ts), crossing stripes keep a warm tone.

## Phase 2 (#160 buildings, review fixes), 2026-12-09

Done:
- Bay kit options, all default off (`src/theme/bay/kit/extras.ts`, a module slot set by `withExtras` around one synchronous build): `clad` lap-board walls (global board grid, tilted normals, soft proud lip, no knee braces), `cover` per shingle style (`sod` lumpy turf, `plank` standing seams, `null` = Bay tiles; `roofcover.ts`), `snow` cap (thick, curls over free eaves and rakes as a rounded bead past the rim, exactly thick on shared borders), `hoist` beam with pulley and hook on a gable end without a window, `stout` chimneys (some white-rendered). Bay parity: `r5-audit --dry` 30 of 30 shots byte-identical.
- Engine hooks (shared): `SLOT.SNOWCAP` (51), `SNOWCAP_LIT` (place.ts, shader.ts), season.ts town branch (cap drawn in the snow colour, patchy as the snow thins, discarded when no snow: gone in Midnight sun), `BuildRules.spires?: boolean` read in `town/roofs.ts` (false: no tower cones, a tall lone vertex gets a plain or gabled roof).
- `src/theme/frostfjord/kit/building.ts` wraps the Bay building: roof rise x1.55 (`build.roofRise` matches), cones and tower stone bands stripped, district style 0 sod / 1 planks / 2 shakes (weights 42/38/20), chimney chances 0.85 gable and 0.55 hip.
- Palette: falu red 42, oxide 10, ochre 24 dominate; timber white 7, fjord grey 4, pale ochre 4; no pale towers. The taupe in the island view was the terrace deck (SLOT.PLANK under the winter shader's 55 percent snow): plank is now pale weathered grey, decks read white in winter. Chimney cap dark iron. Snow colour reads cool white on roofs (cap forced to the snow colour).
- Sleds: the driver is the village's rounded resident figure (knit coat, hands out to a lowered handlebar); blankets are fixed Nordic textiles (navy on the dog sled, mustard on the reindeer sledge), the engine car tint is ignored.
- e2e/r10-frostfjord.mjs: `--p2` shoots buildings (street, mid, close; winter, lowsun, Midnight sun, Thaw) to p2-*.png; every shot flushes the distance tiers first (without it close-ups show the far copy); residents-close framing tightened.

Known gaps: far copy (tier 2) has no snow cap geometry, only the shader snow; sod has no grass tufts; wall boards read subtly at mid range; hoist only on windowless gables (about half); Hearthmoor may also want SLOT id 51 (check on merge).

## Phase 3: Viking Age rework (user rejected the Bay-style look), 2026-12-09

User: "more viking feel; pull better references; the technology and construction techniques from Porchlight Bay shouldn't exist". References and engine mapping: docs/specs/r10-references.md.

Done:
- Kit option `Extras.viking` (src/theme/bay/kit/extras.ts), default off (Bay unchanged). walls.ts: vertical stave walls (round planks between grooves), walls bowed out (0.036 m), slanting buttress posts on the ground floor, one tiny shuttered opening high under the eave (and many walls with none), red-ochre carved door frame (awning slot), torch instead of lantern, no shop windows/awnings/flower boxes/knee braces, tier skirt roof (shingled pent roof) at the head of any wall that carries a floor above (stave hall look for stacked floors). roof.ts: gable end has no window/collar/strut, crossed rake boards run past the ridge and end in red-ochre dragon heads. build.ts: smoke hole (wood-lined rim, glowing mouth) on the ridge in place of every chimney.
- Shared engine hooks (all gated, Bay output unchanged): `BuildRules.terraces?: false` (src/town/roofs.ts: no decks, lower roofs against a taller wall become lean-tos), `BuildRules.tiers?: true` + `BuildingOpts.upper` (src/render/town/specs.ts computes the mask only when the theme asks, added to the cache key only when set).
- Frostfjord: palette without falu red (tarred, silver-grey, dark oak, weathered timber, peat; green and dark turf, silver and tarred shingle, golden thatch roofs; boardwalk-brown walks with dark log edge; ruts as lane lines; door, trims, timber dark; coats in natural dyes), `roofStyle` ties covering to roof colour (turf, wooden shingles, thatch), kit wrapper without dormers/gable windows/porches, torch as street lamp, farmstead decor (log bench, woodpile, fish rack, barrel, stool, rune stone, shield rack), no window boxes.
- e2e/r10-frostfjord.mjs `--p3` writes p3-*.png (the season helper now forces the snow ease, the harness clock is frozen).

Known gaps: longships, beacon fire and small longhouse islets (open sea still Bay boats, ferry, lighthouse); lane has no plank seams and the road paint (crossings, parking brackets) is only recoloured to ruts; turf walls and thick turf roof herringbone not modelled; no smoke wisp; stave halls are tiered skirts on the Bay's roofs (no carved finials); bunting and festival strings unchanged; sled colours; far copy (tier 2) has no tier-skirt detail beyond flat quads.

## Phase 4: design review fixes (FF-D items except FF-D02 and FF-D11, owned by the sea agent), 2026-12-09

| ID | Status | What |
|---|---|---|
| FF-D01 | done | `build.lane = { unpaved: true }` plus `kit.ground = frostGround` (`groundTemplate` look `{ unpaved, boards }`): no zebra crossings, bays, dashes or kerbs; soft ruts; the verge beside open ground is a pale snow bank (palette `curb`); bays become sled racks (`props.hitch`: two A-frames of crossed poles, ridge pole, rope coil, spare runners). |
| FF-D09 | done | Walks beside houses are plank boardwalks: planks across the walk with dark seams (a dark floor a hair lower shows in the gaps, per-plank tone), a round log edge on the lane side (SLOT.TIMBER chamfer), also on the bend arcs. |
| FF-D03 | done | Cause: the snow-cap discard mask in `render/season.ts` was a per-cell hash (`floor(vWp.xz * 9)`) so any snow below 0.8 punched square holes (diamonds on a tilted roof). Now a smooth multi-sine blob mask in world space that discards nothing at snow >= 0.7 and thaws in big soft patches. Corner shards were the tier skirts (see FF-D04). |
| FF-D04 | done | Tier skirt rebuilt (`walls.ts skirt`): bigger pent (out 0.26, drop 0.15), fascia board along the eave, closed dark soffit, carved brackets every 0.3, and at convex corners the extended ends are lowered to the neighbour's slope (a true hip, no cut edge). Dragon heads at the gables are 1.8 times bigger with a neck curve, snout, jaw, crest. Not done: separate finial posts on the top ridge (the crossed bargeboards are the finials). |
| FF-D05/06/07 | partly | Roofs steeper (PITCH 1.85, was 1.55) so the roof dominates; stave grooves deeper (groove 0.5, lean 0.8, tone 0.88..1.08); dragon heads scaled up; smoke hole hood bigger (r 0.12) with glowing slits on four sides (reads by day, lights at night). Not done: turf wall courses with herringbone, ridge sag, turf tufts and flowers, longhouse footprints (engine). |
| FF-D08/15/16 | done | Midnight sun grass muted (0x7f9566), Thaw and First snow muted; warm fieldstone palette; night: firelight slit in every door and glowing smoke-hole slits on top of the ground pools; painted red-ochre dragon heads and door frames on dark tarred timber keep the winter contrast. |
| FF-D10 | done | `StoneWall.rough` (gated on viking): rounder uncut stones (superellipse 2.9, wobble 0.2), 1.35 times longer, higher relief; warm grey-brown palette. Bridge and banks: the bridge is the Bay's stone arch (no theme hook for bridges; noted). |
| FF-D12/14 | partly | Ice rims: the frozen band (below) covers the sea edge; river banks unchanged. Reindeer and sledge not touched (time). |
| #161 | done | Frozen shallows: `SurroundKit.ice`, `sea.setIce(snow)`; fragment block gated on `uIce > 0.001` (zero cost in the Bay): ice grows from the shore with the season snow, ragged rim, pale blue-white, patchy cracks, snow drifts, dark fishing holes at full freeze; ice-fishing huts (`render/icehuts.ts`, one merged mesh, up to 7, shown when snow > 0.8). Aurora: `SkyKit.aurora`, `render/aurora.ts` (3 ribbon curtains, all motion in shaders, one uniform per frame, visible at night only). |
| FF-D17 | done | `frostfjord/trees.ts`: flared drooping firs (5 tiers) and white birches with sparse yellow-green crowns (round and blossom kinds). |
| FF-D18..21 | not done | Props, sea colour, shop hatch, blank walls: time. |

## Phase 5: settlement layout and winter details (Opus review of the merged build), 2026-12-09

Done:
- Farmsteads: new optional `BuildRules.steads { minRow, maxRow }` (Frostfjord 2..4) read in `town/generate.ts` (small gated block; rows in `town/steads.ts`, no change when absent, Bay generate untouched). Each plot is a straight row of 2 to 4 one-storey street-side cells (a longhouse), or one lone hall; the ring of cells around it stays free as yard (reserved, no coverage top-up in this mode). Storeys come from the existing `BuildRules.floorsAt` (Frostfjord: 93% one storey, 4.5% two, 2% three stave halls). Generated towns have no lean-to annexes any more (halls stand alone in a yard), so the tier skirt and lean-to roof junction artifacts only show in player-built stacks.
- Ice rims: `uRiverIce` (render/season.ts, snow when `surround.ice`, 0 in the Bay) and a gated block in the river water shader (render/town/shader.ts): pale ragged ice shelves from both banks that widen with the snow and melt away with it (none in Thaw and summer).
- Boat doors: viking kit ground-floor walls that face a river corner (wet bit) open in a wide boat door (kit `build.ts`, viking only), so river-side houses read as boathouses.
- Aurora: lower ray frequency, soft foot (no hard band).
- e2e/ff-close.mjs: hand-built hall and lean-to close-ups (winter).

Not done (gaps): lean-to roof and tier skirt junction geometry in player stacks (the skirt end hangs over a lean-to; the lean-to hip peaks at the taller wall; snow cap there shows a sharp plane); stilted sea boathouses (the kit gets no over-water flag, level 1 of a stilt house is not `ground`); rough-stone snowy river banks; rounder reindeer and better sledge; FF-D18 to D21; thaw patchy snow.

## Phase 6: player-built joins, reindeer (Sonnet, ~45 min pass), 2026-12-09

Done (all gated on `Extras.viking`, the Bay is untouched):
- Lean-to roof (`roof.ts roofSurface`, `vkLean`): a roof beside a taller wall is one clean pitched plane that rises to the wall, stays level along it for half a cell either side and hips down only at the open end (the old bilinear patch peaked in a spike at the wall midpoint). A dark flashing board (`roll`, SLOT.TIMBER) runs along the wall line. The snow cap follows the surface, so the blanket is smooth. Hearthmoor is not affected (gate is viking only).
- Tier skirt (`walls.ts skirt`, `skirtTaper` from `build.ts`): where a skirted wall runs into a wall of another owner at the cell centre (concave notch, or a lower neighbour's wall in line), the pent narrows out and up into the wall along 0.26 m (smoothstep), so no square cut end hangs over the neighbour.
- Reindeer (`mobility.ts`): rounded thighs and smooth tapered shins with a knee bend, round hooves; antlers are one thicker curved beam plus one brow tine each side with round knob tips (no sharp tines). Sledge: curled prow rolling up into a round scroll, gunwale rails.
- e2e: `e2e/ff-close.mjs` has `JOIN=1` join close-ups (join-0..2) and `e2e/ff-sleds.mjs` (follow-cam sled shots, not yet working: a camera low near the ground does not show the sled in headless runs, a high one does; the sled moves at any clock speed above 0, and at speed 0 the figures are not redrawn). The sled shots were NOT looked at, so the new reindeer and prow are unverified visually.

Not done: stave hall top (steep gable, finials, deeper tier skirts), stilted boathouses (plan: pass `wet` for slot 2 over a stilted gap in `specs.ts` when `theme().build.tiers`, and let the kit's boat-door rule accept `o.wet` without `o.ground`, one door in three by hash), rough-stone river banks, rune stones. The lean-to against a hip still ends in a rounded dome where it meets a taller wall (see hall-2); a gable-ended mono-pitch would be cleaner.

## Phase 7: stave hall tiers and boathouses (Sonnet), 2026-12-09

Done (all gated on `Extras.viking`; Bay parity 30 of 30 identical):
- Tier skirt (`walls.ts skirt`): stepped shingle pent roof, out 0.30, drop 0.16 plus 4 courses of 0.014 (about 36 degrees), each course has a dark butt edge facing outward (reads through the snow), fascia 0.05, dark soffit, carved brackets (none on the corner extension). `skirtExt` in `build.ts` is 0.30 to match.
- Top roof: verified a steep gable with crossed dragon bargeboards, no cone (spires:false holds).
- Boathouses: `BuildingOpts.over` (bit mask of corners on stilts over the sea, set in `render/town/specs.ts` only when `theme().build.tiers`, slot 2; cache key only when set). Kit: one wall per such cell becomes a wide boat door, dark inside, with a small faering bow (`kind2` in `build.ts`, garage branch in `walls.ts`). Viking boat doors (river houses too) are now dark, not the garage brown.
- e2e/ff-boat.mjs: stilt house close and mid shots.

Gaps: convex-corner hip of two skirts still shows a small sheared patch beside lean-tos at the far right of some boathouse shots; the faering bow is tiny; stilt houses keep the Bay's timber frame (no plank walls beyond staves, no turf-specific roof).

## Release blockers (Sonnet), 2026-12-09

- FF-N01 (P0, snow slashes): root cause was the cap thickness. `snowCap` offset the cap straight up by T0 (0.056 m); on a steep roof (pitch 1.85, about 60 degrees, big halls) that is only about half T0 along the surface normal, so the shingle tiles (which lift off the slope along its normal) and ridge rolls poked through the cap as dark vertical slashes. Fix in `bay/kit/roofcover.ts`: the rise is divided by the cosine of the local slope (from finite differences of `S.p3`, clamped at 0.42) so the thickness along the normal stays T0. Viking/snow worlds only (the Bay never calls snowCap). Seeds 7, 11 and 23 at the mid camera are clean. Harness note: with the frozen clock the season never eases in, so the thaw mask (partial snow, holes in big soft patches) showed as grey ellipses in review shots; `e2e/r10-review.mjs` now pumps winter to full for Frostfjord, and has `STOP=<shot>` to exit after one shot. Residual: faint hairline dashes along a few ridges (ridge roll vs cap at a crease); not fixed.
- FF-N02 (P1, night sea band): not software GL, our ice shader (`render/sea.ts`, `uIce` block, so Bay untouched). The ice used `sin(x*2.3)*sin(y*1.9)` for its tone (a regular checkerboard) and the snow drifts were a fixed near-white times the night factor (neutral grey, which reads tan against the blue ice). Now: low-frequency noise tone, a deeper moonlit blue at night (`nite`), and drifts as a paler tone of the ice itself.
- FF-N03 (P1, "balustrade" on the river-mouth pier): the pier railings are already off (PierLook.plain); the bar-and-post thing is the Frostfjord fish-drying rack (`pier.ts rack`, `look.racks`), two uprights, a pole and a row of hanging cod, which reads as a balustrade from above. Rebuilt as two A-frames of crossed legs carrying one pole with paired pale cod (no vertical posts standing on the deck). Gated on `look.racks`, so the Bay and Hearthmoor are unchanged.
- Shots: /mnt/project-files/r10/ff-blockers/. Bay parity 30 of 30 identical (r10ff7 vs r10m4); vitest 73 files, 510 tests pass; e2e/r10-frostfjord.mjs ALL OK.
