# R9 phase A: theme system foundation (Sonnet)

Branch `claude/project-thread-pp5lds`. Baseline first-load bundle (Release 8, `npx vite build`): `index-*.js` 1,081.89 kB (gzip 330.77 kB), one chunk.

## Done
- R9-TS-03 (#106): `Theme` split into sub-kits (`src/theme/types.ts`, new `src/theme/kits.ts`); the Bay fills them in `src/theme/default/world.ts`. Engine code not migrated; TODO(R9-TS-xx) markers in `kits.ts`.

## Next
- R9-PB-01 (#128), R9-TS-11 (#114), R9-TS-01 (#104), R9-TS-02 (#105), R9-WP-04 (#124).

## Decisions
- New sub-kit types live in `src/theme/kits.ts`; older ones keep their own files.

## Open questions
- (none yet)
