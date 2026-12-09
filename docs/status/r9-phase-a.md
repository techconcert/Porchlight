# R9 phase A: theme system foundation (Sonnet)

Branch `claude/project-thread-pp5lds`. Baseline first-load bundle (Release 8, `npx vite build`): `index-*.js` 1,081.89 kB (gzip 330.77 kB), one chunk.

## Done
- R9-TS-03 (#106): `Theme` split into sub-kits (`src/theme/types.ts`, new `src/theme/kits.ts`); the Bay fills them in `src/theme/default/world.ts`. Engine code not migrated; TODO(R9-TS-xx) markers in `kits.ts`.

- R9-PB-01 (#128): `src/theme/default/` renamed `src/theme/bay/` (`bayTheme`, id `bay`; the new sub-kit fills are `bay/parts.ts`). Kit modules (build, ground, pier, stilts, roof, roofparts, round, stone, terrace, walls) and their tests moved to `src/theme/bay/kit/`. Engine keeps `src/modules/kit.ts`, `select.ts` and new `src/modules/layout.ts` (cell predicates, liftAt, mouthCorner, stair frame, DECK_Z, `BuildingOpts`/`PierOpts`/`StiltOpts`). `Kit` in types.ts now has explicit signatures. Tests outside the theme use `src/theme/testing.ts` wrappers; tests of Bay internals (roofs, s4, causeway) moved into `bay/kit/`. `e2e/hero` reads `theme().props`.

- R9-TS-11 (#114): `Theme.build` (`BuildRules` in kits.ts, Bay values in `bay/rules.ts`) holds roofRise, terrace, towerWindowCols, shingle, chimney and the facade rules. Removed from config.ts; Bay kit reads `bay/rules` directly, engine (main, pick, wildlife, district, render/town) reads `theme().build`. Facade: only `windowsOnOpenWallsOnly` is wired (blindArms); door and garage rules are data with a TODO (town/buildings.ts door search is entangled with the sim).

## Next
- R9-TS-01 (#104), R9-TS-02 (#105), R9-WP-04 (#124).

## Decisions
- New sub-kit types live in `src/theme/kits.ts`; older ones keep their own files.

## Open questions
- (none yet)
