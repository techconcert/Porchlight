# Release 12: Red Dust Outpost, phase 1 (branch r12-mars)

Scope: #133 world data, sky and sound; #137 rovers; first pass of #136 crew and work sites. Habitats (#134) and terrain features (#135) are next round.

## Done
- Registry: `reddust` playable with a lazy `load`, still `dev: true` (needs `?worlds=all`); WORLDS order untouched; registry tests updated.
- Sky: `sky.kind: 'space'` built as the Mars variant (src/render/marssky.ts): small sun glow that turns BLUE near the horizon, 900 stars, Phobos (7.7 h) and Deimos (30 h) at night; butterscotch day keys, blue-grey dusk, near-black night. No planet.
- Surround: `plain` with `dunes.craters` (new gated option in render/surround.ts): printed-regolith band, gentle swells, 16 craters with rims, fading to haze. Bay and Palm Oasis dunes unchanged.
- Ground: regolith palette; no grass (gardens are rock patches, flowers are pebbles, fences are berm rails); trees are greenhouse pods (round, blossom) and solar arrays (conifer); no wildlife, boats, sea.
- Water: River tool = pipeline: `GroundLook.pipeline` (bay/kit/build.ts, ground.ts `pipelineLayer`): dry regolith trench cell with an insulated pipe on trestles along the river path; no water slot.
- Weather and seasons: dust storm (orange haze), grit squall, Mars seasons, CO2 frost (snow 0.4) in the frost season; no umbrellas or hats.
- Sound: wind, air-handler hum, radio beeps, airlock hiss, rover whine; no birds, no music.
- Tools and words: Habitat, Lab, Track, Pipeline, Greenhouse (Pier hidden; landing pad next round); trades lab, canteen, greenhouse, oxygen plant, rover garage, clinic (Bay stands for now); mission-style names and keepsake text.
- Nothing Bay-like: unpaved sintered tracks (lane.unpaved), no kerbs, paint, crossings, street lamps (pad lights), chimneys; habitats use the Oasis flat-roof kit (small dark openings, no glass).
- Rovers (#137): rover4 (45%), rover6 (40%), pressurised crew rover (15%), parking in berm-edged bays with a charging post; three LODs.
- Crew: suited figure (helmet, visor, backpack); acts: dust blower, rock hammer and sample bag, ice block, tablet.
- Work sites: solar array, ice pit, print yard, weather mast, crater rim; three LODs each.

## Checks
- tsc clean. vitest src/theme src/town/sites.test.ts: 20 files, 152 tests pass. Bay parity (r5-audit --dry vs r11m6): 30 of 30 shots byte-identical (rd1 deleted). e2e/r12-mars.mjs (QUICK run done: no console errors; shots in /mnt/project-files/r12/mars/p1-*.png).

## Known gaps (next round)
- Habitat forms (#134): windows are small dark openings, not yet round viewports; roofs are flat parapeted decks, not low domes or cylinders; trade stands and signs borrow the Bay's.
- Landing pad (#135), reactor, supply lander festival, mesas and craters through Raise/Lower.
- Moons and the blue sun glow need a camera aimed at the sky to see; stars show at night. No rover or suit emissive viewports on figures.
- The full-day e2e (non-QUICK) was not run in this time box.

# Release 12 phase 2: habitats (#134), first pass
New gated look flag `hab` (src/theme/bay/kit/extras.ts; Bay and every other world never set it, so their geometry is untouched).
- Walls (walls.ts, gated `HAB`): fine horizontal print lines (lap-board mechanism at 4 cm rows), no timber head beam, posts, lantern or plinth stones; round viewports with an aluminium ring replace cut windows (about 60% of walls); a deep rounded white airlock surround with an orange hatch sill round every door; a regolith berm (slot STEP, lighter than the ground) heaped against ground-floor walls, broken at doors.
- Roofs: new src/theme/bay/kit/hab.ts, a shallow dome round every vertex (radius half a cell), meeting its neighbours at the eave line: no deck, no parapet. Roof furniture: vent, hatch with orange beacon, comms mast, radiator panel. Domes are flat-shaded: per-vertex normals cracked the surface in the renderer's cell warp.
- Colour: printed regolith #B8A58C walls (pale print, hab white, aluminium, dark print), dome roofs printed/pale/aluminium, ground darkened to dust red (#8C5338 family), berms and the pipeline's insulated pipe in regolith tones (no white).
- Floors: floorsAt stays at 1 to 3 in this pass (cap to 2 still to do).

## Not done in this time box (#134 rest, #135)
- Landing pad (Pier tool), reactor with buried cable, mesas and craters through Raise/Lower (terrain steps still painted stone walls), greenhouse pods glowing at night check, rover close-up review, cap floors at 2, comms-mast two-deck tall piece.

# Release 12 phase 3: habitats separated, smooth domes, landing pad and reactor
- Generate: `build.plots {max 2, rare 0.3}` (Hearthmoor rule) so pods of 1 to 3 cells stand apart with regolith between; floorsAt capped at 2 (22% two-deck cylinders).
- Domes (hab.ts): one smooth cap per quadrant (f = (1-s^2)(1-t^2), no clamp or kink), vertex shades baked from the analytic normal and a fixed light, engine normals left up, an underlay in the roof colour beneath so warp hairlines do not show ground. Per-vertex lit normals and finer grids produced dark slivers under the cell warp (tried, reverted).
- Print lines: 6 cm layers, proud lip 1.2 cm, alternate layers a shade darker, darker joints (gated HAB; visible in p3-habitat-close).
- #135 as work sites (src/theme/reddust/sites.ts): landing-pad (sintered disc, painted rings, scorch, blast berm round the back, pad lights, lander on legs) and reactor (fenced compound, containment dome with hazard band, cooling stack, switch yard, buried cable as a marked low strip to the front). Test updated to seven sites.
- Checks: tsc clean; vitest src/theme 134/135 then reddust test fixed (all pass); full-day e2e ALL OK; Bay parity 30/30 byte-identical vs r12m2.
- Remaining: Pier tool still hidden (pad is a generated site, not player-placed); reactor is placed near a road, not far outside town; greenhouse night glow needs an emissive channel for trees (not done); Raise/Lower still painted stone walls (sloped regolith not done); tall two-deck piece has no extra comms mast; pad close-up often occluded by neighbours; the habitat dome still shows slight facets on far views.

# Release 12 phase 4: landing pad tool, glow, pipeline, reactor
- Pier tool is the Landing pad (key 4, shown). New `Theme.piers.pad` flag (types.ts, bay/kit/pier.ts, gated; Bay and other worlds never set it): sintered pad top (sidewalk slot), solid footing down to the bed, a rounded blast berm along the open edges, a pad light on each end; no planks, rails or piles. Reddust sets `piers: { plain: true, pad: true }`. Same placement rules as piers (shallows and coast edge).
- Greenhouse pods glow at night: optional `PropKit.treeGlow` (a thin violet shell, additive, opacity follows the night in `setNight`; no meshes when absent), used by reddust only.
- Raise/Lower: reddust terrain steps already show as smooth regolith slopes (habitats have no stone plinth, the ground field is smooth); no painted stone appears, so no code change. Stone banks remain only in worlds with water.
- Reactor: new site rule `farFromHomes` (theme/sites.ts, town/sites.ts, no effect unless set) with near 'town', reach 7; the buried cable is longer (to z 3.8). In the test seed it still sits in a gap between pods, not on the outskirts (placement is only as far as the town leaves room).
- Domes: 8 segments near (3 and 4 on far LODs); an aluminium ring (SLOT.RIB, gated HAB) where the wall meets the dome. No cracks seen.
- Pipeline: pipe radius 0.062 at 0.098 m on squat saddle trestles with a sintered foot, pale insulation collars every 12 cm; ground stays flat (the trench is not dug).
- Checks: tsc clean; vitest src/theme src/town 60 files, 487 tests pass; full-day e2e (P4=1) ran 25.8 h with all checks ok (toolbar check fixed to expect Landing pad); Bay parity (rd4 vs r12m3) 30 of 30 byte-identical, rd4 deleted. p3 shots deleted; p4 shots in /mnt/project-files/r12/mars/.
- Remaining: reactor not yet on the outskirts; no trench dug under the pipeline; pad shown only where a pier may stand (coast shallows), not inland.
