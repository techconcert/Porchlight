# Release 15 performance (#233)

Measured in software GL (SwiftShader) on a shared machine. **No phone was available:** frame rates, the 8 second load, the 20 minute session and battery or heat are not measured.

## Draw calls (e2e/budget.mjs, budget 160)
| Bay | before (5d786e8) | after |
| --- | --- | --- |
| noon far / mid | 146 / 147 | 127 / 136 |
| 22h far / mid | 146 / 148 | 127 / 138 |

After, mid view noon / 22h: Hearthmoor 143 / 144, Frostfjord 139 / 141. The mid-view saving in Bay is 10 to 11 (the aim was 12).

What Bay's mid view spent before (147): town far-copy chunks about 38 drawn and 38 shadows; props, people, animals, sites, sea and sky the rest.
Saved by: rim chunks with few quads join a neighbour; the empty hover glow and the daytime lamp halos are not drawn; flat see-through sea layers draw in one pass.
Same-camera shots of Bay look the same. Pixel comparison is noisy between identical runs, so it does not prove equality.

Next candidates: one BatchedMesh for the work-site models and beach finds; larger chunks (costs edit time and triangles).

## Quality (src/render/quality.ts, `?quality=high|medium|low|auto`)
Low, Bay mid view at device scale 2: canvas 1400 wide (High 2800), 98 calls and 457k triangles (High 135 and 765k). Auto's ladder and hysteresis are unit tested only; its thresholds have not been tried on a real phone.
Phones (coarse pointer) draw at most 30 frames a second; paused and untouched for 10 s, 10 a second; nothing while hidden. Not measured.

## Lost WebGL context
Saves, then reloads into the same world and camera. Tested with WEBGL_lose_context: same island code and camera (height differs by 0.05).

## First load (vite build)
About 468 kB gzip for the start screen: index 207, shared three.js chunk 140, shell modules 98, the rest about 23. Only the chosen world's chunk loads.
Largest win left: split the start screen (picker) from the game in main.ts, so neither three.js nor the town code is needed before a world is chosen. Not done. Loading the shell view lazily saved only about 11 kB and was not kept.
