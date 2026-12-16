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

# R12 bugs5 (branch r12-bugs5, worktree wt-oasis)

## #189 fixed (Lantern wedge through the gable wall)
- Shadow hypothesis tested first and rejected: with the sun's castShadow off the black wedge is unchanged. It is geometry.
- Cause (raycast + triangle dump at the wedge): in gableWall (src/theme/bay/kit/roof.ts) the base wall is cut at the horse-head stations `us`, but each horse-head step quad was one straight chord from a to b, while the wall top follows the curved eave line through the intermediate stations. The chord crosses it, leaving a thin widening gap with the dark roof behind (visible black wedge). Fix: the step foot now follows the same stations (sub-quads). Eastern only (`horse` is gated by extras().eastern), so Bay is untouched.
- The "capped post" is a real closed post (cap tris at y 1.35) seen from 5 cm above its top at a grazing angle; not a defect.

## #188 not fixed (Frostfjord arcs on snow)
- Shadow-pass proof repeated: hiding all visible casters removes the arcs; invisible casters are irrelevant. Per-mesh bisection (one caster off at a time) pins it to ONE town chunk far-copy mesh (a `tq` attributed chunk Mesh with ~9.9k tris, bbox x -12..1.4, y 0.95..3.5, z -12.8..1.0 around the street camera). Earlier depth-material tries by `lit` class changed nothing, so the caster is a wall-class triangle (lit 0) of the far copy; the arcs are large (radius about 2), not thin acne. Next step: dump that mesh's triangles by lit/slot near the arc's light-space footprint and compare to the near copy (probably far-copy geometry that the near copy lacks, e.g. an eave/ring slot).
- Grey translucent panel part of #188 also still open (see polish 3).
# R12 roofs5 (branch r12-roofs5, worktree wt-sites): #185/#190 analysed, no src change

## Finding: a Z-only roof fix cannot straighten the banana roofs
- Planned fix (shift roof Z per triangle by gradient x (affine preimage minus cell offset), faded at eave) reasoned through and rejected before coding. Roof Z along any cell border is fixed by the border alone (neighbour cells must agree, and walls and gable steps sit on it), so any shift has to vanish on all four cell borders; the offset of a bilinear warp from its affine fit is proportional to (X-.5)(Y-.5), which peaks at the borders and is at most about 0.06 cell inside the taper. The correction would be a few cm at most: invisible.
- Close shot (/mnt/project-files/r12/sweep/lantern-banana-evidence.png, camera [-6,9,8] seed 7): the right-hand building's eave line and ridge bow in PLAN (xz), following the relaxed grid's curved footprint and the street bend, and the wall base and plinth curve with it. The banana is the footprint, not the roof height.
- Real fix options (not done, bigger than a time box): (a) per building unit, straighten the roof's plan (fit a line or a gentle arc through the unit's eave corners and blend roof xz from the true wall top at the eave to the fitted line at the ridge, ridge kept straight), needs unit-level data in place.ts or the town builder; (b) straighten the footprint itself for eastern themes by snapping the building's grid vertices along its long axis (grid relaxation weight), which also straightens walls. (b) is cleaner for crack-freedom.
- Hearthmoor and Frostfjord not touched. Bay parity untouched (no src change).

## Verdict on 5e1ad46 (straight Lantern roofs): reverted
- tsc clean; Bay parity 30/30 byte-identical vs r12m4. But sweep/lantern-mid-straight-before.png vs lantern-mid-straight-after.png show no visible straightening: bowed eaves and ridges (for example the black roof at screen 630,430) remain. The bow comes from the relaxed footprint, not the street bend. No gaps seen either way (street1 plinth meets ground cleanly), but with no gain the change is dropped.
- Real fix remains option (b) above: straighten the footprint for eastern themes. #185/#190 stay open.
## #188 arcs (branch r12-shadow6, worktree wt-oasis)
- Cause: the far-copy chunk meshes cast shadows with three's default depth material, which does not run the colour shader's tier collapse (`tq` into the tier texture), so triangles of columns shown at a finer tier still cast: thick dark arcs on snow. Fix: `townDepthMaterial` (src/render/town/shader.ts) as `customDepthMaterial` on chunk lods (same clip test, BackSide because three does not flip a custom depth material's side).
- Result: thick arcs gone (shots /mnt/project-files/r12/sweep/frostfjord-arcs-before.png and -after.png). Thin dotted/long fine arcs remain (lod ground self-shadow at the low winter sun; only lod meshes cast them, not collapsed tris); not chased.
- Bay parity: 17 of 30 r5-audit shots differ from r12m4 (baseline reproduces 30/30 without the change). Inspected dense_pier_mid in detail: differences are fine shadow-edge shifts on window trim (dark spurious frames lighter) and subtle water shading; others not individually viewed.
- Grey translucent shop-front panel not investigated (time box).
