# Release 15: story props against the budget

Limits: 160 draw calls, 1.0M triangles. `PROPS=1 WORLD=<id> node e2e/budget.mjs`: a generated town, all five props standing, the two heaviest scenes held at half time. Worst of noon and 22h, far and mid cameras. Final code, 2026-12-24:

| World | Draw calls | Triangles |
|---|---|---|
| bay | 145 | 900,430 |
| hearthmoor | 154 | 995,165 |
| frostfjord | 154 | 846,580 |
| lantern | 148 | 965,574 |
| oasis | 95 | 942,709 |
| cloudrest | 140 | 814,632 |
| reddust | 95 | 682,699 |
| kelp | 136 | 906,253 |
| wildwood | 119 | 970,905 |

The first run had Hearthmoor, Lantern Valley and Wildwood over 1.0M. What brought them under:
- At mid distance the shadow pass draws coarse copies (`src/render/shadowlod.ts`), and the far copy of a chunk casts no shadow from its small parts.
- Scene people and animals past 24 units are the far figures.
- Wildwood's props are `thinned()`.
