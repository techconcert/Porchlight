// #46 perf: generated town (seed 1 and 2), far/mid/street: calls, triangles, frame ms, and a per-object breakdown (main pass and shadow pass).
// Run: node e2e/v3-perf.mjs [shots]. About 3 to 5 minutes in software GL. With `shots`: docs/qa/v3-perf-<seed>-<view>.png (DSF 1).
import { launch, frameTime } from './fixtures.mjs';
const shots = process.argv[2] ?? '';
const tag = process.argv[3] ?? 'after';
const f = await launch({ port: 5246, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
const out = [];
// Hook renderBufferDirect: every draw (main and shadow pass) is attributed to a system by its root group and geometry.
const breakdown = () => page.evaluate(() => {
  const { view, renderer, town } = window.porchlight;
  const rows = {};
  const root = (o) => { let p = o; while (p.parent && p.parent !== view.scene) p = p.parent; return p; };
  const rootIdx = new Map(view.scene.children.map((c, i) => [c, i]));
  const base = renderer.renderBufferDirect, orig = base.bind(renderer);
  renderer.renderBufferDirect = (cam, scene, g, mat, obj, grp) => {
    const shadow = !!mat.isMeshDepthMaterial || !!mat.isMeshDistanceMaterial;
    const idx = g.index ? g.index.count : g.getAttribute('position').count;
    const dr = g.drawRange; let n = Math.min(idx - dr.start, dr.count === Infinity ? idx : dr.count);
    if (grp) n = Math.min(n, grp.count);
    const tris = Math.floor(n / 3) * (obj.isInstancedMesh ? obj.count : 1);
    const r = root(obj);
    let sys;
    if (r === town.group) sys = obj.frustumCulled ? 'town-chunks(far lod/ground)' : (obj.castShadow ? 'town-near' : 'town-other');
    else sys = `root${rootIdx.get(r)}:${r.type}:${obj.isInstancedMesh ? 'inst' : 'mesh'}:${mat.type}:v${g.getAttribute('position').count}`;
    const key = (shadow ? 'shadow ' : 'main   ') + sys;
    const row = (rows[key] ??= { calls: 0, tris: 0 }); row.calls++; row.tris += tris;
    return orig(cam, scene, g, mat, obj, grp);
  };
  renderer.render(view.scene, view.camera);
  renderer.renderBufferDirect = base;
  return rows;
});
const measure = async (name) => {
  await wait(1500);
  await page.evaluate(() => window.porchlight.town.flush?.());
  const ft = await frameTime(page, 20);
  const shadowOff = await page.evaluate(() => {
    const { renderer, view } = window.porchlight; let sun; view.scene.traverse((o) => { if (o.isDirectionalLight) sun = o; });
    sun.castShadow = false; renderer.shadowMap.needsUpdate = true; renderer.render(view.scene, view.camera);
    const i = renderer.info.render; const r = { calls: i.calls, triangles: i.triangles }; sun.castShadow = true; return r;
  });
  const rows = await breakdown();
  return { view: name, ...ft, mainPass: shadowOff, rows };
};
for (const seed of [1, 2]) {
  await page.evaluate((s) => window.porchlight.resetMap(s), seed);
  await wait(1200);
  await page.evaluate((s) => window.porchlight.generate(s), seed + 10);
  await wait(1500); await at(12);
  const R = await page.evaluate(() => { const { grid } = window.porchlight; let R = 0; for (let v = 0; v < grid.vertexCount; v++) if (grid.terrain[v] === 0) R = Math.max(R, Math.hypot(grid.positions[v * 2], grid.positions[v * 2 + 1])); return R; });
  const cams = { far: [[17 * f.S, 11 * f.S, 22 * f.S], [0, 0, 0]], mid: [[5 * f.S, 2.6, 6 * f.S], [0, 0.3, 0]], street: [[4 * f.S, 1.2, 8 * f.S], [0, 0.3, 0]] };
  for (const [name, [pos, tgt]] of Object.entries(cams)) {
    await view(pos, tgt);
    const m = await measure(name);
    if (shots && seed === 1) await page.screenshot({ path: `docs/qa/v3-perf-${tag}-${seed}-${name}.png` });
    out.push({ seed, R: +R.toFixed(1), ...m });
  }
}
console.log(JSON.stringify({ errors: f.errors, out }, null, 1));
await f.close();
process.exit(0);
