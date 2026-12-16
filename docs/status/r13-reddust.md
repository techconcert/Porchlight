# R13 Red Dust: metallic futuristic outpost (r13-sites-8)

User direction (2026-12-16): Red Dust is a space outpost; buildings must look futuristic and metallic, like something built on Mars, with astronauts doing tasks.

## What changed (Red Dust only; Kelp's `hull` look is untouched, everything is gated on `hab && !hull`, called `MET` in walls.ts)
- Walls (src/theme/bay/kit/walls.ts `panels`): flat composite panels in a global grid with dark seams and a rivet row on every other seam, replacing the lap-board "print" layers; a dark or orange accent band a third of the way up; a thin aluminium ring under the roof.
- Windows: rounded-square viewports with a dark steel frame and blue glass (palette glass 0x2e5c84; night glow is a cool white-blue, palette lamp 0xa8d8ff). Lab (shop) ground walls get a wide glazed frontage with mullions, a steel canopy with an orange lip and a steel and orange conduit pair.
- Doors: rectangular airlock hatch (steel frame, hazard-stripe lintel, inset plate, round viewport, hatch wheel, keypad with a status light, orange sill ramp), no arch and no planks.
- Roofs (src/theme/bay/kit/hab.ts): white or aluminium shells in a checker of panel tones, rings reduced 8 to 5 (budget); furniture now vents, hatches with beacon, comms masts, tilted solar arrays, radiator fins, dish antennas, service modules.
- Palette: hab white, brushed aluminium, light composite, graphite and dust-red panels; pipeline and plank are white-aluminium; coats are white, aluminium, orange, pale blue (no tan).
- Soft specular sheen: `townMaterial()` in src/render/town.ts uses MeshPhongMaterial (dim specular, shininess 40) for the Red Dust theme only; every other world keeps MeshLambertMaterial.
- Marker rail (props.ts `bermRail`) is now steel bollards with an aluminium tube and orange beacon caps; the reactor cable markers are aluminium posts with orange beacon caps (no stakes).
- Greenhouse pods: a see-through frame of aluminium ribs and rings round beds, plants and magenta grow-light bars (flat solid dome only at the far tier).
- Residents: all suited already (white suit, helmet, backpack, stripe, boots, gloves, acts with tools); visor is now a gold-blue reflective shield, suits are whiter.

## Evidence
e2e/r13-reddust.mjs (port 5183) writes overview, mid, street, habitat, habitat-close, lab, door, astronauts, greenhouse (day and night) and night to /mnt/project-files/r13/reddust/.

## Known limits
- The Mars butterscotch light warms whites to cream by day; night reads clearly metallic.
- The astronaut is lit by the warm hemisphere light, so the suit reads cream.
