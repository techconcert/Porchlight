# Porchlight

A small, cozy web town-builder (TypeScript + Three.js + Vite). See `CLAUDE.md` for decisions and milestones, `docs/design-guidelines.md` for art and UX rules.

M0 status: irregular relaxed quad grid, stackable placeholder blocks, orbit/pan/zoom camera.

## Scripts
- `npm run dev` start the dev server
- `npm run build` typecheck and build to `dist/`
- `npm run typecheck`
- `npm test` run Vitest

## Controls
Click/tap: add a block. Right-click or long-press: remove the top block. Drag: orbit. Right-drag or two fingers: pan. Wheel/pinch: zoom.

## Layout
`src/grid` pure grid and height data (no Three.js), `src/render` scene and blocks, `src/input` pointer handling, `src/config.ts` all tunables (including `MAX_FLOORS`).
