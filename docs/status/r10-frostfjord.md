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
