// The tester swarm (#243): 50 scripted testers (e2e/swarm-testers.mjs), each playing each of the nine worlds 10 times through real mouse, touch and key input.
// Run:    node e2e/swarm.mjs                         TESTERS=1-50 WORLDS=bay,kelp ROUNDS=1-10 JOBS=3 LIMIT_S=540 OUT=/tmp/w/swarm PORT=5231
// Replay: TESTER=17 WORLD=kelp ROUND=3 node e2e/swarm.mjs        (VERBOSE=1 prints each action)
// Prove the checks can fire: node e2e/swarm.mjs selftest
// Report: node e2e/swarm.mjs report        Pictures: node e2e/swarm.mjs sheet world=kelp | tester=17 | group=critic
// Sessions already in <OUT>/results.jsonl are skipped, so a run may be stopped at any time. HOLES=1 adds the inspectors' back-face view (suspects only). On a Mac: CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" (real GPU, no SwiftShader flags).
// Nothing is drawn except for pictures and the holes check: the GL draw calls are dropped (a software frame takes about a second), while three.js still counts draw calls and triangles and picking still works.
// Dev handles (window.porchlight) read state, aim, and set the hour and the starting town; every action is a real click, tap, drag or key.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { AIM, LAYOUT, TOWN_CHECK, HOLES_INSTALL, DOUBLE, keepsGrowing } from './pagekit.mjs';
import { denseTown, riverTown, villageTown } from './fixtures.mjs';
import { TESTERS, ORDER, WORLDS, rngOf, setupOf } from './swarm-testers.mjs';

