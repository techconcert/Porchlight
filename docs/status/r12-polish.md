# R12 polish (branch r12-polish, worktree wt-sites)

## Done
- #186 work sites: src/theme/lantern/sites.ts (tea-rows, rice-paddy, silk-house, paper-yard, canal-bank with a sampan that rows out) and src/theme/oasis/sites.ts (palm-garden, seguia-gate, shaduf-well, pottery-yard, date-mats). Opt in via `sites` in each theme index. Act ids prefixed ln- / oa-. Three LODs, seasonal looks (paddy flooded, green, gold, drained; tea tips; dates in autumn; palm spathe in spring).
- #187 (partial): the mud look no longer blanks the last open wall of a cell (build.ts `mudBlind`); gated by `extras().mud`.
- Tests: src/town/sites.test.ts now covers lantern and oasis; e2e/r11-sites.mjs takes lantern and oasis (kinds and act-id checks), `OUT=` env for shot folder; r11-lantern and r11-oasis e2e take `--port=`.

## Not done
- #185 (Lantern roofs over bent walls): not attempted in the time box. Known cause (r11-lantern phase 6): the relaxed grid's curved footprint; needs straightened hip planes in roof.ts (eastern only).
- #187: no look at street shots to confirm every home shows an opening; walls touching a building stay blind by design.
- Not shown: Oasis pollination climber is a rope loop and footholds only (crews cannot climb); no seasonal shots for Oasis summer/winter or a Lantern street.

## Checks
tsc clean; vitest src/town/sites.test.ts + src/theme 159 passed; Bay parity r5-audit --dry 30/30 byte-identical to r11m6 (pl1 deleted); e2e r11-sites lantern and oasis ALL OK (arrivals 10 and 3); r11-lantern and r11-oasis ALL OK. Shots in /mnt/project-files/r12/polish/.

# R12 polish 2 (branch r12-polish2, worktree wt-sites)

## Done
- e2e/r12-sweep.mjs: per world (bay hearthmoor frostfjord lantern oasis) boots, Generates seed 7, nine shots (overview, mid, two street-level, site, dusk, night, winter, winter street) to /mnt/project-files/r12/sweep/<world>-*.png. `ONLY=a,b` limits shots, `OUT=` moves them.
- #187 confirmed at street level (8 lane views): every lane-facing wall of an Oasis home shows a door or a row of vent slits; the remaining blank stretches are party walls and tower sides by design. No code change.
- Sweep issues filed (milestone 11, label bug): #188 Frostfjord translucent grey panel on a shop front plus dashed shadow marks on snow; #189 Lantern black wedge through a gable wall and a capped-off post; #190 Lantern banana roofs (same cause as #185).

## Not done
- #185 stays open. Finding: the hip planes in roof.ts are straight in the cell frame; the bulge comes from the relaxed quad's bilinear warp plus the street bend (src/render/bend.ts, src/render/town/place.ts), which move roof points as much as walls (bend is at most about 9 cm, so the real cause is the quad skew). Needs roof z built after the warp, not a roof.ts change.
- Possible but unconfirmed: dark floating slivers around the camera in one Oasis lane view (camera probably inside a wall). Oasis night ground shows blotchy grey patches; not filed.

## Checks (polish 2)
tsc clean; no src changes (Bay parity untouched, dry run skipped). e2e on port 5183: r10-hearthmoor ALL OK, r10-frostfjord ALL OK (its picker check was stale: `?world=` now boots straight in, the picker is `?picker=1`; test fixed), r11-lantern ALL OK, r11-oasis ALL OK, r11-sites bay hearthmoor frostfjord lantern oasis ALL OK.

# R12 polish 3 (branch r12-polish3, worktree wt-sites): investigation only, no src changes

