# v3 #39 distant islands, lighthouse, boats (status log)

- 01:37 read issue, spec 6/7/10, prototype. Plan: new src/render/opensea.ts (pure plan + merged geometry), hooked only in main.ts (scene.ts untouched). 5 draw calls: static (islets, cottages, trees, lighthouse), glass, beam, boats (dynamic merged), halo+wake. Own haze (longer than the scene fog) so islets stay visible. Camera limits measured: extent 44, reach 45, maxDistance 133, camera far 532. Next: write opensea.ts (about 20 min), then a vitest file (--maxWorkers=2, about 1 min), then shots (about 5 min software GL).
- 01:48 opensea.ts written (5 calls), hooked in main.ts, vitest file passes (5 tests, 1 s). Next: e2e/v3-opensea.mjs shots, about 3 to 4 minutes in software GL (one frame per shot, loop stopped); will look at each and tune.
- 01:55 shots done and reviewed (docs/qa/v3-opensea-*.png), tests pass, reset checked in the page (no console errors). Committing now.