const OUT = resolve(process.env.OUT ?? '/tmp/w/swarm'), PICS = `${OUT}/pics`, RESULTS = `${OUT}/results.jsonl`;
if (!OUT.startsWith('/tmp') && OUT.startsWith(resolve(new URL('..', import.meta.url).pathname))) throw new Error('OUT must be outside the repository');
const PORT = +(process.env.PORT ?? 5231), JOBS = +(process.env.JOBS ?? 3), LIMIT = +(process.env.LIMIT_S ?? 0) * 1000;
const LIMITS = { calls: 160, triangles: 1_000_000 };
const list = (text, all) => (text ? text.split(',').flatMap((p) => { const [a, b] = p.split('-'); return b === undefined ? [isNaN(+a) ? a : +a] : Array.from({ length: b - a + 1 }, (_, i) => +a + i); }) : all);
const records = () => (existsSync(RESULTS) ? readFileSync(RESULTS, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const keyOf = (r) => `${r.tester}|${r.world}|${r.round}`;

// ------------------------------------------------------------------ report and sheet
if (process.argv[2] === 'report') { report(); process.exit(0); }
if (process.argv[2] === 'sheet') { sheet(process.argv[3] ?? ''); process.exit(0); }

function report() {
  const all = [...new Map(records().map((r) => [keyOf(r), r])).values()];
  if (!all.length) return console.log(`no sessions in ${RESULTS}`);
  const table = (title, key, keys) => {
    console.log(`\n${title.padEnd(12)} sessions  testers  s/session  with-findings`);
    for (const k of keys) { const l = all.filter((r) => key(r) === k); if (l.length) console.log(`${k.padEnd(12)} ${String(l.length).padStart(8)} ${String(new Set(l.map((r) => r.tester)).size).padStart(8)} ${(l.reduce((s, r) => s + r.seconds, 0) / l.length).toFixed(0).padStart(10)} ${String(l.filter((r) => r.findings.length).length).padStart(14)}`); }
  };
  console.log(`${all.length} of 4500 sessions, ${new Set(all.map((r) => r.tester)).size} testers`);
  table('world', (r) => r.world, WORLDS);
  table('group', (r) => r.group, [...new Set(TESTERS.map((t) => t.group))]);
  const by = new Map();
  for (const r of all) for (const f of r.findings) { const k = `${f.kind} | ${f.sig}`; const g = by.get(k) ?? by.set(k, { n: 0, worlds: new Set(), last: 0, ex: null }).get(k); g.n++; g.worlds.add(r.world); g.last = Math.max(g.last, r.round); g.ex ??= { r, f }; }
  const kinds = new Map();
  for (const r of all) for (const kind of new Set(r.findings.map((f) => f.kind))) { const g = kinds.get(kind) ?? kinds.set(kind, { n: 0, sigs: new Set(), last: 0 }).get(kind); g.n++; g.last = Math.max(g.last, r.round); for (const f of r.findings) if (f.kind === kind) g.sigs.add(f.sig); }
  console.log(`\n${'finding kind'.padEnd(16)} sessions  distinct  last round`);
  for (const [kind, g] of [...kinds].sort((a, b) => b[1].n - a[1].n)) console.log(`${kind.padEnd(16)} ${String(g.n).padStart(8)} ${String(g.sigs.size).padStart(9)} ${String(g.last).padStart(11)}`);
  console.log(`\nworst triangles (limit ${LIMITS.triangles})`);
  for (const [name, is] of [['dense towns', (r) => r.setup.town === 'dense'], ['other towns', (r) => r.setup.town !== 'dense']]) {
    const w = all.filter((r) => is(r) && r.metrics.triangles).sort((a, b) => b.metrics.triangles - a.metrics.triangles)[0];
    if (w) console.log(`${name.padEnd(12)} ${String(w.metrics.triangles).padStart(8)}  ${w.world}, ${w.setup.town} town: TESTER=${w.tester} WORLD=${w.world} ROUND=${w.round}`);
  }
  console.log(`\n${'load time'.padEnd(12)} median s  worst s`);
  for (const world of WORLDS) {
    const l = all.filter((r) => r.world === world && r.metrics.load !== undefined).map((r) => r.metrics.load).sort((a, b) => a - b);
    if (l.length) console.log(`${world.padEnd(12)} ${((l[(l.length - 1) >> 1] + l[l.length >> 1]) / 2).toFixed(1).padStart(8)} ${l.at(-1).toFixed(1).padStart(8)}`);
  }
  console.log(`\n${by.size} finding signatures (sessions, worlds, last round, example)`);
  for (const [k, g] of [...by].sort((a, b) => b[1].n - a[1].n)) {
    const { r, f } = g.ex;
    console.log(`\n${g.n}x ${k}\n    worlds: ${[...g.worlds].join(' ')}\n    last round: ${g.last}\n    replay: TESTER=${r.tester} WORLD=${r.world} ROUND=${r.round} node e2e/swarm.mjs   (after: ${f.after})\n    detail: ${f.detail.slice(0, 300)}\n    picture: ${f.picture ?? r.pictures?.[0] ?? '-'}`);
  }
}

function sheet(what) {
  const [k, v] = what.split('=');
  const files = records().filter((r) => !k || String(r[k]) === v).flatMap((r) => r.pictures ?? []).filter((p) => existsSync(p));
  if (!files.length) return console.log('no pictures match; use world=<id>, tester=<n> or group=<name>');
  const dir = `${OUT}/sheet/${(what || 'all').replace('=', '-')}`;
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  for (const f of files.slice(0, 240)) symlinkSync(f, `${dir}/${f.split('/').pop().replace('.jpg', '.png')}`);
  const out = spawnSync('python3', [new URL('./contact-sheet.py', import.meta.url).pathname, dir], { encoding: 'utf8' });
  console.log(out.stdout || out.stderr, `(under ${dir}/sheets)`);
}

// ------------------------------------------------------------------ the page, before the game
/** Drop GL draws unless window.__draw; keep the game's own weather and season picks from the setup. */
const INIT = ([weather, season, blocked]) => {
  window.__draw = false;
  window.__frames = 0;
  const tick = () => { window.__frames++; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  const G = WebGL2RenderingContext.prototype;
  for (const n of ['clear', 'drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) { const f = G[n]; G[n] = function (...a) { if (window.__draw) return f.apply(this, a); }; }
  const ext = G.getExtension;
  G.getExtension = function (n) {
    const e = ext.call(this, n);
    if (e && n === 'WEBGL_multi_draw' && !e.__gated) { e.__gated = true; for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawArraysInstancedWEBGL', 'multiDrawElementsInstancedWEBGL']) { const f = e[k]; if (f) e[k] = (...a) => { if (window.__draw) f.apply(e, a); }; } }
    return e;
  };
  if (blocked) { for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { configurable: true, get() { (window.__blockedAt ??= []).push(new Error().stack.split('\n')[2]?.trim().replace(/https?:\/\/[^/]+/, '').replace(/\?[^:)]*/, '')); throw new DOMException('The operation is insecure.', 'SecurityError'); } }); return; }
  try { if (!localStorage.getItem('porchlight.weather')) localStorage.setItem('porchlight.weather', weather); if (!localStorage.getItem('porchlight.season')) localStorage.setItem('porchlight.season', season); } catch { /* */ }
};

/** In the page: GL draws are on while the next click is handled, and off again after it. */
const drawNextClick = () => addEventListener('click', () => { window.__draw = true; setTimeout(() => { window.__draw = false; }); }, { capture: true, once: true });

/** In the page: cut text and (by touch) small targets on the panels that are up. */
const TEXT = (touch) => {
  const out = [], vw = innerWidth, vh = innerHeight;
  const shown = (e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let n = e; n && n !== document.body; n = n.parentElement) { const s = getComputedStyle(n); if (n.hidden || s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.5) return false; } return true; };
  for (const e of document.querySelectorAll('#tools span, #menu span, #sheet button, #sheet h2, #sheet h3, #sheet b, #clock span, #follow b, #follow small, #follow span, #skypanel button, #skypanel b, #photobar button, #proptray span, #worlds .panel h2, #worlds .panel p, #worlds .go')) {
    if (!shown(e) || !e.textContent.trim()) continue;
    const s = getComputedStyle(e), r = e.getBoundingClientRect();
    if (s.display !== 'inline' && e.scrollWidth > e.clientWidth + 2 && s.overflowX !== 'auto' && s.overflowX !== 'scroll') out.push(`cut text "${e.textContent.slice(0, 30)}" in ${e.closest('[id]')?.id}`);
    else if (!e.closest('#sheet, #menu, #proptray') && (r.left < -1 || r.right > vw + 1 || r.bottom > vh + 1)) out.push(`text off screen "${e.textContent.slice(0, 30)}" in ${e.closest('[id]')?.id}`);
  }
  if (touch) for (const b of document.querySelectorAll('#tools button, #clock button, #morebtn, #menu button, #sheet button, #follow button, #photobar button, #skypanel button, #colours button, #levels button, #proptray button')) {
    if (!shown(b)) continue;
    const r = b.getBoundingClientRect();
    if (Math.min(r.width, r.height) < 30) out.push(`small target ${Math.round(r.width)}x${Math.round(r.height)} "${(b.textContent || b.title).trim().slice(0, 20)}" in ${b.closest('[id]:not(button)')?.id}`);
  }
  return out;
};

/** In the page: walkers and cars that stay on one spot through 45 game seconds while they say they are walking or driving. */
const STUCK = () => {
  const P = window.porchlight, seen = new Map();
  let hour = P.clock.hour;
  for (let s = 0; s <= 180; s++) {
    P.data.update(); P.peds.update(hour, 0.25); P.traffic.update(0.25); hour += 0.006;
    if (s % 20) continue;
    for (const [what, all, moving] of [['resident', P.peds.walkers, 'walk'], ['car', P.traffic.cars, 'drive']]) for (const [k, a] of all) {
      const id = `${what} ${k}`, was = seen.get(id);
      if (a.state !== moving || !Number.isFinite(a.x + a.y)) { seen.set(id, { what, n: -99 }); continue; }
      if (!was) seen.set(id, { what, x: a.x, y: a.y, n: 1 });
      else if (was.n > 0 && Math.hypot(a.x - was.x, a.y - was.y) < 0.02) was.n++;
      else if (was.n > 0) was.n = -99;
    }
  }
  const out = { resident: 0, car: 0, at: [] };
  for (const [id, a] of seen) if (a.n >= 10) { out[a.what]++; out.at.push(`${id} at ${a.x.toFixed(2)},${a.y.toFixed(2)}`); }
  return out;
};

// ------------------------------------------------------------------ the checks `selftest` proves (below): each gives [kind, sig, detail] for what it finds
const textFindings = async (page, touch, where) => (await page.evaluate(TEXT, touch)).map((l) => [l.startsWith('small') ? 'small-target' : 'cut-text', l.replace(/\d+x\d+/, ''), `${where}: ${l}`]);

/** The game's own frames (not the page's: those go on when the game's loop has died) and its clock must move. */
const freezeFindings = async (page, timeout = 20000) => {
  const found = [];
  const f0 = await page.evaluate(() => window.porchlight.renderer.info.render.frame);
  await page.waitForFunction((f0) => window.porchlight.renderer.info.render.frame > f0 + 3, f0, { timeout, polling: 100 }).catch(() => found.push(['freeze', 'no frames', '']));
  const h0 = await page.evaluate(() => { const P = window.porchlight; P.clock.speed = 1; return P.clock.hour; });
  await page.waitForFunction((h) => window.porchlight.clock.hour !== h, h0, { timeout, polling: 100 }).catch(() => found.push(['freeze', 'the clock does not move', '']));
  return found;
};

/** Frostfjord's turf roofs and Lantern Valley's tile ends are open borders by design: the open-roof suspect says nothing there. */
const OPEN_ROOFS = ['frostfjord', 'lantern'];
const townFindings = async (page, centre, world) => {
  const town = await page.evaluate(TOWN_CHECK, centre), found = [];
  if (process.env.VERBOSE) console.log(`   town check ms ${JSON.stringify(town.ms)}`);
  if (town.nan) found.push(['nan', 'NaN in geometry', `${town.nan} geometries`]);
  if (town.walkerOff) found.push(['off-ground', 'resident on illegal ground', `${town.walkerOff} of ${town.walkers} samples`]);
  if (town.carOff) found.push(['off-ground', 'car off the road', `${town.carOff} of ${town.cars} samples`]);
  if (town.floating) found.push(['mesh', `floating part ${town.spots?.find((s) => s.check === 'floating')?.part}`, JSON.stringify(town.spots)]);
  if (town.roofOpen && !OPEN_ROOFS.includes(world)) found.push(['mesh-suspect', `open roof border ${town.spots?.find((s) => s.check === 'roof-open')?.part}`, JSON.stringify(town.spots)]);
  return found;
};

/**
 * The real mouse over the roof of a building that stands, seen at 45 degrees: the game's own hover (the Demolish tool's) must land on that cell, not on the ground behind (#258).
 * The pointer goes on the top of what is drawn over the cell (a steep roof stands well over its floors), and only where the eye can see that spot: a taller house or roof in front means the
 * pointer is on that one, and picking it is right. A rounded den's very top is a point the pointer's ray only grazes, so the pointer may go a little lower,
 * to a pixel whose own ray (the check's, not the game's pick) lands on what is drawn over that cell. The tallest buildings with no taller neighbour first; up to three seen ones are tried. No random numbers: older sessions replay as they did.
 */
const pickFindings = async (page) => {
  const tools = await page.evaluate(() => [window.porchlight.toolbar.tool, !!document.querySelector('#tools button[data-tool="demolish"]')]);
  const cands = await page.evaluate(() => {
    const { grid, occ } = window.porchlight, high = new Array(grid.vertexCount).fill(0);
    for (let q = 0; q < grid.quadCount; q++) { const c = [0, 1, 2, 3].map((k) => grid.quads[q * 4 + k]), top = Math.max(...c.map((v) => occ.floors(v))); for (const v of c) high[v] = Math.max(high[v], top); }
    const out = [];
    for (let v = 0; v < grid.vertexCount; v++) if (!grid.boundary[v] && occ.floors(v) > 0 && occ.floors(v) >= high[v]) out.push([occ.floors(v), Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]), v]);
    return out.sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 12).map((c) => c[2]);
  });
  if (!tools[1] || !cands.length) return [];
  const frames = () => page.evaluate(() => new Promise((r) => { let n = 3; const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); }));
  await page.evaluate(() => { const view = window.porchlight.view, was = view.setHover; window.__setHover = was; view.setHover = (v, ...a) => { window.__hover = v; return was.call(view, v, ...a); }; });
  await page.evaluate(() => document.querySelector('#tools button[data-tool="demolish"]').click());
  const missed = [];
  let hit = false;
  for (const v of cands) {
    if (missed.length >= 3) break;
    const aim = async ([v, place]) => {
      const P = window.porchlight, { grid, occ, view, config } = P, x = grid.positions[v * 2], z = -grid.positions[v * 2 + 1];
      let y = occ.groundY(v) + occ.floors(v) * config.FLOOR_HEIGHT;
      // (the point is on what is drawn there: a steep roof stands well over the floors, and Wildwood's dens are not as tall as theirs)
      const T = await import('/@id/three'), solid = [view.ground, view.sea.shore, P.town.group, ...(P.shells ? [P.shells.pickMesh] : [])];
      const top = new T.Raycaster(new T.Vector3(x, y + 20, z), new T.Vector3(0, -1, 0)).intersectObject(P.town.group, true)[0] ?? (P.shells && new T.Raycaster(new T.Vector3(x, y + 20, z), new T.Vector3(0, -1, 0)).intersectObject(P.shells.pickMesh, true)[0]);
      if (top) y = new URLSearchParams(location.search).get('world') === 'wildwood' ? top.point.y : Math.max(y, top.point.y);
      if (place) { view.follow.on = false; view.controls.target.set(x, y, z); view.camera.position.set(x, y + 6, z + 6); view.controls.update(); }
      if (place) return null;
      view.camera.updateMatrixWorld();
      const dom = view.renderer.domElement, r = dom.getBoundingClientRect(), ray = new T.Raycaster();
      const pixel = (h) => { const p = new P.V3(x, h, z).project(view.camera); return [Math.round(((p.x + 1) / 2) * r.width + r.left), Math.round(((1 - p.y) / 2) * r.height + r.top)]; };
      // (does the ray through that very pixel meet a building first, over this cell? Else it misses the spot, or something else stands in front)
      const onIt = ([px, py]) => { ray.setFromCamera(new T.Vector2(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1), view.camera); const h = ray.intersectObjects(solid, true)[0]; return !!h && h.object !== view.ground && h.object !== view.sea.shore && Math.hypot(h.point.x - x, h.point.z - z) < 0.17 * config.LATTICE_EDGE; };
      // (nothing drawn over the cell, or nothing to be hit at all: aim where the floors are, and let the miss be reported)
      const at = top ? [0, 0.04, 0.1, 0.18, 0.3].map((d) => pixel(y - d)).find(onIt) : pixel(y);
      return at && document.elementFromPoint(...at) === dom ? [...at, top ? `drawn top ${top.point.y.toFixed(2)}` : 'NOTHING DRAWN over the cell'] : null;
    };
    await page.evaluate(aim, [v, true]);
    // (the view glides up to the height of what is under it: the point is read only once the camera has stopped)
    await page.evaluate(() => new Promise((done) => { let was, still = 0, n = 600; const f = () => { const p = window.porchlight.view.camera.position; still = was && p.distanceTo(was) < 0.002 ? still + 1 : 0; was = p.clone(); if (still >= 5 || !n--) done(); else requestAnimationFrame(f); }; f(); }));
    const at = await page.evaluate(aim, [v, false]);
    if (!at) continue;
    await frames();
    await page.mouse.move(at[0] + 8, at[1]);
    await page.evaluate(() => { window.__hover = undefined; });
    await page.mouse.move(at[0], at[1]);
    await frames();
    const got = await page.evaluate(() => window.__hover);
    if (got === v) { hit = true; break; }
    // (was the building in the pick meshes at that moment, or did the check aim into the air? A straight ray down the cell now, and what the pointer's own ray hits)
    const why = await page.evaluate(async ([v, px, py]) => {
      const P = window.porchlight, { grid, view } = P, T = await import('/@id/three'), meshes = [P.town.group, ...(P.shells ? [P.shells.pickMesh] : [])];
      const down = new T.Raycaster(new T.Vector3(grid.positions[v * 2], 60, -grid.positions[v * 2 + 1]), new T.Vector3(0, -1, 0)).intersectObjects(meshes, true)[0];
      const r = view.renderer.domElement.getBoundingClientRect(), ray = new T.Raycaster();
      ray.setFromCamera(new T.Vector2(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1), view.camera);
      const hit = ray.intersectObjects([view.ground, view.sea.shore, ...meshes], true)[0];
      return `straight down ${down ? down.point.y.toFixed(2) : 'misses the meshes'}, pointer ray ${hit ? `${hit.object === view.ground ? 'ground' : hit.object === view.sea.shore ? 'shore' : 'building'} at ${hit.point.y.toFixed(2)}` : 'hits nothing'}, pick ${P.pick(px, py)}`;
    }, [v, at[0], at[1]]);
    missed.push(`roof of ${v} at ${at[0]},${at[1]}: picked ${got} (at aim: ${at[2]}; after: ${why})`);
  }
  await page.mouse.move(1, 1);
  await page.evaluate((t) => { const view = window.porchlight.view; view.setHover = window.__setHover; document.querySelector(`#tools button[data-tool="${t}"]`)?.click(); view.setHover(-1, 0); }, tools[0]);
  return !hit && missed.length ? [['pick', 'the pointer on a building picks another cell', missed.join('; ')]] : [];
};

const stuckFindings = async (page) => {
  const stuck = await page.evaluate(STUCK), found = [];
  if (stuck.resident) found.push(['stuck', 'resident walking on the spot for 45 s', stuck.at.join('; ')]);
  if (stuck.car) found.push(['stuck', 'car driving on the spot for 45 s', stuck.at.join('; ')]);
  return found;
};

