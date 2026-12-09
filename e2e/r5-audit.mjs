// R5 #64 visual quality audit harness. Renders a matrix of scenes x subjects x zooms x hours to docs/qa/r5-audit/<tag>/ plus manifest.json.
// Run: node e2e/r5-audit.mjs [tag=baseline] [--dry]   (software GL: about 3 s per shot, ~300 shots = 15 to 20 minutes; --dry renders 10 shots)
// Scenes: islands from generate(seed) after resetMap(1) (seeds 3, 11, 12, 27, as in the R4 QA scripts), the dense town fixture, an empty fresh island.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, denseTown } from './fixtures.mjs';

const tag = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'baseline';
const dry = process.argv.includes('--dry');
// Optional filters: --port=N --scenes=empty,s27 --only=coast/near,island/overview (subject/zoom) --hours=12,22
const opt = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3).split(',');
const onlyScenes = opt('scenes'), onlyShots = opt('only'), onlyHours = opt('hours')?.map(Number), port = Number(opt('port')?.[0] ?? 5301);
const dir = `docs/qa/r5-audit/${tag}`;
mkdirSync(dir, { recursive: true });

const f = await launch({ port, dsf: 1, frozen: true });
const { page, wait, at } = f;
// Clean frames: hide the HTML UI (toolbar, buttons, clock), keep the canvas.
await page.addStyleTag({ content: 'body > *:not(canvas){display:none !important}' });
await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; });
// Freeze animation time: the render loop gets one fixed timestamp (dt 0 after the first frame), so water, sway, clouds, figures, cars and wildlife do not depend on wall-clock time or frame rate. Same patch in both trees.
await page.evaluate(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => cb(50000)); });

const ZOOMS = { street: { d: 3, h: 1.3, t: 0.9 }, near: { d: 5, h: 3.5, t: 0.8 }, mid: { d: 11, h: 7, t: 0.3 }, far: { d: 26, h: 16, t: 0 } };
const manifest = [];
let count = 0;

