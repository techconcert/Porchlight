// R14 intersection catalogue: builds deterministic small scenes, each isolating one corner/neighbour case, and shoots them at near, mid and far
// from several azimuths (day) plus night for the glass/transparent ones. Output: <OUT>/<world>/<case>-<view>.png and one contact sheet per case.
// --season=winter|summer (default summer; snow worlds: winter) picks the season.
// Run: CHROME_PATH=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome node e2e/r14-catalogue.mjs [world] [--core] [--only=case,case] [--port=5182] [--out=DIR] [--list]
//   --shard=i/n runs every n-th case (parallel processes on ports 5182 and 5186; the _report.json is then _report-i.json).
//   full set (default, Bay): near x4 azimuths, mid x4, far x2, plan, night x3.  --core: the core cases only and 4 shots each (other worlds).
// Scenes are built by clicking the real tools (keys + pointer events on the canvas, as r14-fuzz does) on an empty map, from a top-down camera, around a flat land anchor
// near the origin (or a coast vertex for the water cases). Time is frozen (render loop gets one fixed timestamp), UI hidden, residents and wildlife hidden.
import { mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { launch } from './fixtures.mjs';

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const has = (k) => process.argv.includes(`--${k}`);
const world = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'bay';
const CORE = has('core'), ONLY = arg('only')?.split(','), port = Number(arg('port', 5182));
const OUT = (arg('out') ?? '/mnt/project-files/r14/catalogue/').replace(/\/?$/, '/') + world + '/';
mkdirSync(OUT, { recursive: true });

// ---------- in-page toolkit ----------
const INSTALL = () => {
  const P = window.porchlight, C = (window.__cat = {});
  const KEYS = { house: '1', shop: '2', road: '3', pier: '4', river: '5', tree: '6', field: '0', raise: '7', lower: '8', paint: '9', demolish: 'x' };
  const key = (k) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
  C.avail = new Set([...document.querySelectorAll('#tools [data-tool]')].map((b) => b.dataset.tool));
  C.setup = () => {
    const { grid, occ } = P; C.grid = grid; C.occ = occ; C.N = grid.vertexCount; C.pos = grid.positions;
    const X = (v) => C.pos[v * 2], Y = (v) => C.pos[v * 2 + 1];
    C.X = X; C.Y = Y;
    C.adj = Array.from({ length: C.N }, () => []);
    for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + (k + 1) % 4]; if (!C.adj[a].includes(b)) C.adj[a].push(b); if (!C.adj[b].includes(a)) C.adj[b].push(a); }
    for (let v = 0; v < C.N; v++) C.adj[v].sort((a, b) => Math.atan2(Y(a) - Y(v), X(a) - X(v)) - Math.atan2(Y(b) - Y(v), X(b) - X(v)));
    let s = 0, n = 0; for (let v = 0; v < C.N; v++) for (const u of C.adj[v]) { s += Math.hypot(X(u) - X(v), Y(u) - Y(v)); n++; }
    C.edge = s / n;
    C.ok = (v) => !grid.boundary[v] && occ.buildable(v);
    C.ops = [];
  };
  const ang = (v, u) => Math.atan2(C.Y(u) - C.Y(v), C.X(u) - C.X(v));
  const dd = (a, b) => { let d = Math.abs(a - b) % (2 * Math.PI); return d > Math.PI ? 2 * Math.PI - d : d; };
  /** Neighbour of v closest in direction to th (radians, +y = north), within 0.9 rad; null otherwise. */
  C.step = (v, th, okf = C.ok) => { let b = null, bd = 0.9; for (const u of C.adj[v]) { if (!okf(u)) continue; const d = dd(ang(v, u), th); if (d < bd) { bd = d; b = u; } } return b; };
  C.walk = (v, th, n, okf = C.ok) => { const out = [v]; for (let i = 0; i < n; i++) { const u = C.step(out[out.length - 1], th, okf); if (u === null || out.includes(u)) break; out.push(u); } return out; };
  C.deg = (d) => d * Math.PI / 180;
  /** Land anchor with a wide flat land region around it, nearest the origin. */
  C.anchor = (rings = 6, low = false) => {
    let best = -1, bd = 1e9;
    for (let v = 0; v < C.N; v++) {
      if (!C.ok(v) || C.grid.terrain[v] !== 0) continue;
      const d = Math.hypot(C.X(v), C.Y(v)) + (low ? 40 * C.occ.level(v) : 0); if (d >= bd) continue; // low: the lowest flat land (terrain cases need room to raise: the island centre is already at the top level)
      let seen = new Set([v]), fr = [v], good = true;
      for (let r = 0; r < rings && good; r++) { const nx = []; for (const a of fr) for (const b of C.adj[a]) if (!seen.has(b)) { seen.add(b); nx.push(b); if (!C.ok(b) || C.grid.terrain[b] !== 0 || (low && C.occ.level(b) !== C.occ.level(v))) good = false; } fr = nx; }
      if (good) { best = v; bd = d; }
    }
    return best;
  };
  C.ring = (v, k) => { let seen = new Set([v]), fr = [v]; for (let r = 0; r < k; r++) { const nx = []; for (const a of fr) for (const b of C.adj[a]) if (!seen.has(b)) { seen.add(b); nx.push(b); } fr = nx; } return fr; };
  /** A land vertex on the coast (shallow neighbour), nearest to the origin among those with open water beyond; plus the unit direction (rad) towards the water. */
  C.coast = () => {
    let best = -1, bd = 1e9, th = 0;
    for (let v = 0; v < C.N; v++) {
      if (!C.ok(v) || C.grid.terrain[v] !== 0 || C.occ.shallow(v)) continue;
      const sh = C.adj[v].filter((u) => C.occ.shallow(u)); if (sh.length < 1) continue;
      // want a straight run of 5 shallow vertices outward, and 3 land vertices behind
      const t = Math.atan2(sh.reduce((s, u) => s + C.Y(u) - C.Y(v), 0), sh.reduce((s, u) => s + C.X(u) - C.X(v), 0));
      const out = C.walk(v, t, 6, (u) => !C.grid.boundary[u] && C.occ.shallow(u)); if (out.length < 5) continue;
      const back = C.walk(v, t + Math.PI, 4); if (back.length < 4) continue;
      const d = Math.hypot(C.X(v), C.Y(v)); if (d < bd) { bd = d; best = v; th = t; }
    }
    return { v: best, th };
  };
  // ----- ops (applied by clicking) -----
  C.op = (t, v, n = 1, extra = {}) => { if (v !== null && v !== undefined && v >= 0) C.ops.push({ t, v, n, ...extra }); };
  C.road = (vs) => vs.forEach((v) => C.op('road', v));
  C.river = (vs) => vs.forEach((v) => C.op('river', v));
  C.pier = (vs) => vs.forEach((v) => C.op('pier', v));
  C.house = (vs, n = 1) => vs.forEach((v, i) => C.op('house', v, typeof n === 'function' ? n(v, i) : n));
  C.shop = (vs, n = 1) => vs.forEach((v) => C.op('shop', v, n));
  C.tree = (vs) => vs.forEach((v) => C.op('tree', v));
  C.field = (vs) => vs.forEach((v) => C.op('field', v));
  C.raise = (v, n) => C.op('raise', v, n);
  /** Raise a ramp: vertex i of vs to level levels[i], pass by pass so each step is one level (the rule R1). */
  C.ramp = (vs, levels) => { const m = Math.max(...levels); for (let p = 1; p <= m; p++) vs.forEach((v, i) => { if (levels[i] >= p) C.op('raise', v, 1); }); };
  C.tube = (vs, level) => vs.forEach((v) => C.op('road', v, 1, { level }));
  /** Free neighbours of a vertex set (not in the set). */
  C.sides = (set, okf = C.ok) => { const s = new Set(set), out = new Set(); for (const v of set) for (const u of C.adj[v]) if (!s.has(u) && okf(u)) out.add(u); return [...out].sort((a, b) => a - b); };
  C.hashFloors = (v) => 1 + ((v * 2654435761 >>> 0) % 3);
  // ----- applying -----
  C.sig = (v) => C.grid.terrain[v] + ':' + JSON.stringify(C.occ.raw(v)) + C.occ.tubeMask(v) + (P.planted?.has?.(v) ? 't' : '') + (P.fields?.has?.(v) ? 'f' : '');
  C.apply = (cam) => {
    const view = P.view, cam0 = view.camera, dom = view.renderer.domElement;
    const vs = [...new Set(C.ops.map((o) => o.v))];
    if (!vs.length) return { applied: 0, noop: [], focus: [] };
    let cx = 0, cz = 0; for (const v of vs) { cx += C.X(v); cz += -C.Y(v); } cx /= vs.length; cz /= vs.length;
    let ext = 1; for (const v of vs) ext = Math.max(ext, Math.hypot(C.X(v) - cx, -C.Y(v) - cz));
    const fov = cam0.fov * Math.PI / 180, H = (ext * 1.25 + C.edge * 2) / Math.tan(fov / 2) / Math.min(1, cam0.aspect);
    view.follow.on = false; view.setHover(-1, 0); view.controls.minDistance = 0.3; view.controls.maxDistance = 2000;
    cam0.position.set(cx, H, cz + 0.001); view.controls.target.set(cx, 0, cz); view.controls.update(); cam0.updateMatrixWorld(true); cam0.updateProjectionMatrix();
    const noop = []; let applied = 0, curLevel = 1;
    const r = dom.getBoundingClientRect();
    for (const o of C.ops) {
      if (!C.avail.has(o.t)) { noop.push(`${o.t}@${o.v}:tool-hidden`); continue; }
      if (o.level && o.level !== curLevel) { key(KEYS[o.t]); for (let i = 0; i < 12; i++) key('['); for (let i = 1; i < o.level; i++) key(']'); curLevel = o.level; }
      if (!o.level && curLevel !== 1 && o.t === 'road') { for (let i = 0; i < 12; i++) key('['); curLevel = 1; }
      if (o.t === 'raise' || o.t === 'lower') { // terrain edits go through the town directly (the click path needs a rendered frame between hover and press)
        for (let k = 0; k < o.n; k++) { if (P.town.edit(o.v, 'add', () => (o.t === 'raise' ? C.occ.raise(o.v) : C.occ.lower(o.v)), performance.now())) applied++; else { noop.push(`${o.t}#${k + 1}@${o.v}`); break; } }
        continue;
      }
      key(KEYS[o.t]);
      for (let k = 0; k < o.n; k++) {
        const before = C.sig(o.v);
        const gy = C.occ.groundY(o.v) + 0.1, e = new P.V3().set(C.X(o.v), gy, -C.Y(o.v)).project(cam0);
        if (!(e.z < 1) || Math.abs(e.x) > 0.98 || Math.abs(e.y) > 0.98) { noop.push(`${o.t}@${o.v}:offscreen`); break; }
        const p = { bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: (e.x + 1) / 2 * r.width + r.left, clientY: (1 - e.y) / 2 * r.height + r.top };
        dom.dispatchEvent(new PointerEvent('pointermove', { ...p, buttons: 0 }));
        dom.dispatchEvent(new PointerEvent('pointerdown', p)); dom.dispatchEvent(new PointerEvent('pointerup', { ...p, buttons: 0 }));
        if (C.sig(o.v) === before) { noop.push(`${o.t}#${k + 1}@${o.v}`); break; } else applied++;
      }
    }
    if (curLevel !== 1) for (let i = 0; i < 12; i++) key('[');
    key('1');
    if (!C.batch) P.town.rebuildAll();
    return { applied, noop, focus: vs, ext, cx, cz };
  };
  /** Camera for a view of the current scene: {cx, cz, ext}, azimuth degrees, kind near/mid/far/plan. */
  C.cam = (sc, kind, az) => {
    const view = P.view, c = view.camera, a = az * Math.PI / 180;
    const y0 = (() => { let m = 0, n = 0; for (const v of sc.focus) { m += C.occ.groundY(v); n++; } return n ? m / n : 0; })();
    let top = 0; for (const v of sc.focus) top = Math.max(top, C.occ.groundY(v) + C.occ.floors(v) * 1.1);
    const e = sc.ext + C.edge * 0.8;
    const cfg = { near: { d: Math.max(3.4, e * 1.35 + 1.6), el: 26, ty: 0.9 }, mid: { d: e * 2.2 + 4, el: 36, ty: 0.6 }, far: { d: e * 4.5 + 10, el: 48, ty: 0 }, plan: { d: e * 2.6 + 6, el: 89, ty: 0 } }[kind];
    const ty = y0 + Math.min(cfg.ty + top * 0.25, 3), h = Math.sin(cfg.el * Math.PI / 180) * cfg.d, r = Math.cos(cfg.el * Math.PI / 180) * cfg.d;
    view.follow.on = false; view.setHover(-1, 0); view.controls.minDistance = 0.3; view.controls.maxDistance = 3000;
    c.position.set(sc.cx + Math.cos(a) * r, ty + h, sc.cz + Math.sin(a) * r); view.controls.target.set(sc.cx, ty, sc.cz); view.controls.update();
  };
  /** Kit v2 close-ups: world centres (x, y, z) of the first dormer and first chimney collar of the scene's roofs (kit2 only). */
  C.sites = async () => {
    const R = await import('/src/theme/bay/kit/roof2.ts'), PL = await import('/src/render/town/place.ts'), T = P.town, out = { dormer: null, chimney: null, shake: null, slate: null };
    if (!T.roofIdx) return out;
    for (const g of T.roofIdx.groups) {
      const warps = g.cells.map((c) => PL.cellWarp(T.pctx, c.q, c.slot, c.vid)), sf = R.weldSurface(g.cells, warps, 0);
      for (const [sty, nm] of [[2, 'shake'], [1, 'slate']]) if (!out[nm]) { let sx = 0, sy = 0, sz = 0, n = 0; sf.tris.forEach((t, i) => { if (sf.style[i] !== sty) return; for (const v of t) { sx += sf.pos[v][0]; sy += sf.pos[v][1]; sz += sf.pos[v][2]; n++; } }); if (n > 30) out[nm] = [sx / n, sy / n, sz / n]; }
      for (const h of sf.holes) {
        let y = -1e9; for (const [a, b, c] of sf.tris) for (const v of [a, b, c]) { const p = sf.pos[v]; if (Math.hypot(p[0] - h.c[0], p[2] - h.c[1]) < 0.3) y = Math.max(y, p[1]); }
        const k = h.ring ? 'chimney' : 'dormer'; if (!out[k] && y > -1e8) out[k] = [h.c[0], y, h.c[1]];
      }
    }
    return out;
  };
  C.closeCam = (p, az, d, el0, ty = 0.1) => {
    const view = P.view, c = view.camera, a = az * Math.PI / 180, el = (el0 ?? 28) * Math.PI / 180;
    view.follow.on = false; view.setHover(-1, 0); view.controls.minDistance = 0.2; view.controls.maxDistance = 3000;
    c.position.set(p[0] + Math.cos(a) * Math.cos(el) * d, p[1] + Math.sin(el) * d, p[2] + Math.sin(a) * Math.cos(el) * d); view.controls.target.set(p[0], p[1] + ty, p[2]); view.controls.update();
  };
  /** Distinct canonical kinds and template keys on the map (ground slot and building cells). */
  C.coverage = async () => {
    const sel = await import('/src/modules/select.ts'), spec = await import('/src/render/town/specs.ts');
    const ctx = P.town.ctx, slots = ctx.slots, g = new Set(), b = new Set(), keys = new Set();
    for (let q = 0; q < P.grid.quadCount; q++) for (let s = 0; s < slots; s++) {
      const st = spec.states(ctx, q, s); if (!(st[0] | st[1] | st[2] | st[3])) continue;
      (s === 0 ? g : b).add(s === 0 ? sel.pickGround(st).kind : sel.pickModule(st).kind);
      const cs = spec.cellSpec(ctx, q, s, 0); if (cs) keys.add(cs.key);
    }
    return { ground: [...g], bld: [...b], keys: [...keys] };
  };
  C.totals = async () => {
    const sel = await import('/src/modules/select.ts');
    return { building: sel.canonicalKinds().length };
  };
  C.hide = () => { try { P.figures.mesh.visible = false; } catch {} try { P.wild.group.visible = false; } catch {} };
  C.sceneStats = () => ({ tris: P.renderer.info.render.triangles, calls: P.renderer.info.render.calls });
};

