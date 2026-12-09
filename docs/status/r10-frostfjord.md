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
