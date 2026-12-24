# Release 15 results (2026-12-24)

Checked on a cloud machine with software rendering. Details: [r15-props.md](r15-props.md) (budget) and [r15-perf.md](r15-perf.md) (speed, quality levels, first load).

## Checked

| What | Result |
|---|---|
| Visual check of all nine worlds | No console errors |
| Phone play session (emulated phone, touch) | 114 checks, 0 failed |
| World picker | Checked at nine window sizes |
| iPhone and Android app, web side | Builds; 26 tests pass |
| Budget with all five story props (`PROPS=1 node e2e/budget.mjs`, limits 160 draw calls and 1.0M triangles) | All nine worlds within limits, measured on the final code; the closest is Hearthmoor at night, 995k triangles |

Full tests (2026-12-24, on the release commit): 111 files, 761 tests, all pass. Type check and production build pass.

Issues #230 (touch), #233 (speed) and #234 (app) stay open: what they ask for on real phones has not been done.

## First iPhone run (2026-12-24, after the release)

Built with Xcode 27.3 and run in the iPhone 17 and 18 Pro simulators. Works: map in both orientations, building, saves after a kill, home and back, a town in landscape, no errors in the log.

Fixed after it: launch picture too large for iOS (black start), planet and islands cut off on the map of a wide phone, buttons over an empty page while a town opens, a new house painted black and without its roof while it pops in (in the browser too), shaders built at the first house.

Simulator times, so only a hint: the first opening of a town after installing takes 20 to 29 s, later ones about 5 s. After a fresh install the first house can still pause the game for 2 to 3 s, once; the cause is not proven, and the last changes for it were not measured there.

## Not checked
- The Android app was not compiled for the release. It has been since: see [../mobile-app.md](../mobile-app.md).
- Real phones (the user tries their own iPhone after Release 16).
- Frame rate on real hardware.
- Safari.
- Screen reader.

## Known leftovers
- Hearthmoor at night draws 995k triangles: anything added there must take something away.
- Small story prop pieces (pigeon, parcel, jellyfish) are hard to see from far away.
- Residents walking between places can cross a running scene.
- Red Dust golf: the swing is partly hidden or falls between frames in the close pictures.
- The world map scored 8.75 of 10 before its last repairs; it was not scored again.
