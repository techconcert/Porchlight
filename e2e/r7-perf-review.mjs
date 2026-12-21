// R7 release performance and memory review (docs/qa/r7-perf.md). Port 5340.
// Run: node e2e/r7-perf-review.mjs <frames|cpu|gen|parts|leak|load|shots> [root of the checkout to serve] [shots output dir]
import { chromium } from 'playwright-core';
import { build, createServer, preview } from 'vite';
import path from 'node:path';

const [what = 'frames', root = process.cwd(), shotDir = 'shots'] = process.argv.slice(2);
const PORT = +(process.env.PORT ?? 5340);

// Seeded Math.random, and a requestAnimationFrame that times each game frame and can be stepped by hand (for repeatable screenshots).
const init = () => {
  let a = 12345;
  Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const raf = window.requestAnimationFrame.bind(window);
  window.__frames = [];
  window.__queue = [];
  window.__manual = false;
  window.requestAnimationFrame = (fn) => {
    if (window.__manual) { window.__queue.push(fn); return 0; }
    return raf((t) => { if (window.__manual) { window.__queue.push(fn); return; } const t0 = performance.now(); fn(t); window.__frames.push(performance.now() - t0); window.__first ??= performance.now(); });
  };
  window.__now = 100000;
  window.__step = (n) => { for (let i = 0; i < n; i++) { window.__now += 1000 / 60; for (const fn of window.__queue.splice(0)) fn(window.__now); } };
};

