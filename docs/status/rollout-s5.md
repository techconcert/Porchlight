# Rollout S5: trees, gardens, people, cars, lamps (2026-11-30)

All behind STYLE_V2 (`?v2`); the old look is untouched (148 tests green without the flag, 6 V2-only skipped; 154 with it).

## What was built
- `src/town/props.ts` (pure, tested in `props.test.ts`): trees and gardens stand only on free meadow vertices (no building, road, river, not on or beside the island rim); everything is a hash of the vertex id, so edits elsewhere move nothing, and building or paving a vertex removes its tree (tested, including that a far neighbour is unchanged and that demolishing brings the same set back). A smooth low-frequency field gives clumps and clearings (about a third of free vertices). Crowding by built neighbours shrinks the tree (3 sizes, 0.8 / 1.0 / 1.3) and pushes it off them. A cell edge is the boundary of a sidewalk strip (the strip lies on the road side), doors face sidewalks and garage aprons are road-side, so a tree or garden on a free vertex cannot reach any of them. Gardens (3 kinds: vegetable bed with fence and barrel, flower plot with fence and bench against the wall, yard with crates, barrels, bed and bench) stand on a free vertex beside a home, facing it. Lamps: on the edge between a land road vertex and a house vertex, 7.5 cm from the wall, greedy by stable hash, at least 3.4 apart, at least 0.6 from any door or garage spot (tested).
- `src/render/props.ts`: instanced trees (3 types x 3 detail levels, one InstancedMesh each, empty ones draw nothing), gardens (3 kinds x 2 levels), lamps (iron body, emissive lantern, one additive Points halo for all lamps). Rings: trees level 0 under 12 units from the camera, level 1 under 48 (covers the default camera, so the blob level only shows far out and on large maps), level 2 beyond; hysteresis 1.5; re-bucketed only when the camera moved 0.3 or the set changed.
- `src/render/figures2.ts`: hero people (adult, kid, dress) and cars (hatchback, van), instanced per variant and level (people rings 6 / 15, cars 9 / 22). The hero builders bake a magenta marker where the coat or body goes; the vertex shader swaps it for the instance colour and keeps the baked shading (test: every level carries the marker). Walkers bob and swing the legs about the hip in the shader. Cars: head and tail lamps in the same geometry (a flag per vertex), emissive at night, also at the far level (a bar of light each end was added there). Caps unchanged (120 walkers, 40 cars per kind).
- Hero edits: `person` and `car` take an optional colour, `vegBed`, `barrel`, `flowers` take a level, `bench` is new, flowers are flatter, car lamps larger.

## Numbers (dense town, 120 walkers, 40 cars, 1400x880 at DPR 2, median of 5 x 90 frames, real Apple GPU)
| Camera | S4 ms / calls / triangles | S5 ms / calls / triangles |
|---|---|---|
| default (far) | 12.22 / 130 / 257k | 11.5 / 132 / 233k |
| street | 13.75 / 102 / 931k | 13.8 / 122 / 925k |
Calls +20 at the street camera: people (3 variants x 3 levels, two with a shadow pass) and cars (2 x 3) are split by level and variant. Triangles fall slightly (the hero people at the far level are 20 triangles, not 92). The dense town has hardly any free meadow, so it holds few trees; the village scene (`e2e/rollout-s5.mjs`) is where they show.

## Shots (docs/screenshots)
ro-s5-v2-default, street, mid, night, trees, trees-far, gardens (and -k0 -k1 -k2), people, people-b, cars, people-cars, cars-night-front, cars-night-rear, lamps, lamps-night, street-night. `node e2e/rollout-s5.mjs ro-s5`.

## Known limits
- Tier counts of the plan (5.3: 15 / 45 / 60 walkers by tier) are not enforced as counts: the tier is the distance ring, so the count per tier follows the camera.
- Trees have no baked contact shadow; the sun's shadow map has to carry it (it does at street level, the far camera shows the shadow as a soft blob).
- Tree rings and walker rings were chosen by eye on shots, not by pixel measurement (S6).
- Lamps stand 7.5 cm from the wall inside the strip; a walker passing on the wall side grazes the base.
- No pedestrian arm swing; the leg swing is a shear about the hip, not a bend.
