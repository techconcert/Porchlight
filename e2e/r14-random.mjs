// Random towns built with the player's tools (pointer events on the canvas, keys for the tools): about 40 actions each, clustered round a spot with a level step and water, so junctions, steps and shores all occur.
// Every town is checked: no console errors, no NaN in any geometry, open roof borders and floating parts (src/qa/meshcheck.ts on windows of the cluster, near tier), walkers and cars on legal ground after a minute of life.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r14-random.mjs [world...]
//   PORT=5183 OUT=/tmp/qa/random/  SHEET=12 towns per world pictured at play (34) and street (12) distance, one contact sheet each  MINUTES=0 of further checked seeds per world  SEED=1 first seed
// Looked at on 2026-12-23: "roofOpen" spots of size 0.06 in Frostfjord are the turf's hanging grass blades, and of 0.15 in Lantern flat tile ends; neither is a hole. Look at the close views before believing a spot.
// Result: <OUT><world>.json (one record per seed), <OUT><world>-play.jpg and -street.jpg.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';

const ALL = ['bay', 'hearthmoor', 'frostfjord', 'lantern', 'oasis', 'cloudrest', 'reddust', 'kelp', 'wildwood'];
const PORT = +(process.env.PORT ?? 5183), OUT = (process.env.OUT ?? '/tmp/qa/random/').replace(/\/?$/, '/');
const SHEET = +(process.env.SHEET ?? 12), MINUTES = +(process.env.MINUTES ?? 0), SEED0 = +(process.env.SEED ?? 1);
const worlds = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
mkdirSync(OUT, { recursive: true });

