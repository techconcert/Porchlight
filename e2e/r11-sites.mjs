// Release 11 work sites check (#176): per world (hearthmoor, frostfjord) boots, generates a town, checks sites exist on free land, residents walk to them and work there in working hours, each kind shown per season.
// Run: CHROME_PATH=/opt/pw-browsers/chromium node e2e/r11-sites.mjs [hearthmoor|frostfjord|lantern|oasis] [--port=5183]  -> /mnt/project-files/r11/sites/*.png (software GL, several minutes per world).
import { mkdirSync, statSync } from 'node:fs';
import { launch } from './fixtures.mjs';
const OUT = process.env.OUT ?? '/mnt/project-files/r11/sites/';
mkdirSync(OUT, { recursive: true });
const port = Number(process.argv.find((a) => a.startsWith('--port='))?.slice(7) ?? 5183);
const worlds = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (!worlds.length) worlds.push('hearthmoor', 'frostfjord');
const P2 = process.argv.includes('--p2'), P3 = process.argv.includes('--p3');
const fails = [];
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails.push(msg); };

/** Part 3 (#183 rowing boat, #177 Bay jobs): screenshots p3-*.png. */
async function p3(world, f, shot) {
  const { page, wait, view } = f;
  const ids = world === 'frostfjord' ? ['faering'] : world === 'bay' ? ['pot-line', 'net-quay', 'smokehouse', 'allotment', 'laundry', 'kelp'] : [];
  for (const id of ids) {
    let s = null;
    for (const seed of [null, 11, 12, 27, 3, 5, 8, 14, 21, 33, 41, 55]) {
      if (seed !== null) { await page.evaluate((seed) => window.porchlight.generate(seed), seed); await wait(2000); }
      await page.evaluate(() => { const { sky, clock, peds } = window.porchlight; sky.picks.season = 'summer'; clock.speed = 0; clock.hour = 11; peds.reset(11); });
      s = await page.evaluate(async (id) => { const { theme } = await import('/src/theme/index.ts'); const ks = theme().sites.kinds.map((k) => k.id), r = window.porchlight.data.sites.find((x) => ks[x.kind] === id && (id !== 'faering' || x.wend - x.water >= 1.4)); return r && { id, x: r.x, y: r.y, z: r.z, a: r.a }; }, id);
      if (s) break;
    }
    if (!s && id === 'faering') console.log(await page.evaluate(async () => { const { theme } = await import('/src/theme/index.ts'); const ks = theme().sites.kinds.map((k) => k.id), p = window.porchlight, r = p.data.sites.find((x) => ks[x.kind] === 'faering'); if (!r) return 'none'; const out = []; for (let d = 0; d < 6; d += 0.5) out.push((-0.14 - p.grid.seabed.height(r.x - Math.sin(r.a) * d, r.y + Math.cos(r.a) * d)).toFixed(2) + '/' + (-0.14 - p.grid.seabed.height(r.x + Math.sin(r.a) * d, r.y - Math.cos(r.a) * d)).toFixed(2)); return out.join(' '); }));
    if (!s) console.log(await page.evaluate(async () => { const { theme } = await import('/src/theme/index.ts'); const ks = theme().sites.kinds.map((k) => k.id); return window.porchlight.data.sites.map((x) => ks[x.kind] + ':' + (x.water ?? '-')).join(','); }));
    check(!!s, `a ${id} site exists`);
    if (!s) continue;
    const fx = Math.sin(s.a), fz = Math.cos(s.a);
    await view([s.x + fx * 1.2, s.z + 3.2, -s.y + fz * 1.2], [s.x, s.z + 0.1, -s.y]);
    await wait(1400); await shot(`p3-${id}`);
    if (id === 'faering') for (const h of [8.8, 12, 15.2]) {
      await page.evaluate((h) => { window.porchlight.clock.hour = h; }, h);
      const bp = await page.evaluate(async () => { const { rowPose } = await import('/src/town/sites.ts'); const { theme } = await import('/src/theme/index.ts'); const p = window.porchlight, r = p.data.sites.find((x) => x.wend - x.water >= 1.4); return rowPose(r, theme().sites.kinds[r.kind].row, p.clock.hour); });
      if (!bp) { console.log('ashore at', h); continue; }
      await view([bp.x + fx * 1.6, 3.2, -bp.y + fz * 1.6 + 0.6], [bp.x, 0, -bp.y]);
      await wait(1000);
      await shot(`p3-rowing-${h}`);
    }
  }
}