const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'] });
const open = async (url) => {
  const page = await browser.newPage({ viewport: { width: 1400, height: 880 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(init);
  await page.goto(url);
  return { page, errors };
};
const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
const round = (x, d = 2) => +x.toFixed(d);

if (what === 'load') {
  const outDir = path.resolve(shotDir);
  await build({ root, logLevel: 'silent', build: { outDir, emptyOutDir: true } });
  const server = await preview({ root, logLevel: 'silent', build: { outDir }, preview: { port: PORT } });
  const ms = [];
  for (let i = 0; i < 7; i++) {
    const { page } = await open(`http://localhost:${PORT}/`);
    await page.waitForFunction(() => window.__first);
    ms.push(await page.evaluate(() => window.__first));
    await page.close();
  }
  console.log('load to first frame ms: median', round(median(ms), 0), 'all', ms.map((x) => Math.round(x)).join(' '));
  await browser.close(); await server.close(); process.exit(0);
}

const server = await createServer({ root, server: { port: PORT, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
// WORLD=<id> measures another world (R10): ?world=<id>&worlds=all
const { page, errors } = await open(`http://localhost:${PORT}/${process.env.WORLD ? `?world=${process.env.WORLD}&worlds=all${process.env.KIT2 ? "&kit2=1" : ""}` : (process.env.KIT2 ? "?kit2=1" : "")}`);
await page.waitForFunction(() => window.porchlight);
const cdp = await page.context().newCDPSession(page);
const wait = (ms) => page.waitForTimeout(ms);
const town = (seed = 5, gen = 77) => page.evaluate(([s, g]) => { const p = window.porchlight; p.resetMap(s); p.generate(g); }, [seed, gen]);
const cams = { far: [[38, 34, 44], [0, 0, 0]], mid: [[18, 13, 22], [0, 0.5, 0]] };
/** The street view stands over the road nearest the middle of the town (so it never starts inside a house); `at` a grid point instead when given. */
const near = (x = 0, y = 0) => page.evaluate(([x, y]) => {
  const { grid, occ } = window.porchlight, P = grid.positions;
  let best = 0, bd = Infinity;
  for (let v = 0; v < grid.vertexCount; v++) { const d = Math.hypot(P[v * 2] - x, P[v * 2 + 1] - y); if (occ.isLandRoad(v) && d < bd) { bd = d; best = v; } }
  const h = occ.groundY(best), X = P[best * 2], Z = -P[best * 2 + 1];
  return [[X + 3.5, h + 3.2, Z + 4.5], [X, h + 0.2, Z]];
}, [x, y]);
const view = async (name) => page.evaluate(([p, t]) => { const { view } = window.porchlight; view.follow.on = false; view.setHover(-1, 0); view.controls.minDistance = 0.3; view.controls.enableDamping = false; view.camera.position.set(...p); view.controls.target.set(...t); view.controls.update(); }, typeof name !== 'string' ? name : name === 'street' ? await near() : cams[name]);
const at = (hour, speed = 0) => page.evaluate(([h, s]) => { const { clock } = window.porchlight; clock.hour = h; clock.speed = s; }, [hour, speed]);
const sky = (season, weather) => page.evaluate(([s, w]) => { const k = window.porchlight.sky; if (!k) return false; k.picks.season = s; k.picks.weather = w; return true; }, [season, weather]);
const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); await cdp.send('HeapProfiler.collectGarbage'); const h = await cdp.send('Runtime.getHeapUsage'); return { heapMB: round(h.usedSize / 1048576, 1), buffersMB: round((h.backingStorageSize ?? 0) / 1048576, 1) }; };
const info = () => page.evaluate(() => { const i = window.porchlight.renderer.info; return { calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs.length }; });

if (what === 'frames') {
  await wait(1000);
  const gen = await page.evaluate(() => {
    const p = window.porchlight, reset = [], generate = [];
    for (const g of [77, 78, 79, 80, 81]) {
      let t = performance.now(); p.resetMap(5); reset.push(performance.now() - t);
      t = performance.now(); p.generate(g); generate.push(performance.now() - t);
    }
    return { reset, generate };
  });
  console.log('reset ms', round(median(gen.reset), 0), 'generate ms', round(median(gen.generate), 0));
  await town();
  await page.evaluate(() => window.porchlight.peds.reset(8));
  await at(8, 4); await wait(20000);
  const conditions = [['summer', 'clear', 12], ['summer', 'clear', 22], ['summer', 'rain', 12], ['winter', 'clear', 12], ['winter', 'rain', 22]];
  for (const [season, weather, hour] of conditions.slice(0, process.env.QUICK ? 2 : 9)) {
    const has = await sky(season, weather);
    if (!has && (season !== 'summer' || weather !== 'clear')) continue;
    for (const name of ['far', 'mid', 'street']) {
      await view(name); await at(hour); await wait(7000);
      const ms = await page.evaluate(() => {
        const { renderer, view } = window.porchlight, gl = renderer.getContext(), px = new Uint8Array(4), runs = [];
        for (let r = 0; r < 3; r++) {
          for (let i = 0; i < 3; i++) renderer.render(view.scene, view.camera);
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          const t = performance.now();
          for (let i = 0; i < 20; i++) { renderer.render(view.scene, view.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
          runs.push((performance.now() - t) / 20);
        }
        return { runs, gl: gl.getParameter(gl.RENDERER) };
      });
      console.log(season, weather, hour, name, 'frame ms', round(median(ms.runs), 1), `(${round(Math.min(...ms.runs), 1)}..${round(Math.max(...ms.runs), 1)})`, JSON.stringify(await info()), JSON.stringify(await heap()), name === 'far' && hour === 12 ? ms.gl : '');
    }
  }
}

if (what === 'gen') {
  // CPU profile of Reset map + Generate (and the first frame after), by self and total time.
  await wait(1500);
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  const run = () => page.evaluate(async () => {
    const p = window.porchlight, reset = [], generate = [], next = [];
    for (const g of [77, 78, 79, 80, 81, 82, 83, 84]) {
      let t = performance.now(); p.resetMap(5); reset.push(performance.now() - t);
      t = performance.now(); p.generate(g); generate.push(performance.now() - t);
      window.__frames.length = 0;
      await new Promise((r) => setTimeout(r, 600));
      next.push(window.__frames.reduce((a, b) => Math.max(a, b), 0));
    }
    return { reset, generate, next };
  });
  await run();
  await cdp.send('Profiler.start');
  const r = await run();
  const { profile } = await cdp.send('Profiler.stop');
  console.log('reset ms', round(median(r.reset), 0), 'generate ms', round(median(r.generate), 0), 'worst frame after ms', round(median(r.next), 0));
  const byId = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map();
  for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const label = (f) => `${f.functionName || '(anon)'} ${f.url.split('/').pop().split('?')[0]}:${f.lineNumber + 1}`;
  const self = new Map(), total = new Map();
  profile.samples.forEach((id, i) => {
    const dt = (profile.timeDeltas[i] ?? 0) / 1000, k = label(byId.get(id).callFrame);
    self.set(k, (self.get(k) ?? 0) + dt);
    const seen = new Set();
    for (let n = id; n; n = parent.get(n)) { const f = byId.get(n).callFrame; if (f.url.includes('/src/')) seen.add(label(f)); }
    for (const s of seen) total.set(s, (total.get(s) ?? 0) + dt);
  });
  const top = (m, k) => [...m].filter(([n]) => !/^\((idle|root)\)/.test(n)).sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, v]) => `    ${round(v / 8, 1)}  ${n}`).join('\n');
  console.log('self ms per reset+generate\n' + top(self, 25));
  console.log('total ms per reset+generate\n' + top(total, 45));
}

if (what === 'parts') {
  // One-off costs of the R7 pieces: light pool repaints, ferry search, squares, memory book pages.
  await town(); await wait(1500);
  const pools = await page.evaluate(async () => {
    const p = window.porchlight, { poolUniforms, paintPools, poolSources } = await import('/src/render/pools.ts'), tex = poolUniforms().uPool.value;
    const { vertexNeighbors } = await import('/src/grid/grid.ts'), { placeProps } = await import('/src/town/props.ts');
    const nbrs = vertexNeighbors(p.grid), set = placeProps(p.grid, p.occ, nbrs, p.data.buildings, p.planted, 77), buf = new Uint8Array(512 * 512 * 4);
    const t = performance.now();
    let n = 0;
    for (let i = 0; i < 10; i++) { const s = poolSources(p.grid, p.occ, nbrs, p.data.buildings, set, p.peds.occupied); n = s.length; paintPools(s, buf, 512, -40, -40, 80); }
    const ms = (performance.now() - t) / 10;
    const render = p.renderer.render; p.renderer.render = () => {};
    const rates = [];
    for (const hour of [5.5, 17, 19.5, 22]) {
      p.peds.reset(hour); p.clock.hour = hour; p.clock.speed = 1;
      await new Promise((r) => setTimeout(r, 500));
      const v = tex.version; window.__frames.length = 0;
      await new Promise((r) => setTimeout(r, 10000));
      rates.push({ hour, repaintsPer10s: tex.version - v, frames: window.__frames.length });
    }
    p.renderer.render = render;
    return { sources: n, repaintMs: +ms.toFixed(2), rates };
  });
  console.log('pools', JSON.stringify(pools));
  const parts = await page.evaluate(async () => {
    const p = window.porchlight, time = (fn, k = 10) => { const t = performance.now(); for (let i = 0; i < k; i++) fn(); return +((performance.now() - t) / k).toFixed(2); };
    const { findPlazas } = await import('/src/town/plaza.ts'), { planFerry } = await import('/src/town/ferry.ts'), { SEA } = await import('/src/grid/occupancy.ts');
    const out = { findPlazasMs: time(() => findPlazas(p.grid, p.occ), 30) };
    const piers = () => { let n = 0; for (let v = 0; v < p.grid.vertexCount; v++) if (p.occ.hasPier(v) && p.occ.wet(v)) n++; return n; };
    const plan = p.openSea.plan;
    out.piers = piers(); let route; out.planFerryMs = time(() => { route = planFerry(p.grid, p.occ, plan); }, 3); out.route = !!route;
    // The worst case: many piers and no islet that can be reached (every candidate is sampled).
    for (let v = 0; v < p.grid.vertexCount && piers() < 30; v++) p.occ.addPier(v);
    out.manyPiers = piers(); out.planFerryManyMs = time(() => planFerry(p.grid, p.occ, plan), 3);
    out.planFerryNoRouteMs = time(() => planFerry(p.grid, p.occ, { ...plan, islets: plan.islets.map((i) => ({ ...i, cap: i.cap })).concat([]), boats: plan.boats }), 1);
    return out;
  });
  console.log('parts', JSON.stringify(parts));
  // The three things this review changed: a heron visit, squares on an empty island, and photo mode's picture after leaving it.
  const fixed = await page.evaluate(async () => {
    const p = window.porchlight, time = (fn, k) => { const t = performance.now(); for (let i = 0; i < k; i++) fn(); return +((performance.now() - t) / k).toFixed(3); };
    p.resetMap(5);
    const { findPlazas } = await import('/src/town/plaza.ts'), { BeachFinds, HERON_FIRST } = await import('/src/town/finds.ts');
    const f = new BeachFinds(p.grid, p.occ, 5); f.update(HERON_FIRST + 1); f.heron();
    const out = { heronCallMs: time(() => f.heron(), 300), findPlazasEmptyMs: time(() => findPlazas(p.grid, p.occ), 30) };
    const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))), mem = () => p.renderer.info.memory.textures;
    await frames(); const before = mem();
    p.photo.enter(); await frames(); const inside = mem();
    p.photo.exit(); await frames();
    return { ...out, photoTextures: { before, inside, afterExit: mem() } };
  });
  console.log('fixed', JSON.stringify(fixed));
  // Twelve full memory book pages in localStorage.
  const book = await page.evaluate(async () => {
    const p = window.porchlight; p.resetMap(5); p.generate(77);
    p.view.camera.position.set(18, 13, 22); p.clock.hour = 12; p.clock.speed = 0;
    for (let i = 0; i < 13; i++) { await new Promise((r) => requestAnimationFrame(r)); p.book.update(240 * 7); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }
    const s = localStorage.getItem('porchlight.bay.book') ?? '';
    const t = performance.now(); localStorage.setItem('porchlight.bay.book', s);
    return { pages: p.book.pages.length, storedKB: Math.round(s.length / 1024), imageKB: p.book.pages.map((x) => Math.round(x.image.length / 1024)).join(' '), writeMs: +(performance.now() - t).toFixed(2) };
  });
  console.log('book', JSON.stringify(book));
}

