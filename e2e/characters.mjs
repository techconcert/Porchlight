// Turnaround sheets of people, animals and vehicles: one turnaround sheet per world, drawn with the game's own instanced meshes and shaders.
// People (default): the world's eight characters from the front, side and back, then walking, at work (with the tool) and sitting.
// SHEET=animals: every animal and vehicle of the world from four sides-ish: three quarter, side, walking/rolling, and far (the light version); Wildwood's species also lying down, grazing and with a young one.
// SHEET=vehicles: every vehicle and boat in large cells (ONLY=id,id draws just those rows).
// Run: WORLD=bay|hearthmoor|frostfjord|lantern|oasis|cloudrest|reddust|kelp|wildwood CHROME_PATH=/opt/pw-browsers/chromium PORT=5181 [SHEET=animals|vehicles] [FAR=1] node e2e/characters.mjs  -> $OUT<world>.jpg (default /tmp/people/ or /tmp/animals/)
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const world = process.env.WORLD ?? 'bay', sheet = process.env.SHEET ?? 'people', OUT = process.env.OUT ?? `/tmp/${sheet}/`;
mkdirSync(OUT, { recursive: true });
let f;
for (let i = 0; !f; i++) f = await launch({ port: +(process.env.PORT ?? 5181), dsf: 1, frozen: true, query: `?world=${world}&worlds=all` }).catch((e) => { if (i > 2) throw e; });
const { page, errors } = f;

const people = async (far) => {
  const THREE = await import('/@id/three');
  const { createPeds } = await import('/src/render/figures.ts');
  const { theme } = await import('/src/theme/index.ts');
  const { allActs } = await import('/src/town/sites.ts');
  const W = 1400, H = 1260, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(W, H); r.setClearColor(0xd3e2d4);
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xdfeaff, 0x8a7a60, 1.7));
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.9); sun.position.set(-1, 1.4, 2); sc.add(sun);
  const cam = new THREE.OrthographicCamera(-1.8, 1.8, 1.62, -1.62, 0.1, 20);
  cam.position.set(0, 1.0, 4); cam.lookAt(0, 0, 0);
  const near = new THREE.PerspectiveCamera(); near.position.set(0, 0.2, far ? 200 : 2.5); // (every figure at its near level of detail, or FAR=1 the far one)
  const peds = createPeds(sc, near);
  const act = allActs().find((a) => a.prop && ['hoe', 'chop', 'sweep', 'scrub', 'dust', 'canvas', 'weave', 'wash', 'shovel', 'mooring'].includes(a.id)) ?? allActs().find((a) => a.prop);
  const walk = [], work = [];
  const rows = [['front', 0, 1], ['side', 1.5708, 0], ['back', 3.1416, 0], ['walking', 1.15, 0], ['working', 0.6, 0], ['sitting', 0.9, 0]];
  rows.forEach(([name, yaw], row) => {
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.43, y = 1.1 - row * 0.52;
      const skin = (i * 3) % theme().palette.skin.length; // (the game hashes a tone per resident: show the spread)
      const fig = { state: 'walk', look: [(i - skin + 16) % 8, 0, skin], x, y: 0, z: y - 0.07, dx: Math.sin(yaw), dy: -Math.cos(yaw), sc: 1, phase: name === 'walking' ? 1.1 + i * 0.35 : 0, squash: name === 'sitting' ? 0.45 : name === 'working' && act.id === 'hoe' ? 0.9 : 1 };
      (name === 'working' ? work : walk).push(name === 'working' ? { ...fig, kind: act.id } : fig);
    }
  });
  peds.draw(walk, work);
  r.render(sc, cam);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.drawImage(r.domElement, 0, 0); g.fillStyle = '#23302a'; g.font = 'bold 22px sans-serif';
  g.fillText(`${theme().id}: front, side, back, walking, working (${act.id}), sitting`, 12, 26);
  g.font = 'bold 15px sans-serif';
  theme().residents.cast?.forEach((m, i) => g.fillText(m.name, W / 2 + (i - 3.5) * 0.43 * (W / 3.6) - g.measureText(m.name).width / 2, H - 8));
  return cv.toDataURL('image/jpeg', 0.9);
};