/** Find the subjects of the current scene. Each: { kind, x, z, y, dx, dz } (dx,dz: unit direction from the subject towards the camera side). */
const findSubjects = () => page.evaluate(() => {
  const { grid, occ } = window.porchlight, P = grid.positions, N = grid.vertexCount;
  const X = (v) => P[v * 2], Z = (v) => -P[v * 2 + 1];
  const adj = Array.from({ length: N }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; adj[a].add(b); adj[b].add(a); }
  const unit = (x, z) => { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; };
  const subj = (kind, v, dir, extra = {}) => { const [dx, dz] = dir; return { kind, v, x: X(v), z: Z(v), y: occ.groundY(v), dx, dz, ...extra }; };
  const out = {};
  const add = (k, s) => { (out[k] ??= []).push(s); };
  const houses = [], roads = [], rivers = [];
  for (let v = 0; v < N; v++) { if (grid.boundary[v]) continue; if (occ.floors(v) > 0) houses.push(v); if (occ.hasRoad(v)) roads.push(v); if (occ.hasRiver(v)) rivers.push(v); }
  const R = (() => { let r = 0; for (let v = 0; v < N; v++) if (grid.terrain[v] === 0) r = Math.max(r, Math.hypot(X(v), Z(v))); return r; })();
  // town centre: centroid of the houses, nearest road vertex (camera along the road), else nearest house, else the origin
  let cx = 0, cz = 0; for (const v of houses) { cx += X(v); cz += Z(v); } if (houses.length) { cx /= houses.length; cz /= houses.length; }
  const nearest = (set, x, z) => { let b = -1, d = 1e9; for (const v of set) { const e = Math.hypot(X(v) - x, Z(v) - z); if (e < d) { d = e; b = v; } } return b; };
  const landRoads = roads.filter((v) => !occ.hasRiver(v) && grid.terrain[v] === 0);
  const cv = landRoads.length ? nearest(landRoads, cx, cz) : houses.length ? nearest(houses, cx, cz) : nearest(Array.from({ length: N }, (_, i) => i).filter((v) => !grid.boundary[v] && grid.terrain[v] === 0), 0, 0);
  const alongRoad = (v) => { const rn = [...adj[v]].filter((n) => occ.hasRoad(n)); return rn.length ? unit(X(rn[0]) - X(v), Z(rn[0]) - Z(v)) : [0.6, 0.8]; };
  add('centre', subj('centre', cv, alongRoad(cv)));
  // crossroads: land road vertex with >= 3 road neighbours, nearest the centre
  const xr = landRoads.filter((v) => [...adj[v]].filter((n) => occ.hasRoad(n)).length >= 3);
  if (xr.length) { const v = nearest(xr, cx, cz); add('crossroads', subj('crossroads', v, alongRoad(v))); }
  // town edge: the house far from the centre (80th percentile of distance)
  if (houses.length > 10) { const s = [...houses].sort((a, b) => Math.hypot(X(a) - cx, Z(a) - cz) - Math.hypot(X(b) - cx, Z(b) - cz)); const v = s[Math.floor(s.length * 0.85)]; add('townedge', subj('townedge', v, unit(X(v) - cx, Z(v) - cz))); }
  // rivers: bends (angle between two river neighbours well under 180), junctions (3+), falls (level step along a river edge), bridges, mouth
  const rn = (v) => [...adj[v]].filter((n) => occ.hasRiver(n));
  const bends = [], seen = [];
  for (const v of rivers) {
    const n = rn(v);
    if (n.length === 2 && !occ.isBridge(v)) { const a = unit(X(n[0]) - X(v), Z(n[0]) - Z(v)), b = unit(X(n[1]) - X(v), Z(n[1]) - Z(v)), c = a[0] * b[0] + a[1] * b[1]; if (c > -0.3) bends.push({ v, c, d: unit(-(a[0] + b[0]), -(a[1] + b[1])) }); }
    if (n.length >= 3) add('junction', subj('junction', v, unit(-(X(n[0]) - X(v)) , -(Z(n[0]) - Z(v)))));
  }
  bends.sort((a, b) => b.c - a.c);
  for (const b of bends) { if (seen.every((s) => Math.hypot(X(s) - X(b.v), Z(s) - Z(b.v)) > 10)) { seen.push(b.v); add('riverbend', subj('riverbend', b.v, b.d)); if (seen.length >= 2) break; } }
  let falls = 0;
  for (const v of rivers) for (const w of rn(v)) if (occ.level(w) < occ.level(v) && falls < 2 && (out.fall ?? []).every((s) => Math.hypot(s.x - X(v), s.z - Z(v)) > 8)) { falls++; const mx = (X(v) + X(w)) / 2, mz = (Z(v) + Z(w)) / 2; add('fall', { kind: 'fall', v, x: mx, z: mz, y: (occ.groundY(v) + occ.groundY(w)) / 2, dx: unit(X(w) - X(v), Z(w) - Z(v))[0], dz: unit(X(w) - X(v), Z(w) - Z(v))[1] }); }
  const bridges = rivers.filter((v) => occ.isBridge(v));
  if (bridges.length) { const v = bridges[Math.floor(bridges.length / 2)], n = rn(v), a = n.length ? unit(X(n[0]) - X(v), Z(n[0]) - Z(v)) : [1, 0]; add('bridge', subj('bridge', v, [-a[1], a[0]])); }
  for (let v = 0; v < N; v++) if (occ.hasRiver(v) && occ.mouthSea(v) >= 0) { const w = occ.mouthSea(v); add('mouth', subj('mouth', v, unit(X(w) - X(v), Z(w) - Z(v)))); break; }
  // coast: unbuilt land vertices within 4 edges of the waterline (a wet vertex); subject = midpoint towards it, camera on the sea side; two on opposite sides of the island
  const coastal = [];
  for (let v = 0; v < N; v++) {
    if (!occ.buildable(v) || occ.floors(v) || occ.hasRoad(v) || occ.hasRiver(v)) continue;
    let ring = [v], wv = -1; const seenV = new Set([v]);
    for (let step = 0; step < 4 && wv < 0; step++) { const nx = []; for (const u of ring) for (const n of adj[u]) if (!seenV.has(n)) { seenV.add(n); nx.push(n); if (wv < 0 && occ.wet(n)) wv = n; } ring = nx; }
    if (wv >= 0 && [...seenV].every((u) => !occ.hasRiver(u) && !occ.hasRoad(u))) coastal.push({ v, wv, a: Math.atan2(Z(v), X(v)) });
  }
  if (coastal.length) {
    const first = coastal[Math.floor(coastal.length / 3)];
    const second = coastal.reduce((b, c) => { const da = Math.abs(((c.a - first.a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); return da > b.da ? { c, da } : b; }, { c: first, da: -1 }).c;
    for (const c of second === first ? [first] : [first, second]) { const d = unit(X(c.wv) - X(c.v), Z(c.wv) - Z(c.v)); add('coast', { kind: 'coast', v: c.v, x: (X(c.v) + X(c.wv)) / 2, z: (Z(c.v) + Z(c.wv)) / 2, y: 0, dx: d[0], dz: d[1] }); }
  }
  // piers and stilt houses: over the water, camera radially outward
  const wetBuilt = [];
  for (let v = 0; v < N; v++) if (grid.terrain[v] !== 0 && !grid.boundary[v] && (occ.hasPier(v) || occ.floors(v) > 0)) wetBuilt.push(v);
  if (wetBuilt.length) { const v = wetBuilt[Math.floor(wetBuilt.length / 2)]; add('pier', subj('pier', v, unit(X(v), Z(v)))); const st = wetBuilt.find((u) => occ.floors(u) > 0); if (st !== undefined && st !== v) add('pier', subj('stilt', st, unit(X(st), Z(st)))); }
  // hillside: houses on the steepest ground (neighbour level drop), camera on the downhill side; the first is also the plinth subject
  const hill = [];
  for (const v of houses) { const ns = [...adj[v]].filter((n) => !grid.boundary[n]); const lo = ns.reduce((b, n) => (occ.level(n) < occ.level(b) ? n : b), v); const drop = occ.level(v) - occ.level(lo); if (drop >= 1) hill.push({ v, lo, score: drop * 10 + occ.level(v) - Math.hypot(X(v) - cx, Z(v) - cz) * 0.05 }); }
  hill.sort((a, b) => b.score - a.score);
  const hs = [];
  for (const h of hill) { if (hs.every((s) => Math.hypot(X(s.v) - X(h.v), Z(s.v) - Z(h.v)) > 8)) { hs.push(h); add('hillside', subj('hillside', h.v, unit(X(h.lo) - X(h.v), Z(h.lo) - Z(h.v)))); if (hs.length >= 2) break; } }
  const pl = hs[0] ? hs[0] : houses.length ? { v: nearest(houses, cx, cz), lo: -1 } : null;
  if (pl) add('plinth', subj('plinth', pl.v, pl.lo >= 0 ? unit(X(pl.lo) - X(pl.v), Z(pl.lo) - Z(pl.v)) : [0.5, 0.87]));
  return { subjects: out, R, counts: { houses: houses.length, roads: roads.length, rivers: rivers.length } };
});

/** Place the camera and screenshot. */
async function shot(ctx, name, cam, meta) {
  await page.evaluate(({ pos, tgt }) => { const { view } = window.porchlight; view.setHover(-1, 0); view.controls.minDistance = 0.3; view.camera.position.set(...pos); view.controls.target.set(...tgt); view.controls.update(); for (let i = 0; i < 400; i++) view.followCamera(); view.controls.update(); }, cam); // converge the surface-follow ease now (it is per frame, so frame-rate dependent otherwise)
  await wait(1500);
  await page.evaluate(() => window.porchlight.town.flush()); // build every distance tier now (the idle budget is per frame, so frame-rate dependent otherwise)
  await wait(700);
  const actual = await page.evaluate(() => { const { view, canvasCss } = window.porchlight; const c = view.renderer.domElement; return { pos: view.camera.position.toArray().map((n) => +n.toFixed(3)), tgt: view.controls.target.toArray().map((n) => +n.toFixed(3)), canvas: [c.width, c.height], fov: view.camera.fov, aspect: +view.camera.aspect.toFixed(4) }; });
  const tiers = await page.evaluate(() => { const { shown, want } = window.porchlight.town.tiers; const n = [0, 0, 0], m = [0, 0, 0]; let h = 0; for (let i = 0; i < shown.length; i++) { n[shown[i]]++; m[want[i]]++; h = (Math.imul(h, 31) + shown[i] * 3 + want[i] + 1) | 0; } return { shown: n, want: m, hash: h }; }); // distance tier of every quad column (shown, wanted)
  const file = `${name}.png`;
  await page.screenshot({ path: `${dir}/${file}` });
  manifest.push({ file, seed: ctx.seed, scene: ctx.scene, ...meta, hour: ctx.hour, camera: { pos: cam.pos.map((n) => +n.toFixed(2)), target: cam.tgt.map((n) => +n.toFixed(2)) }, actual, tiers });
  count++;
  if (count % 10 === 0) console.log(`${count} shots, ${((Date.now() - t0) / 60000).toFixed(1)} min`);
}
const t0 = Date.now();
const r2 = (n) => +n.toFixed(2);
const camFor = (s, zoom) => { const z = ZOOMS[zoom]; return { pos: [s.x + s.dx * z.d, s.y + z.h, s.z + s.dz * z.d], tgt: [s.x, s.y + z.t, s.z] }; };
const camPlan = (s, H) => ({ pos: [s.x + 0.05, s.y + H, s.z + 0.05], tgt: [s.x, s.y, s.z] });
const camRoofs = (s) => ({ pos: [s.x + s.dx * 5, s.y + 7.5, s.z + s.dz * 5], tgt: [s.x, s.y + 1.5, s.z] });
const camPlinth = (s) => ({ pos: [s.x + s.dx * 2.0, s.y + 0.5, s.z + s.dz * 2.0], tgt: [s.x, s.y + 0.3, s.z] });
const camOverview = (R) => ({ pos: [R * 0.65, R * 0.74, R * 1.12], tgt: [0, 0, 0] });

/** The shot list of one scene at noon: [subject-name, kind-of-shot, camera]. */
function plan(info, scene) {
  const { subjects: S, R } = info, list = [];
  const sub = (kind, i = 0) => S[kind]?.[i];
  const run = (kind, zooms, i = 0, label = kind + (i ? i + 1 : '')) => { const s = sub(kind, i); if (s) for (const z of zooms) list.push({ subject: label, zoom: z, cam: camFor(s, z), s }); };
  list.push({ subject: 'island', zoom: 'overview', cam: camOverview(R), s: null });
  list.push({ subject: 'island', zoom: 'plan', cam: { pos: [0.05, R * 2.2, 0.05], tgt: [0, 0, 0] }, s: null });
  run('centre', ['street', 'near', 'mid', 'far']);
  if (sub('centre')) { list.push({ subject: 'centre', zoom: 'roofs', cam: camRoofs(sub('centre')), s: sub('centre') }); list.push({ subject: 'centre', zoom: 'plan', cam: camPlan(sub('centre'), 14), s: sub('centre') }); }
  run('crossroads', ['street', 'near', 'mid']);
  run('townedge', ['street', 'near', 'mid']);
  run('riverbend', ['street', 'near', 'mid'], 0); run('riverbend', ['near', 'mid'], 1);
  if (sub('riverbend')) list.push({ subject: 'riverbend', zoom: 'plan', cam: camPlan(sub('riverbend'), 12), s: sub('riverbend') });
  run('junction', ['near', 'mid']);
  run('fall', ['street', 'near', 'mid'], 0); run('fall', ['near'], 1);
  run('mouth', ['street', 'near', 'mid']);
  run('coast', ['street', 'near', 'mid', 'far'], 0); run('coast', ['street', 'near', 'mid', 'far'], 1);
  run('pier', ['street', 'near', 'mid'], 0); run('pier', ['near'], 1, 'stilt');
  run('hillside', ['street', 'near', 'mid', 'far'], 0); run('hillside', ['near', 'mid'], 1);
  if (sub('hillside')) list.push({ subject: 'hillside', zoom: 'plan', cam: camPlan(sub('hillside'), 12), s: sub('hillside') });
  run('bridge', ['street', 'near', 'mid']);
  if (sub('plinth')) list.push({ subject: 'plinth', zoom: 'closeup', cam: camPlinth(sub('plinth')), s: sub('plinth') });
  return list;
}
// The subset also shot at dusk and night.
const HOURS_SUBSET = new Set(['island/overview', 'centre/street', 'centre/mid', 'centre/roofs', 'crossroads/near', 'riverbend/near', 'mouth/near', 'coast/near', 'coast/far', 'hillside/mid', 'pier/near', 'bridge/near']);

async function runScene(scene, seed, noonOnly = false) {
  if (onlyScenes && !onlyScenes.includes(scene)) return;
  const info = await findSubjects();
  console.log(scene, JSON.stringify({ counts: info.counts, found: Object.fromEntries(Object.entries(info.subjects).map(([k, v]) => [k, v.length])) }));
  let list = plan(info, scene);
  if (onlyShots) list = list.filter((p) => onlyShots.includes(`${p.subject}/${p.zoom}`));
  if (noonOnly && !onlyShots) list = list.filter((p) => ['island', 'coast', 'centre'].includes(p.subject));
  if (dry) list = list.filter((_, i) => i % Math.max(1, Math.floor(list.length / 10)) === 0).slice(0, 10);
  for (const hour of onlyHours ?? [12, 18.5, 22]) {
    await at(hour); await wait(600);
    for (const p of list) {
      if (hour !== 12 && !onlyShots && !HOURS_SUBSET.has(`${p.subject}/${p.zoom}`)) continue;
      const name = `${scene}_${p.subject}_${p.zoom}_h${String(hour).replace('.', 'p')}`;
      await shot({ seed, scene, hour }, name, p.cam, { subject: p.subject, zoom: p.zoom, vertex: p.s?.v ?? null });
    }
    if (dry) break;
  }
}

try {
  // empty fresh island
  await page.evaluate(() => window.porchlight.resetMap(1)); await wait(1500);
  await runScene('empty', null, true);
  // dense town (street grid, houses and shops)
  await page.evaluate(() => window.porchlight.resetMap(1)); await wait(1500);
  await denseTown(page); await wait(2500);
  await runScene('dense', null);
  for (const seed of dry ? [11] : [3, 11, 12, 27]) {
    await page.evaluate(() => window.porchlight.resetMap(1)); await wait(1500);
    await page.evaluate((s) => window.porchlight.generate(s), seed); await wait(2500);
    await runScene(`s${seed}`, seed);
  }
} finally {
  writeFileSync(`${dir}/manifest.json`, JSON.stringify(manifest, null, 1));
  console.log(JSON.stringify({ shots: count, minutes: +((Date.now() - t0) / 60000).toFixed(1), errors: f.errors.slice(0, 5) }));
  await f.close();
}
