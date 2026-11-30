# Rollout S4: accents, archetypes, remaining roof types (2026-11-30)

All behind STYLE_V2 (`?v2`); the old look is untouched (120 tests green without the flag (5 V2-only tests skipped), 125 with it: `src/town/s4.test.ts`).

## Plan (src/town/roofs.ts, per block of connected vertices, pure functions of the block's vertices and its anchor hash)
- Archetype A cottage, B tall townhouse, D long hall: by shape and hash (lone vertex of 2+ floors: B 45, A 35, D 20; larger blocks A 30, B 25, D 45). Rise factors: A 1.0, B 1.25 (1.1 on one floor), D 0.65.
- Roof forms added: half-hip (gable ends clipped by a small hip, 30 percent of A gables, 70 percent of D), gambrel (on gables) and mansard (on hips) as one fall-off profile `G(x)` (shallow upper half, steep lower half), wide hall (a 2 x m ladder, m >= 3, of same-height vertices: each vertex stands at half height, the ridge runs along the borders between the two rows, hip ends, courses flipped), lean-to (a lone lower vertex against exactly one taller wall, 45 percent instead of a terrace: the roof rises towards the wall to about half a floor, hipped sides), 8-sided tower cone (octagon contour, a short skirt over the shaft corners instead of a flat ledge).
- Accents: hero chimney (rounded stone tube with cobble domes, terracotta collar, flue pot), dormer in the hero style (rolled rims, sweep frames, curved bargeboards, rolled ridge), porch on two round posts with a small gabled roof over the front door (B, not on shops), cupola on the apex of one D roof (cream drum, four glass windows, terracotta cone, bead), curved timber bargeboards under every gable rim (curling out at the eave end), plus the existing rolled ridge and hip caps.
- A change of block (a floor added, an archetype flipped) rebuilds the cells of the affected vertices (`roofSigs` in render/town.ts).

## Conflict with an earlier rule (needs Opus or the user to confirm)
The step rule says a lower roof meeting a taller wall is flat or a terrace, never sloping up into the wall. The issue and spec ask for the lean-to "only against a taller wall". I built it as the exception: only a lone annex (one vertex, one taller neighbour, nothing else around), 45 percent of those; every other lower section stays a deck. `makeRoofs` with `force` (the tests) never makes one.

## Budgets (dense town, 120 walkers, 40 cars, 1400x880 at DPR 2, median of 5 x 90 frames)
| Camera | S3 ms | S4 ms | Calls S3 / S4 | Triangles S3 / S4 |
|---|---|---|---|---|
| far (default) | 11.34 | 12.22 | 130 / 130 | 257k / 257k |
| street | 13.77 | 13.75 | 102 / 102 | 856k / 931k |
The far camera shows the light copy (the extra 0.9 ms there is not triangles: same count; run-to-run noise on this Mac is about 0.5 ms). Street gained 75k triangles (edge posts and braces on every wall, awnings, porches, chimneys); still far above the 300k target, which S6 (distance tiers) has to bring down.

## Shots (docs/screenshots)
ro-s4-v2-default, street (mixed street), mid, archetypes (A, B, D and an overview), roof-types (half-hip, gambrel, mansard, cupola on a gambrel hall, cone, wide hall, lean-to, cottage), night; also street-night, street-high and field. `node e2e/rollout-s4.mjs <prefix>` builds the show town and the mixed street; default and mid come from `e2e/rollout-shots.mjs`.

## Known limits
- Roof tiles are sampled on the creased surface, so a tile that straddles the gambrel break or the half-hip crease bends a little.
- Courses of a wide hall are laid from the vertex up, so they do not line up with the course rows on the eave side of the same vertex (a seam at the vertex line, hardly visible).
- Porches and dormers are simple in outline next to the hero (flat shingle planes, no AO under the porch roof).
- On strongly twisted quads the existing rule drops timber and iron (awning rods, porch posts, lantern frames).
