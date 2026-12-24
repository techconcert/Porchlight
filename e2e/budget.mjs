// Draw calls and triangles against the budget (<= 160 calls, <= 1.0M triangles): the town and cameras of r7-perf-review `frames`, far and mid, at noon and 22h, in about a minute.
// TUBES=30 lays that many tube cells first (worlds with tubes); VENTS=30 as many river cells (vent lines).
// PROPS=1 stands all of the world's story props and runs the two with the heaviest scenes.
// Run: WORLD=bay PORT=5183 CHROME_PATH=/opt/pw-browsers/chromium node e2e/budget.mjs   (WORLD takes a comma-separated list; exit code 1 when one is over)
import { launch } from './fixtures.mjs';

const CAMS = { far: [[38, 34, 44], [0, 0, 0]], mid: [[18, 13, 22], [0, 0.5, 0]] };
let over = false;
for (const world of (process.env.WORLD ?? 'bay').split(',')) {
  const f = await launch({ port: +(process.env.PORT ?? 5183), dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
  const { page, errors, wait, view, at } = f;
  await page.evaluate(() => { const p = window.porchlight; p.resetMap(5); p.generate(77); p.peds.reset(8); p.clock.hour = 8; p.clock.speed = 4; });
  const tubes = await page.evaluate((n) => { const p = window.porchlight, { grid, occ } = p; let laid = 0; for (let v = 0; v < grid.vertexCount && laid < n; v++) if (!grid.boundary[v] && Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]) < 14 && occ.canAddTube(v, 1, 3) && p.edit(v, 'add', () => occ.addTube(v, 1, 3))) laid++; return laid; }, +(process.env.TUBES ?? 0));
  if (tubes) console.log(world, 'tube cells', tubes);
  const vents = await page.evaluate((n) => { const p = window.porchlight, { grid, occ } = p; let laid = 0; for (let v = 0; v < grid.vertexCount && laid < n; v++) if (!grid.boundary[v] && Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1]) < 16 && !occ.hasRiver(v) && p.edit(v, 'add', () => occ.addRiver(v))) laid++; return laid; }, +(process.env.VENTS ?? 0));
  if (vents) console.log(world, 'river cells', vents);
  await wait(8000); // walkers and cars come out
  if (process.env.PROPS) {
    await view(...CAMS.mid); // scenes are built only where they can be seen
    const ids = await page.evaluate(() => {
      const { stories: h, grid, occ, edit } = window.porchlight, P = grid.positions, defs = h.props();
      for (const s of h.list) h.remove(s.v);
      const all = Array.from({ length: grid.vertexCount }, (_, k) => k), far = (u) => Math.hypot(P[u * 2], P[u * 2 + 1]), mid = [...all].sort((a, b) => far(a) - far(b));
      return defs.map((def, i) => {
        if (def.where === 'stream') for (const u of all.filter((u) => Math.abs(P[u * 2] - 6) < 1 && Math.abs(P[u * 2 + 1]) < 5)) edit(u, 'add', () => occ.addRiver(u));
        // a spot counts only if every standing prop keeps a way in (one with none cannot play, and its scene would be missed)
        const open = () => h.list.every((p) => p.entry != null), ok = (k) => { if (!h.add(k, i)) return false; if (open()) return true; h.remove(k); return false; };
        const front = def.where === 'beach' || def.where === 'edge' || def.id === 'sandcastle' ? all.filter((k) => grid.terrain[k] === 0 && Math.abs(P[k * 2]) < 8).sort((a, b) => P[a * 2 + 1] - P[b * 2 + 1]) : mid;
        let v = front.find(ok) ?? -1;
        if (v < 0) for (const u of mid.slice(0, 60)) { // a cottage for it: kept only if it takes no earlier prop's way in and gives this one a spot
          if (!edit(u, 'add', () => occ.addHouse(u))) continue;
          if (open()) v = mid.find(ok) ?? -1;
          if (v >= 0) break;
          edit(u, 'remove', () => occ.removeTop(u));
        }
        return { i, v, id: def.id, length: def.length };
      });
    });
    const missing = ids.filter((s) => s.v < 0).map((s) => s.id);
    if (missing.length) { over = true; console.log(world, 'props without a spot', missing); }
    const stand = ids.filter((s) => s.v >= 0);
    for (const s of stand) { // weigh each scene by itself, then put the prop back at rest
      const why = await page.evaluate(([v, t]) => { const h = window.porchlight.stories; if (h.hold(v, t)) return null; const at = h.list.find((p) => p.v === v); return JSON.stringify({ gone: !at, entry: at?.entry, running: h.list.filter((p) => p.t >= 0).map((p) => p.id) }); }, [s.v, s.length * 0.5]);
      if (why) console.log(world, s.id, 'would not play', why);
      await wait(1200);
      s.tri = await page.evaluate(() => window.porchlight.stories.triangles().scenes[0] ?? 0);
      await page.evaluate(([v, i]) => { const h = window.porchlight.stories; h.remove(v); h.add(v, i); }, [s.v, s.i]);
      await wait(300);
    }
    const two = [...stand].sort((a, b) => b.tri - a.tri).slice(0, 2);
    for (const s of two) await page.evaluate(([v, t]) => window.porchlight.stories.hold(v, t), [s.v, s.length * 0.5]);
    await wait(1500);
    console.log(world, 'props', stand.length, 'scenes', stand.map((s) => `${s.id}:${s.tri}`).join(' '), 'held', two.map((s) => s.id).join('+'), JSON.stringify(await page.evaluate(() => window.porchlight.stories.triangles())));
  }
  if (process.env.WHERE) {
    await view(...CAMS.mid); await at(12); await wait(1500);
    console.log(await page.evaluate(() => new Promise((done) => {
      const r = window.porchlight.renderer, was = r.renderBufferDirect, sum = {};
      r.renderBufferDirect = function (cam, scene, geo, mat, obj, group) {
        const before = r.info.render.triangles; was.call(this, cam, scene, geo, mat, obj, group);
        const names = []; for (let o = obj; o && o.type !== 'Scene'; o = o.parent) names.push(o.name || o.type);
        const key = `${cam.isOrthographicCamera ? 'shadow' : 'colour'} ${names.join('<')} ${mat.name || mat.type} ${obj.isInstancedMesh ? 'inst ' + Math.round((r.info.render.triangles - before) / Math.max(1, obj.count)) + 'x' : ''} ${geo.attributes.srf ? 'srf' : ''}${geo.attributes.tq ? ' tq' : ''}${geo.attributes.aLeaf ? ' leaf' : ''}`;
        sum[key] = (sum[key] ?? 0) + r.info.render.triangles - before;
      };
      requestAnimationFrame(() => requestAnimationFrame(() => { r.renderBufferDirect = was; done(Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => `${v} ${k}`).join('\n')); }));
    })));
  }
  // SHOT=<dir>: the mid view as it is, with every shadow drawn in full, and with the tier 1 ring at 28
  if (process.env.SHOT) {
    const shot = async (name) => { await page.evaluate(() => window.porchlight.town.flush()); await wait(4000); await page.screenshot({ path: `${process.env.SHOT}/${world}-${name}.png` }); console.log(world, name, JSON.stringify(await f.stats())); };
    await view(...CAMS.mid); await at(15); await shot('now');
    await page.evaluate(() => window.porchlight.view.scene.traverse((o) => { if (Object.hasOwn(o, 'onBeforeShadow')) { o.userData.cut = o.onBeforeShadow; o.onBeforeShadow = () => {}; } })); await shot('fullshadow');
    await page.evaluate(() => { window.porchlight.view.scene.traverse((o) => { if (o.userData.cut) o.onBeforeShadow = o.userData.cut; }); window.porchlight.config.TIERS.r1 = 28; });
    await view([18.1, 13, 22], CAMS.mid[1]); await wait(500); await view(...CAMS.mid); await shot('r28');
    await page.evaluate(() => { window.porchlight.config.TIERS.r1 = 27; });
  }
  for (const hour of [12, 22]) for (const [name, [pos, target]] of Object.entries(CAMS)) {
    await view(pos, target); await at(hour); await wait(700);
    await page.evaluate(() => window.porchlight.town.flush()); await wait(1500);
    const { calls, triangles } = await f.stats(), bad = calls > 160 || triangles > 1_000_000;
    over ||= bad;
    console.log(world, hour, name, 'calls', calls, 'triangles', triangles, bad ? 'OVER' : '');
  }
  if (errors.length) { over = true; console.log(world, 'console errors', errors.slice(0, 5)); }
  await f.close();
}
process.exit(over ? 1 : 0);
