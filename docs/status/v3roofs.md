# v3roofs (#45)
2026-12-01 18:18 started. Running full vitest baseline (about 3-6 min, large roofgap scans). Next update within 15 min.
2026-12-01 18:19 door fix committed (cause: home unit whose ground cells are behind the shop it sits on had no door candidates). Next: roofgap cracks (restore fixtures, find the failing roofs).
2026-12-01 18:20 running exploratory 4 fixtures x 20 seeds roofgap sweep at tier 0 (expect ~5-10 min); output in scratch gap.txt
2026-12-01 18:29 taking BEFORE shots (vite + chrome, ~1-3 min)
2026-12-01 20:04 fixes so far: door (committed), prof per block (roofs.ts), deck test sweep + courtyard-hub exemption, roofgap slope-aware metric + 20-seed sweeps. Running roofgap.test.ts (~5-10 min).
2026-12-01 20:21 root cause 2: roof plan and block searches were capped at 400 vertices, so in a big connected town each vertex saw a different block (anchor hash, deck plan) -> mismatched mansard/half-hip styles between neighbours. Removed caps, memoised sections/raw roofs/block flags. Running roofs+perch+town tests.
2026-12-01 20:22 perch test: thresholds restored (3 kinds, 6 cm); window 1 cm (slope artefact). Running full roofgap.test.ts (about 6-8 min), then full suite (~3 min).
2026-12-01 20:35 roofgap run still going (>25 min; slower than the 6 min of before, probably the uncapped plan); checking
2026-12-01 20:40 taking AFTER shots, then full suite (~3-5 min)
2026-12-01 20:51 full suite running since 20:41 (long: roofgap sweeps ~10 min, CPU shared); next update on completion
2026-12-01 20:59 suite failures were CPU-contention timeouts (load avg 50 from other runs); roofborder/roofing/roofgap base/perch pass alone. Timing sweep describe alone.
2026-12-01 21:07 done: all fixes in; sweeps pass alone; perch restored.
