// R14 animal behaviour audit (#200): runs the Wildwood simulation by hand (no rendering) for game days and reports, per species: teleport steps, standing still while walking, jumps in height,
// height above the ground at the nearest vertex, walking through tree trunks, walking in water (non-swimmers), steps over mounds. Run: CHROME_PATH=... PORT=5184 node e2e/r14-animals.mjs  (DAYS=1 SEED=7)
import { launch } from './fixtures.mjs';
const f = await launch({ port: +(process.env.PORT ?? 5184), dsf: 1, frozen: true, query: '?world=wildwood&worlds=all' });
const { page, wait } = f;
await page.evaluate((sd) => { window.porchlight.generate(sd); }, +(process.env.SEED ?? 7));
await wait(2500);
const r = await page.evaluate(async (days) => {
  const pl = window.porchlight, { peds, traffic, grid, occ, clock, props } = pl, { LAND } = await import('/src/grid/grid.ts');
  const NAMES = ['fox', 'rabbit', 'badger', 'hedgehog', 'squirrel', 'beaver', 'deer', 'otter', 'owl', 'mole', 'boar', 'bear'];
  clock.speed = 0; peds.reset(5); clock.hour = 5;
  const trees = props.items.trees, P = grid.positions, V = grid.vertexCount;
  // spatial hash for trees and vertices
  const cell = 2, key = (x, y) => Math.floor(x / cell) + ',' + Math.floor(y / cell), th = new Map(), vh = new Map();
  for (const t of trees) { const k = key(t.x, t.y); (th.get(k) ?? th.set(k, []).get(k)).push(t); }
  for (let v = 0; v < V; v++) { const k = key(P[v * 2], P[v * 2 + 1]); (vh.get(k) ?? vh.set(k, []).get(k)).push(v); }
  const near = (h, x, y, fn) => { const cx = Math.floor(x / cell), cy = Math.floor(y / cell); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const e of h.get((cx + i) + ',' + (cy + j)) ?? []) fn(e); };
  const S = {}, last = new Map();
  const st = (name) => S[name] ?? (S[name] = { n: 0, tele: 0, still: 0, jumpZ: 0, floatMax: -9, sinkMax: 9, tree: 0, water: 0, maxStep: 0, ids: new Set(), stuck: 0, samples: [] });
  const DT = 0.5, steps = Math.round(days * 86400 / DT);
  const ents = () => { const out = []; for (const w of peds.walkers.values()) out.push(['w' + w.key, w.look[1], w]); for (const o of peds.outdoors.outings) out.push(['o' + (o.id ?? o.home), o.look[1], o]); for (const c of traffic.cars.values()) out.push(['c' + c.id, 'c' + c.kind, c]); return out; };
  const hrs = []; 
  for (let s = 0; s < steps; s++) {
    clock.hour = (5 + s * DT / 3600) % 24;
    peds.update(clock.hour, DT); traffic.update(DT);
    for (const [id, sp, e] of ents()) {
      if (e.sc !== undefined && e.sc < 0.9) { last.delete(id); continue; }
      if (e.state !== undefined && e.state !== 'walk' && e.state !== 'drive' && !e.kind) { last.delete(id); continue; }
      const name = typeof sp === 'number' ? NAMES[sp] : sp, q = st(name), p = last.get(id);
      q.n++; q.ids.add(id);
      if (p) {
        const d = Math.hypot(e.x - p.x, e.y - p.y), dz = Math.abs(e.z - p.z);
        q.maxStep = Math.max(q.maxStep, d / DT);
        if (d / DT > 4) { q.tele++; (q.ev ??= []).push(`${id} ${e.state} h${clock.hour.toFixed(2)} d${d.toFixed(1)} ${p.x.toFixed(1)},${p.y.toFixed(1)}->${e.x.toFixed(1)},${e.y.toFixed(1)}`); }
        if (d < 0.0005 && id[0] === 'w' && e.state === 'walk') { p.still += DT; if (p.still === 30) q.stuck++; } else if (d >= 0.0005) p.still = 0;
        if (dz > 0.2) q.jumpZ++;
      }
      // height above the nearest vertex's ground
      let bv = -1, bd = 1e9; near(vh, e.x, e.y, (v) => { const d = Math.hypot(P[v * 2] - e.x, P[v * 2 + 1] - e.y); if (d < bd) { bd = d; bv = v; } });
      if (bv >= 0 && occ.groundY) { const g = occ.groundY(bv), hh = e.z - g; if (bd < 0.8) { q.floatMax = Math.max(q.floatMax, hh); q.sinkMax = Math.min(q.sinkMax, hh); } if (grid.terrain[bv] !== LAND && bd < 0.5 && !occ.hasRiver(bv)) q.water++; else if (occ.hasRiver(bv) && bd < 0.45 && !occ.isBridge(bv)) q.water++; }
      near(th, e.x, e.y, (t) => { if (Math.hypot(t.x - e.x, t.y - e.y) < 0.1) q.tree++; });
      last.set(id, { x: e.x, y: e.y, z: e.z, still: p ? p.still : 0 });
    }
    if (s % 6000 === 0) hrs.push(clock.hour.toFixed(1));
  }
  return Object.fromEntries(Object.entries(S).map(([k, q]) => [k, { n: q.n, ids: q.ids.size, tele: q.tele, stuck30s: q.stuck, jumpZ: q.jumpZ, maxSpeed: +q.maxStep.toFixed(2), floatMax: +q.floatMax.toFixed(2), sinkMax: +q.sinkMax.toFixed(2), treeHits: q.tree, waterSteps: q.water, ev: (q.ev ?? []).slice(0, 3) }]));
}, +(process.env.DAYS ?? 1));
for (const [k, v] of Object.entries(r)) console.log(k.padEnd(9), JSON.stringify(v));
await f.close(); process.exit(0);
