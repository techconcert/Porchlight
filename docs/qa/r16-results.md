# Release 16 results (2026-12-24)

Release 16 is about phones (#230, #233, #234). Nothing was measured on a real phone. Those three issues stay open until it is.

## Checked

| What | Result |
|---|---|
| Tests | 113 files, 784 tests pass; type check and production build pass |
| Touch (`e2e/touch-aim.mjs`) | 20 of 20 aimed taps right in four setups; 130 camera gestures build nothing |
| Battery (`e2e/battery.mjs`) | Auto draws at most 60 a second, a steady 30 after slow frames, 10 when paused and untouched; nothing drawn and no sound when hidden |
| Long session (`e2e/soak.mjs`) | Three cycles of Bay, Kelp Hollow and Lantern Valley: no leak, no errors |
| Android app, Pixel_8a emulator, airplane mode | 11 checks passed: launch from the icon, map in both orientations, Bay and Kelp Hollow, building, removing, Back, the town survives a force stop and a reboot, share sheet, drawing and sound stop at home. Details: [../mobile-app.md](../mobile-app.md) |

Play session (every tool, menu entry and the way to the next world, now covered by `e2e/swarm.mjs`): phone size, all nine worlds, 103 to 120 checks each, 0 failed; desktop size, Palm Oasis and Lantern Valley, 0 failed.

Both apps, Android emulator (Pixel 8a) and iPhone 17 simulator: icon to map, Bay and Lantern Valley, menu, Generate, build and remove, share, second world, home and back, saves survive a kill. All pass. Five minutes of play found a freeze near an idle dumpling stall in Lantern Valley (there since Release 15, on the web too); fixed, with a test over every world's props. Also fixed: the Pause button did not light up, the speed line covered the clock bar, the app's load box asked for a link. Memory over the five minutes: Android 603 to 820 MB, iPhone 240 to 352 MB, app and web view together; too short to rule out a leak there (the browser soak shows none).

## Frame time on a real graphics chip

The only real graphics chip timed is in a MacBook Neo (A18 Pro). Script: `e2e/phone-probe.mjs`, 414x896 at scale 2, noon, milliseconds a frame.

Before (Release 15 code):

| | far | mid | near |
|---|---|---|---|
| Porchlight Bay, full | 12.8 | 12.1 | 10.5 |

The worst far views: Lantern Valley 14.6, Hearthmoor 14.2.

After, on the step a phone's Auto starts at (pixel ratio 1.5, 2048 shadow map redrawn every second frame, cheaper shading), median:

| World | far | mid | near |
|---|---|---|---|
| Porchlight Bay | unsteady, best 7.6 | unsteady, best 6.8 | 6.2 |
| Hearthmoor | 9.3 | unsteady, best 7.3 | 7.2 |
| Frostfjord | 8.2 | 7.4 | 7.2 |
| Lantern Valley | 7.9 | unsteady, best 7.6 | unsteady, best 13.6 |
| Palm Oasis | 7.2 | 5.4 | 4.4 |
| Cloudrest | 5.5 | 5.8 | 6.4 |
| Red Dust Outpost | 6.7 | 5.4 | 4.1 |
| Kelp Hollow | 7.2 | 5.4 | 4.7 |
| Wildwood | 8.2 | 6.8 | 5.3 |

"Unsteady": in several tries the Mac kept falling into a slow state (about 22 ms, also for the old code and with nothing else running), cause unknown; a longer warm-up does not help. "Best" is the lowest single sample, not a median. Lantern Valley near never got a clean reading, so it is the one to watch on a phone.

Read with the rule of thumb: a steady 30 fps on an iPhone 11 is likely, with room for heat. 60 fps is likely only in the lighter views; elsewhere Auto lowers the picture a step, then settles at 30.

Rule of thumb, an estimate only: an iPhone 11 is 2 to 2.5 times slower than the Neo. A frame under 11 ms on the Neo would give 30 fps there, under 5.5 ms 60 fps.

## Processor time per game update

Same Mac, median. Boats, wakes and sea life are now posed on the graphics chip.

| World | before | after |
|---|---|---|
| Porchlight Bay | 2.20 ms | 1.10 ms |
| Lantern Valley | 2.90 ms | 1.20 ms |

## Start

- Code loaded before the world map: 476.2 kB to 17.2 kB gzip. The game loads behind the map; if that fails, a Try again screen shows.
- Choosing a world to the first frame: 8.2 s to 7.9 s in software GL.

## Quality steps

Auto has its own ladder on phones (`src/render/quality.ts`). It starts at 60 frames a second with cheaper shading (`src/render/lite.ts`), never under pixel ratio 1.25, and after two slow windows on the last 60 step it stays at a steady 30 for the session. More in [../engine-notes.md](../engine-notes.md#quality-levels). The thresholds have not been tried on a real phone.

## Budget with all five story props

Limits: 160 draw calls, 1.0M triangles. `PROPS=1 WORLD=<id> node e2e/budget.mjs`: a generated town, all five props standing, the two heaviest scenes held at half time. Worst of noon and 22h, far and mid cameras.

| World | Draw calls | Triangles |
|---|---|---|
| bay | 145 | 900,430 |
| hearthmoor | 153 | 995,847 |
| frostfjord | 152 | 844,982 |
| lantern | 146 | 966,923 |
| oasis | 95 | 943,501 |
| cloudrest | 140 | 814,812 |
| reddust | 95 | 682,699 |
| kelp | 136 | 906,253 |
| wildwood | 117 | 970,899 |

Fixed on the way: a town replaced while its shaders were still compiling left its stand-ins in the scene, drawn every frame from then on (commit 1aa7201).

## First edit and opening (measured for Release 15, software GL and iPhone simulator)

- An empty town has no building meshes, so their shaders used to be built at the first house (a freeze of about 3 s in the simulator). One-point stand-ins (`src/render/standins.ts`) now build them in the first frame, under the map. In Chromium no program is added by the first house, road or tree.
- The cost moved to opening the town: about 23% longer in software GL, which compiles one shader at a time. A phone builds them side by side; not measured.
- Simulator, so only a hint: the first opening of a town after installing took 20 to 29 s, later ones about 5 s. After a fresh install the first house could still pause the game for 2 to 3 s, once; the cause is not proven.

## Lost WebGL context

The game saves, then reloads into the same world and camera. Tested with `WEBGL_lose_context` only.

## Not checked

- Real phones: speed, start time, heat, battery, touch in the hand.
- Safari.
- Screen reader.

## For the user to check on their own iPhone

- Turn on Show speed in the menu and turn Low Power Mode off.
- Play ten minutes in Porchlight Bay, then in Lantern Valley. Note the speed line.
- Does the phone get warm, and does the speed drop?
- Take a call and lock the phone, then come back.
- Listen to the sound and music.
- Share a photo from photo mode.

## Known leftovers

- Hearthmoor draws 995,847 triangles with all props: anything added there must take something away. Lantern Valley is also close to the limit without props.
- Small story prop pieces (pigeon, parcel, jellyfish) are hard to see from far away.
- Residents walking between places can cross a running scene.
- Red Dust golf: the swing is partly hidden or falls between frames in the close pictures.
- The world map scored 8.75 of 10 before its last repairs; it was not scored again.
