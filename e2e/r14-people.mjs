// R14 people (#206): one turnaround sheet per world, drawn with the game's own instanced meshes and shader: the eight variants from the front, side and back, then walking, at work (with the tool) and sitting.
// Run: WORLD=bay|hearthmoor|frostfjord|lantern|oasis|cloudrest|reddust|kelp CHROME_PATH=/opt/pw-browsers/chromium PORT=5181 node e2e/r14-people.mjs  -> $OUT<world>.jpg (default /tmp/people/)
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const world = process.env.WORLD ?? 'bay', OUT = process.env.OUT ?? '/tmp/people/';
mkdirSync(OUT, { recursive: true });
let f;
for (let i = 0; !f; i++) f = await launch({ port: +(process.env.PORT ?? 5181), dsf: 1, frozen: true, query: `?world=${world}&worlds=all` }).catch((e) => { if (i > 2) throw e; });
const { page, errors } = f;
const data = await page.evaluate(async () => {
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
  const near = new THREE.PerspectiveCamera(); near.position.set(0, 0.2, 2.5); // (every figure at its near level of detail)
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
  return cv.toDataURL('image/jpeg', 0.9);
});
writeFileSync(`${OUT}${world}.jpg`, Buffer.from(data.split(',')[1], 'base64'));
console.log(world, errors.length ? 'ERRORS ' + errors.slice(0, 3).join(' | ') : 'no console errors');
await f.close();
process.exit(0);
