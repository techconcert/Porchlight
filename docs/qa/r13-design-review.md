# R13 design review 6: seven-world regression sweep

Shots: /mnt/project-files/r13/sweep/<world>-*.png (overview, mid, street1/2, site, dusk, night, winter, winter-street), from e2e/r12-sweep.mjs on branch r13-sites-6 (b9b54c4). No console errors in any world. No source changed, so Bay parity was not re-run.
Sweep camera notes (not defects): reddust street1 and frostfjord winter-street/site put the camera inside or on the terrain; oasis, cloudrest site shots are very close.

## Checked fixes
- Lantern Valley #185/#190: roofs are straight in mid, street and site shots (lantern-mid.png, lantern-street2.png); no bent eaves over the street bend.
- Frostfjord #188: roofs cast shadows on streets and ground (frostfjord-street2.png, frostfjord-mid.png); no roof shadow holes.
- Hearthmoor and Oasis: unchanged against R12 (oasis-street1 and hearthmoor sets match R12 framing and look).

## Per world
- Bay: clean. No regressions in mid, winter, night. Verdict: pass.
- Hearthmoor: pass. Thatch, timber, stone, paved roads, strip fields; no glass or asphalt. Stall close-up clean.
- Frostfjord: pass. Snow roofs with grass fringe, stone plinths, torches, red door arches; no period violations. Night pools warm and readable.
- Lantern Valley: pass with P2. Issue #197: roofs near-black and flat at mid distance; small dark floating panel above the field and a faint dashed hairline on a wall in lantern-site.png (pre-existing in R12).
- Oasis: pass. Mudbrick, foggara channels, palms and gardens; a flat dark panel near the garden fence in oasis-street1.png is the only oddity (likely a mat or gate, minor).
- Red Dust Outpost: pass with P2. Issue #195: night light pools orange and blotchy. Known minor (#191): ragged berm slab ends and small spikes at wall bases, hairline seams between wall segments (reddust-street2.png).
- Cloudrest: pass with P2. Issue #196: swirl streaks in cloud sea. Known R12 note: tall green cone tree fills street1 at close range; brown roofs dominate in this seed.

## Period and rules check
No glass, asphalt, concrete or terraces in Hearthmoor, Frostfjord, Lantern or Oasis; no religious buildings seen; glass only in Cloudrest and Red Dust viewports. No lattice lines, z-fighting or UI overlap found.

## Issues filed (milestone Release 13)
#195 Red Dust night pools, #196 Cloudrest cloud sea streaks, #197 Lantern roof colour.

## Fixes (r13-sites-7)
- #195 Red Dust: pool colour now a cool white (0xd6e4ee) with poolGain 0.85 and a new palette option poolScale 0.7 (pool radius), so pools no longer merge into orange blotches. Warm-only-near-lamps was not done: the pool colour is one uniform for all channels, and a per-channel tint would touch the shared shader (Bay parity risk). Re-shot reddust-night.png.
- #196 Cloudrest: root cause was not noise stretching. The cloud disc's triangles faced down, so from above it was back-face culled and the rock mesh (angular noise, radial fur) showed as the sea. The cloud layer is now double-sided, the rock beyond the cliff foot is a smooth mist floor, the cloud's minimum alpha is 0.7, and noise octaves fade with pixel footprint. Re-shot cloudrest-overview.png: soft cloud, no streaks. (The sea now reads a little bluer and more cloud-like than before.)
- #197 Lantern: tile roofs lifted to grey-blue fired tile (black 0x4c545e, grey 0x6e767e, charcoal 0x5a626c); form and hip lines read at mid distance. Re-shot lantern-mid, lantern-night, lantern-site. Not fixed: the small dark panel beside the tea rows and the dashed hairline on the cream wall in lantern-site.png. They are building geometry (a timber post cut by a wall, a wall seam), not site geometry; left open for a building-kit pass.
