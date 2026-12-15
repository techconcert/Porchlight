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
