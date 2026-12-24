// Phone-size frame cost probe (414x896 at 2x): GPU and submit time per frame, split by turning shader and render parts off; SCENE=1 lists who draws what, CPU=1 profiles the game update.
// Run on a real graphics card: WORLDS=bay VARIANTS=full,noshadow,nosky,nosurf,nomsaa node e2e/phone-probe.mjs
import { createRequire } from 'node:module'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const req = createRequire(path.join(process.cwd(), 'package.json'));
const imp = async (n) => { const m = await import(pathToFileURL(req.resolve(n)).href); return m.default?.chromium || m.default?.createServer ? { ...m.default, ...m } : m; };
const { chromium } = await imp('playwright-core');
const { createServer } = await import(pathToFileURL(path.join(process.cwd(), 'node_modules/vite/dist/node/index.js')).href);
const E = process.env, PORT = +(E.PORT ?? 5391), N = +(E.N ?? 30), list = (s) => s.split(',');
const server = await createServer({ server: { port: PORT, watch: null, hmr: false }, logLevel: 'silent' }); await server.listen();
const browser = await chromium.launch({ headless: true, ...(E.CHROME_PATH ? { executablePath: E.CHROME_PATH } : { channel: 'chrome' }), args: ['--ignore-gpu-blocklist', '--enable-gpu', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : ['--enable-unsafe-swiftshader'])] });
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
// Variants: full, noshadow (no shadow pass), nosky (no occlusion taps), nosurf (no procedural surface), nomsaa, cheap (nosky+nosurf), basic (cheap+nomsaa+noshadow), r1/r15 (pixel ratio), sh2048, low/medium (game levels),
// lite (High with the cheaper shading), auto60 (a phone's starting step: ratio 1.5, shadow 2048 every 2nd frame, lite).
// ms is over real frames: with shadows every Nth frame the redraws are in the average ("shadows" says which). CPU=1 adds the update time by part.
for (const world of list(E.WORLDS ?? 'bay')) for (const variant of list(E.VARIANTS ?? 'full')) {
  const page = await browser.newPage({ viewport: { width: 414, height: 896 }, deviceScaleFactor: 2 });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300)));
  await page.addInitScript((v) => {
    let a = 12345; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const P = WebGL2RenderingContext.prototype, src = P.shaderSource; window.__hits = 0;
    P.shaderSource = function (s, t) {
      const o = t;
      if (['nosky', 'cheap', 'basic'].includes(v)) t = t.replace('float skyOcc(vec3 p, vec3 n) {', 'float skyOcc(vec3 p, vec3 n) { return 0.0;');
      if (['nosurf', 'cheap', 'basic'].includes(v)) t = t.replace('if (vSrf > 0.5) {', 'if (false) {');
      if (o !== t) window.__hits++; return src.call(this, s, t);
    };
    if (['nomsaa', 'basic'].includes(v)) { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { return g.call(this, k, o ? { ...o, antialias: false } : o); }; }
  }, variant);
  const q = ['low', 'medium'].includes(variant) ? variant : 'high';
  await page.goto(`http://localhost:${PORT}/?world=${world}&worlds=all&quality=${q}`);
  await page.waitForFunction(() => window.porchlight, null, { timeout: 180000 });
  await page.evaluate((v) => { const p = window.porchlight; p.resetMap(5); p.generate(77); p.peds.reset(8); p.clock.hour = 8; p.clock.speed = 4;
    const set = { r1: [1, 4096, 1], r15: [1.5, 4096, 1], sh2048: [2, 2048, 1], lite: [2, 4096, 1, true], auto60: [1.5, 2048, 2, true] }[v]; if (set) p.view.setQuality(...set); }, variant);
  await page.waitForTimeout(+(E.WARM ?? 8000));
  // Portrait phone cameras: the whole town, the usual building view, a street.
  const cams = { far: [[30, 38, 36], [0, 0, 0]], mid: [[14, 14, 17], [0, 0.5, 0]], near: [[5, 5, 7], [0, 0.5, 0]] };
  for (const hour of list(E.HOURS ?? '12').map(Number)) for (const cam of list(E.CAMS ?? 'far,mid,near')) {
    await page.evaluate(([[p, t], h]) => { const g = window.porchlight, { view, clock } = g; clock.speed = 0; clock.hour = h; view.follow.on = false; view.setHover(-1, 0); view.controls.enableDamping = false; view.controls.minDistance = 0.3; view.camera.position.set(...p); view.controls.target.set(...t); view.controls.update(); }, [cams[cam], hour]);
    await page.waitForTimeout(1500); await page.evaluate(() => window.porchlight.town.flush()); await page.waitForTimeout(1500);
    const r = await page.evaluate(async ([v, N, scene]) => {
      const p = window.porchlight, { renderer: R, view: { scene: S, camera: C } } = p, gl = R.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const off_ = ['noshadow', 'basic'].includes(v), every = off_ ? 0 : v === 'auto60' ? 2 : v === 'medium' ? 2 : v === 'low' ? 4 : 1;
      const auto = R.shadowMap.autoUpdate; if (every !== 1) R.shadowMap.autoUpdate = false;
      let frame = 0; const draw = () => { if (every > 1 && frame++ % every === 0) R.shadowMap.needsUpdate = true; R.render(S, C); };
      const runs = [], subs = []; for (let k = 0; k < 5; k++) { for (let i = 0; i < 2; i++) draw(); sync(); const t = performance.now(); let sub = 0; for (let i = 0; i < N; i++) { const a = performance.now(); draw(); sub += performance.now() - a; sync(); } runs.push((performance.now() - t) / N); subs.push(sub / N); }
      R.shadowMap.autoUpdate = auto;
      const i = R.info.render, out = { shadows: every === 0 ? 'none' : every === 1 ? 'every frame' : `every ${every} frames, in ms`, ms: runs.map((x) => +x.toFixed(2)), submit: subs.map((x) => +x.toFixed(2)), calls: i.calls, tris: i.triangles, size: [gl.drawingBufferWidth, gl.drawingBufferHeight], walkers: p.figures.mesh.count, cars: p.traffic.cars.size, hits: window.__hits, gl: gl.getParameter(gl.RENDERER) };
      if (scene) {
        // who draws what, per pass, from the WebGL calls themselves; and how much of it lies outside the picture
        const rows = new Map(); let cur = null, pass = 'colour';
        const add = (n) => { const k = pass + '|' + cur; const e = rows.get(k) ?? { calls: 0, tris: 0 }; e.calls++; e.tris += n / 3; rows.set(k, e); };
        const g2 = gl, names = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'], old = {};
        for (const n of names) { old[n] = g2[n]; g2[n] = function (...a) { if (a[0] === g2.TRIANGLES) add(n.endsWith('Instanced') ? (n[4] === 'E' ? a[1] * a[4] : a[2] * a[3]) : (n[4] === 'E' ? a[1] : a[2])); return old[n].apply(this, a); }; }
        const name = (o) => { let s = o.type + (o.isBatchedMesh ? 'B' : o.isInstancedMesh ? 'I' : ''), k = o.material?.customProgramCacheKey?.() ?? ''; return `${s}#${o.id}:${o.material?.type}:${String(k).replace(/[\s\S]{60,}/, 'long')}:culled=${o.frustumCulled}`; };
        const hooks = []; S.traverse((o) => { if (!o.isMesh) return; const a = o.onBeforeRender, b = o.onBeforeShadow; hooks.push([o, a, b]); o.onBeforeRender = function (...x) { cur = name(o); pass = 'colour'; return a.apply(this, x); }; o.onBeforeShadow = function (...x) { cur = name(o); pass = 'shadow'; return b.apply(this, x); }; });
        R.render(S, C); for (const [o, a, b] of hooks) { o.onBeforeRender = a; o.onBeforeShadow = b; } for (const n of names) g2[n] = old[n];
        out.rows = [...rows].map(([k, e]) => [k, e.calls, Math.round(e.tris)]).sort((a, b) => b[2] - a[2]);
        // share of vertices of the uncullable near meshes and of instances that fall outside the camera
        const V3 = p.V3, m = C.projectionMatrix.clone().multiply(C.matrixWorldInverse), v3 = new V3(), off = [];
        S.traverse((o) => { if (!o.isMesh || !o.visible || o.frustumCulled) return; let inn = 0, n = 0; const see = () => { v3.applyMatrix4(m); n++; if (Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1 && v3.z < 1) inn++; };
          if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { v3.fromArray(o.instanceMatrix.array, i * 16 + 12); see(); }
          else if (!o.isBatchedMesh && o.geometry.attributes.position) { const a = o.geometry.attributes.position, end = Math.min(a.count, o.geometry.index ? a.count : o.geometry.drawRange.count); for (let i = 0; i < end; i += 9) { v3.fromBufferAttribute(a, i); v3.applyMatrix4(o.matrixWorld); see(); } }
          if (n) off.push([name(o), n, +(1 - inn / n).toFixed(2)]); });
        out.off = off;
      }
      return out;
    }, [variant, N, !!E.SCENE]);
    const { rows, off, ...rest } = r; rest.med = med(r.ms); rest.subMed = med(r.submit);
    console.log(JSON.stringify({ world, variant, hour, cam, ...rest }));
    if (rows) { const sum = (f) => rows.filter(f).reduce((a, x) => [a[0] + x[1], a[1] + x[2]], [0, 0]); console.log(' colour', sum((x) => x[0].startsWith('colour')), 'shadow', sum((x) => x[0].startsWith('shadow'))); for (const x of rows.slice(0, 16)) console.log('  ', x.join('  ')); console.log('  offscreen share', JSON.stringify(off.filter((x) => rows.some((y) => y[0].endsWith(x[0]) && y[2] > 5000)))); }
  }
  if (E.CPU) { // game update without drawing, live clock
    const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable');
    await page.evaluate(() => { const p = window.porchlight; p.peds.reset(12); p.clock.hour = 12; p.clock.speed = 1; p.renderer.render = () => {}; const raf = window.requestAnimationFrame.bind(window); window.__f = []; window.requestAnimationFrame = (fn) => raf((t) => { const a = performance.now(); fn(t); window.__f.push(performance.now() - a); }); });
    await page.waitForTimeout(3000); await page.evaluate(() => { window.__f.length = 0; }); await cdp.send('Profiler.start'); await page.waitForTimeout(10000);
    const { profile } = await cdp.send('Profiler.stop'), f = await page.evaluate(() => window.__f), tot = new Map(), by = new Map(profile.nodes.map((n) => [n.id, n])), par = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) par.set(c, n.id);
    profile.samples.forEach((id, i) => { const dt = profile.timeDeltas[i] / 1000, seen = new Set(); for (let n = id; n; n = par.get(n)) { const c = by.get(n).callFrame; if (c.url.includes('/src/')) seen.add(`${c.functionName || 'anon'} ${c.url.split('/').pop().split('?')[0]}`); } for (const s of seen) tot.set(s, (tot.get(s) ?? 0) + dt); });
    // self time by file: which part of the update costs what
    const part = new Map(); profile.samples.forEach((id, i) => { let n = id; while (n && !by.get(n).callFrame.url.includes('/src/')) n = par.get(n); const k = n ? by.get(n).callFrame.url.split('/src/')[1].split('?')[0] : '(outside src)'; if (!['(idle)', '(program)'].includes(by.get(id).callFrame.functionName)) part.set(k, (part.get(k) ?? 0) + profile.timeDeltas[i] / 1000); });
    console.log(' cpu by part, ms a frame', JSON.stringify([...part].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => [k, +(v / f.length).toFixed(3)])));
    console.log(' cpu frames', f.length, 'median', med(f).toFixed(2), 'p95', [...f].sort((a, b) => a - b)[Math.floor(f.length * 0.95)]?.toFixed(2), 'mean', (f.reduce((a, b) => a + b, 0) / f.length).toFixed(2));
    for (const [k, v] of [...tot].sort((a, b) => b[1] - a[1]).slice(0, 16)) console.log('  ', (v / f.length).toFixed(3), k);
  }
  if (errs.length) console.log(' errors', errs.slice(0, 3)); await page.close();
}
await browser.close(); await server.close(); process.exit(0);