// ---------- cases ----------
// Each: [id, group, core?, night?, (C) => void]; builds ops through the toolkit. `A` is the land anchor, `K` the coast {v, th}.
const E = 0, N_ = 90, W_ = 180, S_ = 270;
const CASES = [
  // houses
  ['house-1f', 'house', 1, 0, `(C,A)=>{C.house([A],1)}`],
  ['house-2f', 'house', 0, 0, `(C,A)=>{C.house([A],2)}`],
  ['house-3f', 'house', 1, 0, `(C,A)=>{C.house([A],3)}`],
  ['house-5f', 'house', 0, 0, `(C,A)=>{C.house([A],5)}`],
  ['house-tower-max', 'house', 1, 0, `(C,A)=>{C.house([A],C.occ.maxFloors)}`],
  ['house-pair', 'house', 1, 0, `(C,A)=>{C.house(C.walk(A,0,1),2)}`],
  ['house-line3', 'house', 0, 0, `(C,A)=>{C.house(C.walk(A,0,2),2)}`],
  ['house-line5', 'house', 0, 0, `(C,A)=>{C.house(C.walk(A,0,4),2)}`],
  ['house-L3', 'house', 1, 0, `(C,A)=>{const a=C.walk(A,0,2),b=C.walk(a[2],C.deg(90),1);C.house([...a,...b.slice(1)],2)}`],
  ['house-L5', 'house', 0, 0, `(C,A)=>{const a=C.walk(A,0,3),b=C.walk(a[3],C.deg(90),2);C.house([...a,...b.slice(1)],2)}`],
  ['house-T', 'house', 1, 0, `(C,A)=>{const a=C.walk(A,0,4),b=C.walk(a[2],C.deg(90),2);C.house([...a,...b.slice(1)],2)}`],
  ['house-quad2x2', 'house', 1, 0, `(C,A)=>{const q=C.grid.vertexQuads[A][0];C.house([0,1,2,3].map(k=>C.grid.quads[q*4+k]),2)}`],
  ['house-block7', 'house', 0, 0, `(C,A)=>{C.house([A,...C.adj[A]],2)}`],
  ['house-plus', 'house', 0, 0, `(C,A)=>{C.house([A,...[0,90,180,270].map(d=>C.step(A,C.deg(d))).filter(v=>v!==null)],2)}`],
  ['house-diagonal', 'house', 0, 0, `(C,A)=>{const q=C.grid.vertexQuads[A][0],k=[0,1,2,3].find(i=>C.grid.quads[q*4+i]===A),o=C.grid.quads[q*4+(k+2)%4];C.house([A,o],2)}`],
  ['house-gap1', 'house', 0, 0, `(C,A)=>{const a=C.walk(A,0,2);C.house([a[0],a[2]],2)}`],
  ['house-U', 'house', 1, 0, `(C,A)=>{const a=C.walk(A,0,3),l=C.walk(a[0],C.deg(90),2),r=C.walk(a[3],C.deg(90),2);C.house([...a,...l.slice(1),...r.slice(1)],2)}`],
  ['house-row-bent', 'house', 1, 0, `(C,A)=>{const a=C.walk(A,C.deg(20),2),b=C.walk(a.at(-1),C.deg(65),2),c=C.walk(b.at(-1),C.deg(110),2);C.house([...a,...b.slice(1),...c.slice(1)],(v,i)=>1+(i>3?1:0))}`],
  ['house-levels-123', 'house', 1, 0, `(C,A)=>{const q=C.grid.vertexQuads[A][0],v=[0,1,2,3].map(k=>C.grid.quads[q*4+k]);C.house(v,(u,i)=>[1,2,3,2][i]);C.house(C.walk(v[0],Math.PI,2).slice(1),1)}`],
  ['house-ring-courtyard', 'house', 1, 0, `(C,A)=>{C.house(C.adj[A],2)}`],
  ['house-ring-tree', 'house', 0, 0, `(C,A)=>{C.house(C.adj[A],2);C.tree([A])}`],
  ['house-ring2-courtyard', 'house', 0, 0, `(C,A)=>{C.house(C.ring(A,2),2)}`],
  ['house-ring-floors-mixed', 'house', 0, 0, `(C,A)=>{C.house(C.adj[A],(v,i)=>1+(i%4))}`],
  ['house-heights-ramp', 'house', 1, 0, `(C,A)=>{const a=C.walk(A,0,5);C.house(a,(v,i)=>[1,2,3,5,3,1][i])}`],
  ['house-heights-mixed-block', 'house', 0, 0, `(C,A)=>{C.house([A,...C.adj[A],...C.ring(A,2)],(v)=>C.hashFloors(v)+(v%5===0?3:0))}`],
  ['house-floors-1-to-max', 'house', 0, 0, `(C,A)=>{const a=C.walk(A,0,C.occ.maxFloors-1);C.house(a,(v,i)=>i+1)}`],
  ['house-tower-among-low', 'house', 1, 0, `(C,A)=>{C.house(C.adj[A],1);C.house([A],C.occ.maxFloors)}`],
  // shops
  ['shop-1f', 'shop', 1, 0, `(C,A)=>{C.shop([A],1)}`],
  ['shop-3f', 'shop', 0, 0, `(C,A)=>{C.shop([A],3)}`],
  ['shop-row3', 'shop', 0, 0, `(C,A)=>{C.shop(C.walk(A,0,2),2)}`],
  ['shop-house-alternate', 'shop', 1, 0, `(C,A)=>{C.walk(A,0,5).forEach((v,i)=>C.op(i%2?'house':'shop',v,2))}`],
  ['shop-stack-mixed', 'shop', 0, 0, `(C,A)=>{C.op('shop',A,1);C.op('house',A,1);C.op('shop',A,1)}`],
  ['shop-cluster-trades', 'shop', 0, 0, `(C,A)=>{C.shop([A,...C.adj[A]],1)}`],
  // roads, bare and lined
  ['road-straight', 'road', 1, 0, `(C,A)=>{C.road(C.walk(A,0,6))}`],
  ['road-straight-lined', 'road', 1, 0, `(C,A)=>{const r=C.walk(A,0,6);C.road(r);C.house(C.sides(r),C.hashFloors)}`],
  ['road-bend90', 'road', 1, 0, `(C,A)=>{const a=C.walk(A,0,3),b=C.walk(a[3],C.deg(90),3);C.road([...a,...b.slice(1)])}`],
  ['road-bend90-lined', 'road', 1, 0, `(C,A)=>{const a=C.walk(A,0,3),b=C.walk(a[3],C.deg(90),3),r=[...a,...b.slice(1)];C.road(r);C.house(C.sides(r),C.hashFloors)}`],
  ['road-bend-shallow', 'road', 0, 0, `(C,A)=>{const a=C.walk(A,0,3),b=C.walk(a[3],C.deg(45),3);C.road([...a,...b.slice(1)])}`],
  ['road-bend-sharp', 'road', 0, 0, `(C,A)=>{const a=C.walk(A,0,3),b=C.walk(a[3],C.deg(135),3);C.road([...a,...b.slice(1)])}`],
  ['road-T', 'road', 1, 0, `(C,A)=>{const a=C.walk(C.walk(A,180*Math.PI/180,3).pop(),0,6),b=C.walk(a[3],C.deg(90),3);C.road([...a,...b.slice(1)])}`],
  ['road-T-lined', 'road', 1, 0, `(C,A)=>{const a=C.walk(C.walk(A,Math.PI,3).pop(),0,6),b=C.walk(a[3],C.deg(90),3),r=[...a,...b.slice(1)];C.road(r);C.house(C.sides(r),C.hashFloors)}`],
  ['road-X', 'road', 1, 0, `(C,A)=>{const a=C.walk(C.walk(A,Math.PI,3).pop(),0,6),b=C.walk(C.walk(A,C.deg(270),3).pop(),C.deg(90),6);C.road([...a,...b])}`],
  ['road-X-lined', 'road', 1, 0, `(C,A)=>{const a=C.walk(C.walk(A,Math.PI,3).pop(),0,6),b=C.walk(C.walk(A,C.deg(270),3).pop(),C.deg(90),6),r=[...a,...b];C.road(r);C.house(C.sides(r),C.hashFloors)}`],
  ['road-Y', 'road', 0, 0, `(C,A)=>{C.road([A,...[90,210,330].flatMap(d=>C.walk(A,C.deg(d),3).slice(1))])}`],
  ['road-Y-lined', 'road', 0, 0, `(C,A)=>{const r=[A,...[90,210,330].flatMap(d=>C.walk(A,C.deg(d),3).slice(1))];C.road(r);C.house(C.sides(r),C.hashFloors)}`],
  ['road-star5', 'road', 0, 0, `(C,A)=>{C.road([A,...[18,90,162,234,306].flatMap(d=>C.walk(A,C.deg(d),3).slice(1))])}`],
  ['road-star-all-neighbours', 'road', 0, 0, `(C,A)=>{C.road([A,...C.adj[A],...C.adj[A].flatMap(u=>C.walk(u,Math.atan2(C.Y(u)-C.Y(A),C.X(u)-C.X(A)),2).slice(1))])}`],
  ['road-dead-end', 'road', 1, 0, `(C,A)=>{const r=C.walk(A,0,5);C.road(r);C.house(C.sides(r),C.hashFloors)}`],
  ['road-end-house', 'road', 0, 0, `(C,A)=>{const r=C.walk(A,0,4);C.road(r);C.house([C.step(r[4],0)].filter(v=>v!==null),2)}`],
  ['road-loop-ring2', 'road', 0, 0, `(C,A)=>{const r=C.ring(A,2);C.road(r);C.house([A,...C.adj[A]],2)}`],
  ['road-roundabout-ring1', 'road', 0, 0, `(C,A)=>{C.road(C.adj[A]);C.tree([A]);C.house(C.ring(A,2),2)}`],
  ['road-two-parallel', 'road', 0, 0, `(C,A)=>{const a=C.walk(A,0,5),s=C.step(A,C.deg(90)),b=C.walk(s,0,5);C.road([...a,...b]);C.house(C.sides([...a,...b]),C.hashFloors)}`],
  // rivers and water
  ['river-straight', 'river', 1, 0, `(C,A)=>{C.river(C.walk(A,0,7))}`],
  ['river-straight-banks', 'river', 1, 0, `(C,A)=>{const r=C.walk(A,0,7);C.river(r);C.house(C.sides(r),C.hashFloors)}`],
  ['river-bend', 'river', 0, 0, `(C,A)=>{const a=C.walk(A,0,3),b=C.walk(a[3],C.deg(90),3),r=[...a,...b.slice(1)];C.river(r);C.house(C.sides(r),C.hashFloors)}`],
  ['river-T', 'river', 0, 0, `(C,A)=>{const a=C.walk(C.walk(A,Math.PI,3).pop(),0,6),b=C.walk(a[3],C.deg(90),3),r=[...a,...b.slice(1)];C.river(r);C.house(C.sides(r),C.hashFloors)}`],
  ['river-source', 'river', 0, 0, `(C,A)=>{const r=C.walk(A,0,4);C.river(r);C.house(C.sides(r),2)}`],
  ['river-lake', 'river', 1, 0, `(C,A)=>{const r=[A,...C.adj[A]];C.river(r);C.house(C.sides(r),C.hashFloors)}`],
  ['bridge-straight', 'bridge', 1, 0, `(C,A)=>{const rd=C.walk(C.walk(A,Math.PI,3).pop(),0,6),rv=C.walk(C.walk(A,C.deg(270),3).pop(),C.deg(90),6);C.road(rd);C.river(rv);C.house(C.sides([...rd,...rv]),C.hashFloors)}`],
  ['bridge-bare', 'bridge', 1, 0, `(C,A)=>{const rd=C.walk(C.walk(A,Math.PI,3).pop(),0,6),rv=C.walk(C.walk(A,C.deg(270),3).pop(),C.deg(90),6);C.road(rd);C.river(rv)}`],
  ['bridge-T-meets-river', 'bridge', 0, 0, `(C,A)=>{const rv=C.walk(C.walk(A,Math.PI,3).pop(),0,6),rd=C.walk(C.step(A,C.deg(270)),C.deg(90),4);C.road(rd);C.river(rv)}`],
  ['bridge-double', 'bridge', 0, 0, `(C,A)=>{const rv=C.walk(C.walk(A,C.deg(270),3).pop(),C.deg(90),6),a=C.walk(C.walk(A,Math.PI,3).pop(),0,6),b=C.walk(C.step(A,C.deg(90)),0,3);C.road([...a,...b]);C.river(rv)}`],
  // coast, pier, stilts (coast anchor K)
  ['coast-house', 'coast', 1, 0, `(C,A,K)=>{C.house([K.v],2)}`],
  ['coast-row', 'coast', 0, 0, `(C,A,K)=>{const r=C.walk(K.v,K.th+C.deg(90),3).concat(C.walk(K.v,K.th-C.deg(90),3).slice(1));C.house(r,2)}`],
  ['stilt-house', 'coast', 1, 1, `(C,A,K)=>{const w=C.walk(K.v,K.th,2,(u)=>C.occ.shallow(u));C.house([w[1]],1)}`],
  ['stilt-house-3f', 'coast', 0, 0, `(C,A,K)=>{const w=C.walk(K.v,K.th,2,(u)=>C.occ.shallow(u));C.house([w[1]],3)}`],
  ['stilt-row', 'coast', 0, 0, `(C,A,K)=>{const w=C.walk(K.v,K.th,2,(u)=>C.occ.shallow(u))[1],r=[w,...C.adj[w].filter(u=>C.occ.shallow(u)&&!C.grid.boundary[u]).slice(0,3)];C.house(r,1)}`],
  ['pier-straight', 'pier', 1, 0, `(C,A,K)=>{C.pier(C.walk(K.v,K.th,5,(u)=>C.occ.shallow(u)).slice(1))}`],
  ['pier-with-road-and-house', 'pier', 1, 0, `(C,A,K)=>{const b=C.walk(K.v,K.th+Math.PI,3),p=C.walk(K.v,K.th,5,(u)=>C.occ.shallow(u)).slice(1);C.road(b);C.pier(p);C.house(C.sides(b).filter(u=>!C.occ.shallow(u)),2)}`],
  ['pier-T', 'pier', 0, 0, `(C,A,K)=>{const p=C.walk(K.v,K.th,5,(u)=>C.occ.shallow(u)).slice(1),t=C.walk(p[2],K.th+C.deg(90),2,(u)=>C.occ.shallow(u)).slice(1);C.pier([...p,...t])}`],
  ['pier-stilt-houses', 'pier', 1, 1, `(C,A,K)=>{const p=C.walk(K.v,K.th,5,(u)=>C.occ.shallow(u)).slice(1);C.pier(p);C.house(C.sides(p,(u)=>C.occ.shallow(u)&&!C.grid.boundary[u]).slice(0,5),1)}`],
  ['causeway', 'pier', 0, 0, `(C,A,K)=>{const b=C.walk(K.v,K.th+Math.PI,3),w=C.walk(K.v,K.th,4,(u)=>C.occ.shallow(u)).slice(1);C.road(b);C.road(w)}`],
  ['river-mouth', 'river', 0, 0, `(C,A,K)=>{C.river(C.walk(K.v,K.th+Math.PI,5));C.house(C.sides(C.walk(K.v,K.th+Math.PI,5)),1)}`],
  // terrain
  ['slope-ramp-bare', 'terrain', 1, 0, `(C,A)=>{const a=C.walk(A,0,5);C.ramp(a,[0,1,1,2,2,3])}`],
  ['slope-ramp-road', 'terrain', 1, 0, `(C,A)=>{const a=C.walk(A,0,5);C.ramp(a,[0,1,1,2,2,3]);C.road(a)}`],
  ['slope-ramp-road-houses', 'terrain', 1, 0, `(C,A)=>{const a=C.walk(A,0,5);C.ramp(a,[0,1,1,2,2,3]);C.road(a);C.house(C.sides(a),(v)=>1+(v%2))}`],
  ['slope-plateau-house', 'terrain', 1, 0, `(C,A)=>{C.ramp([A],[1]);C.house([A],2)}`],
  ['slope-hill-houses', 'terrain', 0, 0, `(C,A)=>{C.ramp([A],[2]);C.ramp(C.adj[A],C.adj[A].map(()=>1));C.house([A,...C.adj[A]],2)}`],
  ['slope-lower-pit', 'terrain', 0, 0, `(C,A)=>{C.op('lower',A,1);C.house(C.adj[A],2)}`],
  ['slope-river-waterfall', 'terrain', 0, 0, `(C,A)=>{const a=C.walk(A,0,6);C.ramp(a,[3,3,2,2,1,0]);C.river(a)}`],
  ['slope-cliff-wall', 'terrain', 0, 0, `(C,A)=>{const a=C.walk(A,C.deg(90),4);C.ramp(a,[1,2,3,3,3]);C.house(C.sides(a),1)}`],
  ['slope-junction', 'terrain', 0, 0, `(C,A)=>{const a=C.walk(C.walk(A,Math.PI,3).pop(),0,6);C.ramp(a,[0,0,1,1,2,2,2]);C.road(a);C.road(C.walk(a[3],C.deg(90),2).slice(1))}`],
];
// World-specific extras (extra scenes only meaningful in the world; each case runs where its tools exist).
const EXTRA = {
  kelp: [
    ['tube-L1', 'kelp', 1, 1, `(C,A)=>{C.tube(C.walk(A,0,5),1)}`],
    ['tube-L2', 'kelp', 1, 1, `(C,A)=>{C.tube(C.walk(A,0,5),2)}`],
    ['tube-L3', 'kelp', 0, 1, `(C,A)=>{C.tube(C.walk(A,0,5),3)}`],
    ['tube-cross-levels', 'kelp', 1, 1, `(C,A)=>{const a=C.walk(C.walk(A,Math.PI,3).pop(),0,6),b=C.walk(C.walk(A,C.deg(270),3).pop(),C.deg(90),6);C.tube(a,1);C.tube(b,2)}`],
    ['tube-stack-3-levels', 'kelp', 0, 1, `(C,A)=>{C.tube(C.walk(A,0,5),1);C.tube(C.walk(A,0,5),2);C.tube(C.walk(A,0,5),3)}`],
    ['tube-over-house', 'kelp', 0, 1, `(C,A)=>{C.house([A],1);C.tube(C.walk(A,0,4),3)}`],
    ['glass-block-mixed', 'kelp', 1, 1, `(C,A)=>{C.house([A,...C.adj[A],...C.ring(A,2)],(v)=>C.hashFloors(v)+(v%5===0?3:0))}`],
    ['glass-ring-courtyard', 'kelp', 0, 1, `(C,A)=>{C.house(C.adj[A],2)}`],
    ['glass-pair-low', 'kelp', 0, 1, `(C,A)=>{C.house(C.walk(A,0,3),1)}`],
    ['tube-and-road', 'kelp', 0, 1, `(C,A)=>{const a=C.walk(A,0,5);C.road(a);C.tube(a,2);C.house(C.sides(a),1)}`],
  ],
  hearthmoor: [
    ['fields-strips', 'hearthmoor', 1, 0, `(C,A)=>{const a=C.walk(A,0,4),s=C.sides(a);C.house(a.slice(0,2),1);C.field(s)}`],
    ['fields-beside-road', 'hearthmoor', 1, 0, `(C,A)=>{const r=C.walk(A,0,6);C.road(r);C.field(C.sides(r))}`],
  ],
  frostfjord: [
    ['jetty-boats', 'frostfjord', 1, 0, `(C,A,K)=>{const p=C.walk(K.v,K.th,5,(u)=>C.occ.shallow(u)).slice(1);C.pier(p);C.house(C.walk(K.v,K.th+Math.PI,2),1)}`],
  ],
  wildwood: [
    ['den-cluster', 'wildwood', 1, 0, `(C,A)=>{C.house([A,...C.adj[A].slice(0,4)],1)}`],
    ['dam-river', 'wildwood', 1, 0, `(C,A)=>{const r=C.walk(A,0,6);C.river(r);C.house(C.sides(r),1)}`],
  ],
  reddust: [
    ['pad-pipeline', 'reddust', 1, 0, `(C,A)=>{const r=C.walk(A,0,6);C.road(r);C.shop(C.sides(r).slice(0,4),1);C.house(C.sides(r).slice(4,8),1)}`],
  ],
  lantern: [
    ['pagoda-tall', 'lantern', 1, 0, `(C,A)=>{C.house([A],6);C.house(C.adj[A].slice(0,3),2)}`],
  ],
  cloudrest: [
    ['rope-bridges', 'cloudrest', 1, 0, `(C,A)=>{const rv=C.walk(C.walk(A,C.deg(270),3).pop(),C.deg(90),6),a=C.walk(C.walk(A,Math.PI,3).pop(),0,6);C.road(a);C.river(rv)}`],
  ],
  oasis: [
    ['foggara', 'oasis', 1, 0, `(C,A)=>{const r=C.walk(A,0,7);C.river(r);C.house(C.sides(r),1)}`],
  ],
};

