00:11 qa2-fix start: D1 root cause found: contact-shade SKIRT quad of ground-floor walls (walls.ts) lies over the neighbour quadrant, i.e. over water; plus house corner in open water had its corner post over a filleted pocket. Fix: wet bit skips skirt; house corner in water gets a swollen rounded bank (ground.ts); no water pocket when diagonal is land.
00:20 D1 committed (ed1eb5f). Next D2/D3 then D4, D5.
00:25 D2/D3 (ec), D5, D4 committed. Next: bridge/corner checks, final shots, tests/build.
00:40 All five defects fixed and committed. Checked: corner/narrow bridges (clean), banks, dead end (faint pale facet remains in the water at the dead-end arc), glow is depth tested by design, cars/walkers covered by existing tests (green). Shots in docs/screenshots/qa2-fix-*.png.