/** Part 2 (#182 fields laid out by the player, #183 fishing): screenshots p2-*.png. */
async function p2(world, f, shot) {
  const { page, wait, view, at } = f;
  await page.evaluate(() => { const { sky, clock, peds } = window.porchlight; sky.picks.season = 'summer'; clock.speed = 0; clock.hour = 11; peds.reset(11); });
  if (world === 'hearthmoor') {
    const marks = await page.evaluate(async () => {
      const { placeSites } = await import('/src/town/sites.ts');
      const { vertexNeighbors } = await import('/src/grid/grid.ts');
      const p = window.porchlight, nb = vertexNeighbors(p.grid), out = [];
      for (let v = 0; v < p.grid.vertexCount && out.length < 2; v++) {
        if (p.fields.has(v) || out.some((m) => Math.hypot(p.grid.positions[m * 2] - p.grid.positions[v * 2], p.grid.positions[m * 2 + 1] - p.grid.positions[v * 2 + 1]) < 5)) continue;
        const sites = placeSites(p.grid, p.occ, nb, p.data.walks, p.data.buildings, p.treeSeed ?? 7, new Set(p.planted.keys()), new Set([...p.fields, ...out, v]));
        if (sites.some((s) => s.mark === v)) out.push(v);
      }
      for (const v of out) p.fields.add(v);
      p.data.invalidate();
      return out;
    });
    check(marks.length === 2, `two player fields placed (${marks})`);
    await wait(1500);
    const info = await page.evaluate(() => window.porchlight.data.sites.filter((s) => s.mark !== undefined).map((s) => ({ mark: s.mark, x: s.x, y: s.y, z: s.z, a: s.a })));
    check(info.length === 2, 'player fields are sites');
    for (const [i, s] of info.entries()) for (const season of ['spring', 'summer', 'autumn']) {
      await page.evaluate((season) => { window.porchlight.sky.picks.season = season; }, season);
      const fx = Math.sin(s.a), fz = Math.cos(s.a);
      await view([s.x + fx * 1.6, s.z + 3.4, -s.y + fz * 1.6], [s.x, s.z + 0.05, -s.y]);
      await wait(1300); await page.evaluate(() => window.porchlight.town.flush?.()); await shot(`p2-field${i}-${season}`);
    }
    await page.evaluate((m) => { const p = window.porchlight; p.fields.delete(m); p.data.invalidate(); }, info[0].mark);
    await wait(1200);
    check(await page.evaluate(() => window.porchlight.data.sites.filter((s) => s.mark !== undefined).length) === 1, 'removing a field removes its site');
  } else {
    const kinds = await page.evaluate(async () => { const { theme } = await import('/src/theme/index.ts'); const ks = theme().sites.kinds.map((k) => k.id); return window.porchlight.data.sites.map((s) => ({ id: ks[s.kind], x: s.x, y: s.y, z: s.z, a: s.a })); });
    console.log(kinds.map((k) => k.id).join(','));
    for (const id of ['jetty-line', 'bank-line', 'faering']) {
      let s = kinds.find((k) => k.id === id);
      for (const seed of [11, 12, 27, 3]) { // (a kind needs room on the shore: try other towns)
        if (s) break;
        await page.evaluate((seed) => { const p = window.porchlight; p.generate(seed); p.sky.picks.season = 'summer'; p.clock.hour = 11; p.peds.reset(11); }, seed);
        await wait(2000);
        s = await page.evaluate(async (id) => { const { theme } = await import('/src/theme/index.ts'); const ks = theme().sites.kinds.map((k) => k.id), r = window.porchlight.data.sites.find((x) => ks[x.kind] === id); return r && { id, x: r.x, y: r.y, z: r.z, a: r.a }; }, id);
      }
      check(!!s, `a ${id} site exists`);
      if (!s) continue;
      const fx = Math.sin(s.a), fz = Math.cos(s.a);
      await view([s.x + fx * 0.9 + Math.cos(s.a) * 0.4, s.z + 3.0, -s.y + fz * 0.9 - Math.sin(s.a) * 0.4], [s.x, s.z + 0.1, -s.y]);
      await wait(1400); await page.evaluate(() => window.porchlight.town.flush?.()); await shot(`p2-${id}`);
    }
  }
}

