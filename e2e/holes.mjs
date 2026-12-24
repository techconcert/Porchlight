// Gap and hole check on the real generated town (R14): the structures (town chunks and near meshes, shells, domes, tubes, sky bridges, ground) are drawn with a debug material that
// paints front faces white and back faces magenta, both sides drawn, depth tested. A magenta pixel means the nearest surface is a back face: the view goes into a shell through a gap, or a face is flipped.
// The counts are back faces, not holes: everything built is drawn on both sides, so judge the crops (a dark inside, sky or ground where a surface should be).
// Props, people, animals, vehicles (instanced or batched) and everything transparent are left out; DOUBLE below lists what is meant to be seen from both sides.
// Cameras: round 4 spots, 8 headings at 2 heights, at 8 (shell near tier), 12, 20 and 34 units; the town is pinned to tier 0 at 8 and 12, tier 1 at 20, its own tiers at 34.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/holes.mjs [world...]   PORT=5183 SEEDS=1,2 OUT=/tmp/holes/ CROPS=8 SPOTS=3 SCALE=0.5 DISTS=8,12,20,34 FULL=24
// Result: <OUT><world>-<seed>.json (clusters by world position, largest first), <world>-<seed>-crops.jpg (left the game, right the debug view). Exit code 1 when a cluster over MIN pixels is left.
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';

const ALL = ['bay', 'hearthmoor', 'frostfjord', 'lantern', 'oasis', 'cloudrest', 'reddust', 'kelp', 'wildwood'];
const worlds = process.argv.slice(2).length ? process.argv.slice(2) : ALL;
const PORT = +(process.env.PORT ?? 5183), OUT = (process.env.OUT ?? '/tmp/holes/').replace(/\/?$/, '/');
const SEEDS = (process.env.SEEDS ?? '1,2').split(',').map(Number), CROPS = +(process.env.CROPS ?? 8), MIN = +(process.env.MIN ?? 3);
// Software GL takes about a second a view at full size: the views are screened at SCALE and each cluster is measured again at 1400x880 from the camera that saw it best. SPOTS built places.
const SCALE = +(process.env.SCALE ?? 0.5), SPOTS = +(process.env.SPOTS ?? 3);
mkdirSync(OUT, { recursive: true });

/** Meant to be seen from both sides, so not judged: [which material (program cache key), GLSL condition that drops the fragment, what it is]. */
const DOUBLE = [
  ['^shell', 'int(vS.w * 1024.0 + 0.5) - (int(vS.w * 1024.0 + 0.5) / 8) * 8 == 4', 'shell cloth (awnings, flags)'],
];

/** In the page: stop drawing, make the town, set up the debug materials. */
const SETUP = async ([seed, double, nSpots]) => {
  const P = window.porchlight, THREE = await import('/node_modules/.vite/deps/three.js');
  const R = P.renderer, scene = P.view.scene;
  P.follow.stop(); P.clock.speed = 0; P.resetMap(seed); P.generate(seed); P.clock.hour = 12;
  const draw = R.render.bind(R);
  R.render = () => {}; // (the app's loop goes on updating tiers, shells and levels of detail for the camera; only this script draws)
  R.shadowMap.autoUpdate = false;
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
  // Spots: built places far apart from each other, and a pier or bridge where there is one.
  const { grid, occ } = P, pos = grid.positions, built = [], wet = [];
  for (let v = 0; v < grid.vertexCount; v++) { if (occ.floors(v)) built.push(v); if (occ.hasPier(v)) wet.push(v); }
  const d = (a, b) => Math.hypot(pos[a * 2] - pos[b * 2], pos[a * 2 + 1] - pos[b * 2 + 1]);
  const around = (v) => built.filter((u) => d(u, v) < 4).length;
  const spots = [built.reduce((a, b) => (around(b) > around(a) ? b : a), built[0] ?? 0)];
  while (spots.length < nSpots && built.length > spots.length) spots.push(built.reduce((a, b) => (Math.min(...spots.map((s) => d(b, s))) * Math.sqrt(around(b)) > Math.min(...spots.map((s) => d(a, s))) * Math.sqrt(around(a)) ? b : a)));
  // (the last spot looks at a pier where there is one)
  if (wet.length) spots[spots.length - 1] = wet[wet.length >> 1];
  return spots.map((v) => [pos[v * 2], occ.groundY(v) + 0.3, -pos[v * 2 + 1]]);
};

