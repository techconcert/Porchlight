# v3 river mouth blend (user follow-up to #38)

Report: hard colour line where the river meets the sea shallows, and notches and broken rims in the sand where the river tile meets the mouth channel.

Cause of the colour line (measured on the plan view): the sea's channel starts 0.3 units back over the river tile's last stretch (MOUTH_OVERLAP, it hides the shore mask's staircase) and painted `riverFx` at the end value over it, while the tile there was still mid-stream deep blue. The jump was about 20 levels per channel at the V.

Changes
- `modules/ground.ts`: in a mouth cell the water depth value now eases to one flat value `MOUTH_D` (0.2, a turquoise near the shallows, no bank highlight) across the whole width by 60 percent of the way to the edge midpoint (`flat`, `toSea`), so the tile is already the channel's start colour under the overlap. The last stretch of the bank (m >= 0.7) is sand coloured and the sand rim fills the whole strip by m = 0.8 (was a meadow wedge tapering to the chord).
- `render/mouth.ts`: channel radius no longer has the extra 0.05 (the channel edge meets the bank line).
- `render/sea.ts`: the river colour fades into the shallows over 2.5 units (was 4.5) with no lateral fade at the start; foam builds up from nothing along the first 2 units; the shore plane carries the sand rim on beside the channel and tapers it away over 3 units (`gRim`, `rimW`), so the cell's sand has no edge where the shore plane begins.
- `town/coastends.test.ts`: flat sand triangles may sit at ledge level too.

QA: `node e2e/v3-coastends.mjs 4 shots river street,mid,far,plan` (seed 4), saved as docs/qa/v3-mouth-blend-{before,after}-{street,mid,far}-{day,night}.png and after-plan-day (software GL, about 5 min). The user's screenshot is docs/qa/v3-mouth-user.png.

Left imperfect: a small step (about 0.1 unit) remains where the cell's bank ends and the channel edge begins (visible only in close plan or mid views), with a tiny green wedge of shore-plane grass beside the wall end; its source was not isolated (it is not the cell's meadow strips).