for (const world of worlds) {
  const f = await launch({ port, dsf: 1, frozen: true, query: `?world=${world}&worlds=all` });
  const { page, errors, wait, view, at } = f;
  const shot = async (name) => { const path = `${OUT}${world}-${name}.png`; await page.screenshot({ path }); console.log('shot', path, statSync(path).size, 'bytes'); };
  check(await page.evaluate(async () => (await import('/src/theme/index.ts')).theme().id) === world, `theme is ${world}`);
  await page.evaluate(() => { window.porchlight.view.controls.maxDistance = 1000; window.porchlight.generate(7); });
  await wait(2500);
  if (P3) { await p3(world, f, shot); await f.close(); continue; }
  if (P2) { await p2(world, f, shot); await f.close(); continue; }
  const info = await page.evaluate(() => {
    const { data, occ, theme } = window.porchlight;
    return data.sites.map((s) => ({ id: s.id, kind: s.kind, x: s.x, y: s.y, z: s.z, a: s.a, spots: s.spots.length, free: s.cells.every((v) => occ.floors(v) === 0), nodes: s.nodes.length }));
  });
  const kinds = new Set(info.map((s) => s.kind));
  check(info.length >= 3, `sites placed (${info.length}: kinds ${[...kinds].join(',')})`);
  check(kinds.size >= 2, 'at least two site kinds');
  const names = await page.evaluate(async () => { const k = (await import('/src/theme/index.ts')).theme().sites.kinds; return { ids: k.map((x) => x.id), acts: k.flatMap((x) => x.acts.map((a) => a.id)) }; });
  const want = { lantern: ['tea-rows', 'rice-paddy', 'silk-house', 'paper-yard', 'canal-bank'], oasis: ['palm-garden', 'seguia-gate', 'shaduf-well', 'pottery-yard', 'date-mats'] }[world];
  if (want) check(want.every((id) => names.ids.includes(id)), `${world} defines its kinds`);
  check(new Set(names.acts).size === names.acts.length && names.acts.every((a) => !a.startsWith(world === 'lantern' ? 'oa-' : 'ln-') || world !== 'lantern' && world !== 'oasis'), 'act ids unique per theme');
  check(info.every((s) => s.free && s.nodes === s.spots), 'all sites on free land with linked spots');

  // a game day at speed: residents walk to the sites and work there
  await page.evaluate(() => { const { peds, clock } = window.porchlight; peds.reset(7); clock.hour = 7; clock.speed = 60; });
  let hours = 0, last = 7, arrivals = 0, working = 0, maxCrew = 0, nearSpot = 0, samples = 0;
  const prev = new Map(), t0 = Date.now();
  while (!process.env.QUICK && hours < 12 && Date.now() - t0 < 300000) {
    await wait(400);
    const s = await page.evaluate(async () => {
      const { isSiteJob } = await import('/src/town/sites.ts');
      const { clock, peds, data } = window.porchlight;
      const list = [...peds.walkers.values()].filter((w) => isSiteJob(w.work)).map((w) => ({ key: w.key, state: w.state, place: w.place }));
      const crew = peds.crew.workers.map((c) => ({ x: c.x, y: c.y, kind: c.kind }));
      const spots = data.sites.flatMap((s) => s.spots.map((p) => ({ x: p.x, y: p.y })));
      return { hour: clock.hour, list, crew, near: crew.filter((c) => spots.some((p) => Math.hypot(p.x - c.x, p.y - c.y) < 1.1)).length };
    });
    hours += (s.hour - last + 24) % 24; last = s.hour;
    for (const w of s.list) { const p = prev.get(w.key); if (p && p.state === 'walk' && p.place === 'work' && w.state === 'rest' && w.place === 'work') arrivals++; prev.set(w.key, w); }
    if (s.hour > 10 && s.hour < 15) { working += s.crew.length > 0 ? 1 : 0; maxCrew = Math.max(maxCrew, s.crew.length); nearSpot += s.near; samples += s.crew.length; }
  }
  console.log({ hours: hours.toFixed(1), arrivals, working, maxCrew, nearSpot, samples });
  if (!process.env.QUICK) check(arrivals > 0, `residents walked to a site and arrived (${arrivals})`);
  if (!process.env.QUICK) check(maxCrew > 0 && working >= 1, `crews at work in working hours (max ${maxCrew})`);
  if (!process.env.QUICK) check(samples > 0 && nearSpot === samples, 'workers stand at or pace beside their spots');
  await page.evaluate(() => { window.porchlight.clock.speed = 0; });

  // each kind, each season, near the front
  const seen = new Set();
  const onlyKind = process.env.KIND, seasons = (process.env.SEASONS ?? 'spring,summer,autumn,winter').split(',');
  if (process.env.QUICK) { await wait(0); }
  for (const s of info) {
    if (seen.has(s.kind) || (onlyKind && String(s.kind) !== onlyKind)) continue;
    seen.add(s.kind);
    for (const season of seasons) {
      await page.evaluate((season) => { const { sky, clock, peds } = window.porchlight; sky.picks.season = season; clock.speed = 0; clock.hour = 11; peds.reset(11); }, season);
      await wait(900);
      const fx = Math.sin(s.a), fz = Math.cos(s.a);
      await view([s.x + fx * 1.6, s.z + 3.6, -s.y + fz * 1.6], [s.x, s.z + 0.05, -s.y]);
      await wait(1100); await shot(`kind${s.kind}-${season}-high`);
      await view([s.x + fx * 1.5 + Math.cos(s.a) * 1.3, s.z + 1.7, -s.y + fz * 1.5 - Math.sin(s.a) * 1.3], [s.x, s.z + 0.1, -s.y]);
      await wait(900); await shot(`kind${s.kind}-${season}`);
    }
  }
  await page.evaluate(() => { const { sky, clock, peds } = window.porchlight; sky.picks.season = 'summer'; clock.hour = 11; peds.reset(11); });
  await at(11); await view([0, 40, 34], [0, 0, 0]); await wait(1500); await shot('overview');
  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
  await f.close();
}
console.log(fails.length ? `FAILED: ${fails.length}` : 'ALL OK');
process.exit(fails.length ? 1 : 0);