/** Six times the same town, garbage collected before each sample: heap, geometries and textures must not keep growing (the first round fills caches). */
const growthFindings = async (page, cdp) => {
  const rows = [];
  for (let c = 0; c < 6; c++) {
    await page.evaluate(() => { window.porchlight.resetMap(4242); window.porchlight.generate(4242); });
    await page.evaluate(() => new Promise((r) => { let n = 8; const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); }));
    for (let i = 0; i < 2; i++) await cdp.send('HeapProfiler.collectGarbage'); // (twice: what a first pass only lets go of)
    rows.push({ heap: (await cdp.send('Runtime.getHeapUsage')).usedSize / 1e6, ...(await page.evaluate(() => { const m = window.porchlight.renderer.info.memory; return { geometries: m.geometries, textures: m.textures }; })) });
  }
  const found = [['heap', 8], ['geometries', 8], ['textures', 2]].filter(([key, slack]) => keepsGrowing(rows.slice(1).map((r) => r[key]), slack)).map(([key]) => ['growth', `${key} keeps growing`, rows.map((r) => Math.round(r[key])).join(' ')]);
  return { rows, found };
};

/** The town `c` reaches the autosave, and is the town again after a reload. */
const reloadFindings = async (page, c, world, ready, timeout = 90000) => {
  const found = [], key = `porchlight.${world}.town`, asked = Date.now(); // (a heavy town takes several seconds to load, encode and write in software GL)
  const saved = await page.waitForFunction(([c, k]) => localStorage.getItem(k) === c, [c, key], { timeout, polling: 200 }).catch(() => null);
  const seconds = +((Date.now() - asked) / 1000).toFixed(1);
  if (!saved) found.push(['autosave', 'autosave is not the town 90 s after the last change', await page.evaluate(([c, k]) => `town ${c.length} chars, saved ${localStorage.getItem(k)?.length}: ${c.slice(0, 60)} / ${localStorage.getItem(k)?.slice(0, 60)}`, [c, key])]);
  else {
    if (seconds > 20) found.push(['autosave-slow', 'autosave took over 20 s to reach storage', `${seconds} s (software GL: measure on a real machine)`]);
    const where = () => page.evaluate(() => `${location.search} saved world ${localStorage.getItem('porchlight.world')}, page "${document.title}"`);
    const before = await where();
    await page.reload(); await ready();
    const now = await page.evaluate(() => window.porchlight.share.code());
    if (process.env.VERBOSE) console.log(`   reload: before ${before}; after ${await where()}`);
    if (now !== c) found.push(['lost-town', 'town after a reload differs', `${c.slice(0, 80)} -> ${now.slice(0, 80)} (before: ${before}; after: ${await where()})`]);
  }
  return { seconds, found };
};

/** In the page: what stands on every vertex (floors, road, river, pier, tree, field, height of land), as one string. */
const CELLS = () => { const { occ, grid, planted, fields } = window.porchlight, out = []; for (let v = 0; v < grid.vertexCount; v++) out.push([occ.floors(v), +occ.hasRoad(v), +occ.hasRiver(v), +occ.hasPier(v), +planted.has(v), +fields.has(v), grid.terrain[v]].join()); return out.join(';'); };