if (what === 'cpu') {
  // Update code only: the render call is stubbed, so a frame's time and allocations are the game's own.
  await town();
  await view('mid');
  await page.evaluate(() => { const p = window.porchlight; p.renderer.render = () => {}; });
  await cdp.send('Profiler.enable');
  await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
  await cdp.send('HeapProfiler.enable');
  const cases = [['summer', 'clear', 8], ['summer', 'clear', 12], ['summer', 'clear', 18.5], ['summer', 'clear', 22], ['summer', 'rain', 12], ['winter', 'rain', 22]];
  for (const [season, weather, hour] of cases) {
    const has = await sky(season, weather);
    if (!has && (season !== 'summer' || weather !== 'clear')) continue;
    await page.evaluate((h) => window.porchlight.peds.reset(h), hour);
    await at(hour, 1); await wait(6000);
    await page.evaluate(() => { window.__frames.length = 0; });
    await cdp.send('Profiler.start');
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 8192, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    await wait(12000);
    const frames = await page.evaluate(() => window.__frames.slice());
    const { profile: heapProfile } = await cdp.send('HeapProfiler.stopSampling');
    const { profile } = await cdp.send('Profiler.stop');
    const sorted = [...frames].sort((a, b) => a - b), mean = frames.reduce((s, x) => s + x, 0) / frames.length;
    const self = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n]));
    const label = (f) => `${f.functionName || '(anon)'} ${f.url.split('/').pop().split('?')[0]}:${f.lineNumber + 1}`;
    profile.samples.forEach((id, i) => { const k = label(byId.get(id).callFrame); self.set(k, (self.get(k) ?? 0) + (profile.timeDeltas[i] ?? 0) / 1000); });
    const alloc = new Map();
    let bytes = 0;
    const walk = (n) => { if (n.selfSize) { const k = label(n.callFrame); alloc.set(k, (alloc.get(k) ?? 0) + n.selfSize); bytes += n.selfSize; } n.children.forEach(walk); };
    walk(heapProfile.head);
    const top = (m, k, f) => [...m].filter(([n]) => !/^\((idle|program)\)/.test(n)).sort((a, b) => b[1] - a[1]).slice(0, k).map(([n, v]) => `    ${f(v)}  ${n}`).join('\n');
    console.log(`${season} ${weather} ${hour}h: frames ${frames.length}, update ms mean ${round(mean, 3)} p95 ${round(sorted[Math.floor(sorted.length * 0.95)], 2)} max ${round(sorted[sorted.length - 1], 1)}, alloc ${round(bytes / frames.length / 1024, 1)} KB/frame, ${JSON.stringify(await heap())}`);
    console.log('  self ms per frame\n' + top(self, 10, (v) => round(v / frames.length, 3)));
    console.log('  alloc KB per frame\n' + top(alloc, 10, (v) => round(v / frames.length / 1024, 2)));
  }
}

