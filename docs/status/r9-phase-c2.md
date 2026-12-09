# R9 phase C2: proof theme and integration gaps (Sonnet)

Branch `r9-c2` (from the merged end of phases A and B).

## Done
- R9-TS-15 (#118) `src/theme/proof/index.ts` (own chunk, `import('./proof')`): the Bay's kit with a lilac and teal palette (hand-picked pastel wall and roof families, hue-turned sky, meadow, cars and coats, horizon leaning to the ground colour), `plain` surround (lilac ground), no islets, boats, sea life, wildlife or ferry, one flying vehicle `drone` (travelHeight 0.55, speed 1.2, `parks: false`), a new act `sketch` (own prop, mood and sentence "Sketching the view", first in the list), a sound recipe without `sea`, `surf` and `gull` plus a new `hum` layer and `ping` event, no music track, Pier hidden, renamed weather (Still, Drift, Haze) and seasons (Bloom, Glow, Ember, Frost), `precip: 'flakes'` and `fog: 'haze'`.
- Registry: `World.dev` flag, `proof` appended last (island-code index order stays append-only), `PICKER_WORLDS` (the list without dev worlds; the picker must read this, not `WORLDS`). `worldAccess`: a `dev` world is playable only with `?worlds=all`, else coming soon, so `?world=proof` alone boots the Bay.
- Gaps: sound drops sea layers by the proof recipe omitting them (no engine gate; the Bay recipe is untouched). The wildlife sim (`Wildlife.setHabitat` and `update`) and `buildHabitat` in main.ts do not run when `openSea.wildlife` is false. Generate builds no piers or stilt houses without water (`hasWater()`; the rng call is kept so the Bay stream is identical).
- Vehicles with `parks: false`: confirmed in the e2e that waiting cars have scale 0 (nothing hangs in the air) and driving drones move.
- Plain surround looked at in `/mnt/project-files/r9/r9-proof-*.png`: flat disc under the land, no gaps at the rim, no z-fighting seen. Fixed: piers over the plain (generator), the hard green horizon band against the ground (sky horizon now leans to the ground colour).
- Tests: registry and access (dev world), `town/wildlife.test.ts` (no sim without wildlife), `town/generate.test.ts` (no piers without water).
- `e2e/r9-proof.mjs` (+ `query` option in `e2e/fixtures.mjs`, default unchanged): proof for one game day at speed 60, drones driving, `sketch` seen, no console errors, Pier hidden, screenshots day and night (island, street, edge), then switching `?world=bay`, `?world=proof&worlds=all`, `?world=proof` (falls back to the Bay), Bay again with its own saved town.

## Notes
- Rivers still exist in the proof world (the River tool stays); they keep the Bay's water colour.
- Piers can still be built by hand if a player edits through code; only the tool is hidden.
