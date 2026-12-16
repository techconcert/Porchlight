// R14 fuzz: builds many random towns per world in one reused browser page, evaluates each one automatically (console, image, scene, agents, UI, perf) and reports flags.
// Run: CHROME_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome node e2e/r14-fuzz.mjs [world...] [--n=5000] [--port=5182] [--start=0] [--shards=3] [--shard=i] [--only=world:index] [--out=DIR] [--summary]
//   --shards=k alone spawns k child processes (ports 5182, 5186, 5187, 5188, 5189); child --shard=i takes the builds with index % k == i.
//   --only=world:index replays one build (same seed and params; the simulation itself is not bit-exact) and keeps its shot.
//   --summary only (re)writes docs/qa/r14-fuzz.md from the JSONL reports in OUT.
// Output (OUT, default /mnt/project-files/r14/fuzz/): <world>[.shard<i>].jsonl one line per build, <world>-<index>-<flag>.png for flagged builds and <world>-<index>-sample.png (1 in 250).
// The game's frame loop is held (requestAnimationFrame is queued and released by the harness), so the harness decides when frames, shadows and simulation steps happen.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, appendFileSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const ALL = ['bay', 'reddust', 'kelp', 'lantern', 'hearthmoor', 'oasis', 'frostfjord', 'cloudrest', 'wildwood'];
const PORTS = [5182, 5186, 5187, 5188, 5189];
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const has = (k) => process.argv.includes(`--${k}`);
const only = arg('only');
const worlds = only ? [only.split(':')[0]] : process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!worlds.length) worlds.push(...ALL);
const N = Number(arg('n', 5000)), START = Number(arg('start', 0));
const SHARDS = Number(arg('shards', 1)), SHARD = arg('shard') === undefined ? -1 : Number(arg('shard'));
const OUT = (arg('out') ?? process.env.OUT ?? '/mnt/project-files/r14/fuzz/').replace(/\/?$/, '/');
mkdirSync(OUT, { recursive: true });

// ---------- seeded random ----------
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const mulberry = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** All the random choices of one build, from (world, index) only. */
export function paramsFor(world, i) {
  const r = mulberry(hash(`${world}:${i}`));
  const pick = (a) => a[Math.floor(r() * a.length)];
  const vp = r() < 0.6 ? { name: 'landscape', w: 1280, h: 720 } : r() < 0.62 ? { name: 'portrait', w: 720, h: 1280 } : { name: 'phone', w: 390, h: 844 };
  const startHour = r() < 0.5 ? pick([7.1, 7.5, 16.7, 17.2, 12.2]) : r() * 24;
  return {
    mode: r() < 0.45 ? 'generate' : 'session',
    gridSeed: 1 + Math.floor(r() * 60000), genSeed: 1 + Math.floor(r() * 60000), actions: 20 + Math.floor(r() * r() * 181), actSeed: Math.floor(r() * 2 ** 31),
    hour: r() < 0.5 ? 9 + r() * 8 : r() * 24, startHour, season: pick(['auto', 'auto', 'auto', 'spring', 'summer', 'autumn', 'winter']), weather: pick(['auto', 'auto', 'clear', 'rain', 'fog']),
    vp, cam: pick(['overview', 'mid', 'street', 'close', 'far']), camAngle: r() * Math.PI * 2, camPick: r(),
  };
}

// ---------- the in-page helpers ----------
const SHADOW = process.env.FULL_SHADOW ? 4096 : 1024;
const INIT = () => {
  const q = []; let t = 0;
  window.requestAnimationFrame = (cb) => (q.push(cb), q.length);
  window.cancelAnimationFrame = () => {};
  window.__frame = (n = 1, step = 100) => { for (let i = 0; i < n; i++) { const cbs = q.splice(0); t += step; for (const cb of cbs) cb(t); } };
};

