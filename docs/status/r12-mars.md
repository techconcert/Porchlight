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
