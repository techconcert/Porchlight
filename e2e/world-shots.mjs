// Wildlife and tree-tool shots (village): world-tree-tool, world-birds, world-ducks, world-fish, world-night.
// Run: node e2e/world-shots.mjs [tree|all]  ->  docs/screenshots/world-*.png
import { launch, villageTown, riverTown } from './fixtures.mjs';
const only = process.argv[2] ?? 'all';
const f = await launch();
const { page, wait, S, view, at } = f;
const OUT = 'docs/screenshots/';
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
const shot = async (name, pos, target, hour = 11) => {
  await at(hour); await view(pos, target);
  // The orbit controls pin the look-at height to the ground; pin it to the target's height instead so a bird or duck is centred.
  await page.evaluate((ty) => { const { controls } = window.porchlight.view; Object.defineProperty(controls.target, 'y', { configurable: true, get: () => ty, set: () => {} }); controls.update(); }, target[1]);
  await wait(900);
  await page.evaluate(() => window.porchlight.town.flush());
  await page.screenshot({ path: `${OUT}world-${name}.png` });
};

if (only === 'tree' || only === 'all') {
  await villageTown(page); await wait(1200);
  // Free meadow spots (no tree or garden within 0.5) near the crossroads, away from the roads.
  const spots = await page.evaluate(() => {
    const { grid, occ, props } = window.porchlight, P = grid.positions, it = props.items, out = [];
    for (let v = 0; v < grid.vertexCount; v++) {
      if (grid.boundary[v] || occ.ground(v) !== 0) continue;
      const x = P[v * 2], y = P[v * 2 + 1];
      if ([...it.trees, ...it.gardens].some((t) => Math.hypot(t.x - x, t.y - y) < 0.45)) continue;
      let near = false;
      for (let u = 0; u < grid.vertexCount && !near; u++) near = occ.ground(u) !== 0 && Math.hypot(P[u * 2] - x, P[u * 2 + 1] - y) < 2.6;
      if (near) continue;
      out.push({ v, x, y, d: Math.hypot(x - 4, y + 9) });
    }
    return out.sort((a, b) => a.d - b.d).slice(0, 8);
  });
  console.log('free spots', spots.length);
  await page.evaluate(() => window.porchlight.toolbar.select('tree'));
  await at(12);
  const sel = spots.slice(0, 5), cx = sel.reduce((s, p) => s + p.x, 0) / 5, cy = sel.reduce((s, p) => s + p.y, 0) / 5;
  await view([cx - 4, 6.5, -cy + 9], [cx, 0, -cy]); await wait(900);
  await page.evaluate(() => window.porchlight.town.flush());
  const chosen = spots.slice(0, 5);
  for (const p of chosen.slice(0, 4)) {
    const [x, y] = await page.evaluate((v) => window.porchlight.project(v, 0), p.v);
    console.log('click', p.v, Math.round(x), Math.round(y), 'pick', await page.evaluate(([x, y]) => window.porchlight.pick(x, y), [x, y]));
    await page.mouse.move(x - 4, y - 4); await page.mouse.move(x, y); await wait(150); await page.mouse.click(x, y); await wait(150);
  }
  const last = chosen[4], [hx, hy] = await page.evaluate((v) => window.porchlight.project(v, 0), last.v);
  await page.mouse.move(hx - 4, hy - 4); await page.mouse.move(hx, hy); await wait(600);
  await page.screenshot({ path: `${OUT}world-tree-tool.png` });
  console.log("planted", await page.evaluate(() => window.porchlight.planted.size));
}
if (only === 'wild' || only === 'all') {
  await riverTown(page); await wait(1500);
  await page.evaluate(() => { window.porchlight.clock.speed = 0; }); // the shots step the wildlife by hand
  const sim = (sec, hour = 11) => page.evaluate(([sec, hour]) => { const { wildlife } = window.porchlight; for (let t = 0; t < sec; t += 0.05) wildlife.update(0.05, hour); return wildlife.counts; }, [sec, hour]);
  console.log('counts', await sim(40));
  /** Frame a target from the first of several directions whose line of sight is not blocked by a roof or tree: off = [distance, height]. */
  const look = async (name, hour, find, off) => {
    const t = await page.evaluate(find);
    if (!t) { console.log(name, 'nothing to show'); return; }
    const cam = await page.evaluate(([t, off]) => {
      const { view, town, props, ray, V3 } = window.porchlight, objs = [view.ground, town.group, props.group];
      for (const dist of [off[0], off[0] * 1.6, off[0] * 2.4]) for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 + 0.6, p = [t.x + Math.cos(a) * dist, t.y + off[1] * (dist / off[0]), t.z + Math.sin(a) * dist];
        const dir = new V3(t.x - p[0], t.y - p[1], t.z - p[2]), L = dir.length();
        ray.set(new V3(...p), dir.normalize());
        const hit = ray.intersectObjects(objs, true)[0];
        if (!hit || hit.distance > L - 0.15) return p;
      }
      return [t.x + off[0], t.y + off[1], t.z + off[0]];
    }, [t, off]);
    await shot(name, cam, [t.x, t.y, t.z], hour);
    console.log(name, JSON.stringify(t), JSON.stringify(cam));
  };
  // Birds: one mid-flight if any, near others if possible.
  await sim(5);
  for (let i = 0; i < 40 && !(await page.evaluate(() => window.porchlight.wildlife.birds.some((b) => b.flying && b.z > 0.8))); i++) await sim(1.3);
  // A bird sitting on a roof apex or a tree top (the nearest to the first flying one if any), seen from the side so the ridge shows.
  const perched = (prefix) => `(() => {
    const { wildlife } = window.porchlight, c = wildlife.birds.filter((b) => !b.flying && b.z > 1 && b.spot && b.spot.key.startsWith('${prefix}'));
    const fl = wildlife.birds.find((b) => b.flying), key = (b) => (fl ? Math.hypot(b.x - fl.x, b.y - fl.y) : 0);
    const p = c.sort((a, b) => key(a) - key(b))[0];
    return p && { x: p.x, y: p.z, z: -p.y };
  })()`;
  await look('birds', 11, perched('r'), [2.2, 0.9]);
  for (let i = 0; i < 60 && !(await page.evaluate(() => window.porchlight.wildlife.flocks.some((f) => f.every((u) => u.ashore)))); i++) await sim(2);
  // Ducks: the group with the most ducks ashore (else the first), framed on its centre.
  await look('ducks', 11, () => { const g = window.porchlight.wildlife.flocks.map((f) => ({ f, n: f.filter((u) => u.ashore).length })).sort((a, b) => b.n - a.n)[0]; if (!g) return null; const f = g.f, m = (k) => f.reduce((s, u) => s + u[k], 0) / f.length; return { x: m('x'), y: f[0].z + 0.05, z: -m('y') }; }, [1.9, 1.1]);
  // Fish: the most visible one, seen from above.
  for (let i = 0; i < 30 && !(await page.evaluate(() => window.porchlight.wildlife.fish.some((u) => u.alpha > 0.95))); i++) await sim(1);
  await look('fish', 11, () => { const f = [...window.porchlight.wildlife.fish].sort((a, b) => b.alpha - a.alpha)[0]; return f && { x: f.x, y: -0.14, z: -f.y }; }, [1.4, 2.0]);
  // Night: roosting birds under the lamps.
  await sim(60, 23);
  await look('night', 22.8, perched('r'), [2.0, 0.8]);
}
console.log('errors', f.errors);
await f.close(); process.exit(0);
