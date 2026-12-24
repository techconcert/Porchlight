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

## Not checked
- The Android and iPhone apps have not been compiled.
- Real phones.
- Frame rate on real hardware.
- Safari.
- Screen reader.

## Known leftovers
- Hearthmoor at night draws 995k triangles: anything added there must take something away.
- Small story prop pieces (pigeon, parcel, jellyfish) are hard to see from far away.
- Residents walking between places can cross a running scene.
- Red Dust golf: the swing is partly hidden or falls between frames in the close pictures.
- The world map scored 8.75 of 10 before its last repairs; it was not scored again.
