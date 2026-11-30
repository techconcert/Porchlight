# Rollout S1: the look in the real game (2026-11-30)

Flag: `?v2` in the URL (or `STYLE_V2_DEFAULT = true` in `src/config.ts`, or `VITE_STYLE_V2=1` for tests). Off by default; the old look is unchanged except for the scale bible and two shared geometry fixes below. Design notes are in docs/design-guidelines.md ("STYLE_V2 look").

## Done
- **Scale bible v2 first, in `config.ts`** (not flag-gated): person 1.3 P, door 1.9 x 1.1 P, garage 2.2 x 1.9 P, window 1.3 x 1.1 P with sill 0.8 P, hatchback 2.3 x 0.98 x 0.8 P, van 2.65 x 1.09 P, sidewalk 1.3 P. The wider cars needed a wider street, so `QUAD` went from 6.8 P to 7.6 P (the grid is the same topology, scaled 12 percent). Traffic tests: all green. One tolerance changed: the lane-keeping test allowed 0.03 world units of deviation at corners; that is now `0.018 x QUAD` (0.0342) and the test also asserts the worst deviation is under 0.0177 of the quad. The actual deviation did not grow beyond the scale change (old bound 0.03 / 1.7 = 0.0176 of the quad, now 0.0174).
- **Light**: Neutral tone mapping, soft shadows, golden key and lavender fill keys per hour (`SKY_KEYS_V2`), key arc 22 percent lower, window glow 1.5x so lit windows hold their own under tone mapping.
- **Sky dome**: warm horizon, light blue mid stop, blue zenith (the camera cannot look above the horizon by much, so at the default camera only the lower band shows; the street camera shows the full ramp).
- **Shadow that follows the camera**: S0 measured it (1 cm texels at street zoom, cheaper than the old frustum).
- **Ground (issue #3)**: saturated grass with a gentle warm/cool drift, darker rim, soil and earth cross-section on the island edge (grass lip, brown face bulging and tapering in, darker with depth, down to the sea at y = -0.8), subtle grid lines. Roads and sidewalks untouched. A phase sheet (10 hours from 5:30 to 23:00) is `docs/screenshots/ro-s1-v2-phases.png`.
- **Sea**: shaped rings with light shallows and a foam rim fading to deep blue.
- **Contact shadows**: a soft ring around every built vertex's footprint on the grass (alpha vertex colours, one merged mesh, skipped beside water), rebuilt on edits.
- **Rivers (issue #11)**: water 0.14 below ground; stone bank wall to a lit ledge, then a darker wet wall to the bed; depth baked per water vertex and tinted in the shader (warm turquoise shallows, pale foam line at the bank, deep blue mid-stream, pond and fillet fans too).
- **Bridges (issue #11)**: voussoir ring (alternating light and dark blocks) on every fascia arch and a barrel-vault soffit; bends and dead ends get a full arch over the quarter circle with its voussoirs and a conical soffit.
- **Height cracks (issue #11)**: found with a new test, `src/modules/ground.test.ts`, which builds all 625 ground templates and compares the top surface along every cell edge for equal edge states. It failed in 320 cases in two classes, both fixed in shared geometry (so they also affect the old look): (1) bridge bends and dead ends had no parapet, a 5 cm step against the straight cells beside them (the "bridge and land mix"); (2) a bend's curb arc used the sidewalk height all round even beside empty ground, a 1 cm step against the straight curb; it now tapers between the two neighbours' heights.

## Measured (this Mac, real Apple GPU via ANGLE Metal; one device, see rollout-s0.md)
Dense town, 120 walkers, 40 cars, 1400x880 at DPR 2, synchronous `readPixels`, median of 5 runs of 90 frames:

| Camera | Old ms | STYLE_V2 ms | Delta | Calls old / v2 | Triangles old / v2 |
|---|---|---|---|---|---|
| far (overview) | 6.79 | 6.89 | +0.10 | 128 / 130 | 237.7k / 257.2k |
| street | 7.04 | 7.47 | +0.43 | 108 / 102 | 465.7k / 464.6k |

Within the 1 ms criterion. First attempt with `MeshStandardMaterial` was +1.36 ms at the street camera (Standard alone cost 0.7 ms, contact decals 0.2 ms), so town and ground stay `MeshLambertMaterial` in the new look: the plan's "standard material" is not worth the frame time on matte vertex-coloured plaster, and the S2 to S4 parts can re-open it per part if a material truly needs a specular term.

Tests: 118 green (117 plus the ground seam test), also with `VITE_STYLE_V2=1`. `npm run build` passes.

## Screenshots (docs/screenshots, 2800x1760, default camera is the game's own opening camera)
Old and new in matching pairs: `ro-s1-{old,v2}-default`, `-default-dusk`, `-default-night`, `-street`, `-street-dusk`, `-street-night`, `-mid`, `-river-overview`, `-river-bridge`, `-river-bridge-low`, `-river-bridge-far`, `-river-deadend`, `-river-bank`, `-river-night`; plus `ro-s1-v2-phases.png`. Script: `node e2e/rollout-shots.mjs <old|v2> ro-s1 [name-filter]`; frame times: `node e2e/rollout-perf.mjs old v2`.

## Known gaps (honest)
- The buildings themselves are the old kit: flat shading, straight roofs, no smooth normals or AO yet (that is S2 to S4). The new light shows the blockiness more than the old flat light did; the roof slate reads dark and saturated in shade.
- Sun shadows on grass at golden hour show stair-stepping along their edges (about 1 cm texel at grazing light). Soft PCF does not hide it; a larger kernel or VSM is an option, not done.
- The river depth gradient shows a faint diagonal seam in cells where two banks meet (bilinear depth over two triangles per sub-square).
- Bends (as opposed to dead ends) of bridges share the dead-end code path and were checked only through the dead-end shot.
- Night grass is a saturated dark green; the sea and the sky are good, the ground could be bluer at night. Left for the S5 ground pass.
- Contact shadow rings are one fixed width; towers and 3-floor blocks could take a wider ring.