const server = await createServer({ server: { port: PORT, strictPort: true, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

/** In the page: a fresh map and about `actions` random tool uses round one spot. Returns the spot and what was done. */
const BUILD = async ([seed, actions]) => {
  const P = window.porchlight;
  let a = seed * 2654435761 >>> 0;
  const rng = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pickOf = (l) => l[Math.floor(rng() * l.length)];
  P.follow.stop(); P.clock.speed = 0; P.resetMap(seed);
  const { grid, occ, view } = P, N = grid.vertexCount, pos = grid.positions, cam = view.camera, dom = view.renderer.domElement;
  const adj = Array.from({ length: N }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const x = grid.quads[q * 4 + k], y = grid.quads[q * 4 + (k + 1) % 4]; adj[x].add(y); adj[y].add(x); }
  const open = (v) => !grid.boundary[v] && (occ.buildable(v) || occ.shallow(v));
  const land = []; for (let v = 0; v < N; v++) if (!grid.boundary[v] && occ.buildable(v)) land.push(v);
  // The spot: beside a level step and near the water where the map has both.
  const dist = (u, v) => Math.hypot(pos[u * 2] - pos[v * 2], pos[u * 2 + 1] - pos[v * 2 + 1]);
  const wet = []; for (let v = 0; v < N; v++) if (grid.terrain[v] !== 0 && !grid.boundary[v]) wet.push(v);
  const steps = land.filter((v) => [...adj[v]].some((n) => grid.terrain[n] === 0 && occ.level(n) !== occ.level(v)));
  const near = (list) => list.filter((v) => wet.some((w) => dist(v, w) < 9));
  const pool = near(steps).length ? near(steps) : steps.length ? steps : near(land).length ? near(land) : land;
  const centre = pickOf(pool);
  const local = []; for (let v = 0; v < N; v++) if (open(v) && dist(v, centre) < 8) local.push(v);
  view.controls.minDistance = 0.3; view.controls.maxDistance = 1000; view.follow.on = false;
  const cx = pos[centre * 2], cz = -pos[centre * 2 + 1], cy = occ.groundY(centre);
  cam.position.set(cx, cy + 30, cz + 9); view.controls.target.set(cx, cy, cz); view.controls.update(); cam.updateMatrixWorld();
  const KEYS = { house: '1', shop: '2', road: '3', pier: '4', river: '5', tree: '6', field: '0', raise: '7', lower: '8', paint: '9', demolish: 'x' };
  const avail = new Set([...document.querySelectorAll('#tools [data-tool]')].map((b) => b.dataset.tool));
  const key = (k) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  const used = {};
  const click = (v, tool) => {
    if (!avail.has(tool)) return false;
    key(KEYS[tool]);
    const e = new P.V3(pos[v * 2], occ.groundY(v) + 0.05 + (tool === 'house' || tool === 'shop' || tool === 'paint' || tool === 'demolish' ? occ.floors(v) * P.config.FLOOR_HEIGHT : 0), -pos[v * 2 + 1]).project(cam);
    if (!(e.z < 1) || Math.abs(e.x) > 0.98 || Math.abs(e.y) > 0.98) return false;
    const r = dom.getBoundingClientRect(), o = { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: (e.x + 1) / 2 * r.width + r.left, clientY: (1 - e.y) / 2 * r.height + r.top };
    dom.dispatchEvent(new PointerEvent('pointerdown', o)); dom.dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0 }));
    used[tool] = (used[tool] ?? 0) + 1;
    return true;
  };
  const walk = (v0, len) => { const out = [v0]; let prev = -1, v = v0; for (let k = 0; k < len; k++) { const c = [...adj[v]].filter((n) => n !== prev && open(n) && dist(n, centre) < 10); if (!c.length) break; prev = v; v = pickOf(c); out.push(v); } return out; };
  const where = (f) => local.filter(f);
  // Streets first (two or three crossing walks make every junction kind), then everything else in random order.
  let done = 0;
  for (let i = 0; i < 3; i++) { for (const v of walk(i ? pickOf(where((u) => occ.hasRoad(u)).concat(centre)) : centre, 5 + Math.floor(rng() * 5))) click(v, 'road'); done++; }
  while (done++ < actions) {
    const k = rng();
    if (k < 0.45) { const by = where((v) => !occ.hasRoad(v) && [...adj[v]].some((n) => occ.hasRoad(n))), v = by.length && rng() < 0.85 ? pickOf(by) : pickOf(local); const tool = rng() < 0.2 ? 'shop' : 'house'; for (let f = 0; f < 1 + Math.floor(rng() * 3); f++) click(v, tool); }
    else if (k < 0.55) for (const v of walk(pickOf(local), 2 + Math.floor(rng() * 5))) click(v, 'road');
    else if (k < 0.65) for (const v of walk(pickOf(local), 3 + Math.floor(rng() * 8))) click(v, 'river');
    else if (k < 0.72) { const s = where((v) => occ.shallow(v)); if (s.length) for (const v of walk(pickOf(s), 1 + Math.floor(rng() * 4))) click(v, 'pier'); }
    else if (k < 0.78) { const t = rng() < 0.7 ? 'tree' : 'field', v = pickOf(local); for (const u of [v, ...[...adj[v]].slice(0, 2)]) click(u, t); }
    else if (k < 0.86) { const t = pickOf(['raise', 'lower']), v = pickOf(local); for (let n = 0; n < 1 + Math.floor(rng() * 2); n++) click(v, t); }
    else if (k < 0.9) { const b = where((v) => occ.floors(v) > 0); if (b.length) click(pickOf(b), 'paint'); }
    else { const b = where((v) => occ.floors(v) > 0 || occ.hasRoad(v) || occ.hasRiver(v)); if (b.length) click(pickOf(b), 'demolish'); }
  }
  key('1'); view.setHover(-1, 0); P.follow.stop();
  let houses = 0, roads = 0, rivers = 0, piers = 0, levels = new Set();
  for (const v of local) { if (occ.floors(v)) { houses++; levels.add(occ.level(v)); } if (occ.hasRoad(v)) roads++; if (occ.hasRiver(v)) rivers++; if (occ.hasPier(v)) piers++; }
  return { centre, actions, used, houses, roads, rivers, piers, levels: levels.size };
};