if (has('list')) { for (const c of [...CASES, ...Object.values(EXTRA).flat()]) console.log(c[0], c[1], c[2] ? 'core' : '', c[3] ? 'night' : ''); process.exit(0); }

// ---------- driver ----------
const t0 = Date.now();
const f = await launch({ port, dsf: 1, frozen: true, query: `?world=${world}&worlds=all${has("kit2") ? "&kit2=1" : ""}` });
const { page, wait } = f;
await page.setViewportSize({ width: 1280, height: 720 });
await page.addStyleTag({ content: 'body > *:not(canvas){display:none !important}' });
await page.evaluate(() => { const raf = window.requestAnimationFrame.bind(window); window.__live = true; window.__tfix = 50000; window.requestAnimationFrame = (cb) => raf(() => cb(window.__live ? 50000 + performance.now() : window.__tfix)); });
// Build-in animations (floors rising, placement flash) need real time to finish: run live for a few seconds after a scene is built, then freeze at the last timestamp.
const freeze = async (ms) => { await page.evaluate(() => { window.__live = true; }); await wait(ms); await page.evaluate(() => { window.__tfix = 50000 + performance.now(); window.__live = false; }); };
await page.evaluate(INSTALL);
const day = async () => page.evaluate(() => { const { clock } = window.porchlight; clock.speed = 0; clock.hour = 12; });
const night = async () => page.evaluate(() => { const { clock } = window.porchlight; clock.speed = 0; clock.hour = 23; });
const settle = async () => { await wait(250); await page.evaluate(() => window.porchlight.town.flush()); await wait(350); };

