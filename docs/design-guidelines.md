# Porchlight design guidelines

Owned by the Sonnet agent; reviewed by Opus. Original look: warm, calm, hand-made feeling. Never copy Townscaper's colours, shapes or assets.

## Palette (named, hex)
| Name | Hex | Use |
|---|---|---|
| Dawn Sky | #C4DDE0 | background, fog |
| Sand | #F0DFBF | ground |
| Grid Ink | #C2A67E | ground grid lines (subtle) |
| Apricot | #E9A57A | wall, warm |
| Honey | #F0C27B | wall, light |
| Clay Rose | #D98C7A | wall, accent |
| Sage | #A9C4A0 | wall, cool relief / gardens |
| Ember | #FFB86B | hover and selection highlight |
| Terracotta | #B5573F | roofs (primary) |
| Slate Plum | #6B5B73 | roofs (secondary), shadows tint |
| Lamp Glow | #FFD98A | lit windows (night, emissive) |
| Night Blue | #26304A | night sky |

Rules: walls are warm and mid-light, roofs are darker and more saturated, at most one cool colour (Sage or Dawn Sky) per view area. Keep palette values in `src/config.ts`; no ad-hoc hex in code.

## Lighting
- One directional sun (warm white #FFF0D6), one hemisphere light (sky #FBE3C8 over ground #B9A58C). Tiny ambient only.
- Soft shadows from the sun only; shadow map 2048, bias tuned, no per-object lights.
- Day/night: rotate and re-tint the sun and hemisphere, swap sky to Night Blue; lit windows use Lamp Glow emissive, not real lights.
- Fog in the sky colour hides the ground edge.

## Outlines and edges
- Primary definition comes from flat shading and value contrast between faces, not black outlines.
- Ground grid lines are 1px, Grid Ink, low contrast; they must never fight with buildings.
- Optional later: inverted-hull or normal/depth post outline, 1px at 1080p, a darker tint of the surface colour (not black). Budget one extra pass at most.

## Low-poly modelling
- Flat shaded, no textures; colour from vertex colours or per-material colour.
- Triangle budget per module: wall 1x1 <= 80, roof 1x1 <= 60, detail (door, window, chimney, porch) <= 40 each; a full 1x1 building <= 250.
- Bevel policy: no bevels on main volumes; at most one chamfer on roof edges and chimney caps, single segment.
- Share materials; a module has at most 2 materials.
- Modules are authored in a 1 x 1 x 1 unit cell; the relaxed quad grid warps them to fit, so keep geometry simple and avoid fine features near cell edges.
- Windows and doors are modelled depth (recess 0.03-0.05), not textures.

## Module footprints and variation
- Footprints: 1x1, 2x1, 1x2, 2x2 (in quads). Larger shapes are made from these.
- Every footprint has at least 3 variants (shape, roof, colour) by M1; more for 1x1.
- Variant choice is deterministic from cell position (stable, never flickers on neighbour edits); priority-based selection, not weighted random.
- Every module has no dead ends: a valid neighbour exists on every side, or a local repair rule.
- Decoration (flowers, lamps, chimneys, flags) is a separate pass from structure.

## Animation feel
- Pop-in: scale from base, 220 ms, easeOutBack (overshoot about 10 percent). Removal: 120 ms scale-down, easeInQuad.
- Neighbour re-selection after an edit: stagger 20-40 ms per ring, max 3 rings.
- Camera: damped orbit; no snapping. Hover highlight is instant.
- Nothing animates faster than 100 ms or loops loudly; motion is calm.

## UX rules
- No fail states, no score, no timers. Every action is reversible (right-click / long-press removes).
- Life never blocks building: cars and pedestrians yield to or re-route around edits, never refuse a build.
- Input: click or tap to add, right-click or long-press to remove, drag to orbit, two-finger or right-drag to pan, wheel or pinch to zoom.
- Hover highlight shows exactly what a click will change. Touch targets are whole quads.
- Camera is clamped so the player cannot get lost: polar angle limited, pan limited to the grid, zoom limited.

## Performance budget
- Target 60 fps on a mid-range laptop (integrated GPU), 1080p, pixel ratio capped at 2.
- Draw calls <= 150 in a full town; triangles <= 300k visible.
- Use InstancedMesh per module variant and material; merge static structure per region once M1 lands (placeholder prism-per-block is M0 only).
- One shadow-casting light, one shadow map. No per-frame allocations in hot loops; dispose geometry on removal.
- Grid size cap is fixed (about 400-800 quads); MAX_FLOORS is one config value and must work up to 10.
