# World themes (R5 #65)

A theme is one `Theme` object (`src/theme/types.ts`) chosen at boot. Worlds are listed in `src/theme/registry.ts` and loaded lazily; `bootWorld` (`src/theme/boot.ts`, awaited in `src/main.ts`) calls `setTheme(...)` before anything reads `theme()`. There is no hot swap: switching worlds reloads the page. The Bay theme (`src/theme/bay/`) is today's cottage town.

## What a theme provides

| Field | What | Default theme file |
|---|---|---|
| `palette` | Named colours (`sky`, `roof`, `road`, `coats`, ...), wall families and roof colours with weights, colour exclusions, district shares, sky keys by hour, ground and sea colours, sand and wet sand | `bay/palette.ts` |
| `palette.baked` | The colours baked into the town's vertices: one per fixed slot (`slots`), what a bank or meadow blends to as sand rises (`mixTo`), and the stone, wall and roof family tones | `bay/palette.ts` |
| `kit` | Geometry factories that return the engine's `Template`: `building`, `ground` (roads, sidewalks, bridges, banks, water), `pier`, `stilt` | `bay/kit/build.ts`, `pier.ts`, `stilts.ts` |
| `props` | Trees (`treeSizes` is placement data: canopy radius and perch heights derive from it), people, cars, lamps, fences, benches, garden bits, ponds, fountains. Builders add triangles to a `Builder` (`src/theme/geo.ts`) at three levels of detail | `bay/props.ts` |
| `text` | Page title, toolbar label and icon per tool, Reset and Generate labels | `bay/text.ts` |

Read the theme lazily: never at import time. Use `theme().palette...` inside functions, or `themed((t) => ...)` (`src/theme/index.ts`) for derived tables and colour objects, which are rebuilt if the theme changes.

## What stays engine-owned

- The `SLOT` enum and the `Template` contract (`src/modules/kit.ts`). A theme needing a new colour slot adds an id to `SLOT` and a colour in its own `palette.baked.slots`; there is no per-theme enum.
- Scale and grid constants in `src/config.ts`: `QUAD`, `FLOOR_HEIGHT`, `P`, `MAX_FLOORS`, lane width, sidewalk width, bay size, car and door sizes, terrain, tiers and sim numbers. A theme fits them: a trail is a road with another colour and surface at the same width.
- Module selection (`modules/select.ts`), occupancy, grid, terrain, pathfinding, sim, and the render pipeline (`render/town.ts` and `render/town/*`: cell specs, placement onto quads, slope refinement, tiers, merging).
- Tool ids and keys (`ui/tools.ts`); the theme only names them.

## Adding a theme

1. Start with a recolour: copy `bay/palette.ts`, change the colours, tables and `baked`; set it in `main.ts`. This works end to end today.
2. Swap props and words: provide a `PropKit` (keep `treeSizes` and the kinds) and a `ThemeText`.
3. New buildings or ground (tents, trails, curved eaves): provide `kit` factories with the same signatures as `buildingTemplate`, `groundTemplate`, `pierTemplate`, `stiltTemplate`. They get the corner states and options; the engine does the rest. Expect real work per building family.
4. Check: `npx tsc --noEmit`, `npx vitest run`, and `node e2e/r5-audit.mjs --only <subjects>` against `docs/qa/r5-audit/`.

## Known leftovers

- (R9-TS-11 done) Cottage tunables and facade rules are `Theme.build` (`bay/rules.ts`); only `windowsOnOpenWallsOnly` is read by the engine so far.
- (R9-PB-01 done) The kit modules live in `src/theme/bay/kit/`; the engine keeps `src/modules/kit.ts` (SLOT, Template), `select.ts` and `layout.ts` (cell predicates, option bags, shared geometry). Rewrite of this guide is R9-TS-16.
- Lighthouse, islet cottages, boats, wildlife and sea life (`render/opensea.ts`, `wildlife.ts`, `sealife.ts`) are default-theme flavour not yet behind `Theme`.
- (R9-TS-02 done) `Town`'s template cache keys start with the theme id.