/** In the page: what is wrong with the town that stands. */
const CHECK = async (centre) => {
  const P = window.porchlight, { grid, occ, town, view } = P, pos = grid.positions, N = grid.vertexCount, out = {};
  town.flush();
  // NaN or infinity anywhere in what is drawn
  let nan = 0;
  view.scene.traverse((o) => {
    const g = o.geometry, a = g?.attributes?.position; if (!a) return;
    const n = Math.min(a.count, (g.drawRange.start + g.drawRange.count) || a.count);
    for (const name of ['position', 'normal']) { const at = g.attributes[name]; if (!at?.array) continue; for (let i = 0; i < n * at.itemSize; i++) if (!Number.isFinite(at.array[i])) { nan++; break; } }
  });
  if (nan) out.nan = nan;
  // open roof borders and floating parts in windows over the cluster
  const M = await import('/src/qa/meshcheck.ts');
  const w = { grid, occ, town, groundAt: (await import('/src/grid/terrain.ts')).makeGroundAt(grid, occ) };
  const dist = (q) => Math.hypot(...[0, 1].map((c) => [0, 1, 2, 3].reduce((s, k) => s + pos[grid.quads[q * 4 + k] * 2 + c] / 4, 0) - pos[centre * 2 + c]));
  const built = []; for (let q = 0; q < grid.quadCount; q++) if ([0, 1, 2, 3].some((k) => occ.floors(grid.quads[q * 4 + k]) > 0) && dist(q) < 9) built.push(q);
  built.sort((x, y) => dist(x) - dist(y));
  const inQuad = (q, x, y) => [0, 1, 2, 3].every((k) => { const u = grid.quads[q * 4 + k], v = grid.quads[q * 4 + (k + 1) % 4]; return (pos[v * 2] - pos[u * 2]) * (y - pos[u * 2 + 1]) - (pos[v * 2 + 1] - pos[u * 2 + 1]) * (x - pos[u * 2]) >= -1e-9; });
  let roof = 0, floating = 0, windows = 0; const spots = [];
  for (const q of built.filter((_, i) => i % 3 === 0).slice(0, 4)) {
    const c = new M.Checker(M.buildSoup(w, M.windowOf(w, q), 0), w, (x, z) => inQuad(q, x, -z), { world: '', town: 0, win: q, tier: 0 }, 200);
    c.edges(); c.floating(); windows++;
    for (const f of c.out) {
      if (f.check === 'floating' && f.size > 0.05) { floating++; spots.push({ check: 'floating', part: f.part, x: f.x, y: f.y, z: f.z, note: f.note }); }
      if ((f.check === 'hole' || f.check === 'crack') && f.cls.endsWith('seethrough') && /^roof2:ROOF/.test(f.part) && f.size > 0.05) { roof++; spots.push({ check: 'roof-open', part: f.part, x: f.x, y: f.y, z: f.z, size: f.size }); }
    }
  }
  out.windows = windows; if (roof) out.roofOpen = roof; if (floating) out.floating = floating; if (spots.length) out.spots = spots.slice(0, 6);
  // a minute of the morning, when people set out: who is where
  P.data.update(); P.clock.hour = 7.2; P.peds.reset(7.2);
  const nearest = (x, y) => { let best = -1, d = Infinity; for (let v = 0; v < N; v++) { const e = (pos[v * 2] - x) ** 2 + (pos[v * 2 + 1] - y) ** 2; if (e < d) { d = e; best = v; } } return best; };
  const nbrs = Array.from({ length: N }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const x = grid.quads[q * 4 + k], y = grid.quads[q * 4 + (k + 1) % 4]; nbrs[x].add(y); nbrs[y].add(x); }
  const way = (v) => occ.hasRoad(v) || occ.hasPier(v) || (occ.tubeMask?.(v) ?? 0) > 0;
  const bad = { walker: [], car: [] }; let walkers = 0, cars = 0;
  // The trodden paths from the sidewalk out to the work sites (town/sites.ts attachSites): a resident may walk these over open land, never over water, a river or a building.
  const trodden = (p) => { const w = P.data.walks; return (P.data.sites ?? []).some((st) => (st.nodes ?? []).some((n) => { const ax = w.x[st.approach], ay = w.y[st.approach], dx = w.x[n] - ax, dy = w.y[n] - ay, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - ax - dx * t, p.y - ay - dy * t) < 0.5; })); };
  for (let s = 1; s <= 240; s++) {
    const hour = 7.2 + s * 0.006;
    P.data.update(); P.peds.update(hour, 0.25); P.traffic.update(0.25);
    if (s % 40) continue;
    for (const p of P.peds.walkers.values()) { if (p.state !== 'walk') continue; walkers++; if (!Number.isFinite(p.x + p.y + p.z)) { bad.walker.push('nan'); continue; } const v = nearest(p.x, p.y); if (!way(v) && ![...nbrs[v]].some(way) && !(occ.bridges?.length) && !(trodden(p) && grid.terrain[v] === 0 && !occ.hasRiver(v) && occ.floors(v) === 0)) bad.walker.push(v); }
    for (const c of P.traffic.cars.values()) { if (c.state !== 'drive') continue; cars++; if (!Number.isFinite(c.x + c.y + c.z)) { bad.car.push('nan'); continue; } const v = nearest(c.x, c.y); if (!way(v) && !(occ.bridges?.length)) bad.car.push(v); }
  }
  out.walkers = walkers; out.cars = cars;
  if (bad.walker.length) out.walkerOff = bad.walker.length;
  if (bad.car.length) out.carOff = bad.car.length;
  return out;
};