/** Everything a build does inside the page: reset or generate, random edits, simulation, the camera. Returns what the build looked like. */
const BUILD = async (p) => {
  const T = { t0: performance.now() }, lap = (k) => { T[k] = Math.round(performance.now() - T.t0); };
  const P = window.porchlight, rng = (a => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(p.actSeed);
  const pickOf = (a) => a[Math.floor(rng() * a.length)];
  if (window.__maxD === undefined) window.__maxD = P.view.controls.maxDistance;
  const frames = (n, step) => window.__frame(n, step);
  P.follow.stop(); P.clock.speed = 0;
  P.resetMap(p.gridSeed); lap('reset');
  frames(2); lap('f2');
  let { grid, occ } = P;
  const N = grid.vertexCount, pos = grid.positions;
  let landR = 0; for (let v = 0; v < N; v++) if (grid.terrain[v] === 0) landR = Math.max(landR, Math.hypot(pos[v * 2], pos[v * 2 + 1]));
  const view = P.view, cam = view.camera, dom = view.renderer.domElement;
  view.controls.maxDistance = 2000; view.controls.minDistance = 0.3;
  const overview = () => {
    const fov = cam.fov * Math.PI / 180, fit = Math.max(1, 1 / cam.aspect), H = (landR * 1.15 * fit) / Math.tan(fov / 2);
    view.follow.on = false; cam.position.set(0, H * 0.95, H * 0.3); view.controls.target.set(0, 0, 0); view.controls.update();
  };
  const key = (k) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  const KEYS = { house: '1', shop: '2', road: '3', pier: '4', river: '5', tree: '6', field: '0', raise: '7', lower: '8', paint: '9', demolish: 'x' };
  const avail = new Set([...document.querySelectorAll('#tools [data-tool]')].map((b) => b.dataset.tool));
  let acts = 0;
  const adj = Array.from({ length: N }, () => []);
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; if (!adj[a].includes(b)) adj[a].push(b); if (!adj[b].includes(a)) adj[b].push(a); }
  const land = []; for (let v = 0; v < N; v++) if (!grid.boundary[v] && (occ.buildable(v) || occ.shallow(v))) land.push(v);
  const click = (v, tool) => {
    if (!avail.has(tool)) return;
    key(KEYS[tool]);
    const gy = occ.groundY(v) + 0.1, x = pos[v * 2], z = -pos[v * 2 + 1], r = dom.getBoundingClientRect();
    const e = new window.P3().set(x, gy, z).project(cam);
    if (!(e.z < 1) || Math.abs(e.x) > 0.98 || Math.abs(e.y) > 0.98) return;
    const o = { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: (e.x + 1) / 2 * r.width + r.left, clientY: (1 - e.y) / 2 * r.height + r.top };
    dom.dispatchEvent(new PointerEvent('pointerdown', o)); dom.dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0 }));
    acts++;
  };
  window.P3 = P.V3;
  if (p.mode === 'generate') {
    P.generate(p.genSeed);
  } else {
    overview(); frames(1);
    const walk = (v0, len) => { const out = [v0]; let prev = -1, v = v0; for (let k = 0; k < len; k++) { const c = adj[v].filter((n) => n !== prev && !grid.boundary[n] && (occ.buildable(n) || occ.shallow(n))); if (!c.length) break; prev = v; v = pickOf(c); out.push(v); } return out; };
    const hasLevels = !!document.querySelector('#levels');
    const wet = []; for (const v of land) if (occ.shallow(v)) wet.push(v);
    while (acts < p.actions) {
      const k = rng();
      if (k < 0.25) { if (hasLevels && rng() < 0.5) key(rng() < 0.5 ? '[' : ']'); for (const v of walk(pickOf(land), 3 + Math.floor(rng() * 14))) click(v, 'road'); }
      else if (k < 0.55) { const roads = []; for (let v = 0; v < N; v++) if (occ.hasRoad(v)) roads.push(v); const base = roads.length ? pickOf(roads) : pickOf(land), vs = [...adj[base], base]; for (let n = 0; n < 1 + Math.floor(rng() * 4); n++) { const v = pickOf(vs), tool = rng() < 0.25 ? 'shop' : 'house'; for (let f = 0; f < 1 + Math.floor(rng() * 3); f++) click(v, tool); } }
      else if (k < 0.62) for (const v of walk(pickOf(land), 4 + Math.floor(rng() * 12))) click(v, 'river');
      else if (k < 0.68 && wet.length) for (const v of walk(pickOf(wet), 2 + Math.floor(rng() * 6))) click(v, 'pier');
      else if (k < 0.76) { const t = pickOf(['tree', 'tree', 'field']); const v = pickOf(land); for (const u of [v, ...adj[v].slice(0, 3)]) click(u, t); }
      else if (k < 0.84) { const t = pickOf(['raise', 'lower']), v = pickOf(land); for (let n = 0; n < 1 + Math.floor(rng() * 3); n++) click(v, t); }
      else if (k < 0.9) { const built = []; for (let v = 0; v < N; v++) if (occ.floors(v) > 0) built.push(v); if (built.length) click(pickOf(built), 'paint'); else acts++; }
      else { const b = []; for (let v = 0; v < N; v++) if (occ.floors(v) > 0 || occ.hasRoad(v) || occ.hasRiver(v)) b.push(v); if (b.length) click(pickOf(b), 'demolish'); else acts++; }
    }
    P.follow.stop();
  }
  lap('edits'); key('1');
  ({ grid, occ } = P);
  // a few frames: graphs rebuild, residents appear
  frames(2); lap('f3');
  // season and weather
  P.sky.picks.season = p.season; P.sky.picks.weather = p.weather;
  if (p.season !== 'auto') { const m = await import('/src/render/season.ts'); m.updateSeason(p.season, 120); }
  // simulation: residents, cars and animals step by hand (the clock stays put, the hour is advanced here)
  const { config } = P;
  lap('season'); P.clock.hour = p.startHour;
  P.peds.reset(p.startHour);
  frames(1);
  const dayH = 24 / config.DAY_SECONDS ?? 0.1;
  const dt = 0.25, sample = (all) => {
    const m = new Map();
    for (const w of P.peds.walkers.values()) if (w.state === 'walk') m.set('w' + w.key, { x: w.x, y: w.y, rt: w.route, pause: w.pause, state: w.state });
    for (const c of P.traffic.cars.values()) if (c.state === 'drive') m.set('c' + c.id, { x: c.x, y: c.y, rt: c.route, v: c.v, state: c.state });
    return m;
  };
  const SEC = 120, snaps = [];
  for (let s = 0; s <= SEC / dt; s++) {
    if (s * dt === 60 || s * dt === 90) snaps.push(sample());
    P.clock.hour = (P.clock.hour + dt * dayH) % 24;
    P.peds.update(P.clock.hour, dt); P.traffic.update(dt); P.wildlife.update(0.1, P.clock.hour);
    if (s % 40 === 0) { /* leave the page a breath: nothing */ }
  }
  snaps.push(sample()); lap('sim');
  P.clock.hour = p.hour;
  frames(1);
  // camera
  const built = []; for (let v = 0; v < N; v++) if (occ.floors(v) > 0) built.push(v);
  const centre = built.length ? built[Math.floor(p.camPick * built.length)] : land[Math.floor(p.camPick * land.length)] ?? 0;
  const cx = pos[centre * 2], cz = -pos[centre * 2 + 1], cy = occ.groundY(centre);
  const set = (px, py, pz, tx, ty, tz) => { view.follow.on = false; view.setHover(-1, 0); cam.position.set(px, py, pz); view.controls.target.set(tx, ty, tz); view.controls.update(); };
  const a = p.camAngle;
  if (p.cam === 'overview') overview();
  else if (p.cam === 'mid') set(0, 22, 20, 0, 0, 0);
  else if (p.cam === 'street') set(cx + Math.cos(a) * 3.2, cy + 1.5, cz + Math.sin(a) * 3.2, cx, cy + 0.5, cz);
  else if (p.cam === 'close') set(cx + Math.cos(a) * 1.3, cy + 0.9, cz + Math.sin(a) * 1.3, cx, cy + 0.4, cz);
  else { const d = window.__maxD; set(Math.cos(a) * d * 0.7, d * 0.7, Math.sin(a) * d * 0.7, 0, 0, 0); }
  lap('pre'); frames(3, 100); lap('f10');
  // snapshots of the walkers' and cars' movement: stuck lists
  const stuckW = [], stuckC = [];
  if (snaps.length === 3) for (const [k, a1] of snaps[1]) { const b = snaps[2].get(k), a0 = snaps[0].get(k); if (!b || !a0) continue; if (a0.rt !== a1.rt || a1.rt !== b.rt) continue; const m1 = Math.hypot(a1.x - a0.x, a1.y - a0.y), m2 = Math.hypot(b.x - a1.x, b.y - a1.y); if (m1 < 0.02 && m2 < 0.02 && !(a0.pause > 0 || a1.pause > 0 || b.pause > 0)) (k[0] === 'w' ? stuckW : stuckC).push(k.slice(1)); }
  return { T, acts, landR, built: built.length, stuckW, stuckC, avail: [...avail] };
};