// ------------------------------------------------------------------ one session
async function session(browser, base, tester, world, round, at = {}) {
  const t0 = Date.now(), setup = setupOf(tester, world, round), rng = rngOf(`play|${tester.id}|${world}|${round}`);
  const rec = { tester: tester.id, group: tester.group, world, round, setup, seconds: 0, actions: [], findings: [], metrics: {}, code: '', pictures: [] };
  const name = `t${String(tester.id).padStart(2, '0')}-${world}-r${round}`;
  // (the setup is in every picture's name, which is its caption on a contact sheet)
  const tag = (hour) => `${name}-${hour}h-${setup.weather}-${setup.season}-${setup.town}-${setup.width}x${setup.height}`;
  let context, page, cdp, after = 'load', errors = [], lost = 0, worstTaken = false, expectDialog = false;
  const log = (s) => { if (process.env.VERBOSE) console.log(`   ${((Date.now() - t0) / 1000).toFixed(1)}s ${s}`); };
  const find = async (kind, sig, detail) => {
    sig = String(sig).replace(/https?:\/\/[^\s)'"]+/g, '<url>').replace(/-?\d+(\.\d+)?/g, 'N').slice(0, 160);
    if (rec.findings.some((f) => f.kind === kind && f.sig === sig)) return;
    const f = { kind, sig, detail: String(detail).slice(0, 600), after };
    rec.findings.push(f); log(`FINDING ${kind}: ${detail}`);
    if (!worstTaken) { worstTaken = true; f.picture = await picture('worst'); }
  };

  const report_ = async (found) => { for (const f of found) await find(...f); };
  const ev = (fn, arg) => page.evaluate(fn, arg);
  const frames = (n = 2) => ev((n) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); }), n);
  const picture = async (label, hour = setup.hour) => {
    const path = `${PICS}/${tag(hour)}-${label}.jpg`;
    try {
      // (no GL draw ran until now, so the shadow map is asked for again)
      await page.evaluate(() => { const P = window.porchlight; P?.town.flush(); if (P) P.renderer.shadowMap.needsUpdate = true; window.__draw = true; return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); });
      await page.evaluate(() => { window.__draw = false; });
      for (const quality of [60, 45, 32, 20]) if ((await page.screenshot({ path, type: 'jpeg', quality, scale: 'css', timeout: 60000 })).length < 150_000) break;
      rec.pictures.push(path);
      return path;
    } catch (e) { log(`picture failed: ${String(e).split('\n')[0]}`); return undefined; }
  };

  /** Every vertex with something on it: [v, weight]. */
  const standing = () => ev(() => { const { occ, grid, planted, fields } = window.porchlight, out = []; for (let v = 0; v < grid.vertexCount; v++) { const w = occ.floors(v) > 0 ? 3 : +(occ.hasRoad(v) || occ.hasRiver(v) || occ.hasPier(v)) || (planted.has(v) || fields.has(v) ? 0.3 : 0); if (w) out.push([v, w]); } return out; });
  /** The pictures a person judges: the game's own opening tilt and distance over what this tester built (or else the town), at the session's hour, weather and season, with the interface as it is. */
  const shots = async (opening, start) => {
    const now = await standing(), had = new Set(start.map(([v]) => v)), added = now.filter(([v]) => !had.has(v));
    const centre = await ev((l) => {
      const { grid } = window.porchlight, at = (v) => [grid.positions[v * 2], grid.positions[v * 2 + 1]];
      let best = null, score = -1;
      for (const [v] of l) { const [x, y] = at(v), n = l.reduce((s, [u, w]) => s + (Math.hypot(at(u)[0] - x, at(u)[1] - y) < 4 ? w : 0), 0); if (n > score) { best = v; score = n; } }
      return best;
    }, added.length ? added : now);
    const settle = async (hour) => {
      await ev(([hour, w, s]) => { const P = window.porchlight; P.sky.picks.weather = w; P.sky.picks.season = s; P.clock.hour = hour; P.peds.reset(hour); P.clock.speed = 1; }, [hour, setup.weather, setup.season]);
      await page.waitForTimeout(4000); // (rain, fog and snow ease in; people set out)
      await ev((hour) => { const P = window.porchlight; P.clock.speed = 0; P.clock.hour = hour; }, hour);
    };
    /** `far` scales the opening distance; `pitch` (below level) replaces the opening tilt. */
    const view = (far, pitch) => ev(([centre, opening, touch, far, pitch]) => {
      const P = window.porchlight, { grid, occ, view } = P, T = view.controls.target;
      const [ox, oy, oz] = opening.off, flat = Math.hypot(ox, oz), len = Math.hypot(flat, oy), tilt = pitch ?? Math.atan2(oy, flat);
      const d = pitch === undefined ? Math.min(view.controls.maxDistance, len * far * (touch ? innerHeight / opening.h : 1)) : 6.5;
      view.follow.on = true;
      if (centre === null) T.set(0, 0, 0); else T.set(grid.positions[centre * 2], occ.groundY(centre), -grid.positions[centre * 2 + 1]);
      view.camera.position.set(T.x + (ox / flat) * Math.cos(tilt) * d, T.y + Math.sin(tilt) * d, T.z + (oz / flat) * Math.cos(tilt) * d);
      view.controls.update(); view.camera.updateMatrixWorld();
    }, [centre, opening, setup.touch, far, pitch]);
    const take = async (label, far, pitch, hour) => { await view(far, pitch); await frames(40); await picture(label, hour); };
    const judged = ['critic', 'inspector'].includes(tester.group);
    await settle(setup.hour);
    await take('play', 1);
    if (judged) { await take('street', 1, 0.25); await take('far', 2.2); }
    if (tester.group === 'inspector') { await settle(22); await take('night', 1, undefined, 22); }
    await ev(() => { window.porchlight.clock.speed = 1; });
  };

  const open = async () => {
    context = await browser.newContext({ viewport: { width: setup.width, height: setup.height }, hasTouch: setup.touch, isMobile: setup.touch, deviceScaleFactor: 1, acceptDownloads: true });
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await context.addInitScript(INIT, [setup.weather, setup.season, setup.blocked]);
    page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(`pageerror ${e.stack ? String(e.stack).split('\n').slice(0, 3).join(' ') : e}`));
    page.on('crash', () => errors.push('page crashed'));
    page.on('dialog', (d) => { if (!expectDialog) errors.push(`a dialog opened: ${d.message()}`); void d.dismiss(); });
    cdp = await context.newCDPSession(page);
  };
  const ready = async (timeout = 90000) => {
    await page.waitForFunction(() => window.porchlight && !document.querySelector('#splash, #worlds'), null, { timeout, polling: 100 });
    await frames(3);
  };

  // ---- input
  const press = async (sel, timeout = 30000) => { const l = page.locator(sel).first(); await (setup.touch ? l.tap({ timeout }) : l.click({ timeout })); }; // (a tap returns when its handler has: Generate on a heavy town takes seconds in software GL)
  const touch = (type, pts = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const tap = (x, y) => (setup.touch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
  const removeAt = async (x, y) => {
    if (!setup.touch) return page.mouse.click(x, y, { button: 'right' });
    await touch('touchStart', [[x, y]]); await page.waitForTimeout(650); await frames(1); await touch('touchEnd');
  };
  /** Fingers stand still before they lift: an injected swipe otherwise counts as a fling, and Chromium takes the next tap, on a button too, as the one that stops it. */
  const rest = async (pts) => { await page.waitForTimeout(100); await touch('touchMove', pts); };
  const drag = async (x, y, dx, dy, steps = 5) => {
    if (setup.touch) { await touch('touchStart', [[x, y]]); for (let i = 1; i <= steps; i++) await touch('touchMove', [[x + (dx * i) / steps, y + (dy * i) / steps]]); await rest([[x + dx, y + dy]]); await touch('touchEnd'); } else { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps }); await page.mouse.up(); }
  };
  const pinch = async (from, to) => {
    const cx = setup.width / 2, cy = setup.height / 2, at = (r) => [[cx - r, cy], [cx + r, cy]];
    await touch('touchStart', at(from)); for (let i = 1; i <= 5; i++) await touch('touchMove', at(from + ((to - from) * i) / 5)); await touch('touchEnd');
  };
  const zoom = async (dir, times = 1) => { for (let i = 0; i < times; i++) { if (setup.touch) await pinch(dir < 0 ? 40 : 160, dir < 0 ? 160 : 40); else { await page.mouse.move(setup.width / 2, setup.height / 2); await page.mouse.wheel(0, dir * 400); } } await frames(2); };

  // ---- state
  const code = () => ev(() => window.porchlight.share.code());
  const saved = async () => { await ev(() => window.porchlight.share.changed()); await page.waitForFunction(async (k) => localStorage.getItem(k) === (await window.porchlight.share.code()), `porchlight.${world}.town`, { timeout: 30000, polling: 300 }); };
  const built = () => ev(() => { const { occ, grid, stories } = window.porchlight; let n = 0; for (let v = 0; v < grid.vertexCount; v++) n += occ.floors(v) + +occ.hasRoad(v) + +occ.hasRiver(v) + +occ.hasPier(v); return n; });
  /** Vertices passing `test` (body over v, occ, grid, P, nbrs), nearest the middle of the view first, then shuffled a little. */
  const spots = (test, near = -1, max = 12) => ev(([test, near, max]) => {
    const P = window.porchlight, { grid, occ, view } = P, f = new Function('P', 'v', 'occ', 'grid', 'nbrs', test);
    const nbrs = Array.from({ length: grid.vertexCount }, () => []);
    for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + ((k + 1) % 4)]; if (!nbrs[a].includes(b)) nbrs[a].push(b); if (!nbrs[b].includes(a)) nbrs[b].push(a); }
    const c = near < 0 ? [view.controls.target.x, -view.controls.target.z] : [grid.positions[near * 2], grid.positions[near * 2 + 1]], out = [];
    for (let v = 0; v < grid.vertexCount; v++) if (!grid.boundary[v] && f(P, v, occ, grid, nbrs)) out.push([Math.hypot(grid.positions[v * 2] - c[0], grid.positions[v * 2 + 1] - c[1]), v]);
    return out.sort((a, b) => a[0] - b[0]).slice(0, max).map((x) => x[1]);
  }, [test, near, max]);
  const lookAt = (v, far = 1) => ev(([v, far]) => { const { grid, occ, view } = window.porchlight, x = grid.positions[v * 2], z = -grid.positions[v * 2 + 1], g = occ.groundY(v), d = 9 * far; view.follow.on = false; view.camera.position.set(x, g + d, z + d * 0.62); view.controls.target.set(x, g, z); view.controls.update(); view.camera.updateMatrixWorld(); }, [v, far]);
  const cellState = (v) => ev((v) => { const { occ, planted, fields, grid } = window.porchlight; let solid = 0; for (let l = 0; l < occ.floors(v); l++) solid += +occ.solid(v, l); return JSON.stringify([occ.floors(v), solid, occ.hasRoad(v), occ.hasRiver(v), occ.hasPier(v), planted.has(v), fields.has(v), occ.groundY(v), grid.terrain[v], occ.tubeMask(v)]); }, v);
  /** Some vertex of `list` that can be aimed at on screen: [v, x, y], else null. */
  const aimAt = async (cands, level = 'top') => {
    const order = [...cands].sort(() => rng() - 0.5);
    for (const v of order.slice(0, 5)) { const p = await ev(AIM, [v, level]); if (p) return [v, ...p]; }
    return null;
  };
  const tools = async () => page.$$eval('#tools button', (b) => b.map((x) => x.dataset.tool));
  let toolList = [];
  const select = async (t) => {
    if (!toolList.includes(t)) return false;
    if (!setup.touch && rng() < 0.3) await page.keyboard.press({ house: '1', shop: '2', road: '3', pier: '4', river: '5', tree: '6', raise: '7', lower: '8', paint: '9', demolish: 'x', props: 'o', field: '0', bridge: '0' }[t]);
    else await press(`#tools button[data-tool="${t}"]`);
    let ok = await ev((t) => window.porchlight.toolbar.tool === t, t);
    if (!ok) { await page.waitForTimeout(400); await press(`#tools button[data-tool="${t}"]`); await frames(1); ok = await ev((t) => window.porchlight.toolbar.tool === t, t); }
    if (!ok) await find('input-ignored', `tool ${t} not selected`, `pressing the ${t} button left another tool`);
    return ok;
  };
  const layout = async (where) => {
    await frames(2); await page.waitForTimeout(220); // (the panels' own 150 ms transitions)
    await ev(() => document.getAnimations().forEach((a) => a.effect?.getTiming().iterations !== Infinity && a.finish())); // (a slide-in that starts again on rotating is mid-way for a few slow frames: that is not a panel off the screen)
    for (const l of await ev(LAYOUT)) await find('layout', l.replace(/\[.*\]/, ''), `${where}: ${l} at ${setup.width}x${setup.height}`);
    await report_(await textFindings(page, setup.touch, `${where} at ${setup.width}x${setup.height}`));
  };
  /** A phone's menu is a sheet that covers its own button: Back closes it there, Escape at a desk. */
  const closeMenu = () => (setup.touch ? ev(() => history.back()) : page.keyboard.press('Escape'));
  /** Back to the plain game: whatever is open is closed the way a player would. */
  const clear = async () => {
    // (photo mode first: it hides whatever is open behind it, menu and sheet alike, and those are there again once it is left)
    for (let i = 0; i < 4; i++) {
      const up = await ev(() => (document.body.classList.contains('photo') ? '#photobar button.go' : document.querySelector('#sheet') ? '#sheet header button' : document.querySelector('#menu.open') ? '#morebtn' : document.querySelector('#skypanel:not([hidden])') ? '#skypanel button.x' : document.querySelector('#follow:not([hidden])') ? '#follow button' : null));
      if (!up) return;
      if (up === '#morebtn') await closeMenu(); else await press(up);
      await frames(2); await page.waitForTimeout(80);
    }
    await find('stuck-panel', 'panel would not close', await ev(() => [...document.body.children].map((e) => e.id).join(' ')));
  };
  const menu = async (item) => { await press('#morebtn'); await press(`#menu-${item}`); await frames(2); };
  const twice = async (item) => { await press('#morebtn'); await press(`#menu-${item}`); await press(`#menu-${item}`); await frames(3); };
  const hasItem = (id) => ev((id) => !!document.querySelector(`#menu-${id}`), id);

  /** After a swipe the view glides on, and zoomed in it glides up to the height of what is under it: a spot aimed at during the glide is somewhere else when the tap lands (frames are slow here). */
  // (judged from one drawn frame to the next: between two polls no frame may have run at all, and nothing moving then means nothing)
  const rested = () => page.waitForFunction(() => { const P = window.porchlight, f = P.renderer.info.render.frame, p = P.view.camera.position, was = window.__at; if (was && f < was[3] + 2) return false; window.__at = [p.x, p.y, p.z, f]; return !!was && Math.hypot(p.x - was[0], p.y - was[1], p.z - was[2]) < 0.003; }, null, { timeout: 8000, polling: 120 }).catch(() => {});
  /** One build or remove at a spot, checked: the cell must change. */
  const edit = async (tool, test, { level = 'top', remove = false, near = -1, check = true } = {}) => {
    if (!(await select(tool))) return -1;
    let cands = await spots(test, near);
    if (!cands.length) return -1;
    await ev(() => { delete window.__at; });
    await rested();
    let hit = await aimAt(cands, level);
    if (!hit) { await lookAt(cands[0]); await frames(2); await ev(() => { delete window.__at; }); await rested(); hit = await aimAt(cands, level); }
    if (!hit) return -1;
    const [v, x, y] = hit, before = await cellState(v);
    const eats = await ev(([x, y]) => { const P = window.porchlight; return P.follow.key >= 0 || P.stories.list.some((s) => { const p = new P.V3(s.x, s.y + 0.25, s.z).project(P.view.camera), r = P.renderer.domElement.getBoundingClientRect(); return Math.hypot(((p.x + 1) / 2) * r.width + r.left - x, ((1 - p.y) / 2) * r.height + r.top - y) < 60; }); }, [x, y]); // (a tap there plays a scene or ends a follow)
    const all = check ? await ev(CELLS) : '';
    await (remove ? removeAt : tap)(x, y);
    await frames(1);
    const followed = await ev(() => window.porchlight.follow.key >= 0); // (a finger follows a resident from a little further than AIM keeps clear)
    if (check && !eats && !followed && (await cellState(v)) === before) {
      await page.waitForTimeout(400); await frames(2);
      if ((await cellState(v)) === before) {
        const was = all.split(';'), other = (await ev(CELLS)).split(';').flatMap((c, u) => (c === was[u] ? [] : [u])); // (a tap that built elsewhere is another matter than one that did nothing)
        await find('tap-no-effect', `${remove ? 'remove' : 'tap'} with ${tool} changed nothing`, `vertex ${v} at ${x},${y} stayed ${before}; the pointer there now picks ${await ev(([x, y]) => window.porchlight.pick(x, y), [x, y])}; changed instead: ${other.slice(0, 8).join(' ') || 'nothing'}`);
      }
    }
    return v;
  };

  const HOUSE = "return occ.buildable(v) && occ.canAdd(v, 'house') && !occ.hasRoad(v) && !occ.hasRiver(v) && !P.planted.has(v) && !occ.tubeMask(v) && occ.floors(v) === 0;";
  const ROAD = "return occ.canAdd(v, 'road') && occ.floors(v) === 0 && !occ.shallow(v) && !occ.hasRoad(v) && !occ.hasRiver(v) && !occ.tubeMask(v);";
  const BUILT = 'return occ.floors(v) > 0;';

  const ACTIONS = {
    async build() {
      const t = rng() < (tester.shop ?? 0.2) ? 'shop' : rng() < 0.25 ? 'road' : 'house';
      if (t === 'shop' && !toolList.includes('shop')) return 'no shop';
      await edit(t, t === 'road' ? ROAD : HOUSE, { check: t === 'house' }); // (roads and shops have rules of their own on slopes and islands)
      return t;
    },
    async stack() {
      const v = await edit('house', `${BUILT}`, { check: false });
      for (let i = 0; v >= 0 && i < 1 + rng.int(4); i++) { const p = await ev(AIM, [v, 'top']); if (!p) break; await tap(...p); await frames(1); }
    },
    async street() {
      let at = await edit('road', ROAD, { check: false });
      for (let i = 0; at >= 0 && i < 3 + rng.int(6); i++) at = await edit('road', `return nbrs[v].includes(${at}) && ${ROAD.slice(7)}`, { near: at, check: false });
    },
    async water() {
      const tool = rng() < 0.5 ? 'river' : 'pier';
      let at = await edit(tool, tool === 'river' ? "return occ.canAdd(v, 'river') && occ.floors(v) === 0 && !occ.hasRoad(v) && !occ.hasRiver(v);" : "return occ.canAdd(v, 'pier') && !occ.hasPier(v) && occ.floors(v) === 0;", { level: 'ground', check: false });
      for (let i = 0; at >= 0 && i < 4; i++) at = await edit(tool, `return nbrs[v].includes(${at}) && occ.canAdd(v, '${tool}') && !occ.has${tool === 'river' ? 'River' : 'Pier'}(v) && occ.floors(v) === 0;`, { level: 'ground', near: at, check: false });
    },
    async terrain() {
      const up = rng() < 0.65, t = up ? 'raise' : 'lower';
      let v = await edit(t, 'return grid.terrain[v] === 0 && !occ.hasRiver(v);', { level: 'ground', check: false });
      for (let i = 0; v >= 0 && i < rng.int(5); i++) { const p = await ev(AIM, [v, 'ground']); if (!p) break; await (rng() < 0.8 ? tap : removeAt)(...p); await frames(2); }
    },
    async remove() { await edit(rng() < 0.6 ? 'demolish' : 'house', BUILT, { remove: rng() < 0.6, check: true }); },
    async plant() { await edit(toolList.includes('field') && rng() < 0.4 ? 'field' : 'tree', 'return occ.buildable(v) && occ.floors(v) === 0 && !occ.hasRoad(v) && !occ.hasRiver(v) && !P.planted.has(v);', { level: 'ground', check: false }); },
    async bridge() {
      if (!(await select('bridge'))) return 'no bridges here';
      for (let i = 0; i < 2; i++) { const hit = await aimAt(await spots('return grid.terrain[v] === 0 && nbrs[v].some((n) => grid.terrain[n] !== 0);', -1, 60), 'ground'); if (hit) await tap(hit[1], hit[2]); await frames(2); }
    },
    async prop() {
      if (!(await select('props'))) return 'no props here';
      const n = await page.locator('#proptray button').count();
      if (!n) return;
      await press(`#proptray button >> nth=${rng.int(n)}`);
      const hit = await aimAt(await spots(rng() < 0.4 ? 'return grid.terrain[v] === 0 && nbrs[v].some((n) => grid.terrain[n] !== 0);' : 'return grid.terrain[v] === 0 && occ.floors(v) === 0 && !occ.hasRoad(v);', -1, 30), 'ground');
      if (hit) await tap(hit[1], hit[2]);
      await frames(2); await layout('prop tray');
      const at = await ev(() => { const P = window.porchlight, s = P.stories.list[0]; if (!s) return null; const p = new P.V3(s.x, s.y + 0.25, s.z).project(P.view.camera), r = P.renderer.domElement.getBoundingClientRect(); const x = ((p.x + 1) / 2) * r.width + r.left, y = ((1 - p.y) / 2) * r.height + r.top; return document.elementFromPoint(x, y) === P.renderer.domElement ? [x, y] : null; });
      await select('house');
      if (at) await tap(...at); // (plays its scene)
    },
    async paint() {
      if (!(await select('paint'))) return;
      const n = await page.locator('#colours button[data-family]').count();
      if (n) await press(`#colours button[data-family] >> nth=${rng.int(n)}`);
      await edit('paint', BUILT, { check: false });
    },
    async name(text) {
      if (!(await select('paint')) || !(await page.locator('#tagbtn').isVisible())) return;
      await press('#tagbtn');
      const hit = await aimAt(await spots(BUILT), 'top');
      if (hit) await tap(hit[1], hit[2]);
      await frames(2);
      if (await page.locator('#sheet').count()) {
        await layout('name card');
        const input = page.locator('#sheet input');
        if (await input.count()) { await input.fill(text ?? rng.of(['Rose Cottage', 'The Snug', 'Ada'])); await input.press('Enter'); } else await press(`#sheet .row button >> nth=${rng.int(3)}`);
      }
      await clear();
      if (await page.locator('#tagbtn').isVisible() && (await page.locator('#tagbtn').getAttribute('aria-pressed')) === 'true') await press('#tagbtn');
      // (the name label itself: the pointer on the named house, a finger's tap with the paint tool)
      if (hit) { await (setup.touch ? tap(hit[1], hit[2]) : page.mouse.move(hit[1], hit[2])); await frames(2); await layout('name label'); }
    },
    async camera() {
      const k = rng.int(4), cx = setup.width / 2, cy = setup.height / 2, n = await built();
      if (k < 2) { let dx = (rng() - 0.5) * setup.width * 0.7; const dy = (rng() - 0.5) * 120; if (Math.hypot(dx, dy) < 30) dx = dx < 0 ? -30 : 30; await drag(cx, cy, dx, dy); } // (a swipe inside the tap slop, 12 px, is a tap: it builds)
      else if (k === 2) await zoom(rng() < 0.6 ? -1 : 1);
      else if (setup.touch) { await touch('touchStart', [[cx - 60, cy], [cx + 60, cy]]); for (let i = 1; i <= 5; i++) await touch('touchMove', [[cx - 60 + i * 8, cy - i * 16], [cx + 60 - i * 8, cy + i * 16]]); await rest([[cx - 20, cy - 80], [cx + 20, cy + 80]]); await touch('touchEnd'); } else await zoom(-1, 2);
      await frames(2);
      if ((await built()) !== n) await find('gesture-edited', 'a camera gesture built or removed', `kind ${k}: ${n} -> ${await built()}`);
    },
    async zoomlimit() {
      for (const dir of [-1, 1]) {
        await zoom(dir, setup.touch ? 6 : 14); await page.waitForTimeout(300);
        const c = await ev(() => { const { view } = window.porchlight; const d = view.camera.position.distanceTo(view.controls.target); return { d, min: view.controls.minDistance, max: view.controls.maxDistance, y: view.camera.position.y }; });
        if (!(c.d >= c.min * 0.9 && c.d <= c.max * 1.1 && c.y > 0)) await find('zoom-limit', `camera out of its limits zooming ${dir < 0 ? 'in' : 'out'}`, JSON.stringify(c));
        if (tester.group === 'inspector' && rng() < 0.3) await picture(dir < 0 ? 'zoomin' : 'zoomout');
      }
      await zoom(-1, 3);
    },
    async follow() {
      const at = await ev((k) => { const P = window.porchlight, r = P.renderer.domElement.getBoundingClientRect(), out = []; for (const a of P.peds.actors()) { const p = new P.V3(a.x, 0.07 + a.z + 0.14, -a.y).project(P.view.camera); const x = ((p.x + 1) / 2) * r.width + r.left, y = ((1 - p.y) / 2) * r.height + r.top; if (p.z < 1 && x > 0 && y > 0 && x < innerWidth && y < innerHeight && document.elementFromPoint(x, y) === P.renderer.domElement) out.push([x, y]); } return out.length ? out[Math.floor(k * out.length)] : null; }, rng());
      if (!at) return 'nobody in sight';
      await tap(...at); await frames(6);
      if (await ev(() => window.porchlight.follow.key >= 0)) { await layout('follow card'); await page.waitForTimeout(500); }
      await clear();
    },
    async clock() {
      const t = rng.of(['Pause', 'Normal speed', 'Fast']);
      const want = { Pause: 0, 'Normal speed': 1, Fast: 4 }[t];
      await press(`#clock button[title="${t}"]`);
      let s = await ev(() => window.porchlight.clock.speed);
      if (s !== want) { await page.waitForTimeout(400); await press(`#clock button[title="${t}"]`); s = await ev(() => window.porchlight.clock.speed); }
      if (s !== want) await find('input-ignored', `clock button ${t}`, `speed is ${s}`);
    },
    async weather() {
      await menu('sky');
      await press(`#skypanel [data-pick="${rng.of(['auto', 'clear', 'rain', 'fog'])}"]`);
      await press(`#skypanel [data-pick="${rng.of(['spring', 'summer', 'autumn', 'winter'])}"]`);
      await layout('weather panel'); await clear();
      await ev((h) => { window.porchlight.clock.hour = h; }, rng.of([0, 6, 9, 12, 18.5, 21]));
      await frames(3);
    },
    async photo() {
      await menu('photo');
      if (!(await ev(() => document.body.classList.contains('photo')))) return find('input-ignored', 'photo mode did not start', '');
      const n = await page.locator('#photobar .row button').count();
      for (let i = 0; i < 2; i++) { const k = rng.int(n - 2); await press(`#photobar .row button >> nth=${k}`); }
      await layout('photo mode');
      if (rng() < 0.3) await tap(setup.width / 2, setup.height / 3);
      if (rng() < 0.15 && tester.group !== 'breaker') {
        // (the picture is drawn inside the click, so only that is drawn: see `towns`. An undrawn canvas still saves, as a blank PNG of about 0.02 bytes a pixel against 0.6)
        await ev(drawNextClick);
        const d = page.waitForEvent('download', { timeout: 60000 }).catch(() => null);
        await page.locator('#photobar .row button').nth(n - 2).click({ timeout: 45000 });
        const file = await (await d)?.path(), png = file ? readFileSync(file) : null, perPixel = png ? png.length / (png.readUInt32BE(16) * png.readUInt32BE(20)) : 0;
        if (perPixel < 0.08) await find('photo-save', png ? 'Save gave a blank picture' : 'Save gave no picture', png ? `${png.length} bytes, ${perPixel.toFixed(3)} a pixel` : '');
      }
      await clear();
    },
    async menu() {
      const items = (await page.$$eval('#menu button', (b) => b.map((x) => x.dataset.item))).filter((i) => !['worlds', 'generate', 'reset'].includes(i));
      const id = rng.of(items);
      await menu(id); await layout(`menu ${id}`); await clear();
      if (rng() < 0.4) { // closing the menu by a tap on the island must not also build there
        await press('#morebtn'); await page.waitForTimeout(250);
        const b = await page.locator('#menu').boundingBox(), n = await built();
        await (b.x > 60 ? tap(b.x / 2, setup.height / 2) : tap(setup.width / 2, Math.max(70, b.y - 30))); await frames(3);
        if ((await built()) !== n) await find('gesture-edited', 'the tap that closed the menu also edited the town', `${n} -> ${await built()}`);
      }
      return id;
    },
    async sheets() {
      const id = rng.of(['finds', 'book', 'share', 'load', 'towns']);
      if (!(await hasItem(id))) return;
      await menu(id); await layout(`${id} sheet`);
      if (!(await page.locator('#sheet').count())) await find('input-ignored', `${id} opened no sheet`, '');
      await clear();
      return id;
    },
    async book() {
      await menu('book'); await layout('memory book');
      if (await page.locator('#sheet .nav button:not([disabled])').count()) await press('#sheet .nav button:not([disabled])');
      await clear();
    },
    async share() {
      await menu('share');
      await page.waitForFunction(() => /[A-Za-z0-9_-]{4}/.test(document.querySelector('#sheet textarea')?.value ?? '') && !document.querySelector('#sheet .row button').disabled, null, { timeout: 8000 });
      const shown = await page.locator('#sheet textarea').inputValue(), c = await code();
      if (!shown.endsWith(c)) await find('share-code', 'the shared code is not the town', `${shown.slice(-60)} vs ${c.slice(-60)}`);
      await layout('share sheet'); await clear();
      await menu('load');
      await page.locator('#sheet textarea').fill(shown);
      await press('#sheet .row button.go'); await press('#sheet .row button.go'); await frames(4);
      await page.waitForTimeout(300);
      if ((await code()) !== c) await find('code-roundtrip', 'loading the shared code gave another town', `${c.slice(0, 60)} -> ${(await code()).slice(0, 60)}`);
      await clear();
    },
    async damaged() {
      const c = await code(), k = rng.int(7), at = Math.floor(rng() * c.length);
      const bad = [c.slice(0, at), c.slice(0, at) + rng.of('ABZ019-_') + c.slice(at + 1), c + c.slice(at), 'ZZZZ', '#i=', 'https://example.invalid/#i=%%%', c.slice(0, 4) + 'A'.repeat(4000)][k];
      if (rng() < 0.6) {
        // (a changed letter may name another world: the game then rightly leaves for that world, which this session cannot follow)
        const away = await ev(async (bad) => { const I = await import('/src/town/islandcode.ts'), R = await import('/src/theme/registry.ts'); return I.unpack(bad).then((u) => u.world !== R.activeWorld().id, () => false); }, bad);
        if (away) return `variant ${k}: another world`;
        await menu('load');
        await page.locator('#sheet textarea').fill(bad);
        await press('#sheet .row button.go'); await press('#sheet .row button.go'); await frames(4); await page.waitForTimeout(400);
        const now = await code();
        if (now !== c && (await page.locator('#sheet').count())) await find('damaged-code', 'a refused code still changed the town', `variant ${k}`);
        else if (now !== c) rec.metrics.damagedAccepted = (rec.metrics.damagedAccepted ?? 0) + 1; // (there is no checksum: a changed letter may be a valid other town)
        await clear();
      } else if (!setup.blocked) {
        await ev(([c, world]) => { localStorage.setItem('porchlight.save.swarmjunk', '{oops'); localStorage.setItem('porchlight.save.swarmbad', JSON.stringify({ v: 1, world, code: c.slice(0, 9), time: 1, name: 'bad', thumb: 'data:image/jpeg;base64,xx' })); localStorage.setItem(`porchlight.${world}.book`, '{[not json'); }, [c, world]);
        await menu('towns'); await layout('towns with damaged saves');
        const load = page.getByRole('button', { name: 'Load: bad' });
        if (await load.count()) { await load.click(); await page.waitForTimeout(400); if ((await load.count()) && (await load.getAttribute('aria-pressed').catch(() => null)) === 'true') await load.click(); await frames(4); }
        await clear();
        await ev(() => { localStorage.removeItem('porchlight.save.swarmjunk'); localStorage.removeItem('porchlight.save.swarmbad'); });
        if ((await code()) !== c) await find('damaged-save', 'loading a damaged save changed the town', '');
      }
      return `variant ${k}`;
    },
    async towns(odd) {
      await menu('towns');
      const acts = await page.locator('#sheet .acts button').count();
      // (the thumbnail is read from a draw made inside the click. Drawing left on all the time, a 1920x1080 software frame takes seconds and the click itself ran past its 30 s)
      await ev(drawNextClick);
      await press(`#sheet .acts button >> nth=${acts > 1 ? rng.int(2) : 0}`);
      await page.waitForFunction(() => document.querySelector('#sheet [role="status"]')?.textContent, null, { timeout: 15000 }).catch(() => find('towns', 'saving said nothing', ''));
      const rows = await page.locator('#sheet .towns li:has(input)').count();
      if (rows) {
        const field = page.locator('#sheet .towns li input:not([hidden])').first();
        if (await field.count()) { const text = odd ?? rng.of(['Harbour', 'Home', 'Second town']); await field.fill(text); await field.press('Enter'); }
        await layout('My towns');
        const li = `#sheet .towns li >> nth=${rng.int(rows)}`, k = rng.of([0, 0, 2]), c = await code();
        const b = page.locator(li).locator('.row button').nth(k);
        if (await b.count()) {
          await b.click({ timeout: 30000 }); await frames(3); await page.waitForTimeout(200);
          if ((await page.locator('#sheet').count()) && (await b.getAttribute('aria-pressed', { timeout: 500 }).catch(() => null)) === 'true') { await layout('My towns confirm'); await b.click(); await frames(3); }
          if (k === 0 && setup.blocked !== true) await page.waitForTimeout(600);
          await ready();
        }
      }
      await clear();
    },
    async generate() {
      if (rng() < 0.75) { const n = await built(); await twice('generate'); if ((await built()) === n && n === 0) await find('input-ignored', 'Generate built nothing', ''); return 'generate'; }
      await twice('reset');
      const n = await built();
      if (n) await find('reset', 'Reset left things standing', `${n}`);
      return 'reset';
    },
    async doubletap() {
      const item = rng.of(['reset', 'generate', 'load']), n = await built();
      if (item === 'load') { await menu('load'); await page.locator('#sheet textarea').fill(await code()); await page.locator('#sheet .row button.go').dblclick(); await frames(3); await clear(); return item; }
      await press('#morebtn');
      if (setup.touch) { await press(`#menu-${item}`); await press(`#menu-${item}`); } else await page.locator(`#menu-${item}`).dblclick();
      await frames(3); await clear();
      if (item === 'reset' && (await built()) !== 0) await find('input-ignored', 'double tap on Reset did nothing', `${n} -> ${await built()}`);
      return item;
    },
    async fast() {
      const before = errors.length, w = setup.width, h = setup.height;
      for (let i = 0; i < 25; i++) {
        const k = rng.int(7), x = w * (0.2 + rng() * 0.6), y = h * (0.25 + rng() * 0.5);
        if (k === 0) await tap(x, y); else if (k === 1) await drag(x, y, rng() * 80 - 40, rng() * 80 - 40, 2);
        else if (k === 2) await page.keyboard.press(rng.of(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'x', 'o', 'p', 'g', 'Escape', 'Enter', 'Tab', ']', '[', ' ']));
        else if (k === 3) await press(`#tools button >> nth=${rng.int(toolList.length)}`, 800).catch(() => {}); // (in photo mode or under a sheet the tool row is hidden: a player cannot press it either)
        else if (k === 4) { const b = page.locator('#clock button, #morebtn, #menu.open button:not(#menu-worlds), #sheet header button, #photobar button.go, #follow button'); const n = await b.count(); if (n) await b.nth(rng.int(n)).click({ timeout: 800, force: true }).catch(() => {}); }
        else if (k === 5 && !setup.touch) await page.mouse.wheel(0, rng() * 800 - 400); else await tap(x, y);
      }
      log(`fast: ${errors.length - before} errors`);
      await frames(3); await clear();
    },
    async fingers() {
      if (!setup.touch) return ACTIONS.fast();
      await select('house'); const n = await built(), x = setup.width / 2, y = setup.height / 2;
      await touch('touchStart', [[x - 30, y]]); await page.waitForTimeout(rng.int(400)); await touch('touchStart', [[x - 30, y], [x + 40, y + 20]]);
      for (let i = 1; i <= 4; i++) await touch('touchMove', [[x - 30 - i * 10, y], [x + 40 + i * 10, y + 20]]);
      if (rng() < 0.5) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x: x + 80, y: y + 20, id: 1 }] });
      await page.waitForTimeout(rng.int(700)); await touch(rng() < 0.3 ? 'touchCancel' : 'touchEnd'); await frames(3);
      if ((await built()) !== n) await find('gesture-edited', 'a two-finger gesture built or removed', `${n} -> ${await built()}`);
    },
    async oddname() {
      const text = rng.of(['W'.repeat(500), '🏡'.repeat(60), '<img src=x onerror=alert(1)>', 'שלום עולם مرحبا', 'a\tb  \u200b c', '   ', '%s %n {0} ${x} </b>', 'Aaaaaaaaaa Bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb']);
      if (rng() < 0.5) await ACTIONS.name(text); else await ACTIONS.towns(text);
    },
    async storage() {
      if (!setup.blocked) await ev(() => { window.__set = Storage.prototype.setItem; window.__full = {}; Storage.prototype.setItem = function (k) { window.__full[k.replace(/[0-9a-z]{6,}$/, '*')] = new Error().stack.split('\n').slice(2, 4).map((l) => l.trim().replace(/https?:\/\/[^/]+/, '').replace(/\?[^:)]*/, '')).join(' < '); throw new DOMException('full', 'QuotaExceededError'); }; });
      await ACTIONS.build();
      if (await hasItem('towns')) { await menu('towns'); await press('#sheet .acts button >> nth=0'); await page.waitForTimeout(600); await frames(3); await layout('full or blocked storage'); await clear(); }
      await ACTIONS.weather(); await menu('sound'); await closeMenu();
      if (!setup.blocked) {
        const sites = await ev(() => { Storage.prototype.setItem = window.__set; return window.__full; });
        if (errors.some((e) => /QuotaExceeded/.test(e))) {
          // which of those writers lets the error out: the ones with no try round them throw at once
          for (const [key, at] of Object.entries(sites)) if (/ambience|soundscape|quality|ideas|speed|boot|picker|menu/.test(at)) await find('storage-full-throws', at.replace(/:\d+:\d+/g, ''), `writing ${key} with storage full: uncaught QuotaExceededError (${at})`);
          errors = errors.filter((e) => !/QuotaExceeded/.test(e));
        }
        await saved();
      }
    },
    async hidden() {
      await ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
      await ACTIONS.build().catch(() => {});
      await page.waitForTimeout(500);
      await ev(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
      const h = await ev(() => { window.porchlight.clock.speed = 1; return window.porchlight.clock.hour; });
      await page.waitForFunction((h) => window.porchlight.clock.hour !== h, h, { timeout: 8000 }).catch(() => find('freeze', 'clock stopped after a hidden tab', ''));
    },
    async context() {
      if (setup.blocked) return;
      const c = await code();
      await page.waitForTimeout(1700); // (the autosave's own delay)
      const nav = page.waitForEvent('load', { timeout: 30000 });
      await ev(() => window.porchlight.renderer.getContext().getExtension('WEBGL_lose_context').loseContext());
      lost++;
      try { await nav; await ready(); } catch { return find('context-loss', 'did not reload after a lost context', ''); }
      if ((await code()) !== c) await find('lost-town', 'town differs after a lost context', `${c.slice(0, 60)} -> ${(await code()).slice(0, 60)}`);
    },
    async midreload() {
      if (setup.blocked) return;
      await saved(); // (only the change made here may be at risk)
      const k = rng.int(4), c0 = await code();
      if (k === 0) { await ACTIONS.build(); } // (at once: inside the autosave delay)
      if (k === 1) { if (setup.touch) await touch('touchStart', [[setup.width / 2, setup.height / 2]]); else { await page.mouse.move(setup.width / 2, setup.height / 2); await page.mouse.down(); } }
      if (k === 2) { await press('#morebtn'); await press('#menu-generate'); await press('#menu-generate'); }
      if (k === 3) { await menu('share'); }
      const before = await code();
      // A held finger is a long press: half a second on, it removes under itself, maybe after `before` was read and before the page is gone. So note the town as the page leaves it.
      const cells = k === 1 ? await ev(CELLS) : '';
      if (k === 1) await ev((f) => { sessionStorage.removeItem('swarm.left'); addEventListener('pagehide', () => sessionStorage.setItem('swarm.left', new Function(`return (${f})()`)())); }, String(CELLS));
      await page.reload(); await ready();
      if (k === 1 && !setup.touch) await page.mouse.up();
      if (k === 1 && setup.touch) await touch('touchEnd').catch(() => {});
      const now = await code();
      if (k === 1) {
        const left = await ev(() => sessionStorage.getItem('swarm.left')), back = await ev(CELLS), diff = (a, b) => { const x = a.split(';'), y = b.split(';'); return x.map((c, v) => (c === y[v] ? '' : `vertex ${v}: ${c} -> ${y[v]}`)).filter(Boolean).join(', '); };
        log(`held ${setup.touch ? 'finger' : 'mouse'}: changed before leaving [${left ? diff(cells, left) : '?'}], changed by the reload [${left ? diff(left, back) : '?'}], code ${now === before ? 'same' : 'differs'}`);
        if (left === null) await find('harness', 'the town at leaving was not noted', `case ${k}`);
        else if (left !== back) await find('lost-town', 'town after a reload is not the town that was left', diff(left, back));
      }
      else if (now !== before && now !== c0) await find('lost-town', 'town after a reload is neither the old nor the new', `case ${k}`);
      else if (now !== before) await find('lost-edit', `an edit made just before a reload is gone (${['one tap', 'held pointer', 'Generate', 'sheet open'][k]})`, `reload at once after the change: the old town came back`);
      return `case ${k}`;
    },
    async resize() {
      const n = await built();
      await page.setViewportSize({ width: setup.height, height: setup.width }); [setup.width, setup.height] = [setup.height, setup.width];
      await frames(3); await layout('after rotating');
      const fit = await ev(() => { const c = window.porchlight.renderer.domElement.getBoundingClientRect(); return [c.width, c.height, innerWidth, innerHeight]; });
      if (Math.abs(fit[0] - fit[2]) > 2 || Math.abs(fit[1] - fit[3]) > 2) await find('resize', 'the canvas does not fill the window', fit.join(' '));
      if (rng() < 0.5) { await press('#morebtn'); await page.setViewportSize({ width: setup.height, height: setup.width }); [setup.width, setup.height] = [setup.height, setup.width]; await frames(3); await layout('rotated with the menu open'); await clear(); }
      if ((await built()) !== n) await find('gesture-edited', 'a resize changed the town', '');
    },
    async worldswitch() {
      if (setup.blocked) return;
      const c = await code(), next = rng.of(WORLDS.filter((w) => w !== world));
      const go = async (to) => {
        let t = Date.now();
        const took = (step) => { log(`  to ${to}: ${step} ${Date.now() - t}ms`); t = Date.now(); };
        // (the game saves, then leaves for the map 150 ms after the tap: nothing may be asked of the old page)
        await press('#morebtn');
        const left = page.waitForEvent('load', { timeout: 90000 });
        await Promise.all([left, press('#menu-worlds')]);
        took('left for the map');
        await page.waitForSelector(`#worlds .lbl[data-world="${to}"]`, { timeout: 40000 });
        took('map up');
        await frames(2); await layout('map picker');
        took('picker checked');
        await press(`#worlds .lbl[data-world="${to}"]`);
        if (await page.locator('#worlds:not(.busy) .go').count()) await press('#worlds .go').catch(() => {});
        took('picked');
        await ready().catch(() => find('freeze', 'the map never lifted', `to ${to}`));
        took('world ready');
        await page.waitForTimeout(700); // (the camera's settle)
        if (!(await ev(() => { const p = window.porchlight.view.camera.position; return Number.isFinite(p.x + p.y + p.z); }))) await find('nan', 'camera after arriving', to);
      };
      await go(next);
      toolList = await tools();
      if (rng() < 0.7) await ACTIONS.build();
      await go(world);
      toolList = await tools();
      const back = await code();
      if (back !== c) await find('lost-town', 'town differs after visiting another world', `via ${next}: ${c.slice(0, 120)} -> ${back.slice(0, 120)}`);
      return next;
    },
  };

  try {
    await open();
    const url = `${base}/?world=${world}&quality=${setup.quality}`;
    await page.goto(url);
    try { await ready(); } catch (e) {
      await find(setup.blocked ? 'boot-blocked-storage' : 'boot', 'the game did not start', `${errors.join(' | ') || String(e).split('\n')[0]}; last storage access from ${await ev(() => window.__blockedAt?.at(-1)).catch(() => '?')}`);
      throw new Error('no boot');
    }
    rec.metrics.load = +((Date.now() - t0) / 1000).toFixed(1);
    toolList = await tools();
    const opening = await ev(() => { const { view } = window.porchlight; return { off: view.camera.position.clone().sub(view.controls.target).toArray(), h: innerHeight }; });
    await layout('start');
    await ev((s) => { const P = window.porchlight; P.resetMap(s); }, setup.seed);
    if (setup.town === 'generate') await ev((s) => window.porchlight.generate(s), setup.seed % 4096);
    else if (setup.town !== 'empty') { await ({ dense: denseTown, river: riverTown, village: villageTown })[setup.town](page); }
    await ev((h) => { const P = window.porchlight; P.clock.hour = h; P.share.changed(); }, setup.hour);
    await frames(4);
    const start = await standing();
    // the weighted pick of this tester's habits
    const mix = Object.entries(tester.mix).filter(([k]) => ACTIONS[k]), total = mix.reduce((s, [, w]) => s + w, 0);
    for (let i = 0; i < tester.n; i++) {
      let r = rng() * total;
      const [act] = mix.find(([, w]) => (r -= w) < 0) ?? mix[0];
      at.step = after = `#${i} ${act}`;
      const n = errors.length, t = Date.now();
      try {
        const note = await ACTIONS[act]();
        rec.actions.push(note ? `${act}:${note}` : act);
        log(`${after} ${note ?? ''} ${Date.now() - t}ms`);
      } catch (e) {
        const msg = String(e).split('\n')[0];
        rec.actions.push(`${act}:failed`);
        if (/Target (page|closed)|crash|Execution context was destroyed/i.test(msg)) await find('unexpected-reload', `page went away during ${act}`, msg);
        else await find('action-failed', `${act}: ${msg.replace(/\d+ms/, '')}`, `${msg} ${String(e).split('\n').slice(1, 9).join(' ')}`.replace(/\x1b\[\d+m/g, '')); // (a control that is hidden or covered; or a fault of this script)
        await ready();
      }
      for (const e of errors.slice(n)) await find('error', e, e);
      errors = errors.slice(0, n);
      await clear().catch((e) => find('stuck-panel', 'panel would not close', String(e).split('\n')[0]));
    }

    // ---- the checks of every session
    at.step = after = 'end checks';
    await clear();
    log('phase freeze');
    await report_(await freezeFindings(page));
    const info = await ev(async () => { const P = window.porchlight, R = P.renderer; let calls = 0, triangles = 0; for (let i = 0; i < 3; i++) { R.shadowMap.needsUpdate = true; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); calls = Math.max(calls, R.info.render.calls); triangles = Math.max(triangles, R.info.render.triangles); } return { calls, triangles, geometries: R.info.memory.geometries, textures: R.info.memory.textures }; });
    Object.assign(rec.metrics, info);
    if (info.calls > LIMITS.calls) await find('over-budget', `draw calls over ${LIMITS.calls}`, `${info.calls} calls, ${setup.town} town`);
    if (info.triangles > LIMITS.triangles) await find('over-budget', 'triangles over 1.0M', `${info.triangles}, ${setup.town} town`);
    log('phase budget');
    await report_(await pickFindings(page));
    const centre = (await spots(BUILT, -1, 1))[0] ?? (await spots('return true;', -1, 1))[0];
    log('phase pictures');
    await shots(opening, start);
    log('phase pre-town');
    await report_(await townFindings(page, centre, world));
    log('phase pre-stuck');
    await report_(await stuckFindings(page));
    if (tester.cycle) {
      const { rows, found } = await growthFindings(page, cdp);
      await report_(found);
      rec.metrics.cycles = rows.map((r) => [Math.round(r.heap), r.geometries, r.textures]);
    }
    await cdp.send('HeapProfiler.collectGarbage');
    rec.metrics.heap = Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1e6);
    if (process.env.HOLES && tester.group === 'inspector' && !setup.blocked) { // opt-in: ordinary towns show back faces too (holes.mjs), so it flags often
      // back faces seen from the play view and close (holes.mjs's debug view); a suspect until a person has looked
      await ev(HOLES_INSTALL, DOUBLE);
      for (const far of [2.4, 1]) {
        await lookAt(centre, far); await frames(3);
        const found = await ev(() => { window.porchlight.town.flush(); window.__draw = true; window.__holes.debug(0.5); const c = window.__holes.clusters(); window.__draw = false; return c.sort((a, b) => b.n - a.n).slice(0, 3); });
        const big = found.filter((c) => c.n > 120);
        if (big.length && !rec.findings.some((f) => f.kind === 'hole-suspect')) {
          await find('hole-suspect', `back faces: ${big[0].part.replace(/ lit .*/, '')}`, JSON.stringify(big));
          // its own picture: the same view, cut round the largest spot
          const [px, py] = big[0].px;
          await ev(() => { window.__draw = true; return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); });
          await ev(() => { window.__draw = false; });
          const path = `${PICS}/${name}-hole.jpg`;
          await page.screenshot({ path, type: 'jpeg', quality: 80, scale: 'css', clip: { x: Math.max(0, Math.min(setup.width - 240, px - 120)), y: Math.max(0, Math.min(setup.height - 160, py - 80)), width: 240, height: 160 } });
          rec.findings.at(-1).picture = path; rec.pictures.push(path);
        }
      }
    }
    // round trip and reload
    const c = await code();
    rec.code = c;
    const same = await ev(async (c) => (await window.porchlight.share.load(c)) && (await window.porchlight.share.code()) === c, c);
    if (!same) await find('code-roundtrip', 'loading the town\'s own code gave another town', c.slice(0, 200));
    else if (!setup.blocked) {
      after = 'final reload';
      const { seconds, found } = await reloadFindings(page, c, world, ready);
      rec.metrics.autosave = seconds;
      await report_(found);
    }
  } catch (e) {
    if (String(e.message) !== 'no boot') await find('harness', String(e).split('\n')[0], `${e.stack ?? e}`.slice(0, 600));
  }
  for (const e of errors) await find(setup.blocked && /SecurityError|insecure/.test(e) ? 'boot-blocked-storage' : 'error', e, e);
  await context?.close().catch(() => {});
  rec.seconds = +((Date.now() - t0) / 1000).toFixed(1);
  return rec;
}

