// Page-side checks and helpers shared by the e2e scripts (holes, soak, swarm). Functions named in capitals run in the page (page.evaluate).

/** Growth over measured rounds (soak.mjs): no later value comes back down and the sum is more than `slack`. */
export const keepsGrowing = (v, slack) => v.length > 1 && v.every((x, i) => !i || x >= v[i - 1]) && v.at(-1) - v[0] > slack;

/** In the page: the screen point where the current tool picks vertex v (the ground, or the top of what stands there), and nothing else would take the tap. */
export const AIM = ([v, level]) => {
  const P = window.porchlight, { grid, occ, config, view } = P, dom = view.renderer.domElement;
  view.camera.updateMatrixWorld();
  const g = occ.groundY(v), f = occ.floors(v), H = config.FLOOR_HEIGHT;
  const heights = level === 'ground' || !f ? [g + 0.02, g + 0.1] : [g + f * H, g + f * H + 0.1, g + (f - 0.5) * H, g + f * H + 0.25, g + 0.3];
  const x0 = grid.positions[v * 2], y0 = grid.positions[v * 2 + 1], S = config.LATTICE_EDGE / 2;
  for (const h of heights) for (const [dx, dy] of [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2], [0.3, 0.3], [-0.3, -0.3]]) {
    const p = new P.V3(x0 + dx * S, h, -(y0 + dy * S)).project(view.camera);
    if (p.z > 1) continue;
    const r = dom.getBoundingClientRect(), x = Math.round(((p.x + 1) / 2) * r.width + r.left), y = Math.round(((1 - p.y) / 2) * r.height + r.top);
    // (a finger tap within a few px of a button goes to the button: the browser's touch adjustment, as on a phone)
    const near = matchMedia('(pointer: coarse)').matches ? [[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16]] : [[0, 0]];
    if (document.elementFromPoint(x, y) !== dom || near.some(([i, j]) => { const e = document.elementFromPoint(x + i, y + j); return e && e !== dom; }) || P.follow.residentAt(x, y) >= 0) continue;
    if (P.pick(x, y) === v) return [x, y];
  }
  return null;
};

/** In the page: what is wrong with the panels as they stand. */
export const LAYOUT = () => {
  const vw = window.innerWidth, vh = window.innerHeight, out = [], shown = (e) => { const s = getComputedStyle(e); return !e.hidden && s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.1 && e.getBoundingClientRect().width > 0; };
  const panels = ['#tools', '#colours', '#levels', '#clock', '#morebtn', '#follow', '#idea'].map((s) => [s, document.querySelector(s)]).filter(([, e]) => e && shown(e));
  const off = (r) => r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1;
  for (const [s, e] of [...panels, ...['#menu', '#sheet', '#skypanel', '#photobar'].map((s) => [s, document.querySelector(s)]).filter(([, e]) => e && shown(e))]) {
    const r = e.getBoundingClientRect();
    if (off(r)) out.push(`${s} off screen [${r.left | 0},${r.top | 0},${r.right | 0},${r.bottom | 0}]`);
  }
  for (let i = 0; i < panels.length; i++) for (let j = i + 1; j < panels.length; j++) {
    const a = panels[i][1].getBoundingClientRect(), b = panels[j][1].getBoundingClientRect();
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) out.push(`${panels[i][0]} overlaps ${panels[j][0]}`);
  }
  const over = ['#menu.open', '#sheet', '#skypanel:not([hidden])'].some((s) => document.querySelector(s));
  if (!over) for (const [s, e] of panels) for (const b of e.matches('button') ? [e] : e.querySelectorAll('button')) {
    if (!shown(b)) continue;
    const r = b.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (off(r)) out.push(`${s} button "${b.textContent || b.title}" off screen`);
    else if (!hit || !(b === hit || b.contains(hit))) out.push(`${s} button "${b.textContent || b.title}" covered by ${hit?.id || hit?.tagName}`);
  }
  // (the name label and the notes take no taps, but must not lie over the panels)
  for (const s of ['#tagtip', '#note']) {
    const e = document.querySelector(s);
    if (over || !e || !shown(e)) continue;
    const a = e.getBoundingClientRect();
    if (off(a)) out.push(`${s} off screen [${a.left | 0},${a.top | 0},${a.right | 0},${a.bottom | 0}]`);
    for (const [p, q] of [...panels, ...(s === '#tagtip' ? [['#note', document.querySelector('#note')]] : [])].filter(([, q]) => q && shown(q))) { const b = q.getBoundingClientRect(); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) out.push(`${s} overlaps ${p}`); }
  }
  if (document.documentElement.scrollWidth > vw + 1) out.push('page scrolls sideways');
  if ([...document.querySelectorAll('button')].some((b) => /undo/i.test(b.textContent + b.title))) out.push('an undo button appeared: add it to this script');
  return out;
};