if (what === 'leak') {
  await cdp.send('Performance.enable');
  const counts = async () => { const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])); return { nodes: m.Nodes, listeners: m.JSEventListeners }; };
  const state = async (label) => {
    await town(); await view('mid'); await sky('summer', 'clear'); await at(22); await wait(4000);
    console.log(label, JSON.stringify({ ...(await heap()), ...(await info()), ...(await counts()), storageKB: await page.evaluate(() => Math.round(JSON.stringify(localStorage).length / 1024)) }));
  };
  const cycle = (i) => page.evaluate(async (i) => {
    const p = window.porchlight, frames = (n) => new Promise((r) => { const f = () => (n-- ? requestAnimationFrame(f) : r()); f(); });
    p.resetMap(100 + (i % 5)); p.generate(200 + i);
    p.view.camera.position.set(...(i % 2 ? [7, 3.2, 9] : [38, 34, 44]));
    p.clock.speed = 4;
    if (p.sky) { p.sky.picks.season = ['summer', 'winter'][i % 2]; p.sky.picks.weather = ['rain', 'fog'][(i >> 1) % 2]; }
    p.clock.hour = 8; if (p.events) { p.events.force.market = true; p.events.force.festival = i % 2 ? 'lantern' : 'bunting'; }
    await frames(8);
    p.clock.hour = 22; await frames(8);
    if (p.events) { delete p.events.force.market; delete p.events.force.festival; }
    if (p.share) await p.share.load(await p.share.code());
    if (p.book) { p.book.open(); await frames(2); document.querySelector('#sheet header button')?.click(); }
    await frames(4);
  }, i);
  // What the heap holds, by constructor name, to see what grows.
  const snapshot = async () => {
    let text = '';
    const on = (m) => { text += m.chunk; };
    cdp.on('HeapProfiler.addHeapSnapshotChunk', on);
    await cdp.send('HeapProfiler.takeHeapSnapshot');
    cdp.off('HeapProfiler.addHeapSnapshotChunk', on);
    const s = JSON.parse(text), f = s.snapshot.meta.node_fields, types = s.snapshot.meta.node_types[0], n = f.length, out = new Map();
    for (let i = 0; i < s.nodes.length; i += n) {
      const type = types[s.nodes[i + f.indexOf('type')]], k = type === 'object' || type === 'native' || type === 'closure' ? `${type} ${s.strings[s.nodes[i + f.indexOf('name')]].slice(0, 60)}` : type;
      const e = out.get(k) ?? [0, 0];
      e[0]++; e[1] += s.nodes[i + f.indexOf('self_size')];
      out.set(k, e);
    }
    return out;
  };
  for (let i = 0; i < 3; i++) await cycle(i);
  await state('after 3 warm-up cycles');
  for (let i = 0; i < 20; i++) await cycle(i);
  await state('after 20 more cycles');
  const a = process.env.HEAPDIFF ? await snapshot() : null;
  for (let i = 0; i < 20; i++) await cycle(i);
  await state('after 40 more cycles');
  if (a) {
    const b = await snapshot(), diff = [...b].map(([k, [c, s]]) => [k, c - (a.get(k)?.[0] ?? 0), s - (a.get(k)?.[1] ?? 0)]).sort((x, y) => y[2] - x[2]);
    console.log('heap growth over the last 20 cycles (name, count, KB)');
    for (const [k, c, s] of diff.slice(0, 20)) console.log(`    ${k}  ${c}  ${round(s / 1024, 1)}`);
  }
}

