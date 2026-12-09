# R9 phase A: theme system foundation (Sonnet)

Branch `claude/project-thread-pp5lds`. Baseline first-load bundle (Release 8, `npx vite build`): `index-*.js` 1,081.89 kB (gzip 330.77 kB), one chunk.

## Done
- R9-TS-03 (#106): `Theme` split into sub-kits (`src/theme/types.ts`, new `src/theme/kits.ts`); the Bay fills them in `src/theme/default/world.ts`. Engine code not migrated; TODO(R9-TS-xx) markers in `kits.ts`.

- R9-PB-01 (#128): `src/theme/default/` renamed `src/theme/bay/` (`bayTheme`, id `bay`; the new sub-kit fills are `bay/parts.ts`). Kit modules (build, ground, pier, stilts, roof, roofparts, round, stone, terrace, walls) and their tests moved to `src/theme/bay/kit/`. Engine keeps `src/modules/kit.ts`, `select.ts` and new `src/modules/layout.ts` (cell predicates, liftAt, mouthCorner, stair frame, DECK_Z, `BuildingOpts`/`PierOpts`/`StiltOpts`). `Kit` in types.ts now has explicit signatures. Tests outside the theme use `src/theme/testing.ts` wrappers; tests of Bay internals (roofs, s4, causeway) moved into `bay/kit/`. `e2e/hero` reads `theme().props`.

- R9-TS-11 (#114): `Theme.build` (`BuildRules` in kits.ts, Bay values in `bay/rules.ts`) holds roofRise, terrace, towerWindowCols, shingle, chimney and the facade rules. Removed from config.ts; Bay kit reads `bay/rules` directly, engine (main, pick, wildlife, district, render/town) reads `theme().build`. Facade: only `windowsOnOpenWallsOnly` is wired (blindArms); door and garage rules are data with a TODO (town/buildings.ts door search is entangled with the sim).
- R9-TS-01 (#104): `src/theme/registry.ts` lists the nine worlds (id, working name, pitch, three highlights, status, card art path, accent, optional music, lazy `load`). Only the Bay has `load` (`import('./bay')`, own chunk). Page title is `activeWorld().name`; the music URL comes from the registry (`audio/engine.ts` `musicUrl`, null when a world has no track; the engine does not yet hide the slider). `ThemeText.title` removed. Pitches and highlights are mine (the Claude Doc was not readable); accents are one palette colour per world (frostfjord: aurora, cloudrest: sky, others as named in the spec).
- R9-TS-02 (#105): `src/theme/boot.ts`: `requestedWorld` (`?world=`, else localStorage `porchlight.world`), `chooseWorld` (known and playable, else `fallbackWorld`, the hook for the phase C picker), `bootWorld` (awaits the loader, `setActiveWorld`, `setTheme`; called with top-level await in main.ts), `switchWorld(id)` (store + `?world=` + reload). `theme()` now throws if read before `setTheme`; vitest runs `src/theme/testsetup.ts` (new `vitest.config.ts`) which sets the Bay. Template cache keys are prefixed with the theme id (render/town/specs.ts).
- R9-WP-04 (#124): `src/theme/access.ts` `worldAccess(id, {all, worlds})` returns playable, comingSoon or locked; `?worlds=all` (`allWorldsFlag`) opens implemented worlds. `World.locked` is the data switch for the locked state (no world sets it). Tests in `src/theme/registry.test.ts`.

## Bundle (`npx vite build`)
- Release 8: index 1,081.89 kB (gzip 330.77 kB).
- Now: index 737.35 kB + bay 108.75 kB + shared 246.65 kB = 1,092.75 kB (+1.0 percent); gzip 222.70 + 45.22 + 68.59 = 336.51 kB (+1.7 percent).

## Next
- Phase B: migrate render, sim and audio to the sub-kits (TODO(R9-TS-xx) markers).

## Decisions
- New sub-kit types live in `src/theme/kits.ts`; older ones keep their own files.

## Open questions
- (none yet)

## Checks at the end
- `npx tsc --noEmit` clean; `npx vitest run`: 78 files, 562 tests passed (553 before plus 9 new).
- Browser smoke (dev server and `vite preview` of the production build): boots with no console errors; `?world=kelp` and `?world=zzz&worlds=all` fall back to the Bay.

## Notes for Opus
- Visible by design: the tab title is now "Porchlight Bay" (registry name) instead of "Porchlight".
- Commits: #106, #128, #114 each have their own commit; #104, #105 and #124 share one.