/** One cell per entry and view: each drawn alone, so it gets the camera distance (level of detail) and frame it needs. */
const animals = async () => {
  const THREE = await import('/@id/three');
  const { createPeds, createCars } = await import('/src/render/figures.ts');
  const { createWildlife } = await import('/src/render/wildlife.ts');
  const { theme } = await import('/src/theme/index.ts');
  const t = theme(), entries = [];
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xdfeaff, 0x8a7a60, 1.7));
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.9); sun.position.set(-1, 1.4, 2); sc.add(sun);
  const near = new THREE.PerspectiveCamera();
  const V = 4, peds = createPeds(sc, near), cars = createCars(sc, near), wild = createWildlife(sc, near);
  const none = () => { peds.draw([]); cars.draw([]); wild.draw({ birds: [], flocks: [], fish: [] }); };
  const fig = (v, o = {}) => ({ state: 'walk', look: [0, v, 0], key: 1, x: 0, y: 0, z: -0.012, dx: 0, dy: -1, sc: 1, phase: 0, ...o });
  const face = (yaw) => ({ dx: Math.sin(yaw), dy: -Math.cos(yaw) });
  if (t.residents.species) {
    const NAMES = ['fox', 'rabbit', 'badger', 'hedgehog', 'squirrel', 'beaver', 'deer', 'otter', 'owl', 'mole', 'boar', 'bear'];
    for (let v = 0; v < t.residents.species.count; v++) entries.push({ name: NAMES[v], size: v === 6 || v === 11 || v === 10 ? 1.0 : 0.62, views: [
      () => peds.draw([fig(v, face(0.6))]), () => peds.draw([fig(v, face(1.5708))]), () => peds.draw([fig(v, { ...face(1.2), phase: 0.9 + v, key: 3 })]), () => peds.draw([fig(v, face(-2.3))]),
    ] });
  }
  t.mobility.vehicles.forEach((k, ki) => {
    const car = (yaw, far = 0, dist = 0) => () => { near.position.set(0, 0.2, far ? 30 : 1.5); const c = { id: dist, kind: ki, body: ki, x: 0, y: 0, z: -0.02 - k.travelHeight, sc: 1, ...face(yaw) }; cars.draw([c]); };
    entries.push({ name: k.id, size: k.id.includes('camelstring') ? 1.5 : 0.9, views: [car(0.6), car(1.5708), car(-2.3), car(0.6, 1)] });
  });
  if (t.openSea.wildlife) {
    const bird = (yaw, flying) => () => wild.draw({ birds: [{ id: 0, x: 0, y: 0, z: 0, yaw: yaw - Math.PI / 2, flying, flap: 1 }], flocks: [], fish: [] });
    const duck = (yaw, at) => () => wild.draw({ birds: [], fish: [], flocks: [Array.from({ length: at + 1 }, (_, i) => ({ id: i, x: i === at ? 0 : 9, y: 0, z: 0, yaw: yaw - Math.PI / 2, ashore: true }))] });
    entries.push({ name: 'bird', size: 0.5, views: [bird(0.6, false), bird(1.5708, false), bird(0.9, true), bird(-2.3, false)] });
    ['drake', 'duck', 'duckling'].forEach((name, at) => entries.push({ name, size: 0.45, views: [duck(0.6, at), duck(1.5708, at), duck(-2.3, at), duck(0.05, at)] }));
  }
  // Animals that stand in scenes (work sites, shores, the sea floor, evening walks), per world.
  const STILL = { bay: ['dog', 'heron'], hearthmoor: ['dog', 'sheep', 'lamb', 'pig'], frostfjord: ['sheep', 'lamb'], lantern: ['dog', 'cormorant'], oasis: ['dog'], cloudrest: ['dog'], reddust: [], kelp: ['fish', 'turtle'], wildwood: [] };
  const { CREATURES, placeCreature } = await import('/src/theme/creatures.ts');
  const { Builder } = await import('/src/theme/geo.ts');
  for (const name of STILL[t.id] ?? []) {
    const b = new Builder();
    placeCreature(b, CREATURES[name](), 0);
    const mesh = new THREE.Mesh(b.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }));
    mesh.visible = false; sc.add(mesh);
    entries.push({ name, size: 0.6, views: [0.6, 1.5708, -2.3, 0.05].map((yaw) => () => { mesh.visible = true; mesh.rotation.y = yaw; }), hide: () => { mesh.visible = false; } });
  }
  const per = entries.length > 7 ? 2 : 1, cw = Math.floor(1400 / (V * per)), ch = Math.floor(cw * 0.82), rows = Math.ceil(entries.length / per);
  const W = cw * V * per, H = ch * rows, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(W, H); r.setClearColor(0xd3e2d4); r.autoClear = false; r.clear(); r.setScissorTest(true);
  for (let e = 0; e < entries.length; e++) {
    const en = entries[e], s = en.size;
    const cam = new THREE.OrthographicCamera(-s / 2, s / 2, s * 0.41, -s * 0.41, 0.1, 20);
    cam.position.set(0, 2, 4); cam.lookAt(0, 0, 0); cam.position.y += s * 0.2; 
    for (let v = 0; v < V; v++) {
      none(); for (const o of entries) o.hide?.();
      near.position.set(0, 0.2, 1.5);
      en.views[v]();
      const x = ((e % per) * V + v) * cw, y = H - (Math.floor(e / per) + 1) * ch;
      r.setViewport(x, y, cw, ch); r.setScissor(x, y, cw, ch); r.clear(); r.render(sc, cam);
    }
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.drawImage(r.domElement, 0, 0); g.fillStyle = '#23302a'; g.font = 'bold 15px sans-serif';
  entries.forEach((en, e) => g.fillText(en.name, (e % per) * V * cw + 6, Math.floor(e / per) * ch + 16));
  return cv.toDataURL('image/jpeg', 0.9);
};