if (what === 'shots') {
  // Frames are stepped by hand from a fixed timestamp, so two builds of the same look give the same pixels.
  await page.evaluate(() => { window.__manual = true; });
  await wait(500);
  await page.addStyleTag({ content: '#topright, #tools, #idea, #colours { visibility: hidden }' });
  await town();
  await page.evaluate(() => window.porchlight.peds.reset(8));
  await at(8, 4);
  await page.evaluate(() => window.__step(900));
  for (const [season, weather, hour] of [['summer', 'clear', 12], ['summer', 'clear', 22], ['winter', 'rain', 22]]) {
    await sky(season, weather);
    for (const name of ['far', 'street']) {
      await view(name); await at(hour); await page.evaluate(() => window.__step(900));
      await page.screenshot({ path: `${shotDir}/${season}-${weather}-${hour}-${name}.png` });
    }
  }
  await page.evaluate(() => { const e = window.porchlight.events; e.force.festival = 'bunting'; e.force.market = true; });
  await sky('summer', 'clear'); await at(19); await page.evaluate(() => { window.__step(5); window.porchlight.events.settle(); window.__step(300); });
  const g = await page.evaluate(() => { const g = window.porchlight.events.guests; return g.length ? [g[0].x, g[0].z, -g[0].y, g.length] : [0, 0, 0, 0]; });
  console.log('guests', g[3]);
  await view([[g[0] + 4, g[1] + 7, g[2] + 5], [g[0], g[1], g[2]]]); await page.evaluate(() => window.__step(60));
  await page.screenshot({ path: `${shotDir}/events-19.png` });
}

console.log('errors', JSON.stringify(errors).slice(0, 600));
await browser.close();
await server.close();
