// R6 #73: street decor shots in a dense town, by day and night: street level, near, and mid. Port 5313.
// Run: node e2e/r6-73-decor.mjs [tag]   (tag names the shots: before, after)
import { launch, denseTown } from './fixtures.mjs';

const tag = process.argv[2] ?? 'after';
const f = await launch({ port: 5313, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate(() => window.porchlight.resetMap(5));
await wait(1500);
await denseTown(page);
await wait(2500);
// The pan limit (scene.ts) would pull a street-level target back towards the island centre: drop its listener for the shots. (`view` turns the surface follow off, which eases the target to height 0, so each shot turns it back on: the camera then rides the real ground.)
await page.evaluate(() => { window.porchlight.view.controls._listeners = {}; });
const info = await page.evaluate(() => { const { props } = window.porchlight; const i = props.items; return { decor: i.decor?.length ?? 0, strings: i.strings?.length ?? 0, kinds: Object.fromEntries((i.decor ?? []).reduce((m, d) => m.set(d.kind, (m.get(d.kind) ?? 0) + 1), new Map())) }; });
console.log('decor', JSON.stringify(info), 'relief', await page.evaluate(() => window.porchlight.occ.relief));
if (process.argv[3] === 'count') { await f.close(); process.exit(0); }
// Camera spots: the decor nearest the middle of each kind, and the string nearest the middle.
const spots = await page.evaluate(() => {
  const { props } = window.porchlight, i = props.items, d = (p) => Math.hypot(p.x ?? (p.ax + p.bx) / 2, p.y ?? (p.ay + p.by) / 2);
  const pick = (list) => [...list].sort((a, b) => d(a) - d(b))[0];
  const out = {};
  for (const k of ['bench', 'trough', 'planter', 'pot', 'chair', 'bike']) { const p = pick((i.decor ?? []).filter((x) => x.kind === k)); if (p) out[k] = { x: p.x, y: p.y, z: p.z ?? 0, nx: p.nx, ny: p.ny }; }
  for (const k of ['bunting', 'lights']) { const s = pick((i.strings ?? []).filter((x) => x.kind === k)); if (s) out[k] = { z: s.z ?? 0, x: (s.ax + s.bx) / 2, y: (s.ay + s.by) / 2, dx: s.bx - s.ax, dy: s.by - s.ay }; }
  return out;
});
console.log('spots', Object.keys(spots).join(','));
const shot = async (name, hour, pos, target) => { await at(hour); await view(pos, target); await page.evaluate((z) => { const v = window.porchlight.view; v.follow.surface = () => z; v.follow.on = true; }, target[1]); await wait(1500); await page.screenshot({ path: `docs/qa/r6-73-${tag}-${name}.png` }); };
for (const [hour, tod] of [[12, 'noon'], [21, 'night']]) {
  // Street level, looking along the street from the middle of the road (the prop's outward normal points into the street).
  for (const [k, p] of Object.entries(spots)) {
    if (k === 'bunting' || k === 'lights') {
      // Along the street, under the string: the string's span is across the street, so look along its perpendicular.
      const L = Math.hypot(p.dx, p.dy), ax = -p.dy / L, ay = p.dx / L;
      await shot(`${k}-street-${tod}`, hour, [p.x - ax * 3.2, p.z + 0.5, -(p.y - ay * 3.2)], [p.x + ax * 2, p.z + 0.4, -(p.y + ay * 2)]);
      await shot(`${k}-near-${tod}`, hour, [p.x - ax * 1.6 + p.dx * 0.1, p.z + 1.1, -(p.y - ay * 1.6)], [p.x, p.z + 0.5, -p.y]);
      await shot(`${k}-mid-${tod}`, hour, [p.x - ax * 9, p.z + 5, -(p.y - ay * 9)], [p.x, p.z + 0.3, -p.y]);
      continue;
    }
    // Props: street level (a person's eye, 1.7 out), near (above the sidewalk, 2.6 out) and mid (about the closest the game allows, 6 out).
    const o = (d, side, h) => [p.x + p.nx * d - p.ny * side, p.z + h, -(p.y + p.ny * d + p.nx * side)];
    await shot(`${k}-street-${tod}`, hour, o(1.7, 0.7, 0.3), [p.x, p.z + 0.1, -p.y]);
    await shot(`${k}-near-${tod}`, hour, o(2.6, 1.0, 1.0), [p.x, p.z + 0.15, -p.y]);
    await shot(`${k}-mid-${tod}`, hour, o(1.5, 5.5, 2.2), [p.x, p.z + 0.2, -p.y]); // (along the street: the walls opposite hide a view from across)
  }
}
console.log('errors', JSON.stringify(f.errors));
await f.close();
