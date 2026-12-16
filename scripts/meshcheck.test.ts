// Mesh-integrity checker driver (R14). Skipped unless MESHCHECK=1. Env: MC_WORLD (one id), MC_N (windows, default 5000), MC_START (first window index), MC_TIER (near|mid|far|all), MC_OUT (jsonl path), MC_WINDOWS (windows per town, default 4), MC_CHECKS.
// Run through scripts/meshcheck.mjs.
import { describe, it } from 'vitest';
import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Scene } from 'three';
import { WORLDS } from '../src/theme/registry';
import { setTheme } from '../src/theme';
import { buildGrid, vertexNeighbors, type Grid } from '../src/grid/grid';
import { createWorld } from '../src/world';
import { GRID_RADIUS, LATTICE_EDGE, RELAX_ITERATIONS } from '../src/config';
import { Checker, buildSoup, pickCentres, windowOf, type Finding } from '../src/qa/meshcheck';
import { fillTown, mulberry, strHash, townParams } from '../src/qa/session';

const on = process.env.MESHCHECK === '1';
const world = process.env.MC_WORLD ?? 'bay', N = +(process.env.MC_N ?? 5000), START = +(process.env.MC_START ?? 0), PER = +(process.env.MC_WINDOWS ?? 4);
const tierArg = process.env.MC_TIER ?? 'all', TIERS = tierArg === 'near' ? [0] : tierArg === 'mid' ? [1] : tierArg === 'far' ? [2] : [0, 1, 2];
const OUT = process.env.MC_OUT ?? `/tmp/meshcheck/${world}.jsonl`;
const say = (s: string) => process.stderr.write(s + '\n');
const grids = new Map<number, Grid>();

describe.skipIf(!on)('mesh check', () => {
  it(`checks ${world}`, async () => {
    const th = await WORLDS.find((w) => w.id === world)!.load!();
    setTheme(th);
    mkdirSync(dirname(OUT), { recursive: true }); writeFileSync(OUT, '');
    const t0 = performance.now(), tot: Record<string, number> = {}; let done = 0;
    for (let t = Math.floor(START / PER); done < N; t++) {
      const tp = townParams(world, t);
      let g = grids.get(tp.gridSeed); if (!g) { g = buildGrid({ radius: GRID_RADIUS, seed: tp.gridSeed, edge: LATTICE_EDGE, relaxIterations: RELAX_ITERATIONS }); grids.clear(); grids.set(tp.gridSeed, g); }
      const w = createWorld(new Scene(), tp.gridSeed, 10, g, undefined, false);
      fillTown(w.grid, w.occ, vertexNeighbors(w.grid), tp);
      w.town.rebuildAll();
      const rng = mulberry(strHash(`${world}:win:${t}`)), centres = pickCentres(w, rng, PER);
      for (let k = 0; k < centres.length && done < N; k++, done++) {
        const c = centres[k]!, quads = windowOf(w, c), P = w.grid.positions, Q = [0, 1, 2, 3].map((j) => w.grid.quads[c * 4 + j]!);
        const px = Q.map((v) => P[v * 2]!), pz = Q.map((v) => -P[v * 2 + 1]!);
        const inner = (x: number, z: number) => { // inside the centre quad (grown by 3 mm), by the two triangles
          const tri = (a: number, b: number, d: number) => { const s = (i: number, j: number) => (x - px[i]!) * (pz[j]! - pz[i]!) - (z - pz[i]!) * (px[j]! - px[i]!); const e = 0.0005; return [s(a, b), s(b, d), s(d, a)].every((v) => v >= -e) || [s(a, b), s(b, d), s(d, a)].every((v) => v <= e); };
          return tri(0, 1, 2) || tri(0, 2, 3);
        };
        for (const tier of TIERS) {
          const ts = performance.now(), soup = buildSoup(w, quads, tier), tb = performance.now();
          const ck = new Checker(soup, w, inner, { world, town: t, win: c, tier });
          const out = ck.all(), te = performance.now();
          for (const [k2, v] of Object.entries(ck.totals)) tot[`t${tier}:${k2}`] = (tot[`t${tier}:${k2}`] ?? 0) + v;
          for (const [k3, v3] of Object.entries(ck.ms)) tot[`ms:${k3}`] = (tot[`ms:${k3}`] ?? 0) + v3;
          tot[`tris${tier}`] = (tot[`tris${tier}`] ?? 0) + soup.n; tot[`build${tier}`] = (tot[`build${tier}`] ?? 0) + (tb - ts); tot[`check${tier}`] = (tot[`check${tier}`] ?? 0) + (te - tb);
          if (out.length) appendFileSync(OUT, out.map((f: Finding) => JSON.stringify({ ...f, params: tp })).join('\n') + '\n');
        }
        if (done % 20 === 19) say(`${world} ${done + 1}/${N} ${((done + 1) / ((performance.now() - t0) / 1000)).toFixed(2)} win/s`);
      }
      w.dispose();
    }
    const sec = (performance.now() - t0) / 1000;
    appendFileSync(OUT, JSON.stringify({ meta: true, world, windows: done, seconds: +sec.toFixed(1), perSec: +(done / sec).toFixed(3), tiers: TIERS, totals: tot }) + '\n');
    say(`${world} done ${done} windows in ${sec.toFixed(0)} s (${(done / sec).toFixed(2)}/s)`);
  });
});
