# Release 14 gap and hole check

`node e2e/holes.mjs [world...]` (see its header) draws the generated town with front faces white and back faces magenta from rings of cameras, and groups the magenta pixels. A group means the nearest surface is seen from behind: a view into a shell through a gap, a flipped face, or a thin sheet seen from its back.

## What was fixed

- Every building surface is now drawn on both sides (`src/render/town/shader.ts`), so the back of a thin edge shows its own colour instead of the sky behind it. This covers the slivers along roof hips, verges and curved eaves in all worlds, at no triangle cost.
- Frostfjord gable walls stood above their roofs; the slit between a stave skirt and the storey above.
- Hitch rails, sled racks and charging bays on lane bays were built inside out (all worlds that use them).
- Cloudrest rock and turf lips under the islands were inside out.
- Trodden paths at work sites faced down and were never drawn.
- Wildwood domes were open at the pole.

## How to read the counts

The script counts back faces, not holes. Since both sides are drawn, a group in its output is only a fault if the game picture beside it (`<world>-<seed>-crops.jpg`) shows a dark inside, sky or ground where a surface should be. Judge the crops, not the number. Grass blades, reeds, leaves, shell trim, dishes and paint are meant to be seen from both sides.