/** In the page: what is wrong with the town that stands. */
export const TOWN_CHECK = async (centre) => {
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
  const took = (k, t) => { (out.ms ??= {})[k] = Math.round(((out.ms ??= {})[k] ?? 0) + performance.now() - t); };
  const w = { grid, occ, town, groundAt: (await import('/src/grid/terrain.ts')).makeGroundAt(grid, occ) };
  const dist = (q) => Math.hypot(...[0, 1].map((c) => [0, 1, 2, 3].reduce((s, k) => s + pos[grid.quads[q * 4 + k] * 2 + c] / 4, 0) - pos[centre * 2 + c]));
  const built = []; for (let q = 0; q < grid.quadCount; q++) if ([0, 1, 2, 3].some((k) => occ.floors(grid.quads[q * 4 + k]) > 0) && dist(q) < 9) built.push(q);
  built.sort((x, y) => dist(x) - dist(y));
  const inQuad = (q, x, y) => [0, 1, 2, 3].every((k) => { const u = grid.quads[q * 4 + k], v = grid.quads[q * 4 + (k + 1) % 4]; return (pos[v * 2] - pos[u * 2]) * (y - pos[u * 2 + 1]) - (pos[v * 2 + 1] - pos[u * 2 + 1]) * (x - pos[u * 2]) >= -1e-9; });
  let roof = 0, floating = 0, windows = 0; const spots = [];
  for (const q of built.filter((_, i) => i % 3 === 0).slice(0, 4)) {
    let t = performance.now();
    const soup = M.buildSoup(w, M.windowOf(w, q), 0); took('soup', t); t = performance.now();
    const c = new M.Checker(soup, w, (x, z) => inQuad(q, x, -z), { world: '', town: 0, win: q, tier: 0 }, 200); took('bins', t); t = performance.now();
    c.edges(); took('edges', t); t = performance.now();
    c.floating(); took('floating', t); windows++;
    for (const f of c.out) {
      if (f.check === 'floating' && f.size > 0.05) { floating++; spots.push({ check: 'floating', part: f.part, x: f.x, y: f.y, z: f.z, note: f.note }); }
      if ((f.check === 'hole' || f.check === 'crack') && f.cls.endsWith('seethrough') && /^roof2:ROOF/.test(f.part) && f.size > 0.05) { roof++; spots.push({ check: 'roof-open', part: f.part, x: f.x, y: f.y, z: f.z, size: f.size }); }
    }
  }
  out.windows = windows; if (roof) out.roofOpen = roof; if (floating) out.floating = floating; if (spots.length) out.spots = spots.slice(0, 6);
  // a minute of the morning, when people set out: who is where
  const sim = performance.now();
  P.data.update(); P.clock.hour = 7.2; P.peds.reset(7.2);
  const nearest = (x, y) => { let best = -1, d = Infinity; for (let v = 0; v < N; v++) { const e = (pos[v * 2] - x) ** 2 + (pos[v * 2 + 1] - y) ** 2; if (e < d) { d = e; best = v; } } return best; };
  const nbrs = Array.from({ length: N }, () => new Set());
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) { const x = grid.quads[q * 4 + k], y = grid.quads[q * 4 + (k + 1) % 4]; nbrs[x].add(y); nbrs[y].add(x); }
  const way = (v) => occ.hasRoad(v) || occ.hasPier(v) || (occ.tubeMask?.(v) ?? 0) > 0;
  const bad = { walker: [], car: [] }; let walkers = 0, cars = 0;
  // A car going into or coming out of its garage is on the house's own ground, shrunk into the door (town/traffic.ts).
  const atGarage = (c) => [c.spot, c.pending?.dest].some((k) => { const s = P.traffic.spotBy?.get(k); return s?.garage && Math.hypot(c.x - s.x, c.y - s.y) < 1; });
  // The trodden paths from the sidewalk out to the work sites (town/sites.ts attachSites): a resident may walk these over open land, never over water, a river or a building.
  const trodden = (p) => { const w = P.data.walks; return (P.data.sites ?? []).some((st) => (st.nodes ?? []).some((n) => { const ax = w.x[st.approach], ay = w.y[st.approach], dx = w.x[n] - ax, dy = w.y[n] - ay, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - ax - dx * t, p.y - ay - dy * t) < 0.5; })); };
  for (let s = 1; s <= 240; s++) {
    const hour = 7.2 + s * 0.006;
    P.data.update(); P.peds.update(hour, 0.25); P.traffic.update(0.25);
    if (s % 40) continue;
    for (const p of P.peds.walkers.values()) { if (p.state !== 'walk') continue; walkers++; if (!Number.isFinite(p.x + p.y + p.z)) { bad.walker.push('nan'); continue; } const v = nearest(p.x, p.y); if (!way(v) && ![...nbrs[v]].some(way) && !(occ.bridges?.length) && !(trodden(p) && grid.terrain[v] === 0 && !occ.hasRiver(v) && occ.floors(v) === 0)) bad.walker.push(v); }
    for (const c of P.traffic.cars.values()) { if (c.state !== 'drive') continue; cars++; if (!Number.isFinite(c.x + c.y + c.z)) { bad.car.push('nan'); continue; } const v = nearest(c.x, c.y); if (!way(v) && !atGarage(c) && !(occ.bridges?.length)) bad.car.push(v); }
  }
  out.walkers = walkers; out.cars = cars; took('sim', sim);
  if (bad.walker.length) out.walkerOff = bad.walker.length;
  if (bad.car.length) out.carOff = bad.car.length;
  return out;
};

