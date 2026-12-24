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

## First edit after opening (software GL, 2026-12-24)
An empty town has no building meshes, so their shaders were built at the first house (a ~3 s freeze on the iPhone simulator). One-point stand-ins (render/standins.ts) now build them in the first frame, under the map.

Programs added by the first edit / longest task in ms (Chromium, 500x350, two runs), before to after:
| | house | road | tree |
| --- | --- | --- | --- |
| Bay | +3, 1200-1380 to 0, 490-520 | 0, 460-480 to 0, 480-520 | 0, ~630 to 0, 370-570 |
| Oasis | +2, ~590 to 0, 440-480 | +1, 1010-1090 to 0, 370-520 | +1, ~460 to 0, ~450 |

About 450-500 ms of each figure is an ordinary software frame. No program was added by the first house, road or tree in the other worlds either (Wildwood: house only).

Opening time (1000x700, median of 5): Bay 4.6 to 5.6 s, Oasis 3.6 to 4.5 s. **Over the 10% aim (about +23%).** It is the compile moved from the first edit, which software GL does one shader at a time; a phone builds them side by side, not measured. Draw calls after the first frame are unchanged.
