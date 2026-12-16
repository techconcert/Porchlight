# R13 Kelp Hollow, phase 1 (branch r13-kelp)

Done (#138 world data, sky and sound; first passes of #139, #142, #143):
- Registry: `kelp` playable with a lazy load, `dev: true` (needs `?worlds=all`, hidden from the picker); WORLDS order untouched; registry tests updated.
- `src/theme/kelp/`: palette and light (spec colours, blue-green day, dark blue night, cool habitat glow; warm only in the lamp pods), sound (hull hum, deep rumble, regulator bubbles, far whale song, hatch clunks; no gulls, surf, wind or music), tools (Habitat, Workshop, Tube, Moon pool, Vent, Kelp), words and keeps, trades data (kelp kitchen, pearl and mussel shed, dive locker, coral nursery lab, map maker, lamp shop), weather (plankton bloom = haze fog, storm surge = darker surface plus drifting silt), seasons as migrations, mobility (submersible common, diver scooter rare, travel height above the road graph, three LODs), divers (wetsuit, mask, tank, fins; acts scrub, bag, slate), props (kelp stalks that sway, sea fans, coral heads, pod lamps, rock edge in place of fences, sub bay).
- Water-surface sky (`src/render/underwater.ts`, `createWaterSky`): rippling bright surface seen from below (culled from above), sun as a soft patch, storm darkens and roughens it, night dark; strong blue-green fog (0.7 to 3.2 extents); cheap animated caustics (`withCaustics`) on ground, shore, sea floor and decor, gated, fading with the night and storm.
- Sea-floor surround (`src/render/seafloor.ts`): sand flats with ripples, rocks, coral, sea grass and fans, falling into a dark trench (no shafts); plankton sparkles (bright at night), jellyfish, fish schools, rays, a turtle; bubble streams from every Vent cell (the River tool; ground kit `vent` look: sand with a cracked seam and a stone lip, no water).
- `hull` look flag (`bay/kit/extras.ts`, walls, hab roof): steel plate walls with weld seams and rivet rows, small viewports in thick brass rings with bolts, rounded taller hull caps, ballast pad at the foot, airlock-surround hatch at the door, reef growth (coral heads, sponges, kelp tufts) on pad and cap.
- `PropKit.sway` and `withSway` (render/underwater.ts) for kelp and fans; `uw.uStorm` set from weather.ts.

Shared files touched: render/scene.ts, render/surround.ts (+ test), render/weather.ts (one line), render/props.ts (sway, gated), theme/types.ts (`sway`), theme/registry.ts (+ test), bay/kit/{extras,walls,hab,terrace,build,ground}.ts (all gated on `hull` or `vent`). Bay parity: 30/30 byte-identical vs r12final.

Checks: tsc clean; vitest src/theme src/render; e2e/r13-kelp.mjs (QUICK=1 for a short run; full day without it); shots /mnt/project-files/r13/kelp/p1-*.png.

Round 2 (branch r13-oasis-2):
- Tubes wired: `build.tubes` (maxLevel 3, pale acrylic, steel, level label "Deck"), Tube tool relabelled, level picker and cross-level routing from the engine; `build.tall` (3 storeys) marks tall hulls. Tubes at levels 2 and 3 with a column and a ground tube verified in e2e (p2-tubes-*).
- #139: discrete splayed steel legs with foot plates on a lower ballast ring, steel ladders on hashed wall arms (the same arm every storey of a cell), a surface buoy mast (steel mast, pink buoy, lamp) on every tall hull cap, a moon pool at pier ends (`PierLook.moon`: round open pool with a raised steel rim, lit inner lip, a small sub docked in it). All gated on `hull` / `piers.moon`.
- #142: work sites (src/theme/kelp/sites.ts): kelp longline (cut in spring, seed otherwise), mussel ropes, coral nursery tree, dive locker; act ids `kh-*`.
- Colours: sand, roads, ground, seasons, sea floor, kelp, brass (now verdigris), coral (pink) all cool; warm only at lamp pods. Reef props replace the drums and crates: tube sponges, anemones, giant clams, barrel sponges.
- #143: subs travel at 0.62 and scooters 0.66, above a level-1 tube (top 0.52). e2e vehicle framing fixed.
- e2e/r13-kelp.mjs: p2 shots (tubes, hull legs/ladder/mast, moon pool, one per site kind, a worker, day and night); `ONLY=regex` runs just matching shots.

Remaining gaps: subs still cross level-2 tubes that stand over a road (the road graph is not tube-aware); framing of tube shots depends on the scene (some p2 tube shots are blocked by hulls); moon pool sub is a simple dome; sites near water rules unused (no water); the Map maker sign still reuses a cross icon; no glow colours per trade; fish and jellyfish are simple blobs; caustics not on shop signs or props.

Round 3 (branch r13-oasis-3, Opus review: washed out and flat):
- Depth: day light is a warm-white sun with a deep blue-teal fill; fog starts at 0.4 extents (to 2.3); sea floor is warm pale sand ripples in the town, falling to a deep blue-teal vignette, trench and abyss beyond; broad slow light shafts added to the caustics shader.
- Colour: hulls in ochre, coral red, teal, cream, deep blue and a little lilac (per-cell tones); dark steel, deep teal and rust caps; steel trim; portholes glow warm amber (soft by day, strong at night); warm sand ground; blue-grey walkways and roads distinct from the sand.
- Tubes: `TubeRules.plate` and `bold` (Kelp only): brighter acrylic rim, thicker and denser cream steel ribs, amber floor plates; they read from the overview.
- Triangles: hull cap rings, porthole segments and bolts, rivets, ladder rungs, berm rails (far tier), pad reef growth, sponge segments, sea-floor props (260 to 140) trimmed. Perf (WORLD=kelp QUICK=1, summer clear 12/22): far 966k/975k tris, 139/130 calls; mid 916k/923k, 132/124 calls; street 607k/644k (was 1.12 to 1.15M far/mid).
- Parity: r5-audit --dry vs r13m2, 30/30 identical. tsc clean; vitest theme/render/town/grid pass (src/town/generate.test.ts timed out once under load, passes alone).
- Shots: /mnt/project-files/r13/kelp/p3-*.png (p2 deleted). Gap: p3-tubes-close is still blocked by hull caps (use p3-tubes-levels and -levels-b); night overview shows little window glow at distance.

Round 4 (branch r13-oasis-4):
- Night: `Palette.poolGain` (Kelp 1.7; default 1, Bay untouched) scales every night light pool, pool colour is now a pale warm amber (0xffd8a4), night hemisphere a little brighter. Window and lamp pools now scatter across the town at overview distance and still read well on the street.
- Tubes vs subs: `createTubeClearance` (render/tubes.ts, test in render/tubeclear.test.ts) gives the top of the highest storey>=1 tube near (x, y), blended over 0.4; `figures.draw(cars, clear)` lifts hovering vehicles (travelHeight > 0) over it. Main passes it only where `build.tubes` exists. Level-1 tubes stand on free ground, never over a road, so they need no lift.
- Colours: hull weights ochre 30, coral 28, cream 20, teal 12, deep blue 5, lilac 4 (was teal 22, blue 8); ochre tones more orange; caps rust 38, sand-gold 26 (new), dark steel 22, deep teal 14; noon ground fill less saturated blue so shaded ochre reads orange, not olive.
- Moon pool rim top is now a brass band (SLOT.RIB), so the ring reads against the deck instead of looking broken.
- e2e: shots p4-*; tubes-close now looks into the gap between the tower hulls from the open side (the +1 side is blocked); QUICK loop no longer breaks before recording; vehicle close-ups lifted by the travel height.
Gaps: sub close-ups (p4-closeup-*) still do not frame the sub well (camera/target logic in the e2e, not the sub); a lighter rectangular sand slab shows under the moon pool pier (not traced); roof facets show faint shading seams on the hull caps; moon pool circle is 16-sided and the docked sub a simple dome.

Round 5 (branch r13-oasis-5):
- e2e: close-ups use an `aim()` helper (pins follow.surface to the target height, as in r13-wild.mjs) and re-read the car pose at shot time, so the sub and scooter now frame properly. Shots are p5-*. New shots: p5-sub-over-tube (+ -b, -high): a sub drawn by hand (frame loop stopped, last step of the script) with the game's tube clearance over a level-2 tube; it clears the glass. (A free-standing tube is never within the 0.75 blend range of a road, so the lift only shows where a road runs close to a tube.)
- Sub model: bigger forward bubble, tapered tail cone, tail fin and planes, side thruster pods, thruster shroud with hub, nose bumper, two crew, nav light (src/theme/kelp/mobility.ts).
- Pale slab under the moon pool pier: `ventLayer` drew a template sand patch for every non-sea corner of every cell, even cells with no vent; far from the island those corners are plain state 0, so the patch showed over the seabed. It now draws only in cells with a river (vent) corner and skips pier corners (bay/kit/ground.ts; Kelp only).
- Moon pool ring 28 segments (was 16), docked-sub dome 16 (bay/kit/pier.ts, only under `look.moon`).
- Hull cap reef tufts are short thick stubs, not tall thin dark blades that read as seams (bay/kit/hab.ts, hull branch only). habitat-close and site shots reframed.
- Tests green (theme 141, render 67, town+grid 401; run per folder with a long timeout). Bay parity 30/30, perf kelp 136 calls max, 899k tris max.
Gaps: faint star-shaped shading on the hull caps under grazing light (shadow-map terminator, not geometry) remains; vents shot looks at a street bank.

Round 6 (branch r13-oasis-6, Opus review: flat-faceted octagonal tanks, dot portholes; all gated on `hull`, Bay and Red Dust code paths unchanged):
- Hull shell (bay/kit/walls.ts, build.ts passes `bend` = -1 convex, 1 concave, 0 straight per arm): wall normals lean round the turn over the first 0.45 m so a corner shades as one curve; a round corner pillar (post, wall colour) over every convex edge; flared rounded base (6-point curve with smooth normals in the wall colour, steel foot ring) replaces the low steel ring; raised weld bands in the plate colour (under the cap, mid height, above the flare; a heavier second band on tower storeys, replacing the dark stone band course) with gaps at portholes and doors; rivets on the mid band.
- Facades: portholes now 0.11 radius (was 0.05) in a rounded brass rim (inner lip, crown, outer slope, smooth ring normals, bolts) with convex warm glass, on 90% of window walls; the airlock door: steel arch surround following the door arch, sill step, a hatch wheel (brass rim, spokes, hub) and a small viewport on the leaf, hinge straps, grab rail, name plate, lamp on a bracket; a low pipe run with brackets on some ground walls.
- Caps (bay/kit/hab.ts): analytic smooth normals per vertex (metric cell frame), 9 segments near (was 6), rim sinks 3.5 cm under the wall top so no roof lip shows between stacked storeys.
- Far tier stays simple (lod: porthole fan plus one ring, flat wall, no bands, 3-point flare); mid tier fewer segments.
- e2e/r13-kelp.mjs: shots p6-*, new door-close and door-wide.
- Perf (WORLD=kelp QUICK=1): far 882k/899k tris, 136/127 calls; mid 862k/868k, 130/120; street 593k. Parity r13k6 vs r13m5 30/30 identical. tsc clean; vitest theme 141, render 67 (one timeout under load, passes alone), town+grid 401.
Gaps: faint star shading on cap tops under grazing sun remains (shadow map); porthole rims show 12 to 16 facets at close range; the mid band has dashes where the pinched sweep segments; Red Dust before/after shots differ byte-wise (live residents) so unchanged-ness is by code audit (every change is under HULL or bend != 0).

Round 7 (branch r13-oasis-7, Opus review of p6-street; shots p7-*):
- The "black trench" was the Vent tool's cracked seam (fissure plus loose stone lip, bay/kit/ground.ts `ventLayer`, Kelp only). Now a deck of pale blue-grey rounded plates (bevelled, 0.3 m long with seams, 0.3 m wide, 2.6 cm raised) with a lit amber edge strip each side (LAMP slot, glows after dusk).
- Porthole rims and door viewport rim: 28 segments at near tier (mid 12, far 8 unchanged); hatch wheel rim 24; glass is a domed fan with smooth normals at near tier (no flat star of facets). Door shot shows no faceting now.
- Hull base flare: the 0.1 m overhang past the cell end is 0.03 m at a convex corner (was the pointed spike on silhouettes).
- Rock patch (garden bed prop): darker sand patch instead of grey regolith, lighter rocks. The grey slab with pink sticks left of the street is actually road surface (asphalt blue-grey) with sponge tubes and rocks at its verge; left as a reef verge.
- Not fixed: yellow/dark leaf slivers on hull walls seen at grazing angles are portholes viewed edge-on (real geometry); star shading on cap tops is the sun shadow map terminator (scene.ts bias is global, so a change would touch Bay); both remain.
- Perf (WORLD=kelp QUICK=1): max 136 calls, 899k tris. Parity r13k7 vs r13m6 30/30 identical. tsc clean; vitest per folder green (timeouts under load pass alone).