// ------------------------------------------------------------------ selftest: break each thing on purpose and see that its check says so, and says nothing about an unbroken page
async function selftest(browser, base) {
  const rows = [];
  const open = async (touch = false) => {
    const context = await browser.newContext({ viewport: touch ? { width: 390, height: 844 } : { width: 1280, height: 720 }, hasTouch: touch, isMobile: touch });
    await context.addInitScript(INIT, ['clear', 'summer', false]);
    const page = await context.newPage();
    page.setDefaultTimeout(120000);
    const ready = () => page.waitForFunction(() => window.porchlight && !document.querySelector('#splash, #worlds'), null, { timeout: 180000, polling: 100 });
    await page.goto(`${base}/?world=bay&quality=low`); await ready();
    await page.evaluate(() => window.porchlight.resetMap(4242)); await villageTown(page);
    await page.evaluate(() => { window.porchlight.clock.hour = 8; window.porchlight.share.changed(); });
    await page.waitForTimeout(500);
    return { context, page, ready, cdp: await context.newCDPSession(page) };
  };
  /** `run` gives a check's findings; with `break_` done first they must hold `want`, without it nothing. */
  const prove = async (name, want, run, break_, touch) => {
    for (const broken of [false, true]) {
      if (process.env.ONLY && !name.includes(process.env.ONLY)) return;
      const t = await open(touch);
      let found, error;
      try { if (broken) await break_(t); found = await run(t); } catch (e) { error = String(e).split('\n')[0]; }
      await t.context.close();
      const sigs = (found ?? []).map((f) => `${f[0]}: ${f[1]}`), ok = !error && (broken ? sigs.some((x) => want.test(x)) : !sigs.length);
      rows.push(ok);
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${broken ? 'broken' : 'unbroken'}: ${error ?? (sigs.join(' | ') || 'no findings')}`);
    }
  };
  const inPage = (fn) => (t) => t.page.evaluate(fn);
  const town = (t) => t.page.evaluate(() => { const P = window.porchlight; for (let v = 0; v < P.grid.vertexCount; v++) if (P.occ.floors(v) > 0) return v; }).then((v) => townFindings(t.page, v, 'bay'));
  /** Residents and cars some way into the morning, then `then` run on the simulation. */
  const morning = (then) => async (t) => { await t.page.evaluate(() => { const P = window.porchlight; P.data.update(); P.clock.hour = 7.2; P.peds.reset(7.2); for (let s = 0; s < 120; s++) { P.peds.update(7.2 + s * 0.006, 0.25); P.traffic.update(0.25); } P.peds.reset = () => {}; }); await t.page.evaluate(then); };
  const text = (touch) => (t) => textFindings(t.page, touch, 'selftest');

  await prove('pick', /pick: the pointer/, (t) => pickFindings(t.page), inPage(() => window.porchlight.view.scene.traverse((o) => { o.raycast = () => {}; })));
  // (the game's own ray sees only the ground and the shore, as in #258; the check aims with rays of its own)
  await prove('pick through', /pick: the pointer/, (t) => pickFindings(t.page), inPage(() => { const { ray } = window.porchlight, run = ray.intersectObjects; ray.intersectObjects = (objects, deep) => run.call(ray, objects.slice(0, 2), deep); }));
  await prove('stuck', /stuck: resident/, (t) => stuckFindings(t.page), morning(() => { const P = window.porchlight; P.peds.update = () => {}; P.traffic.update = () => {}; }));
  await prove('NaN', /nan: NaN/, town, inPage(() => { const P = window.porchlight; P.town.flush(); let done = false; P.view.scene.traverse((o) => { const a = o.geometry?.attributes?.position; if (!done && o.isMesh && a?.array instanceof Float32Array && a.count) { a.array[0] = NaN; done = true; } }); }));
  await prove('off-ground resident', /off-ground: resident/, town, inPage(() => { const P = window.porchlight, run = P.peds.update.bind(P.peds); P.peds.update = (...a) => { run(...a); for (const w of P.peds.walkers.values()) if (w.state === 'walk') { w.x = 500; w.y = 500; } }; }));
  await prove('off-ground car', /off-ground: car/, town, inPage(() => { const P = window.porchlight; P.renderer.setAnimationLoop(null); P.traffic.update = () => { P.traffic.cars.clear(); P.traffic.cars.set(-1, { state: 'drive', x: 500, y: 500, z: 0 }); }; })); // (the village may have no car out; the fake one is not for drawing)
  const growth = async (t) => (await growthFindings(t.page, t.cdp)).found;
  for (const [what, leak] of [['heap', 'heap'], ['geometries', 'geometries'], ['textures', 'textures']]) {
    await prove(`growth ${what}`, new RegExp(`growth: ${what}`), growth, (t) => t.page.evaluate(async (leak) => {
      const P = window.porchlight, THREE = await import('/node_modules/.vite/deps/three.js'), generate = P.generate, kept = (window.__leak = []);
      P.generate = (...a) => {
        const out = generate(...a);
        if (leak === 'heap') kept.push(new Array(2_500_000).fill(1.5));
        for (let i = 0; i < 6; i++) {
          if (leak === 'geometries') { const m = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), new THREE.MeshBasicMaterial()); m.frustumCulled = false; P.view.scene.add(m); }
          if (leak === 'textures') { const x = new THREE.DataTexture(new Uint8Array(4), 1, 1); x.needsUpdate = true; P.renderer.initTexture(x); }
        }
        return out;
      };
    }, leak));
  }
  await prove('cut text', /cut-text: cut text/, text(false), inPage(() => { const e = document.querySelector('#tools span'); e.style.cssText += ';display:block;width:6px;overflow:hidden;white-space:nowrap'; }));
  const panels = async (t) => (await t.page.evaluate(LAYOUT)).map((l) => ['layout', l]);
  await prove('label over a panel', /layout: #note overlaps #tools/, panels, inPage(() => { const n = document.body.appendChild(document.createElement('div')), r = document.querySelector('#tools').getBoundingClientRect(); n.id = 'note'; n.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:80px;height:30px`; n.textContent = 'x'; }));
  await prove('small target', /small-target: small target/, text(true), inPage(() => { const s = document.createElement('style'); s.textContent = 'body #tools button { min-width: 0 !important; width: 20px !important; min-height: 0 !important; height: 20px !important; }'; document.head.appendChild(s); }), true);
  await prove('freeze frames', /freeze: no frames/, (t) => freezeFindings(t.page, 8000), inPage(() => window.porchlight.renderer.setAnimationLoop(null)));
  await prove('freeze clock', /freeze: the clock/, (t) => freezeFindings(t.page, 8000), inPage(() => { Object.defineProperty(window.porchlight.clock, 'hour', { configurable: true, get: () => 12, set: () => {} }); }));
  const reload = async (t) => (await reloadFindings(t.page, await t.page.evaluate(() => window.porchlight.share.code()), 'bay', t.ready, 60000)).found.filter((f) => f[0] !== 'autosave-slow');
  await prove('reload differs', /lost-town/, reload, (t) => t.page.addInitScript(() => localStorage.removeItem('porchlight.bay.town')));
  console.log(`${rows.filter(Boolean).length} of ${rows.length} ok`);
  return rows.every(Boolean);
}

