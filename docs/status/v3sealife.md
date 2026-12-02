# v3 #40 sea life and horizon fix (status log)

- 02:05 read issue, wildlife patterns. Horizon cause found: at a low camera the whole fogged band (fog 97 to 244) is only a few pixels under the horizon, so the sea is still saturated blue up to a hard line (day too, less visible against cream; dusk pink makes it obvious). Fix: grazing-angle haze in the sea shader (sea.ts, one block). Next: that edit and a re-shot (about 1 min). Then src/render/sealife.ts (about 25 min), vitest (about 1 min), shots (about 2 min software GL).
- 02:10 horizon fix done (sea.ts: grazing haze block after fog_fragment, 4 lines) and re-shot. Writing src/render/sealife.ts now (about 25 min).
- 02:25 sealife.ts + test (3 pass) + main hook done. Running e2e/v3-sealife.mjs shots, about 1 to 2 minutes.
- 02:45 review: rebuilding creature geometry (swept smooth tubes: dolphin, whale with fluke dive, soft spout puffs in the soft mesh, curved gull wings). About 20 min of code, then tests and re-shots (about 2 min).
