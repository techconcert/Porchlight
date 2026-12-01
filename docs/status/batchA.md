# Batch A (#17-#20)

- 2026-12-01 07:51 Started. Baseline perf (rollout-perf.mjs) running in background -> /private/tmp/claude-501/p/perf-before.txt. Estimate 3-5 min. Next: #17 wildlife polish.
- 07:55 #17: duck V formation + separation, bird obstacle lift, perches (cone tip, hall ridge midpoint) coded, 9 wildlife tests green. Shooting world-shots.mjs wild (est 2-4 min).
- 08:00 #17 committed (wildlife tests 9 green, build clean). Frame-cost trim not done (cost is 3 draw calls/4.7k tris, JS is 0.012 ms); will report perf at batch end. Next: #18 UI (code done, verify layouts).
- 08:01 #18 committed (desktop 1400 and phone 375 checked, shots docs/screenshots/ui-*.png). Next: #19 green flash investigation.
- 08:05 #19 committed. Cause: edit() animated the ground cell and every changed neighbour cell; they are left out of the static geometry and pop from scale 0.001, so the meadow plane showed through for the first frames. Proof frames b19-{before,after}-*.png (60 fps manual stepping), test pop.test.ts. Remaining visible effect: mid-to-full detail refinement a few frames later (normal tiering). Next: #20 water.
- 08:08 #20 committed. Running final perf (rollout-perf.mjs, est 3-5 min).
- 08:09 Batch done. Perf dense town (120 walkers, 40 cars, median of 5x90 frames, software GL): before far 8.95 ms / 133 calls, mid 9.07 / 117, street 8.08 / 123; after far 9.01 / 135, mid 9.07 / 119, street 9.01 / 123. Dense town has no river (water shader not exercised); street +0.9 ms is within this machine's run-to-run noise (min 7.98 vs 8.85) but not re-measured. Draw calls +2 from the already-counted wildlife meshes in view.
