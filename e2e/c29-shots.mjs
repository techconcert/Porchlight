// #29: terrace detail at the roof tier distances, and perched birds on the surface. Run: node e2e/c29-shots.mjs -> docs/screenshots/c29-{terrace-mid,bird-perch}.png
import { launch, denseTown } from './fixtures.mjs';
const f = await launch({ port: 5211 });
const { page, wait, view, at } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
await denseTown(page, 'tall');
await at(14); await wait(2500);
const tgt = await page.evaluate(() => {
  const { grid, occ, town } = window.porchlight, P = grid.positions;
  let best = -1, d = 1e9;
  for (let v = 0; v < grid.vertexCount; v++) if (occ.floors(v) > 0 && town.roofPlan.terrace(v) && Math.hypot(P[v * 2], P[v * 2 + 1]) < d) { d = Math.hypot(P[v * 2], P[v * 2 + 1]); best = v; }
  return { x: P[best * 2], z: -P[best * 2 + 1], h: occ.floors(best) * 0.5 };
});
console.log('terrace', JSON.stringify(tgt));
for (const [name, dist] of [['terrace-mid', 19], ['terrace-near', 9]]) {
  await view([tgt.x + dist * 0.55, dist * 0.7 + tgt.h, tgt.z + dist * 0.8], [tgt.x, tgt.h, tgt.z]); await wait(2500);
  await page.screenshot({ path: `docs/screenshots/c29-${name}.png` });
  console.log(name, JSON.stringify(await page.evaluate(() => { const { town } = window.porchlight, t = town.tiers; return { want: [0, 1, 2].map((k) => t.want.filter((x) => x === k).length) }; })));
}
// Birds: put one on a hip roof apex and one on a gable apex, and look at them close.
const perch = await page.evaluate(() => {
  const { wildlife, town } = window.porchlight, out = [];
  const roofs = wildlife.h.perches.filter((s) => s.key[0] === 'r');
  for (const kind of ['hip', 'gable', 'ridge']) { const s = roofs.find((p) => town.roofPlan.roof(+p.key.slice(1)).kind === kind && Math.hypot(p.x, p.y) < 30); if (s) out.push({ kind, ...s }); }
  out.forEach((s, i) => { const b = wildlife.birds[i]; if (!b) return; Object.assign(b, { spot: s, x: s.x, y: s.y, z: s.z, flying: false, timer: 1e6, delay: 0 }); });
  return out;
});
console.log('perch', JSON.stringify(perch.map((p) => [p.kind, +p.z.toFixed(2)])));
for (const [i, name, cam] of [[0, 'bird-perch', [0.9, 0.55, 1.5]], [1, 'bird-perch2', [0.9, 0.5, 1.4]]]) {
  const s = perch[i]; if (!s) continue;
  await page.evaluate(([p, t]) => { const { view } = window.porchlight; view.controls.update = () => false; view.camera.position.set(...p); view.camera.lookAt(...t); view.camera.updateMatrixWorld(); }, [[s.x + cam[0], s.z + cam[1], -s.y + cam[2]], [s.x, s.z + 0.05, -s.y]]);
  await page.evaluate(([s, i]) => { const b = window.porchlight.wildlife.birds[i]; Object.assign(b, { spot: s, x: s.x, y: s.y, z: s.z, flying: false, timer: 1e6, delay: 0 }); }, [s, i]);
  await wait(1500);
  console.log(name, JSON.stringify(await page.evaluate((i) => { const b = window.porchlight.wildlife.birds[i]; return [b.x, b.z, b.flying]; }, i)));
  await page.screenshot({ path: `docs/screenshots/c29-${name}.png` });
}
console.log('errors', f.errors);
await f.close(); process.exit(0);