/** Evaluate the current state. Returns flags with details plus numbers for the report. */
const EVAL = (opts) => {
  const P = window.porchlight, { grid, occ } = P, flags = [], add = (f, d) => flags.push({ f, d });
  const { view, renderer } = P, cam = view.camera, N = grid.vertexCount, pos = grid.positions;
  let landR = 0; for (let v = 0; v < N; v++) if (grid.terrain[v] === 0) landR = Math.max(landR, Math.hypot(pos[v * 2], pos[v * 2 + 1]));
  const w = window.__w ?? null; void w;
  const gAt = (x, y) => { try { return P.town && window.__ground ? window.__ground(x, y) : null; } catch { return null; } };
  void gAt;
  // ---- render once more and read the pixels
  const tr = performance.now(); renderer.render(view.scene, cam);
  const info = renderer.info.render, perf = { calls: info.calls, triangles: info.triangles };
  const dom = renderer.domElement, W = 240, H = Math.max(1, Math.round(W * dom.height / dom.width));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(dom, 0, 0, W, H);
  const d = cx.getImageData(0, 0, W, H).data, n = W * H, trender = Math.round(performance.now() - tr);
  let dark = 0, mag = 0, blown = 0, sum = 0, sum2 = 0;
  for (let i = 0; i < n; i++) {
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], l = (r + g + b) / 3;
    if (r < 6 && g < 6 && b < 6) dark++;
    if (r > 170 && b > 170 && g < 80 && r - g > 110 && b - g > 110) mag++;
    if (r > 250 && g > 250 && b > 250) blown++;
    sum += l; sum2 += l * l;
  }
  const mean = sum / n, sd = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
  const hr = P.clock.hour, night = hr >= 21 || hr < 4.5;
  const img = { dark: +(dark / n).toFixed(4), mag: +(mag / n).toFixed(4), blown: +(blown / n).toFixed(4), mean: +mean.toFixed(1), sd: +sd.toFixed(1) };
  if (img.dark > 0.03) add('img-black', img.dark);
  if (img.mag > 0.002) add('img-magenta', img.mag);
  if (img.sd < 1.0 && !(opts.world === 'kelp' && (opts.cam === 'overview' || opts.cam === 'far')) && opts.cam !== 'close') add('img-uniform', `${img.mean}/${img.sd}`);
  if (night && img.blown > 0.06) add('img-blown', img.blown);
  if (!isFinite(mean)) add('img-nan', mean);
  const t1 = performance.now();
  // ---- scene
  let meshes = 0, nanM = 0, huge = 0, hugeEx = '';
  view.scene.traverse((o) => {
    if (!o.isMesh && !o.isPoints && !o.isLine) return;
    meshes++;
    const e = o.matrixWorld.elements; if (e.some((x) => !isFinite(x))) { nanM++; return; }
    const g = o.geometry; if (!g || !g.attributes?.position) return;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const s = g.boundingSphere;
    if (!s || !isFinite(s.radius) || !isFinite(s.center.x + s.center.y + s.center.z)) { nanM++; return; }
    const sc = Math.max(Math.abs(e[0]), Math.abs(e[5]), Math.abs(e[10]));
    if (!o.isInstancedMesh && s.radius * sc > 4000 && o.visible && !o.userData?.sky) { huge++; hugeEx ||= `${o.name || o.type}:${(s.radius * sc).toFixed(0)}`; }
  });
  if (nanM) add('scene-nan', nanM);
  if (huge > 6) add('scene-huge', `${huge} ${hugeEx}`);
  // buildings against the ground
  let float = 0, sunk = 0, bx = '';
  for (let v = 0; v < N; v++) if (occ.floors(v) > 0) { const gy = occ.groundY(v); if (!isFinite(gy) || gy < -8 || gy > 40) { sunk++; bx ||= `v${v} y${gy}`; } }
  if (sunk) add('bld-ground', `${sunk} ${bx}`);
  void float;
  const t2 = performance.now();
  // ---- agents
  const ga = (x, y) => P.groundAt?.(x, y);
  const ag = { walkers: 0, cars: 0, birds: 0, ducks: 0, fish: 0 }, bad = {};
  const mark = (k, s) => { (bad[k] ??= []).push(s); };
  const inb = (x, y) => isFinite(x) && isFinite(y) && Math.hypot(x, y) < landR + 12;
  let maxDev = 0;
  const dev = (rt, x, y) => { if (!rt?.pts?.length) return 0; let m = 1e9; const p = rt.pts; if (p.length === 2) return Math.hypot(p[0] - x, p[1] - y); for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], ay = p[i + 1], bx = p[i + 2], by = p[i + 3], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L)) : 0; m = Math.min(m, Math.hypot(ax + t * dx - x, ay + t * dy - y)); } return m; };
  for (const a of P.peds.actors()) {
    ag.walkers++;
    if (![a.x, a.y, a.z].every(isFinite)) { mark('agent-nan', `w${a.key}`); continue; }
    if (!inb(a.x, a.y)) mark('agent-oob', `w${a.key} ${a.x.toFixed(1)},${a.y.toFixed(1)}`);
  }
  for (const wk of P.peds.walkers.values()) if (wk.state === 'walk') {
    const gz = P.town ? null : null; void gz;
    if (![wk.x, wk.y, wk.z].every(isFinite)) continue;
    const dv = dev(wk.route, wk.x, wk.y); maxDev = Math.max(maxDev, dv);
    if (dv > 1.2 && !(wk.pause > 0)) mark('walker-offroute', `w${wk.key} dev ${dv.toFixed(2)}`);
  }
  for (const c of P.traffic.cars.values()) {
    ag.cars++;
    if (![c.x, c.y, c.z].every(isFinite)) { mark('agent-nan', `c${c.id}`); continue; }
    if (!inb(c.x, c.y)) mark('agent-oob', `c${c.id} ${c.x.toFixed(1)},${c.y.toFixed(1)}`);
    if (c.state === 'drive') { const dv = dev(c.route, c.x, c.y); if (dv > 2) mark('car-offroute', `c${c.id} dev ${dv.toFixed(2)}`); }
  }
  for (const b of P.wildlife.birds) { ag.birds++; if (![b.x, b.y, b.z].every(isFinite)) mark('agent-nan', 'bird'); else if (!inb(b.x, b.y)) mark('agent-oob', `bird ${b.x.toFixed(0)},${b.y.toFixed(0)}`); }
  for (const dk of P.wildlife.ducks) { ag.ducks++; if (![dk.x, dk.y, dk.z].every(isFinite)) mark('agent-nan', 'duck'); else if (!inb(dk.x, dk.y)) mark('agent-oob', `duck ${dk.x.toFixed(0)},${dk.y.toFixed(0)}`); }
  for (const f of P.wildlife.fish) { ag.fish++; if (![f.x, f.y, f.z].every(isFinite)) mark('agent-nan', 'fish'); }
  for (const [k, l] of Object.entries(bad)) add(k, `${l.length} ${l.slice(0, 2).join('; ')}`);
  if (opts.stuckW.length > 0) add('walker-stuck', `${opts.stuckW.length} e.g. w${opts.stuckW[0]}`);
  if (opts.stuckC.length > 0) add('car-stuck', `${opts.stuckC.length} e.g. c${opts.stuckC[0]}`);
  if (ag.walkers > 700 || ag.cars > 150) add('count-high', `walkers ${ag.walkers} cars ${ag.cars}`);
  if (opts.expectLife && P.peds.walkers.size === 0) add('no-residents', `${opts.built} built`);
  const t3 = performance.now();
  // ---- UI
  const vw = window.innerWidth, vh = window.innerHeight, ui = [];
  for (const el of document.body.children) {
    if (el.tagName === 'CANVAS' || el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.1) continue;
    const r = el.getBoundingClientRect(); if (r.width < 8 || r.height < 8) continue;
    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
    if (cs.pointerEvents === 'none' && !el.querySelector('button')) continue;
    ui.push({ id: el.id || el.className?.toString().slice(0, 20) || el.tagName, r });
  }
  const off = ui.filter((u) => u.r.left < -1 || u.r.top < -1 || u.r.right > vw + 1 || u.r.bottom > vh + 1);
  if (off.length) add('ui-offscreen', off.map((u) => `${u.id}[${u.r.left | 0},${u.r.top | 0},${u.r.right | 0},${u.r.bottom | 0}]`).slice(0, 3).join(' '));
  const ov = [];
  for (let i = 0; i < ui.length; i++) for (let j = i + 1; j < ui.length; j++) { const a = ui[i].r, b = ui[j].r, ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (ox > 6 && oy > 6) ov.push(`${ui[i].id}x${ui[j].id}`); }
  if (ov.length) add('ui-overlap', ov.slice(0, 3).join(' '));
  if (document.documentElement.scrollWidth > vw + 1 || document.body.scrollWidth > vw + 1) add('ui-hscroll', `${document.documentElement.scrollWidth}>${vw}`);
  // ---- perf
  if (perf.calls > 160) add('perf-calls', perf.calls);
  if (perf.triangles > 1.0e6) add('perf-tris', perf.triangles);
  return { trender, tp: [t1 - tr, t2 - t1, t3 - t2, performance.now() - t3].map(Math.round), flags, img, perf, ag, maxDev: +maxDev.toFixed(2), meshes };
};