/** SHEET=vehicles (#207): one row per vehicle (three quarter, side, rear and the far model the play view shows), then the boats and the ferry of a world with water. Large cells. */
const vehicles = async (only) => {
  const THREE = await import('/@id/three');
  const { createCars } = await import('/src/render/figures.ts');
  const { theme } = await import('/src/theme/index.ts');
  const { Builder } = await import('/src/theme/geo.ts');
  const { boatGeometry } = await import('/src/render/opensea.ts');
  const t = theme(), sc = new THREE.Scene(), near = new THREE.PerspectiveCamera(), entries = [];
  sc.add(new THREE.HemisphereLight(0xdfeaff, 0x8a7a60, 1.7));
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.9); sun.position.set(-1, 1.4, 2); sc.add(sun);
  const cars = createCars(sc, near);
  if (t.id !== 'wildwood') t.mobility.vehicles.forEach((k, ki) => {
    const car = (yaw, far = false) => () => { near.position.set(0, 0.2, far ? 30 : 1.5); cars.draw([{ id: ki, kind: ki, body: ki, x: 0, y: 0, z: -0.02 - k.travelHeight, sc: 1, dx: Math.sin(yaw), dy: -Math.cos(yaw) }]); };
    const b = new Builder();
    k.build(b, new Builder(), 0, 0, 0, 0, 1);
    let x = 0, y = 0, z = 0;
    for (let i = 0; i < b.pos.length; i += 3) { x = Math.max(x, Math.abs(b.pos[i])); y = Math.max(y, b.pos[i + 1]); z = Math.max(z, Math.abs(b.pos[i + 2])); }
    entries.push({ name: k.id, size: Math.max(Math.hypot(x, z) * 2.2, y * 1.8), mid: y / 2, views: [car(0.7), car(1.5708), car(-2.3), car(0.7, true)] });
  });
  const boat = (name, size, geo) => {
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
    mesh.visible = false; sc.add(mesh);
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    entries.push({ name, size: size ?? Math.max(bb.max.x - bb.min.x, (bb.max.y - bb.min.y) * 1.3) * 1.15, mid: (bb.max.y + bb.min.y) / 2, views: [0.6, 0, -2.4, 1.3].map((yaw) => () => { mesh.visible = true; mesh.rotation.y = yaw - 0.0; }), hide: () => { mesh.visible = false; } });
  };
  if (t.surround.kind === 'sea' && t.openSea.boats) for (const kind of [0, 1, 2]) {
    const c = t.palette.coats, b = { kind, hull: c[kind % c.length], trim: t.palette.trim, coat: c[(kind + 2) % c.length] };
    boat(`boat ${kind}`, undefined, t.openSea.boat?.(b) ?? boatGeometry(b));
  }
  if (t.surround.kind === 'sea' && t.openSea.ferry) { const b = new Builder(); t.ferry.boat(b); boat('ferry', undefined, b.geometry()); }
  (t.props.moored ?? []).forEach((fn, i) => { const b = new Builder(); fn(b); boat(`moored ${i}`, undefined, b.geometry()); });
  for (const k of t.sites?.kinds ?? []) if (k.row) { const b = new Builder(); k.row.build(b, { lod: 0 }); boat(`work boat ${k.id}`, undefined, b.geometry()); }
  if (only) entries.splice(0, entries.length, ...entries.filter((e) => only.split(',').includes(e.name)));
  const V = 4, cw = 450, ch = 340, W = cw * V, H = ch * entries.length, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(W, H); r.setClearColor(0xd3e2d4); r.autoClear = false; r.clear(); r.setScissorTest(true);
  for (let e = 0; e < entries.length; e++) {
    const en = entries[e], s = en.size;
    const cam = new THREE.OrthographicCamera(-s / 2, s / 2, s * ch / cw / 2, -s * ch / cw / 2, 0.1, 80);
    cam.position.set(0, en.mid + 20 * 0.42, 20); cam.lookAt(0, en.mid, 0);
    for (let v = 0; v < V; v++) {
      cars.draw([]); for (const o of entries) o.hide?.();
      en.views[v]();
      const x = v * cw, y = H - (e + 1) * ch;
      r.setViewport(x, y, cw, ch); r.setScissor(x, y, cw, ch); r.clear(); r.render(sc, cam);
    }
  }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'); g.drawImage(r.domElement, 0, 0); g.fillStyle = '#23302a'; g.font = 'bold 18px sans-serif';
  entries.forEach((en, e) => g.fillText(`${t.id}: ${en.name}`, 8, e * ch + 20));
  return cv.toDataURL('image/jpeg', 0.9);
};

const data = await page.evaluate(sheet === 'animals' ? animals : sheet === 'vehicles' ? vehicles : people, sheet === 'vehicles' ? process.env.ONLY ?? '' : !!process.env.FAR);
writeFileSync(`${OUT}${world}.jpg`, Buffer.from(data.split(',')[1], 'base64'));
console.log(world, errors.length ? 'ERRORS ' + errors.slice(0, 3).join(' | ') : 'no console errors');
await f.close();
process.exit(0);
