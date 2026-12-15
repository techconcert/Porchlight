# R12 polish (branch r12-polish, worktree wt-sites)

## Done
- #186 work sites: src/theme/lantern/sites.ts (tea-rows, rice-paddy, silk-house, paper-yard, canal-bank with a sampan that rows out) and src/theme/oasis/sites.ts (palm-garden, seguia-gate, shaduf-well, pottery-yard, date-mats). Opt in via `sites` in each theme index. Act ids prefixed ln- / oa-. Three LODs, seasonal looks (paddy flooded, green, gold, drained; tea tips; dates in autumn; palm spathe in spring).
- #187 (partial): the mud look no longer blanks the last open wall of a cell (build.ts `mudBlind`); gated by `extras().mud`.
- Tests: src/town/sites.test.ts now covers lantern and oasis; e2e/r11-sites.mjs takes lantern and oasis (kinds and act-id checks), `OUT=` env for shot folder; r11-lantern and r11-oasis e2e take `--port=`.

## Not done
- #185 (Lantern roofs over bent walls): not attempted in the time box. Known cause (r11-lantern phase 6): the relaxed grid's curved footprint; needs straightened hip planes in roof.ts (eastern only).
- #187: no look at street shots to confirm every home shows an opening; walls touching a building stay blind by design.
- Not shown: Oasis pollination climber is a rope loop and footholds only (crews cannot climb); no seasonal shots for Oasis summer/winter or a Lantern street.

## Checks
tsc clean; vitest src/town/sites.test.ts + src/theme 159 passed; Bay parity r5-audit --dry 30/30 byte-identical to r11m6 (pl1 deleted); e2e r11-sites lantern and oasis ALL OK (arrivals 10 and 3); r11-lantern and r11-oasis ALL OK. Shots in /mnt/project-files/r12/polish/.

# R12 polish 2 (branch r12-polish2, worktree wt-sites)

## Done
- e2e/r12-sweep.mjs: per world (bay hearthmoor frostfjord lantern oasis) boots, Generates seed 7, nine shots (overview, mid, two street-level, site, dusk, night, winter, winter street) to /mnt/project-files/r12/sweep/<world>-*.png. `ONLY=a,b` limits shots, `OUT=` moves them.
- #187 confirmed at street level (8 lane views): every lane-facing wall of an Oasis home shows a door or a row of vent slits; the remaining blank stretches are party walls and tower sides by design. No code change.
- Sweep issues filed (milestone 11, label bug): #188 Frostfjord translucent grey panel on a shop front plus dashed shadow marks on snow; #189 Lantern black wedge through a gable wall and a capped-off post; #190 Lantern banana roofs (same cause as #185).

## Not done
- #185 stays open. Finding: the hip planes in roof.ts are straight in the cell frame; the bulge comes from the relaxed quad's bilinear warp plus the street bend (src/render/bend.ts, src/render/town/place.ts), which move roof points as much as walls (bend is at most about 9 cm, so the real cause is the quad skew). Needs roof z built after the warp, not a roof.ts change.
- Possible but unconfirmed: dark floating slivers around the camera in one Oasis lane view (camera probably inside a wall). Oasis night ground shows blotchy grey patches; not filed.

## Checks (polish 2)
tsc clean; no src changes (Bay parity untouched, dry run skipped). e2e on port 5183: r10-hearthmoor ALL OK, r10-frostfjord ALL OK (its picker check was stale: `?world=` now boots straight in, the picker is `?picker=1`; test fixed), r11-lantern ALL OK, r11-oasis ALL OK, r11-sites bay hearthmoor frostfjord lantern oasis ALL OK.
