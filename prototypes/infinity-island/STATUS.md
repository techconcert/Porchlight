# Infinity island prototype - status

Branch `claude/project-thread-k6p1u1`. Everything is under `prototypes/infinity-island/`; nothing in src/, index.html, package.json, e2e/ or docs/ was touched.

Run: `npm run dev`, open http://localhost:5173/prototypes/infinity-island/ (`?hour=19` for dusk). Shots: `node prototypes/infinity-island/shots.mjs [before|day|night|low|all] [outDir]`. Typecheck: `npx tsc -p prototypes/infinity-island/tsconfig.json`.

## Milestones
- [x] M1 noise-shaped grid (mask on the lattice, pinch and tip cleanup, boundary smoothing) with the real town on it
- [x] M2 sea: per-pixel depth-map water (turquoise shallows, mid blue, deep blue limit), seabed/beach terrain, rocks, spit, sandbar
- [x] M3 endless sea into fog, sky dome (no plane edge)
- [x] M4 stilt houses and boardwalks in the shallows, 8 distant islands (2 lit villages), lighthouse with sweeping beam, 4 boats
- [x] M5 screenshots, 3 iteration passes (inverted island winding, beam cone direction, night foam, camera framing for the low shot)

Screens in /mnt/project-files/infinity-island/: ii-hex-before, ii-three-quarter-day, ii-dusk, ii-night, ii-low-horizon, ii-low-night.
