# Townscaper research (Haiku, 2026-11-28; secondary sources)

## Mechanics
- Irregular relaxed quad grid (hex split into quads, subdivided, relaxed). Organic look comes mostly from geometry plus decoration, not the grid alone.
- Real-time WFC with corner (dual-grid, marching-cubes style) modules. Choice is by priority, not weighted random, so results are deterministic and learnable. No backtracking; contradictions leave small artifacts.
- Edits ripple to neighbours; decoration is a separate pass after placement (brief pop-in).
- Click to add/remove, pick colour, no fail state.
- Feel: crisp outlines at any zoom, bright palette, stencil-cut windows, small procedural details, birds anchored to geometry.

## Lessons for Porchlight (square grid, Three.js)
- Corner/dual-grid modules keep selection local and cheap.
- Priority selection over randomness, with variant choice seeded by cell position for stable variation.
- Design tile sets with no dead ends, or repair locally. Cap propagation to the changed neighbourhood.
- Decouple decoration from structure. Keep an explicit grid size cap.

## Why it's loved
- A toy, not a game: no goals, score or failure. The player places, the system makes it beautiful.
- Hand-made pieces make output look handcrafted. Small details give charm. Calm, short sessions.

## Criticisms
- Thin content and no goals. Most specific: the town feels empty; players ask for people and light traffic.

## Takeaways
- Keep instant placement, no fail state, calm pace.
- Add life quietly: few agents, lit windows, readable routines. Life never blocks building.
- Avoid jams, visible failure, chore-like scoring. Maybe an optional light challenge later (Dorfromantik style).

Sources: gamedeveloper.com "How Townscaper works"; boristhebrave.com (2021 constraint-based generators, 2025 rhombus tilings); PC Gamer review and interviews; Bloomberg 2020; Steam page; Nintendo Life Dorfromantik review.
