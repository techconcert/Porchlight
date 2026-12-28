# Story props (Release 15, #220 to #229)

Five props per world that the player places. Each now and then plays a short, funny scene of 20 to 40 seconds, or plays it when tapped. "Story prop" is the name in code, because `props` already means trees and street furniture. The player's word is "Props".

Engine: `src/town/stories.ts` (placement, clock, posing: no three.js) and `src/render/stories.ts` (drawing). A world supplies `Theme.stories: StoryKit` from `src/theme/<world>/stories.ts`. Contract types: `src/theme/stories.ts`. A world without `stories` is unchanged and has no tool button.

## Rules
- A scene is a **pure function of time**: `pose(story, seed, t)` gives every actor's place and pose. No state is integrated, so tests and screenshots can jump to any second and an edit can cut a scene without leftovers.
- Everything happens on a **stage**: the prop's own local frame, origin on the ground, +z to the front, radius at most 2.4 (one cell is about 1.9). Actors enter from the stage's rim and leave over it. There is no pathfinding.
- Placement checks that the stage is usable: the footprint is free, and at least one of eight entry directions is clear out to the rim. The clear direction is stored as the stage's `entry`, and actors use it. If the player later builds on every entry, the prop stays and simply rests.
- Actors never appear or vanish in plain sight: they grow in at the rim over 0.4 s, like the existing guests, or come out of something (tent, chest, hatch, water).
- The scene never changes the town, never moves the camera, never blocks an edit.
- A person or animal in a scene is a visitor of its own, not a resident, so no routine is disturbed. In Wildwood only the Campsite may have people.

## Contract (keep it this small)
```ts
interface StoryKit { props: readonly StoryProp[] }            // five
interface StoryProp {
  id: string; label: string; icon: string;                    // icon: inline svg, 24 px grid, like tools
  cells: 1 | 2;                                                // like SiteKind
  where: 'land' | 'grass' | 'beach' | 'water' | 'stream' | 'edge' | 'slope'; near?: 'walk' | 'tree' | 'home' | 'rock';
  hours?: [number, number][]; seasons?: Season[]; weather?: ('clear' | 'windy' | 'rain' | 'snow')[];   // for the scene to start by itself; a tap ignores hours and weather
  rest: [number, number];                                      // seconds between scenes, random in the range (about 60 to 180)
  build(b: Builder, o: { lod: 0 | 1 | 2; season: Season; variant: number }): void;   // the standing prop, drawn always
  moving?: Record<string, (b: Builder, o: { lod: 0 | 1 }) => void>;                    // lids, sails, balls: parts that move
  idle?(s: Stage, t: number): void;                            // small life while resting (flame, flag); cheap
  cast: Record<string, Actor>;                                 // person (a member of the world's cast, or its own Character), beast (creatures.ts), thing
  length: number;                                              // seconds
  play(s: Stage, t: number): void;                             // pose everybody at time t
}
```
The `Stage` verbs are in `src/theme/stories.ts` (the source of truth); `src/theme/proof/stories.ts` is the worked example. `s.entry(d, side)` is a point in the clear entry direction. Feet follow the distance walked, so nothing slides. Turns are smooth. A moving part hidden at t = 0 is left off the resting prop.

## Drawing and budget
- All standing props of the town: one merged mesh, rebuilt when a prop, its detail level or the season changes. **1 draw call.**
- A resting prop with `idle` within 45 units: its moving parts are in one skinned mesh shared by all such props (no shadow). 1 draw call.
- A running scene: one skinned mesh, rigid parts as bones (`SkinnedMesh`), people and beasts split by the `aRig` part they already carry. **1 draw call per scene**, plus one shared for puffs. At most two scenes run.
- So the feature costs at most 5 draw calls and shadows (measured in Bay, mid view: +5 calls with five standing, +10 with two scenes, about +27k triangles). Triangles for all five props standing: 6k at near, 3k at mid, 1k at far. A running scene: 25k near, 8k mid. Beyond 60 units only the standing prop is drawn and the scene does not start by itself.
- Use the shared surface shader, sky occlusion, pools, wetness and season the way other props do.

## Placement words
`water`: open water (no land neighbour). `stream`: a river cell. `beach`: land within two cells of water. `edge`: land beside water or the rim of the map. `slope`: a neighbour at another height. `near: 'rock'`: a yard rock 1.2 to 2.6 away, or a stone wall of a hill within two cells. An `edge` or `beach` prop's front faces the nearest water (in Cloudrest the island's open edge). Otherwise the front faces what the prop is near, or turns from it with `face: 'away'` (never more than 0.6 rad from the default view). Two cells lie along the stage's x axis, on the neighbour most nearly across the view. Over water, actors and the prop stand at the water surface.

## Player
- Tool `props` (key O; P is photo mode) after Tree. It opens a tray like the level and colour pickers, with the five props as icon and word. The glow shows the plot it will go to: the one under the pointer, or else the nearest fitting one within two plots. Where none fits, the plot (or the house on it) glows red and a note says why. Choosing a prop in the tray says where it goes.
- Tap on a standing prop, with any tool but Demolish and Props, plays its scene. Tap during a scene does nothing more. Demolish, right-click or long press removes it; a running scene ends at once with a puff.
- At most 12 props in a town. Generate world places one or two, in open sight of the default camera (no houses just in front) with their stages apart, and keeps its town off the player's props; a re-roll takes only its own away.
- The follow camera, photo mode and pause work as before; the scene clock runs with the game clock's pause but not its speed.

## Saving
- `World.stories: Map<vertex, propIndex>`. Saved with the town. In island codes it is one more list at the end, written only when there is a prop (four bits each: the number, plus 8 when Generate placed it), so every old code still loads and a town without props keeps its old code. The order of a world's five props is part of the format.

## Developer handle
`window.porchlight.stories`: `list`, `add(v, i)`, `place(i)` (first good spot near the middle), `play(v)`, `hold(v, t)` (freeze a scene at second t). `node e2e/stories.mjs` with `WORLD=<id>` places each prop and writes a strip of 6 frames per scene from the play view (34 units) and close (8 units).
