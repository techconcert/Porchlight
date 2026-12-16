# R12 design review 5: Cloudrest and Red Dust

Shots: /mnt/project-files/r12/review/<world>-*.png (sweep: overview, mid, street1/2, site, dusk, night, winter; P4 scenes as <world>-p4-*).
Method: e2e/r12-sweep.mjs plus the P4 modes of r12-cloud.mjs and r12-mars.mjs. No console errors in either world.

## P0
- Cloudrest rope bridge deck read as pale stone slab with a stone arch ring (cloudrest-p4-rope-bridge.png). FIXED: bridge cells with `look.rope` now lay road, strips and arcs in the plank slot (build.ts `deckPlank`; Bay and other worlds untouched).
- Red Dust round viewports showed a brown wedge through the glass (the print layers stood proud of the glass disc; reddust-site.png, reddust-p4-habitat-close.png). FIXED: glass and ring sit 2 to 3 cm proud (walls.ts HAB branch).

## P1
- Red Dust: cream triangular spikes at habitat wall bases and dark hairline gaps at wall segment joins (berm slabs per segment; reddust-p4-landing-pad.png, reddust-p4-habitat-close.png). Issue #191.
- Red Dust: shop stands and signs borrowed from the Bay; domes faceted at overview distance (reddust-mid.png). Issue #192.
- Cloudrest: olive pyramid roof (cloudrest-p4-street.png), winch house roof rough, airship close-up not framed (cloudrest-p4-airship.png shows a house), site shot camera inside the lawn (cloudrest-p4-site.png). Issue #193.
- Cloudrest: tall dark-green cone (tree) fills street views at close range (cloudrest-street1.png) and the stone plinth reads grey and heavy against the cream walls; wall frame beams still read as thick logs (cloudrest-street2.png).

## P2
- Red Dust island outline has a sawtooth fringe (reddust-overview.png).
- Red Dust street1 camera is inside the terrain (sweep spot), not a defect of the world.
- Red Dust night: ground light pools are strongly orange and overlap into a blotchy pattern (reddust-night.png).
- Cloudrest cloud sea shows swirl streaks in the overview (cloudrest-overview.png); brown roofs dominate over slate in the sweep seed.

## Checked and clean
- NEVER lists: no glass towers, planes or plastic in Cloudrest; no blue day sky, water, grass, trees or unsuited people in Red Dust (greenhouse pods are the only plants).
- No Bay boats, lighthouse, ferry, street lamps, kerbs or crossings seen in either world.
- Dusk and night read warm and cozy in both worlds (porch pools, lit windows); no magenta or black faces.

## p1fix6 verification (#191 #192 #193)

- tsc clean; Bay parity 30/30 byte-identical vs r12m4; vitest src/theme src/render 201/201; r12-cloud (P4, and P2 mast) and r12-mars (P4 and full) ALL OK.
- #191 Red Dust habitat berm (review/reddust-street2.png, mars/p4-habitat*.png): continuous ring, no wedge gaps; small ragged slab ends remain at some outer corners (minor).
- #193 Cloudrest (review/cloudrest-overview.png, street1, cloud/p2-mast-closeup.png): roofs brown/slate/grey, no olive; winch house roof smooth; beams slimmer.
- Not visually confirmed: #192 trade stand close-up and #193 airship close-up (airship flies well above the traffic z, framing missed).
