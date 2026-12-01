23:42 QA round 2 start: dev server on 5199 (own), checking hooks
23:45 item1 demolish-under-traffic: village built, 4x, cars 5 walkers {"walking":5,"atWork":20,"atHome":77,"driving":0}
23:50 item1 building: keys 1-5, floor cap (3), rapid clicks, road line, glow colours, demolish, right-click remove, Reset two-tap PASS. Defect: house glow shown above a 3-floor house at cap (minor). Demolish under 5 cars and walkers: no errors, no crash.
23:50 item3/4 living world: one full game day at 4x on village (62 s wall, 60 fps). No car stuck >0.5 game hour, no walker stuck. Trees/gardens not on roads or water. Dusk and night frames read clearly.
23:50 item2 visual: river town overview, bridge close-ups, dead ends. Defects: ground slabs overhanging water with straight cut edges; sharp water corners at bank junctions.
23:53 item5 touch (iPhone 13 emulation): tap build, long-press remove, drag orbit, pinch in/out, toolbar and Reset in view, Reset two-tap PASS. Note: short hold of 250 ms is a tap and builds (expected). Next item7 perf: dense town with 120 walkers and 40 cars, ~2-4 min to fill, then 10 s per camera.
23:55 item7 perf (DPR1, dense island, night, 120 walkers and 40 cars): default 132 calls, 236k tris, GPU frame 7.8 ms; street 78 calls, 213k tris, 6.6 ms. rAF capped at 16.6 ms (vsync). Console: no errors or warnings across all runs. Tree removal on build: 165 -> 164, PASS.
23:55 QA round 2 done. Defects logged in the report; untested: glow occlusion behind buildings, cars keep-right and junction stops, walker sidewalk checks, corner and narrow bridges, terrace close-ups.