// ---------- driver ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const withTimeout = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`timeout ${what}`)), ms))]);
const NOISE = [/favicon/i, /DevTools/i, /Download the React/i, /AudioContext/i, /autoplay/i, /Failed to load resource.*(\.mp3|\.ogg|\.m4a)/i, /GPU stall due to ReadPixels/i, /GL Driver Message.*Performance/i];

async function run() {
  const port = Number(arg('port', SHARD >= 0 ? PORTS[SHARD % PORTS.length] : PORTS[0]));
  const server = await createServer({ server: { port, watch: null, hmr: false }, logLevel: 'silent' });
  await server.listen();
  const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader', '--disable-dev-shm-usage', '--mute-audio'] });
  const t00 = Date.now();
  for (const world of worlds) {
    const file = `${OUT}${world}${SHARD >= 0 ? `.shard${SHARD}` : ''}.jsonl`;
    let page, errors;
    const open = async () => {
      if (page) await page.close().catch(() => {});
      page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      errors = [];
      page.on('console', (m) => { const t = m.type(); if (t === 'error' || (t === 'warning' && /webgl|gl_|shader|three\./i.test(m.text()))) errors.push(`${t}: ${m.text().slice(0, 240)}`); });
      page.on('pageerror', (e) => errors.push('pageerror: ' + String(e).slice(0, 240)));
      await page.addInitScript(INIT);
      await page.goto(`http://localhost:${port}/?world=${world}&worlds=all`);
      await page.waitForFunction(() => window.porchlight && window.__frame, null, { timeout: 120000, polling: 200 });
      await page.evaluate((S) => { window.__frame(4); window.porchlight.view.scene.traverse((o) => { if (o.isDirectionalLight && o.shadow.map) { o.shadow.mapSize.set(S, S); o.shadow.map.dispose(); o.shadow.map = null; } }); window.__frame(2); }, SHADOW);
    };
    await open();
    let done = 0, flagged = 0; const t0 = Date.now();
    const idx = only ? [Number(only.split(':')[1])] : Array.from({ length: Math.max(0, N - START) }, (_, k) => START + k).filter((i) => SHARD < 0 || i % SHARDS === SHARD);
    for (const i of idx) {
      const p = paramsFor(world, i), rec = { world, i, ...p, flags: [] }, tb = Date.now();
      try {
        errors.length = 0;
        const tv = Date.now();
        const cur = page.viewportSize();
        if (cur.width !== p.vp.w || cur.height !== p.vp.h) await page.setViewportSize({ width: p.vp.w, height: p.vp.h });
        await page.evaluate(() => window.__frame(2));
        rec.tv = Date.now() - tv;
        const res = await withTimeout(page.evaluate(BUILD, p), 240000, 'build'); rec.tb = Date.now() - tb;
        const ev = await withTimeout(page.evaluate(EVAL, { world, cam: p.cam, stuckW: res.stuckW, stuckC: res.stuckC, built: res.built, expectLife: p.mode === 'generate' && res.built >= 8 && world !== 'wildwood' }), 60000, 'eval');
        rec.te = Date.now() - tb;
        rec.flags = ev.flags.map((f) => ({ f: f.f, d: String(f.d).slice(0, 200) }));
        for (const e of errors) if (!NOISE.some((rx) => rx.test(e))) rec.flags.push({ f: e.startsWith('pageerror') ? 'pageerror' : e.startsWith('warning') ? 'console-webgl-warn' : 'console-error', d: e });
        Object.assign(rec, { T: res.T, trender: ev.trender, tp: ev.tp, stats: { acts: res.acts, built: res.built, ...ev.ag, ...ev.perf, meshes: ev.meshes, maxDev: ev.maxDev, img: ev.img } });
        const sample = !rec.flags.length && i % 250 === 0;
        if (rec.flags.length || sample || only) {
          const tag = rec.flags.length ? [...new Set(rec.flags.map((f) => f.f))].slice(0, 2).join('+') : 'sample';
          const name = `${world}-${i}-${tag}.png`;
          await page.screenshot({ path: OUT + name });
          rec.shot = name;
        }
      } catch (e) {
        rec.flags.push({ f: 'harness-error', d: String(e).slice(0, 300) });
        if (/timeout|closed|crash|Target/i.test(String(e))) await open().catch(() => {});
      }
      rec.ms = Date.now() - tb;
      if (rec.flags.length) flagged++;
      appendFileSync(file, JSON.stringify(rec) + '\n');
      done++;
      if (!only && (done % 10 === 0 || done === idx.length)) console.log(`[${world}${SHARD >= 0 ? ' s' + SHARD : ''}] ${done}/${idx.length} flagged ${flagged}  ${(done / ((Date.now() - t0) / 60000)).toFixed(1)} builds/min`);
      if (only) console.log(JSON.stringify(rec, null, 1));
      if (done % 300 === 0) await open();
    }
    console.log(`[${world}] done ${done} builds in ${((Date.now() - t0) / 60000).toFixed(1)} min, flagged ${flagged}`);
    await page.close().catch(() => {});
  }
  console.log(`total ${((Date.now() - t00) / 60000).toFixed(1)} min`);
  await browser.close(); await server.close();
}

