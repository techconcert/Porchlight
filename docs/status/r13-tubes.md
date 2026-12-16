# R13 tubes (#140 #141) status

Branch r13-tubes (worktree wt-sites). Engine feature behind `Theme.build.tubes`; API in docs/specs/themes.md "Tubes and levels".

Done: occupancy tube layer; walk graph layers, lift shafts and A* across levels; lifted routes; renderer; level picker and Tube tool; Demolish; island-code list; unit tests (src/town/tubes.test.ts, includes the bench); e2e/r13-tubes.mjs (proof world with `?tubes=1`); Bay parity audit.

Bench (200 routes, generated town, 35 tube vertices, 1654 walk nodes): about 0.8 ms per route, graph build 33 ms.

Known gaps: the lift is a straight vertical hop inside the building (the resident is hidden by the walls but not shrunk); a resident re-routed mid-tube snaps to the nearest sidewalk node; no tube rendering LOD; shaft position is the first touched vertex of the building; Kelp Hollow theme still has to relabel the Road tool and set `build.tubes`.
