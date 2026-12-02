# v3 river mouth blend (user follow-up to #38)

Report: hard colour line where the river meets the sea shallows, and notches and broken rims in the sand where the river tile meets the mouth channel.

Cause of the colour line (measured on the plan view): the sea's channel starts 0.3 units back over the river tile's last stretch (MOUTH_OVERLAP, it hides the shore mask's staircase) and painted `riverFx` at the end value over it, while the tile there was still mid-stream deep blue. The jump was about 20 levels per channel at the V.

Changes
- `modules/ground.ts`: in a mouth cell the water depth value now eases to one flat value `MOUTH_D` (0.2, a turquoise near the shallows, no bank highlight) across the whole width by 60 percent of the way to the edge midpoint (`flat`, `toSea`), so the tile is already the channel's start colour under the overlap. The last stretch of the bank (m >= 0.7) is sand coloured and the sand rim fills the whole strip by m = 0.8 (was a meadow wedge tapering to the chord).
- `render/mouth.ts`: channel radius no longer has the extra 0.05 (the channel edge meets the bank line).
- `render/sea.ts`: the river colour fades into the shallows over 2.5 units (was 4.5) with no lateral fade at the start; foam builds up from nothing along the first 2 units; the shore plane carries the sand rim on beside the channel and tapers it away over 3 units (`gRim`, `rimW`), so the cell's sand has no edge where the shore plane begins.
- `town/coastends.test.ts`: flat sand triangles may sit at ledge level too.

QA: `node e2e/v3-coastends.mjs 4 shots river street,mid,far,plan` (seed 4), saved as docs/qa/v3-mouth-blend-{before,after}-{street,mid,far}-{day,night}.png and after-plan-day (software GL, about 5 min). The user's screenshot is docs/qa/v3-mouth-user.png.

Review round 2: the notches came from the stone wall ending in a coping strip and ledge beside the sand rim, with the water-side shift (LEDGE_W) not matching the channel edge at the chord. Now the stone wall covers the first 7 of 12 steps; the rest is one sand slope (no coping, no ledge) that narrows to nothing at the edge midpoint so it meets the channel edge; the sand patch past the chord is 0.25 long. The depth fade to MOUTH_D is now linear over the first 66 percent of the cell (no smoothstep band).

Left imperfect: the river's deep blue still lightens only over the last cell (the upstream cell cannot know it is next to a mouth), so a soft diagonal darker core ends about one cell before the mouth; it is a gradient, not an edge. A faint shade seam remains where the sand slope meets the shore plane's sand (a tone difference, no step).

Review round 3: colour. MOUTH_D is now 0.5 and the sea channel eases riverFx(0.5) into the shallows over 4.5 units (continuous, so no band at all); the tile only has to move half the contrast over the mouth cell. No per-cell "next to mouth" flag was added (it would touch the template selection outside ground.ts, sea.ts and mouth.ts); the redistribution gives the same result with no visible band at street and mid.
Banks: foam in the channel builds up over 1 unit; the shore beach shades down toward the channel edge; the sand patch past the chord is kept (without it the plinth of the neighbouring all-land quads shows grass wedges).
Root cause of the remaining bank cliff (crop-street): the channel is carved only in the shaders (shore plane discarded, sea drawn over). The seabed mesh under the land (render/sea.ts seabedGeometry, grass at the meadow) is not lowered along the channel, so the plane's edge exposes a 0.14 high face of it. A real fix is to lower the bed in its vertex shader by the channel sdf (a gentle beach profile like the coast's) or to build the bed with the mouths in its height field. Not done.

Review round 4: new low-angle bank views (e2e/v3-coastends.mjs views bankL, bankR; docs/qa/v3-mouth-blend-after-crop-bank*-{day,night}.png) show that no real vertical cliff is left along the channel: the olive/tan band below the sand is the bed's beach slope, the same as on the open coast, so the seabed was not changed. The darkening of the shore sand toward the channel (round 3) caused a tone seam against the cell's sand and was removed; the sand slope face is lit a little brighter.
Left imperfect: the sand slope face just before the chord reads as a slightly darker grey-brown slab from the sea side (bankR); the sand patch past the chord still has a hard rectangular end with a small tone step against the shore sand (zigzag in bankR, small spur in bankL).
