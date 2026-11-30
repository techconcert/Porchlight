# Target model quality and style (from the user, 2026-11-28)

Reference images: ref-01-cottage-kit.png, ref-02-cottage-kit.png. They are third-party images used only as a quality and style target. Never copy them; build our own original modules to this bar.

This is the bar for every polish milestone and for all building modules.

## Files in this folder
- `ref-01-cottage-kit.png`: user reference, a kit of stylized cottages (slate shingles, cobble plinths, timber framing).
- `ref-02-cottage-kit.png`: user reference, a second sheet of the same cottage kit (more roof and porch variants).
- `game-icon.jpg`: the official game icon, a style target for the town as a whole (see below).
- `issue-sloped-low-roof.png`: screenshot of issue #8, a lower roof sloping up into a taller part; the intended fix is a flat terrace (spec section 2.3).

For how a mature town-builder gets variety from simple parts, see the visual study in docs/specs/house-variation.md, section 0A. Those Townscaper screenshots were studied outside the repo and are not stored here.

## What the references show
- **Kit of parts:** each house is assembled from reusable parts (walls, timber frames, roof sheets, dormers, porches, chimneys). Six distinct houses come from the same kit. This matches our modular WFC approach.
- **Roofs:** individual chunky shingles in slate blue with slight per-tile variation in tone, size and angle. Rooflines sag and curve gently, eaves flare, and ridges are irregular. Hip, gable and steep A-frame shapes, plus small gabled dormers.
- **Walls:** rounded cobblestone plinths and lower walls (blue-grey stones), cream plaster upper panels framed by warm orange timber (half-timbering with diagonal braces), chunky corner posts, curved bargeboards and carved brackets.
- **Details:** gabled entrance porches on timber posts, mullioned windows with light-blue glass and timber frames, arched plank doors, stone chimneys with a terracotta cap, stone steps.
- **Form language:** everything is soft and slightly bevelled, clay-like and hand-made; no razor-sharp edges, no perfectly straight lines on organic parts.
- **Lighting and render:** soft, bright, low-contrast lighting with strong ambient occlusion in crevices, soft shadows, pale green-sage backdrop. Reads clearly even untextured (the grey clay renders still look good, so form carries the quality, not texture).
- **Palette:** slate blue roofs, warm orange-tan timber, cream plaster, cool grey-blue stone, light-blue glass, small terracotta accents.

## Implications for Porchlight
- Roof and wall modules need real form detail (shingle rows, stones, beams), not flat panels.
- Performance: use instancing or merged per-chunk meshes for shingles and stones, LODs for distant views, and baked AO in vertex colours. Keep the draw-call budget.
- Decide at the first polish milestone whether modules are generated procedurally to this bar or authored in Blender and loaded as glTF.

## Game icon (user, 2026-11-29): game-icon.jpg
The official game icon, and a style target for the town as a whole.
- **Ground:** lush, saturated grass green on a floating island with a dark soil and earth cross-section at the edge. This replaces the sand and olive meadow over time.
- **Trees:** round, fluffy, layered canopies in two or three greens with brown trunks, scattered around and between houses.
- **Home gardens:** small vegetable and flower plots with low wooden fences, crates, barrels and benches beside homes.
- **Evening mood:** warm glowing street lanterns and lit windows; cozy and golden.
- **Keep ours:** Porchlight's own asphalt roads and raised sidewalks stay. The icon's cobble lanes are not a target (user's call).