## Findings (nothing fixed in this pass)
- #188 Frostfjord grey panel: NOT the hanging shop sign (a trial `noSigns` kit flag removed the sign props and the panel stayed; reverted), NOT shadow-related (panel stays with sun castShadow off), NOT a SNOWCAP (lit 62) or any bright vertex-coloured triangle within 4 units of the panel in the town meshes, and no instanced prop there. The dashed marks and broken dark strokes on the snow ARE shadow-map output (they vanish with the sun's castShadow off): something casts shadows that is not drawn, most likely far-copy (tier-clipped) columns or season-hidden snow caps, whose triangles are collapsed in the vertex shader of the colour pass but not in the depth pass. Next step: give the shadow depth material the same tier clip (render/town/shader.ts) or set castShadow false on the far copy, and test on Frostfjord only.
- #189 Lantern wedge: at the site view a ray at the wedge hits a plain cream wall triangle at 1.0 and, behind it at 1.5, dark roof triangles (lit 60), so the black reads as roof seen through a gap or sliver in the gable wall strip (roof.ts gableWall: n=4 wall quads on edge(u) versus the horse-head steps cut at ext tMax/sMax). Not confirmed. The capped post end is a separate piece, not located.
- #185/#190: not attempted (no time left). Plan stands: after the warp in src/render/town/place.ts, for roof slots (s in 4..7) of an eastern theme, rebuild y from the planar roof gradient of the triangle in the cell frame with the affine-corrected coordinates; blend to zero at the eave so walls and eaves still meet; gate on a theme flag.

# R12 polish 4 (branch r12-polish4, worktree wt-sites)

## Done
- #189 (partial): gableWall in src/theme/bay/kit/roof.ts cuts the base wall at the horse-head step stations and the ridge (eastern only). The black diagonal sliver on the Lantern site shot is still there (slightly changed), so the cause is elsewhere; issue stays open. Capped post end not located.

## Tried, reverted
- #188: a shadow depth material (customDepthMaterial) that discards hidden snow caps (and a tier clip) changed no pixel of the Frostfjord winter street shot. Probe: with the sun's castShadow off per mesh, the arcs come from one town chunk mesh (about 19k px) but discarding by `lit` class in the depth pass changed nothing, so the caster is not a roof, road, cap, ground or window triangle by `lit`; still unexplained. Note the far copy is the shadow caster everywhere (near meshes do not cast in texture tier mode), so a tier clip in the depth pass would remove legit shadows. Reverted; nothing committed.

## Not done
- #185/#190 (planar roofs): not attempted, out of time. Finding: place.ts takes roof y from the cell-frame Z while xz are bilinearly warped, so a plane in cell space is a ruled surface in the world. Plan: per roof triangle, shift Z by the template triangle's own gradient times the (affine-preimage minus cell) offset, faded to zero at the eave.

## Checks
tsc clean; vitest src/theme src/render 201 passed; e2e r11-lantern and r10-frostfjord ALL OK; Bay parity r5-audit --dry 30/30 byte-identical to r12m3 (pl4 deleted); lantern sweep shots refreshed (site, street1, mid).

# R12 roofs5 (branch r12-roofs5, worktree wt-sites): #185/#190 analysed, no src change

## Finding: a Z-only roof fix cannot straighten the banana roofs
- Planned fix (shift roof Z per triangle by gradient x (affine preimage minus cell offset), faded at eave) reasoned through and rejected before coding. Roof Z along any cell border is fixed by the border alone (neighbour cells must agree, and walls and gable steps sit on it), so any shift has to vanish on all four cell borders; the offset of a bilinear warp from its affine fit is proportional to (X-.5)(Y-.5), which peaks at the borders and is at most about 0.06 cell inside the taper. The correction would be a few cm at most: invisible.
- Close shot (/mnt/project-files/r12/sweep/lantern-banana-evidence.png, camera [-6,9,8] seed 7): the right-hand building's eave line and ridge bow in PLAN (xz), following the relaxed grid's curved footprint and the street bend, and the wall base and plinth curve with it. The banana is the footprint, not the roof height.
- Real fix options (not done, bigger than a time box): (a) per building unit, straighten the roof's plan (fit a line or a gentle arc through the unit's eave corners and blend roof xz from the true wall top at the eave to the fitted line at the ridge, ridge kept straight), needs unit-level data in place.ts or the town builder; (b) straighten the footprint itself for eastern themes by snapping the building's grid vertices along its long axis (grid relaxation weight), which also straightens walls. (b) is cleaner for crack-freedom.
- Hearthmoor and Frostfjord not touched. Bay parity untouched (no src change).
