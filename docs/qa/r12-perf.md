# Release 12 performance (Cloudrest and Red Dust Outpost)

Noon, far view, generated town, software GL (draw calls / triangles):

| World | Draw calls | Triangles | Note |
| --- | --- | --- | --- |
| Cloudrest | 137 | 856k | new |
| Red Dust Outpost | 141 | 999k | new |
| Porchlight Bay | 149 | 747k | unchanged from R11 |
| Hearthmoor | 158 | 995k | |

Bundle (vite build, gzip): first-load JS is 315.9 kB (index 234.5, ferry 70.1, sheet 7.5, seageo 3.6, theme 0.2; R11 was 309.5 kB). Lazy world chunks, loaded on pick: bay 61.4, hearthmoor 22.6, lantern 20.8, frostfjord 17.1, oasis 16.8, reddust 13.9, cloud 11.4 (proof 1.7 dev only).

## R14 candidates
- Red Dust dome triangles: habitat domes are the largest share of the 999k far-view triangles; cheaper far-tier domes would bring it back under 800k.
- First-load JS: the entry chunk is 234.5 kB gzip (ferry 70 kB is loaded up front); split the ferry and sheet code out of the first load, or defer them until a town is open.