const SH = (arg('shard') ?? '0/1').split('/').map(Number);
const list = [...CASES, ...(EXTRA[world] ?? [])].filter((c) => (!CORE || c[2]) && (!ONLY || ONLY.includes(c[0]))).filter((_, i) => i % SH[1] === SH[0]);
const views = arg('views') ? arg('views').split(',').map((v) => { const [k, a] = v.split(':'); return [k, Number(a)]; }) : CORE
  ? [['near', 30], ['near', 210], ['mid', 120], ['far', 30]]
  : [['near', 30], ['near', 120], ['near', 210], ['near', 300], ['mid', 30], ['mid', 120], ['mid', 210], ['mid', 300], ['far', 30], ['far', 210], ['plan', 0]];
const nightViews = arg('views') ? [] : CORE ? [['near', 30]] : [['near', 30], ['near', 210], ['mid', 120]];
const report = { world, cases: [], kinds: { ground: new Set(), bld: new Set(), keys: new Set() } };
const tot = await page.evaluate(() => window.__cat.totals());
let shots = 0;
/** --batch: many scenes on one map, built first and shot together (a few seconds a scene instead of twenty); one view each, no night shots and no coverage. */
if (has('batch')) {
  const queue = [...list];
  for (let round = 0; queue.length; round++) {
    await page.evaluate(() => window.porchlight.resetMap(1)); await wait(900);
    await page.evaluate((s) => { window.porchlight.sky.picks.weather = 'clear'; window.porchlight.sky.picks.season = s; }, arg('season', 'summer'));
    await day();
    await page.evaluate(() => {
      const C = window.__cat; C.setup(); C.hide(); C.batch = true;
      const used = [], far = (v) => used.every((u) => Math.hypot(C.X(u) - C.X(v), C.Y(u) - C.Y(v)) > 11 * C.edge);
      const flat = (v, rings, low) => { if (!C.ok(v) || C.grid.terrain[v] !== 0) return false; let seen = new Set([v]), fr = [v]; for (let r = 0; r < rings; r++) { const nx = []; for (const a of fr) for (const b of C.adj[a]) if (!seen.has(b)) { seen.add(b); nx.push(b); if (!C.ok(b) || C.grid.terrain[b] !== 0 || (low && C.occ.level(b) !== C.occ.level(v))) return false; } fr = nx; } return true; };
      const order = [...Array(C.N).keys()].sort((a, b) => Math.hypot(C.X(a), C.Y(a)) - Math.hypot(C.X(b), C.Y(b)));
      C.anchor = (rings = 6, low = false) => { rings = Math.min(rings, 4); const v = order.find((v) => far(v) && flat(v, rings, low)); if (v === undefined) return -1; used.push(v); return v; };
      const coast = C.coast;
      C.coast = () => { const ok = C.ok; C.ok = (v) => ok(v) && far(v); const k = coast(); C.ok = ok; return k; };
      C.used = used;
    });
    const built = [];
    while (queue.length) {
      const [id, group, , , body] = queue[0];
      const res = await page.evaluate(({ body, group }) => {
        const C = window.__cat; C.ops = [];
        const wet = group === 'coast' || group === 'pier';
        const K = wet ? C.coast() : { v: -1, th: 0 }, A = wet ? K.v : C.anchor(group === 'terrain' ? 4 : 6, group === 'terrain');
        if (A < 0) return null;
        if (wet) C.used.push(K.v);
        try { (0, eval)(body)(C, A, K); } catch (e) { return { err: String(e) }; }
        return C.ops.length ? C.apply() : { err: 'no ops' };
      }, { body, group });
      if (!res && built.length) break; // (the map is full: shoot these and start a fresh one)
      queue.shift();
      if (!res || res.err) console.log(`${id}: ERROR ${res?.err ?? 'no room'}`); else { built.push({ id, sc: res }); if (res.noop.length) console.log(`${id}: noop ${res.noop.length} ${res.noop.slice(0, 4).join(' ')}`); }
    }
    await page.evaluate(() => window.porchlight.town.rebuildAll());
    await freeze(Number(arg('anim', 4000)));
    for (const { id, sc } of built) for (const [kind, az] of views) {
      await page.evaluate(({ sc, kind, az }) => window.__cat.cam(sc, kind, az), { sc, kind, az });
      await settle();
      await page.screenshot({ path: `${OUT}${id}-${kind}-a${az}.png` });
    }
    console.log(`round ${round}: ${built.length} scenes, ${((Date.now() - t0) / 60000).toFixed(1)} min`);
  }
  console.log(f.errors.length ? 'ERRORS ' + f.errors.slice(0, 5).join(' | ') : 'no console errors');
  await f.close(); process.exit(0);
}
for (const [id, group, , wantNight, body] of list) {
  const tc = Date.now();
  await page.evaluate(() => window.porchlight.resetMap(1)); await wait(900);
  await page.evaluate((s) => { window.porchlight.sky.picks.weather = 'clear'; window.porchlight.sky.picks.season = s; }, arg('season', 'summer'));
  await day();
  const res = await page.evaluate(({ body, group }) => {
    const C = window.__cat; C.setup(); C.hide();
    const A = C.anchor(group === 'terrain' ? 4 : 6, group === 'terrain'), K = C.coast();
    const fn = (0, eval)(body);
    try { fn(C, A, K); } catch (e) { return { err: String(e) }; }
    if (!C.ops.length) return { err: 'no ops (anchor ' + A + ' coast ' + K.v + ')' };
    const r = C.apply(); window.porchlight.town.flush();
    return { ...r, anchor: A, coast: K.v };
  }, { body, group });
  const rec = { id, group, ...(res.err ? { err: res.err } : { ops: res.applied, noop: res.noop }) };
  if (res.err) { console.log(`${id}: ERROR ${res.err}`); report.cases.push(rec); continue; }
  await freeze(Number(arg('anim', 4000)) + (arg('season', 'summer') === 'winter' ? 6000 : 0)); // (the season eases in over ~2 s steps)
  const sc = { focus: res.focus, ext: res.ext, cx: res.cx, cz: res.cz };
  const cov = await page.evaluate(() => window.__cat.coverage());
  cov.ground.forEach((k) => report.kinds.ground.add(k)); cov.bld.forEach((k) => report.kinds.bld.add(k)); cov.keys.forEach((k) => report.kinds.keys.add(k));
  rec.keys = cov.keys.length;
  const shoot = async (kind, az, tag) => {
    await page.evaluate(({ sc, kind, az }) => window.__cat.cam(sc, kind, az), { sc, kind, az });
    await settle();
    await page.screenshot({ path: `${OUT}${id}-${tag}${kind === 'plan' ? '' : '-a' + az}.png` });
    if (has('stats')) console.log(`  ${id} ${tag} a${az} tris ${(await page.evaluate(() => window.__cat.sceneStats())).tris}`);
    shots++;
  };
  if (!has('closeonly')) for (const [kind, az] of views) await shoot(kind, az, kind);
  if (has('kit2') && has('close')) {
    const sites = await page.evaluate(() => window.__cat.sites());
    for (const [k, d, el, ty] of [['dormer', 2.6, 28, 0.7], ['chimney', 2.3, 30, 1.25], ['shake', 2.2, 38, 0], ['slate', 2.2, 38, 0]]) if (sites[k]) for (const az of [30, 120, 210, 300]) {
      await page.evaluate(({ p, az, d, el, ty }) => window.__cat.closeCam(p, az, d, el, ty), { p: sites[k], az, d, el, ty }); await settle();
      await page.screenshot({ path: `${OUT}${id}-close-${k}-a${az}.png` }); shots++;
    }
  }
  if (wantNight) { await night(); for (const [kind, az] of nightViews) await shoot(kind, az, 'night-' + kind); await day(); }
  rec.sec = Math.round((Date.now() - tc) / 1000);
  console.log(`${id}: ops ${res.applied}${res.noop.length ? ' noop ' + res.noop.length : ''} keys ${cov.keys.length} ${rec.sec}s`);
  report.cases.push(rec);
  // contact sheet
  const py = join(dirname(fileURLToPath(import.meta.url)), 'r14-sheet.py');
  spawnSync('python3', ['-I', py, OUT, id], { stdio: 'inherit' });
}
const summary = { world, mode: CORE ? 'core' : 'full', cases: report.cases.length, shots, minutes: +((Date.now() - t0) / 60000).toFixed(1), canonicalBuildingKinds: tot.building, exercisedBuildingKinds: report.kinds.bld.size, exercisedGroundKinds: report.kinds.ground.size, distinctTemplateKeys: report.kinds.keys.size, errors: f.errors.slice(0, 5) };
console.log(JSON.stringify(summary));
writeFileSync(`${OUT}_report${SH[1] > 1 ? '-' + SH[0] : ''}.json`, JSON.stringify({ ...summary, cases: report.cases, buildingKinds: [...report.kinds.bld], groundKinds: [...report.kinds.ground] }, null, 1));
await f.close();
process.exit(0);