// ---------- summary ----------
function summary() {
  const rows = [];
  for (const f of readdirSync(OUT).filter((x) => x.endsWith('.jsonl'))) for (const l of readFileSync(OUT + f, 'utf8').split('\n')) if (l) rows.push(JSON.parse(l));
  const by = new Map();
  for (const r of rows) { const e = by.get(r.world) ?? { n: 0, flagged: 0, ms: 0, flags: new Map(), ex: new Map() }; e.n++; e.ms += r.ms ?? 0; if (r.flags.length) e.flagged++; for (const f of new Set(r.flags.map((x) => x.f))) { e.flags.set(f, (e.flags.get(f) ?? 0) + 1); const l = e.ex.get(f) ?? []; if (l.length < 3) l.push(r); e.ex.set(f, l); } by.set(r.world, e); }
  let md = `# R14 fuzz report\n\nGenerated ${new Date().toISOString().slice(0, 10)} by e2e/r14-fuzz.mjs (reports and shots in ${OUT}).\n\n| world | builds | flagged | builds/min (one process) |\n|---|---|---|---|\n`;
  for (const [w, e] of by) md += `| ${w} | ${e.n} | ${e.flagged} | ${(e.n / (e.ms / 60000)).toFixed(1)} |\n`;
  for (const [w, e] of by) {
    md += `\n## ${w}\n\n`;
    if (!e.flags.size) { md += 'No flags.\n'; continue; }
    md += '| flag | builds | examples (index, detail, shot) |\n|---|---|---|\n';
    for (const [f, c] of [...e.flags].sort((a, b) => b[1] - a[1])) md += `| ${f} | ${c} | ${e.ex.get(f).map((r) => `${r.i}: ${r.flags.find((x) => x.f === f).d.replace(/\|/g, '/').slice(0, 80)} ${r.shot ?? ''}`).join('<br>')} |\n`;
  }
  writeFileSync('docs/qa/r14-fuzz.md', md);
  console.log('wrote docs/qa/r14-fuzz.md');
}

if (has('summary')) summary();
else if (SHARDS > 1 && SHARD < 0 && !only) {
  const kids = Array.from({ length: SHARDS }, (_, s) => spawn('node', [process.argv[1], ...process.argv.slice(2).filter((a) => !a.startsWith('--shard')), `--shard=${s}`], { stdio: 'inherit', env: process.env }));
  await Promise.all(kids.map((k) => new Promise((r) => k.on('exit', r))));
  summary();
} else { await run(); if (SHARD < 0 && !only) summary(); process.exit(0); }