// ------------------------------------------------------------------ the run
const proving = process.argv[2] === 'selftest';
const one = process.env.TESTER;
const testers = list(process.env.TESTERS, TESTERS.map((t) => t.id)), worlds = list(process.env.WORLDS, WORLDS), rounds = list(process.env.ROUNDS, Array.from({ length: 10 }, (_, i) => i + 1));
let queue = [];
if (proving) queue = [];
else if (one) queue = [{ tester: TESTERS[+one - 1], world: process.env.WORLD ?? 'bay', round: +(process.env.ROUND ?? 1) }];
else {
  const done = new Set(records().map(keyOf));
  // (50 and 9 share no factor, so stepping both together pairs every tester with every world; groups are interleaved in ORDER)
  for (const round of rounds) for (let i = 0; i < 450; i++) { const tester = ORDER[i % 50], world = WORLDS[i % 9]; if (testers.includes(tester.id) && worlds.includes(world) && !done.has(`${tester.id}|${world}|${round}`)) queue.push({ tester, world, round }); }
  if (process.env.COUNT) queue = queue.slice(0, +process.env.COUNT);
}
mkdirSync(PICS, { recursive: true });
if (!queue.length && !proving) { console.log('nothing left to do'); process.exit(0); }

const server = await createServer({ server: { port: PORT, strictPort: true, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const base = `http://localhost:${PORT}`;
const mac = process.platform === 'darwin';
const launch = () => chromium.launch({
  executablePath: process.env.CHROME_PATH ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), ...(mac && !process.env.CHROME_PATH ? { channel: 'chrome' } : {}),
  args: mac ? ['--ignore-gpu-blocklist', '--use-angle=metal'] : ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
// warm the server once: a first visit can make Vite optimise dependencies and reload the page under a tester
{ const b = await launch(), p = await b.newPage(); await p.addInitScript(INIT, ['auto', 'auto', false]); await p.goto(`${base}/?world=bay&quality=low`); await p.waitForFunction(() => window.porchlight, null, { timeout: 180000 }); await p.evaluate(async () => { await import('/node_modules/.vite/deps/three.js'); await import('/src/qa/meshcheck.ts'); await import('/src/grid/terrain.ts'); }); await b.close(); }

if (proving) { const b = await launch(), ok = await selftest(b, base); await b.close(); await server.close(); process.exit(ok ? 0 : 1); }

const start = Date.now(), times = [];
let ran = 0, next = 0;
await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => {
  let browser = await launch(), since = 0;
  while (next < queue.length) {
    const typical = times.length ? times.reduce((a, b) => a + b) / times.length : 60_000;
    if (LIMIT && Date.now() - start + typical * 1.3 > LIMIT) break;
    const q = queue[next++], t = Date.now();
    let timer;
    const at = { step: 'load' };
    const rec = await Promise.race([session(browser, base, q.tester, q.world, q.round, at), new Promise((r) => { timer = setTimeout(() => r(null), +(process.env.SESSION_S ?? 240) * 1000); })]);
    clearTimeout(timer);
    times.push(Date.now() - t);
    if (!rec) { await browser.close().catch(() => {}); browser = await launch(); }
    const out = rec ?? { tester: q.tester.id, group: q.tester.group, world: q.world, round: q.round, setup: setupOf(q.tester, q.world, q.round), seconds: (Date.now() - t) / 1000, actions: [], findings: [{ kind: 'session-timeout', sig: 'session did not end', detail: `no result in time: a hang, or a very slow machine (last step begun: ${at.step})`, after: at.step }], metrics: {}, code: '', pictures: [] };
    if (!one) appendFileSync(RESULTS, `${JSON.stringify(out)}\n`);
    ran++;
    console.log(`[${ran}] t${out.tester} ${out.group} ${out.world} r${out.round} ${out.setup.width}x${out.setup.height}${out.setup.touch ? ' touch' : ''} ${out.setup.town}: ${out.seconds.toFixed(0)} s${out.findings.length ? `  ${out.findings.map((f) => `${f.kind}(${f.sig.slice(0, 60)})`).join(' ')}` : ''}`);
    if (one) console.log(JSON.stringify(out, null, 1));
    if (++since >= 40) { since = 0; await browser.close().catch(() => {}); browser = await launch(); }
  }
  await browser.close().catch(() => {});
}));
console.log(`${ran} sessions in ${((Date.now() - start) / 1000).toFixed(0)} s with JOBS=${JOBS}: ${(ran / ((Date.now() - start) / 3_600_000)).toFixed(0)} sessions an hour; ${queue.length - next} left in this batch`);
await server.close();
process.exit(0);