/** In the page: put the camera there and let the app settle its detail for it. */
const AIM = async ([t, dist, elev, heading]) => {
  const P = window.porchlight, { view } = P, r = Math.cos(elev) * dist;
  view.follow.on = false; view.setHover(-1, 0); view.controls.minDistance = 0.3; view.controls.maxDistance = 1000; view.controls.enableDamping = false;
  view.camera.position.set(t[0] + Math.sin(heading) * r, t[1] + Math.sin(elev) * dist, t[2] + Math.cos(heading) * r);
  view.controls.target.set(...t); view.controls.update();
  const frame = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));
  await frame(); P.town.flush(); await frame();
  await new Promise((r) => setTimeout(r, 700)); P.town.flush(); await frame(); // (roofs and near meshes follow the camera a moment later: judged too soon, their gable walls showed from inside)
  view.camera.updateMatrixWorld();
};

let left = 0;
for (const world of worlds) {
  for (const seed of SEEDS) {
    const t0 = Date.now();
    const f = await launch({ port: PORT, dsf: 1, frozen: true, query: `?world=${world}&worlds=all` }), { page, errors } = f;
    page.setDefaultTimeout(600000);
    await page.addStyleTag({ content: '#tools, #colours, #levels, #topright, #morebtn, #clock, #idea { visibility: hidden }' });
    const spots = await page.evaluate(SETUP, [seed, DOUBLE, SPOTS]);
    await f.wait(1500);
    const sites = []; // clusters merged by world position: the largest sight of each, and how many views saw it
    let views = 0;
    for (const [dist, pin] of [[8, 0], [12, 0], [20, 1], [34, null]].filter(([d]) => (process.env.DISTS ?? '8,12,20,34').split(',').includes(String(d)))) {
      await page.evaluate((pin) => window.porchlight.town.pinTier(pin), pin);
      for (const [si, t] of spots.entries()) for (const elev of [0.5, 1.0]) for (let h = 0; h < 8; h++) {
        const cam = [t, dist, elev, h * Math.PI / 4 + 0.2];
        await page.evaluate(AIM, cam);
        const { found, ms } = await page.evaluate((scale) => { const t = performance.now(); window.__holes.debug(scale); const a = performance.now(); const found = window.__holes.clusters(); return { found, ms: [a - t, performance.now() - a].map(Math.round) }; }, SCALE);
        views++; if (process.env.TRACE && views % 24 === 1) console.log(world, views, dist, ((Date.now() - t0) / 1000).toFixed(1), found.length, ms);
        for (const c of found) {
          let s = sites.find((s) => Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) < 0.15);
          if (!s) sites.push((s = { ...c, views: 0, total: 0, cam, pin, spot: si }));
          else if (c.n > s.n) Object.assign(s, c, { cam, pin });
          s.views++; s.total += c.n;
        }
      }
    }
    // Every candidate is measured again at full size from the camera that saw it largest.
    const again = new Map(); // one full size draw per camera
    for (const s of sites.filter((s) => s.n > MIN)) { const k = `${s.pin}|${s.cam}`; (again.get(k) ?? again.set(k, []).get(k)).push(s); }
    const worst = [...again.values()].sort((a, b) => Math.max(...b.map((s) => s.n)) - Math.max(...a.map((s) => s.n))).slice(0, +(process.env.FULL ?? 24)); // (the rest keep their scaled size)
    for (const list of worst) {
      await page.evaluate((pin) => window.porchlight.town.pinTier(pin), list[0].pin);
      await page.evaluate(AIM, list[0].cam);
      const full = await page.evaluate(() => { window.__holes.debug(1); return window.__holes.clusters(); });
      for (const s of list) {
        const c = full.filter((c) => Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) < 0.25).sort((a, b) => b.n - a.n)[0];
        if (c) Object.assign(s, c); else s.n = 0;
      }
    }
    if (process.env.TRACE) console.log(world, 'full size draws', worst.length, 'of', again.size, ((Date.now() - t0) / 1000).toFixed(1));
    sites.sort((a, b) => b.n - a.n);
    const big = sites.filter((s) => s.n > MIN && (!process.env.ONLY || new RegExp(process.env.ONLY).test(s.part))); // (ONLY: a regex on the part, to see one family's crops)
    left += big.length;
    const crops = [];
    for (const s of big.slice(0, CROPS)) {
      await page.evaluate((pin) => window.porchlight.town.pinTier(pin), s.pin);
      await page.evaluate(AIM, s.cam);
      crops.push(await page.evaluate(async ([s, i]) => {
        const buf = window.__holes.debug(1), img = new Image(); img.src = window.__holes.real(); await img.decode();
        const W = img.width, H = img.height, C = 140, x0 = Math.max(0, Math.min(W - C, s.px[0] - C / 2)), y0 = Math.max(0, Math.min(H - C, s.px[1] - C / 2));
        const cv = document.createElement('canvas'); cv.width = 1120; cv.height = 560; const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
        g.drawImage(img, x0, y0, C, C, 0, 0, 560, 560);
        const dbg = g.createImageData(C, C);
        for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) { const k = ((H - 1 - y0 - y) * W + x0 + x) * 4, o = (y * C + x) * 4, f = buf[k]; const shade = f ? 0.55 + 0.45 * ((buf[k + 1] * 37) % 11) / 10 : 0; dbg.data.set(f === 2 ? [255, 0, 255, 255] : f ? [255 * shade, 255 * shade, 255 * shade, 255] : [30, 60, 90, 255], o); }
        const c2 = document.createElement('canvas'); c2.width = c2.height = C; c2.getContext('2d').putImageData(dbg, 0, 0); g.drawImage(c2, 560, 0, 560, 560);
        g.font = 'bold 16px sans-serif'; g.fillStyle = '#000'; g.fillRect(0, 0, 1120, 22); g.fillStyle = '#fff'; g.fillText(`#${i} ${s.n}px d${s.cam[1]} (${s.x}, ${s.y}, ${s.z}) ${s.part}`, 4, 16);
        return cv.toDataURL('image/jpeg', 0.9);
      }, [s, crops.length]));
    }
    if (crops.length) {
      const sheet = await page.evaluate(async (list) => {
        const cv = document.createElement('canvas'); cv.width = 1120 * 2; cv.height = 560 * Math.ceil(list.length / 2); const g = cv.getContext('2d');
        for (let i = 0; i < list.length; i++) { const img = new Image(); img.src = list[i]; await img.decode(); g.drawImage(img, (i % 2) * 1120, Math.floor(i / 2) * 560); }
        return cv.toDataURL('image/jpeg', 0.85);
      }, crops);
      writeFileSync(`${OUT}${world}-${seed}-crops.jpg`, Buffer.from(sheet.split(',')[1], 'base64'));
    }
    const parts = {};
    for (const s of big) { const k = s.part.replace(/ lit .*/, ''); parts[k] = (parts[k] ?? 0) + 1; }
    writeFileSync(`${OUT}${world}-${seed}.json`, JSON.stringify({ world, seed, views, big: big.length, all: sites.length, parts, sites }, null, 1));
    console.log(`${world} seed ${seed}: ${views} views, ${big.length} clusters over ${MIN} px (${sites.length} of any size), largest ${sites[0]?.n ?? 0} px, ${((Date.now() - t0) / 1000).toFixed(0)} s`, JSON.stringify(parts));
    if (errors.length) { left++; console.log(world, 'console errors', errors.slice(0, 3)); }
    await f.close();
  }
}
process.exit(left ? 1 : 0);
