# R14 gap and hole check

`node e2e/holes.mjs [world...]` (see its header) draws the generated town in the browser with front faces white and back faces magenta, from rings of cameras, and clusters the magenta pixels. A cluster means the nearest surface is a back face: a view into a shell through a gap, a flipped face, or a one-sided sheet seen from behind. The former scripts/meshcheck.mjs did not exercise the shell buildings and is removed with its results.

## State on 2026-12-23: the worlds are NOT proven free of holes

The check was written in a time-boxed session. No geometry was fixed, so there is no "after" column. Counts are sites over 3 px at 1400x880 (screened at half size, so smaller than about 4 px may be missed).

| world | run | clusters over 3 px | largest | notes |
|---|---|---|---|---|
| bay | seed 1, 1 spot, 12 and 34 units, 32 views | 1192 | 137 px | includes about 216 zebra crossing stripes (flat paint, excluded since) |
| frostfjord | seed 1, 2 spots, 8 to 34 units, 128 views | 1696 | 24810 px | |
| hearthmoor, lantern, oasis, cloudrest, reddust, kelp, wildwood | not run | | | |

Seed 2 was not run for any world.

## Seen in the crops, not yet traced to code

- Bay, far tier (34 units): dashed slivers one to a few pixels wide along roof hips and verges.
- Bay, 12 units: a thin line under a curved eave; a small wedge beside a garden wall.
- Frostfjord, 8 and 12 units: very large magenta areas along the long gable beams (plank surface code, unlit parts of the near mesh). In several the game view shows terrain or sky where the check sees a back face, so these look like one-sided or inside-out parts. This is the largest item and needs a look first.

## Fixes on 2026-12-23 (frostfjord, bay, hearthmoor, lantern; branch r14i-holes-a)

Fixed: Frostfjord shell roofs were not steepened, so gable walls stood far above their roofs (largest cluster 24810 px before); hitch rails and sled racks on lane bays were built mirrored (inside out; this code also serves Hearthmoor and Lantern); a slit between a Frostfjord stave skirt and the storey above. The check now waits for roofs to follow the camera: without that it reported gable walls that the game covers a moment later.

The runs differ in size, so before and after are not a like-for-like count.

| world | run | clusters over 3 px | largest |
|---|---|---|---|
| frostfjord before | seed 1, 2 spots, 8 to 34 units, 128 views | 1696 | 24810 px |
| frostfjord after the roof fix | seed 1, 1 spot, 8 and 34 units, 32 views | 990 | 1040 px |
| frostfjord after all three | seed 1, 1 spot, 8 units, 16 views | 235 | 944 px |
| bay (not fixed) | seed 1, 1 spot, 34 units, 16 views | 422 | 136 px |
| hearthmoor, lantern | not run | | |

Still open: Frostfjord skirt ends at concave corners and slits under stilt houses; Bay far-tier verge and hip slivers, the slit under a curved eave and the wedge at a terrace parapet; Lantern (nothing looked at beyond the bay fix).