/** Meant to be seen from both sides, so not judged: [which material (program cache key), GLSL condition that drops the fragment, what it is]. */
export const DOUBLE = [
  ['^shell', 'int(vS.w * 1024.0 + 0.5) - (int(vS.w * 1024.0 + 0.5) / 8) * 8 == 4', 'shell cloth (awnings, flags)'],
];

/** In the page: set up `window.__holes` (the back-face debug view of holes.mjs). Install before anything replaces `renderer.render`. */
export const HOLES_INSTALL = async (double) => {
  const P = window.porchlight, THREE = await import('/node_modules/.vite/deps/three.js');
  const R = P.renderer, scene = P.view.scene;
  const draw = R.render.bind(R);
  const targets = new Map(), target = (k) => targets.get(k) ?? targets.set(k, [new THREE.WebGLRenderTarget(R.domElement.width * k, R.domElement.height * k, { type: THREE.FloatType }), new Float32Array(R.domElement.width * k * R.domElement.height * k * 4)]).get(k);
  let rt, buf;
  const mats = new Map(), names = [];
  const debugOf = (m, mesh) => {
    let d = mats.get(m);
    if (d) return d;
    const orig = m.onBeforeCompile, key = m.customProgramCacheKey(), id = mats.size + 1;
    d = m.clone();
    if (m.uniforms) d.uniforms = m.uniforms;
    d.side = THREE.DoubleSide; d.blending = THREE.NoBlending; d.polygonOffset = m.polygonOffset;
    names[id] = `${mesh.parent?.name || 'scene'}:${m.type.replace('Mesh', '').replace('Material', '')}:${/^[\w.-]{1,40}$/.test(key) ? key : Object.keys(mesh.geometry.attributes).join('.')}`;
    const drop = double.filter(([re]) => new RegExp(re).test(key)).map(([, c]) => `if (${c}) discard;\n`).join('');
    d.onBeforeCompile = (sh, r) => {
      orig.call(m, sh, r);
      const f = sh.fragmentShader, sub = f.includes('varying float vSrf') ? 'floor(vSrf + 0.5)' : f.includes('varying vec4 vS;') ? 'float(int(vS.w * 1024.0 + 0.5))' : '0.0', lit = f.includes('varying float vLit') ? 'vLit' : '0.0';
      const at = f.lastIndexOf('}');
      sh.fragmentShader = `${f.slice(0, at)}${drop}gl_FragColor = vec4(gl_FrontFacing ? 1.0 : 2.0, ${id * 256}.0 + ${sub}, ${lit}, gl_FragCoord.z);\ngl_FragDepth = gl_FragCoord.z + (gl_FrontFacing ? 0.0 : 6e-7);\n}`; // (where two faces coincide the front one wins)
    };
    d.customProgramCacheKey = () => `holes${id} ${key}`;
    d.needsUpdate = true;
    mats.set(m, d);
    return d;
  };
  /** Structures: every plain opaque mesh but the sky and the far open sea (instanced and batched things are props, people, animals and vehicles). */
  const judged = (o) => {
    const m = o.material;
    return o.isMesh && !o.isInstancedMesh && !o.isBatchedMesh && !Array.isArray(m) && !m.transparent && m.colorWrite && m.depthWrite && m.side !== THREE.BackSide && !(m.side === THREE.DoubleSide && m.polygonOffset) /* (flat paint on the ground: zebra crossings, DOUBLE too) */ && !/opensea/.test(m.customProgramCacheKey()) && o.geometry.attributes.position;
  };
  window.__holes = {
    names,
    /** Draw the debug view and read it back. */
    debug(scale) {
      [rt, buf] = target(scale);
      const swapped = [], hidden = [], list = [];
      scene.traverseVisible((o) => { if (o.geometry || o.isSprite) list.push(o); });
      for (const o of list) if (judged(o)) { swapped.push([o, o.material]); o.material = debugOf(o.material, o); } else { hidden.push(o); }
      const masks = hidden.map((o) => o.layers.mask); for (const o of hidden) o.layers.disableAll(); // (layers, so that children stay)
      const bg = scene.background, clear = R.getClearColor(new THREE.Color()), alpha = R.getClearAlpha();
      scene.background = null; R.setClearColor(0x000000, 0); R.setRenderTarget(rt); draw(scene, P.view.camera);
      R.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, buf);
      R.setRenderTarget(null); R.setClearColor(clear, alpha); scene.background = bg;
      for (const [o, m] of swapped) o.material = m;
      hidden.forEach((o, i) => { o.layers.mask = masks[i]; });
      return buf;
    },
    real() { draw(scene, P.view.camera); return R.domElement.toDataURL('image/png'); },
    /** Connected back-face pixels of the last debug view. */
    clusters() {
      const W = rt.width, H = rt.height, seen = new Uint8Array(W * H), out = [], cam = P.view.camera, stack = [];
      for (let i0 = 0; i0 < W * H; i0++) {
        if (buf[i0 * 4] !== 2 || seen[i0]) continue;
        seen[i0] = 1; stack.push(i0);
        const px = [];
        while (stack.length) {
          const i = stack.pop(), x = i % W, y = (i / W) | 0; px.push(i);
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = x + dx, v = y + dy, j = v * W + u; if (u >= 0 && v >= 0 && u < W && v < H && !seen[j] && buf[j * 4] === 2) { seen[j] = 1; stack.push(j); } }
        }
        px.sort((a, b) => a - b);
        const i = px[px.length >> 1], x = i % W, y = (i / W) | 0;
        const p = new P.V3((x + 0.5) / W * 2 - 1, (y + 0.5) / H * 2 - 1, buf[i * 4 + 3] * 2 - 1).unproject(cam), code = Math.round(buf[i * 4 + 1]);
        out.push({ n: Math.round(px.length * R.domElement.width / W * R.domElement.height / H), px: [Math.round((x + 0.5) * R.domElement.width / W), Math.round((H - y - 0.5) * R.domElement.height / H)], x: +p.x.toFixed(3), y: +p.y.toFixed(3), z: +p.z.toFixed(3), part: `${names[code >> 8]} srf ${code & 255} lit ${+buf[i * 4 + 2].toFixed(2)}` });
      }
      return out;
    },
  };
};