const FAULTS = ['errors', 'nan', 'roofOpen', 'floating', 'walkerOff', 'carOff'];
const totals = [];
for (const world of worlds) {
  const t0 = Date.now(), errors = [], recs = [], shots = { play: [], street: [] };
  const page = await browser.newPage({ viewport: { width: 700, height: 440 }, deviceScaleFactor: 1 });
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)));
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.setDefaultTimeout(180000);
  await page.goto(`http://localhost:${PORT}/?world=${world}&worlds=all`);
  await page.waitForFunction(() => window.porchlight, null, { timeout: 180000 });
  const ratio = (r) => page.evaluate((r) => { const R = window.porchlight.view.renderer; R.setPixelRatio(r); R.shadowMap.autoUpdate = r === 1; R.shadowMap.needsUpdate = true; }, r);
  await ratio(0.2);
  let checking = 0;
  for (let i = 0; i < SHEET || checking < MINUTES * 60000; i++) {
    const seed = SEED0 + i, t = Date.now();
    errors.length = 0;
    let rec = { world, seed };
    try {
      Object.assign(rec, await page.evaluate(BUILD, [seed, 40]));
      Object.assign(rec, await page.evaluate(CHECK, rec.centre));
    } catch (e) { rec.harness = String(e).slice(0, 300); }
    if (errors.length) rec.errors = errors.slice(0, 3);
    if (i >= SHEET) checking += Date.now() - t;
    else {
      checking += 0;
      await ratio(1);
      await page.addStyleTag({ content: '#tools, #colours, #levels, #topright, #morebtn, #clock, #idea { visibility: hidden }' }); // (the sheet shows the town)
      for (const [name, d, elev] of [['play', 34, 0.75], ['street', 12, 0.6]]) {
        await page.evaluate(([c, d, elev]) => { const { view, grid, occ, clock, town } = window.porchlight, x = grid.positions[c * 2], z = -grid.positions[c * 2 + 1], y = occ.groundY(c) + 0.4, r = Math.cos(elev) * d; clock.hour = 12; view.follow.on = false; view.setHover(-1, 0); view.camera.position.set(x + Math.sin(0.7) * r, y + Math.sin(elev) * d, z + Math.cos(0.7) * r); view.controls.target.set(x, y, z); view.controls.update(); town.flush(); }, [rec.centre ?? 0, d, elev]);
        await page.waitForTimeout(300);
        shots[name].push([seed, (await page.screenshot({ type: 'jpeg', quality: 85 })).toString('base64')]);
      }
      // close views of what the checks flagged, to be looked at
      for (const [n, s] of (rec.spots ?? []).slice(0, 3).entries()) {
        await page.evaluate((s) => { const { view, clock } = window.porchlight; clock.hour = 12; view.follow.on = false; view.camera.position.set(s.x + 2.2, s.y + 1.2, s.z + 2.8); view.controls.target.set(s.x, s.y, s.z); view.controls.update(); }, s);
        await page.waitForTimeout(300);
        await page.screenshot({ path: `${OUT}${world}-${seed}-${s.check}-${n}.jpg`, type: 'jpeg', quality: 85 });
      }
      await ratio(0.2);
    }
    recs.push(rec);
    writeFileSync(`${OUT}${world}.json`, JSON.stringify(recs, null, 1));
    const bad = FAULTS.filter((f) => rec[f]);
    console.log(`${world} seed ${seed}: ${((Date.now() - t) / 1000).toFixed(0)} s, houses ${rec.houses} roads ${rec.roads} river ${rec.rivers} piers ${rec.piers}${bad.length || rec.harness ? ` FAULT ${bad.map((f) => `${f}=${JSON.stringify(rec[f])}`).join(' ')} ${rec.harness ?? ''}` : ''}`);
  }
  for (const [name, list] of Object.entries(shots)) {
    if (!list.length) continue;
    const url = await page.evaluate(async ([list, world, name]) => {
      const W = 467, H = 293, cv = document.createElement('canvas'); cv.width = W * 3; cv.height = H * Math.ceil(list.length / 3);
      const g = cv.getContext('2d'); g.font = 'bold 15px sans-serif';
      for (let i = 0; i < list.length; i++) { const img = new Image(); img.src = `data:image/jpeg;base64,${list[i][1]}`; await img.decode(); const x = (i % 3) * W, y = Math.floor(i / 3) * H; g.drawImage(img, x, y, W, H); g.fillStyle = '#000'; g.fillRect(x, y, 170, 19); g.fillStyle = '#fff'; g.fillText(`${world} ${name} seed ${list[i][0]}`, x + 4, y + 14); }
      return cv.toDataURL('image/jpeg', 0.85);
    }, [list, world, name]);
    writeFileSync(`${OUT}${world}-${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
  }
  const faulty = recs.filter((r) => FAULTS.some((f) => r[f]) || r.harness).length;
  totals.push(`${world}: ${recs.length} towns, ${faulty} with a fault, ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  console.log(totals[totals.length - 1]);
  await page.close();
}
console.log(totals.join('\n'));
await browser.close(); await server.close();
process.exit(0);
