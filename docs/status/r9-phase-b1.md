# R9 phase B1: render-side theme kits (Sonnet)

Branch `r9-b1` (from the end of phase A).

## Done
- R9-TS-04 (#107): `render/surround.ts` `createSurround` dispatches on `theme().surround.kind`: `sea` is `render/sea.ts` (colours now read from `theme().surround.water/shore`), `plain` is a flat vertex-coloured disc just under ground level (`surround.plain` colour) with every water call a no-op, `cloudSea` and `seaFloor` throw "not built yet" (design notes in the `SurroundKit` doc). `theme/surround.ts`: `hasWater()` (the flag the sound side reads to drop sea layers) and `hasOpenSea(part)`. Beach finds (update, tap, prune) and their menu item are off without water.
- R9-TS-05 (#108): `daylight()` reads `theme().sky.keys`; `createScene` throws for `space` and `waterSurface`. Dome, fog, light rig untouched.
- R9-TS-06 (#109): `OpenSeaKit` gains `cottages`. `createOpenSea.set` draws the plan in full (same random stream) and trims it: no islets (no lamp, no cottages), no boats, no lighthouse, no cottages. Sea life and wildlife renderers return inert objects when absent; the ferry never routes without islets or the `ferry` flag; an empty static mesh is not added.
- R9-TS-12 (#115): `ambience.weather.dress { precip: 'streaks' | 'flakes', fog: 'banks' | 'haze' }`, read in `render/weather.ts`; the Bay is `streaks` and `banks` (identical to today, snow still comes from the season). Menu labels already came from `theme().ambience.text`; nothing else needed.
- Test: `src/render/surround.test.ts` (plain surround and a theme with no islets, boats, sea life, wildlife, ferry; lighthouse and cottages only; stub kind throws).

## Decisions
- Colours of the surround stay duplicated in `palette.sea/sand/wet/bed` because `palette.baked` and `parts.test.ts` read them; the engine reads `surround`.
- A plain surround treats "no water" as no open sea at all (`hasOpenSea` needs `hasWater`).
- Commit split: `kits.ts` and `bay/parts.ts` edits (all four issues' type changes) are in the #107 commit.

## TODOs for others
- Sound (B2): drop the `sea`, `surf`, `burble`/`fall` layers and gull events when `!hasWater()` (layers are theme data in `theme.sound`; the engine still drives them from `coast`).
- Sim wildlife (`town/wildlife.ts`) still runs when `openSea.wildlife` is false (only drawing is skipped); the habitat builder is B2/phase C.
- The river mouth cell and pier code were not changed: with a plain surround the grid still has water vertices (just not drawn), so nothing crashes, but a river mouth there shows plain ground. The proof theme (phase C) should check how piers look.
- Sea and plain `Surround` interface: `shoreMaterial.color` is the night tint, as before.

## Checks
- `npx tsc --noEmit` clean. Browser smoke (vite, chromium, hours 6/12/21): no console errors, plan has 5 islets and 4 boats.
