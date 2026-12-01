// Roof perch check: for every roof perch the wildlife offers, raycast down onto the built town and report (visible top minus perch height) per roof kind.
// Run: node e2e/perch-check.mjs
import { launch, riverTown } from './fixtures.mjs';
const f = await launch({ port: 5198 });
await riverTown(f.page); await f.wait(1500);
const out = await f.page.evaluate(() => {
  const { wildlife, town, ray, V3, config } = window.porchlight, rows = [];
  town.flush();
  for (const s of wildlife.h.perches) {
    if (!s.key.startsWith('r')) continue;
    const v = +s.key.slice(1), kind = town.roofPlan.roof(v).kind;
    let top = null;
    for (const [dx, dz] of [[0, 0], [0.01, 0], [-0.01, 0], [0, 0.01], [0, -0.01]]) { ray.set(new V3(s.x + dx, 20, -s.y + dz), new V3(0, -1, 0)); const hit = ray.intersectObject(town.group, true)[0]; if (hit) top = Math.max(top ?? 0, 20 - hit.distance); }
    rows.push({ key: s.key, kind, perch: +s.z.toFixed(2), top: top === null ? null : +top.toFixed(2) });
  }
  return rows;
});
for (const r of out) console.log(r.key, r.kind, 'perch', r.perch, 'top', r.top, 'diff', r.top === null ? '-' : (r.top - r.perch).toFixed(2));
await f.close(); process.exit(0);
