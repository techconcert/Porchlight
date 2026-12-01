// #24: residents on terraces and in gardens. Run: node e2e/b24-shots.mjs -> docs/screenshots/b24-{terrace,garden}.png
import { launch, villageTown } from './fixtures.mjs';
const f = await launch({ port: 5200 });
const { page, wait, view, at } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
await villageTown(page); await wait(2500);
await at(11.2);
// Freeze time, then draw outings by hand until we have a terrace one and a garden one (all residents at home: jobs are far, so make everybody stay home).
const found = await page.evaluate(() => {
  const { peds, clock } = window.porchlight; clock.speed = 0;
  for (const w of peds.walkers.values()) { w.state = 'rest'; w.place = 'home'; w.work = -1; }
  const od = peds.outdoors, got = {};
  for (let n = 0; n < 4000 && !(got.terrace && got.garden); n++) {
    od.clear();
    od.update(11.2, 1, peds.walkers);
    for (const o of od.outings) { const k = o.z > 0.3 ? 'terrace' : 'garden'; if (!got[k]) got[k] = { x: o.x, y: o.y, z: o.z, kind: o.kind, dx: o.dx, dy: o.dy }; }
  }
  return { got, spots: [...od.spots.values()].flat().length };
});
console.log(JSON.stringify(found));
const show = async (name, o, back, up) => {
  await page.evaluate((o) => { const { peds } = window.porchlight, od = peds.outdoors; od.clear(); od.update(11.2, 1, peds.walkers); }, o);
  // Pin the exact outing: replace the first one with the wanted spot, fully grown.
  await page.evaluate((o) => { const { peds } = window.porchlight, od = peds.outdoors, w = [...peds.walkers.values()][0]; od.outings.length = 0; od.outings.push({ key: w.key, home: w.home, kind: o.kind, state: 'walk', look: w.look, x: o.x, y: o.y, z: o.z, dx: o.dx, dy: o.dy, sc: 1, phase: 0, squash: o.kind === 'water' ? 1 : o.kind === 'tend' ? 0.7 : 1, t: 5, dur: 9999 }); }, o);
  // Free camera (the orbit controls keep their target on the ground, which cannot look at a deck).
  await page.evaluate(([p, t]) => { const { view } = window.porchlight; view.controls.update = () => false; view.camera.position.set(...p); view.camera.lookAt(...t); view.camera.updateMatrixWorld(); }, [[o.x + back[0], o.z + up, -o.y + back[1]], [o.x, o.z + 0.12, -o.y]]); await wait(1500);
  await page.screenshot({ path: `docs/screenshots/b24-${name}.png` });
};
const front = (o, d) => [o.dx * d + o.dy * d * 0.5, -o.dy * d + o.dx * d * 0.5];
if (found.got.terrace) await show('terrace', { ...found.got.terrace, kind: 'read' }, front(found.got.terrace, 0.95), 0.4);
if (found.got.garden) await show('garden', { ...found.got.garden, kind: 'water' }, front(found.got.garden, 1.0), 0.4);
console.log('errors', f.errors);
await f.close(); process.exit(0);
