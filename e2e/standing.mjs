// Does anybody stand, sit or work inside something, above the ground or sunk in it? Every place a person can be put to (work-site spots and the ends of their pacing, garden, terrace and window-box spots,
// market and festival places, animals out) of a generated town (SEED, default 7) is probed against what is really drawn there: short rays across the body (waist and knee) and one down to the support.
// Run: HOUR=22 for the evening (lantern festival); WORLD=bay,oasis PORT=5182 CHROME_PATH=/opt/pw-browsers/chromium node e2e/standing.mjs   (default: every world; SHOTS=dir/ writes a close view of the first faults; exit code 1 on a fault)
import { mkdirSync } from 'node:fs';
import { launch } from './fixtures.mjs';

// Worlds' field-like sites: the worker stands among the crop on purpose.
const CROPS = ['strip-field', 'rice-paddy', 'tea-rows', 'terrace-plot'];
const ALL = 'bay,hearthmoor,frostfjord,lantern,oasis,cloudrest,reddust,kelp,wildwood';
const hour = +(process.env.HOUR ?? 13);
let bad = false;
for (const world of (process.env.WORLD ?? ALL).split(',')) {
  const f = await launch({ port: +(process.env.PORT ?? 5182), dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
  const { page, errors, wait } = f;
  await page.setViewportSize({ width: 480, height: 320 }); // (the software renderer draws every frame)
  await page.evaluate(([seed, hour]) => { const p = window.porchlight; p.generate(seed); p.clock.speed = 0; p.clock.hour = hour; p.events.force.market = true; p.events.force.festival = hour < 18 ? 'bunting' : 'lantern'; }, [+(process.env.SEED ?? 7), hour]);
  await wait(2500);
  const spots = await page.evaluate(async ([crops, hour]) => {
    const { theme } = await import('/src/theme/index.ts');
    const p = window.porchlight, out = [], lift = p.peds.around.list.length ? 0.012 : 0.07;
    p.events.update(hour, 0); p.events.settle();
    p.sites = theme().sites?.kinds.map((k) => k.id) ?? [];

    for (const s of p.data.sites) for (const q of s.spots) {
      out.push({ what: `site ${p.sites[s.kind]} spot ${q.slot}`, site: s.kind, x: q.x, y: q.y, z: q.z, crop: crops.includes(p.sites[s.kind]) });
    }
    for (const list of p.peds.outdoors.spots.values()) for (const q of list) out.push({ what: q.kind, x: q.x, y: q.y, z: q.z });
    for (const g of p.events.guests) out.push({ what: g.key <= -1e6 ? 'festival' : 'market', x: g.x, y: g.y, z: g.z });
    for (const a of p.peds.around.list) out.push({ what: 'animal', x: a.x, y: a.y, z: a.z });
    // nobody is drawn while probing: only what stands there counts
    p.figures.draw([]); p.figures.draw = () => 0;
    return out.map((q) => ({ ...q, lift, kelp: theme().id === 'kelp' }));
  }, [CROPS, hour]);
  const tiles = new Map();
  for (const s of spots) { const k = `${Math.round(s.x / 3)},${Math.round(s.y / 3)}`; (tiles.get(k) ?? tiles.set(k, []).get(k)).push(s); }
  const faults = [];
  for (const list of tiles.values()) {
    const c = list[0];
    await page.evaluate((c) => { const { view } = window.porchlight; view.follow.on = false; view.controls.minDistance = 0.3; view.camera.position.set(c.x + 2.2, c.z + 3, -c.y + 2.6); view.controls.target.set(c.x, c.z, -c.y); view.controls.update(); }, c);
    await wait(120);
    faults.push(...await page.evaluate((list) => {
      const p = window.porchlight, ray = p.ray, V = p.V3, meshes = [], out = [];
      p.town.flush(); p.view.scene.updateMatrixWorld();
      p.view.scene.traverseVisible((o) => { if (o.isMesh && !o.geometry.getAttribute('aPhase') && !o.material.transparent && !o.material.isShaderMaterial) { meshes.push(o); if (o.material.colorWrite === false) o.geometry.setDrawRange(0, Infinity); // (shell buildings are probed by their plain copy)
        if (o.isInstancedMesh) o.boundingSphere = null; else if (!o.isBatchedMesh) { o.geometry.boundingSphere = null; o.geometry.boundingBox = null; } } });
      const cast = (from, dir, far) => { ray.set(from, dir); ray.near = 0; ray.far = far; return ray.intersectObjects(meshes, false)[0]; };
      const paint = (h) => { const c = h.object.geometry.getAttribute('color'); return c && h.face ? [c.getX(h.face.a), c.getY(h.face.a), c.getZ(h.face.a)].map((v) => v.toFixed(2)).join('/') : '-'; };
      for (const s of list) {
        const foot = s.z + s.lift, faults = [];
        // (a hair off the spot: a ray exactly down a seam between two triangles of the ground falls through it)
        const down = cast(new V(s.x + 0.002, foot + 0.2, -s.y + 0.001), new V(0, -1, 0), 1.2);
        const gap = down ? foot - down.point.y : 9;
        // (a Kelp deck sits under its dome with no click copy of its own to probe)
        if (gap > 0.07 && !(s.what === 'terrace' && s.kelp)) faults.push(`floats ${gap.toFixed(2)}`);
        // (in a field the worker stands among the crop: the sinking and body checks do not apply)
        if (gap < -0.07 && !s.crop) faults.push(`sunk ${(-gap).toFixed(2)}`);
        for (const h of s.crop ? [] : [0.1, 0.19]) for (let k = 0; k < 8 && faults.length === 0; k++) {
          const a = (k * Math.PI) / 4, dx = Math.cos(a), dz = Math.sin(a);
          const hit = cast(new V(s.x + dx * 0.07, foot + h, -s.y + dz * 0.07), new V(-dx, 0, -dz), 0.12);
          if (hit) faults.push(`inside something ${(hit.point.x - s.x).toFixed(2)},${(hit.point.y - foot).toFixed(2)},${(-hit.point.z - s.y).toFixed(2)} of ${hit.object.name || hit.object.parent?.name || 'mesh'} colour ${paint(hit)}`);
        }
        if (faults.length) {
          const site = s.site === undefined ? undefined : p.data.sites.find((t) => t.spots.some((q) => Math.hypot(q.x - s.x, q.y - s.y) < 1.2));
          // where the spot is in the site's own frame, to find the part of the model it meets
          const at = site ? `local ${((s.x - site.x) * Math.cos(site.a) + (s.y - site.y) * Math.sin(site.a)).toFixed(2)},${((s.x - site.x) * Math.sin(site.a) - (s.y - site.y) * Math.cos(site.a)).toFixed(2)}` : '';
          const items = p.props.items, close = ['trees', 'gardens', 'yard', 'lamps', 'decor', 'trades'].flatMap((k) => items[k].map((o) => ({ k: `${k}${o.kind === undefined ? '' : ` ${o.kind}`}`, d: Math.hypot(o.x - s.x, o.y - s.y) }))).filter((o) => o.d < 0.6).sort((a, b) => a.d - b.d).slice(0, 2);
          out.push({ ...s, fault: `${faults[0]} ${at} near ${close.map((o) => `${o.k} ${o.d.toFixed(2)}`).join(', ')}` });
        }
      }
      return out;
    }, list));
  }
  const tally = new Map(), total = new Map();
  for (const s of spots) total.set(s.what, (total.get(s.what) ?? 0) + 1);
  for (const s of faults) { const k = `${s.what}: ${s.fault.split(' ')[0]}`; (tally.get(k) ?? tally.set(k, []).get(k)).push(s); }
  console.log(world, `${spots.length} places, ${faults.length} faults`);
  for (const [k, v] of tally) console.log(`  ${k} ${v.length}/${total.get(v[0].what)}  (${v[0].fault} at ${v[0].x.toFixed(1)},${v[0].y.toFixed(1)})`);
  if (process.env.SHOTS) {
    mkdirSync(process.env.SHOTS, { recursive: true });
    await page.setViewportSize({ width: 700, height: 520 });
    let n = 0;
    for (const [k, v] of tally) {
      const s = v[0];
      await page.evaluate((s) => { const { view } = window.porchlight; view.camera.position.set(s.x + 0.7, s.z + 0.9, -s.y + 0.9); view.controls.target.set(s.x, s.z + 0.15, -s.y); view.controls.update(); }, s);
      await wait(900);
      await page.screenshot({ path: `${process.env.SHOTS}${world}-${n++}.jpg`, type: 'jpeg', quality: 85 });
      console.log(`    shot ${world}-${n - 1}: ${k}`);
    }
  }
  if (faults.length || errors.length) bad = true;
  if (errors.length) console.log(world, 'console errors', errors.slice(0, 3));
  await f.close();
}
process.exit(bad ? 1 : 0);
