// Rollout S0 measurements (docs/status/rollout-s0.md). Run: node e2e/rollout-s0.mjs > scratch.json   (about 5-10 minutes in software GL)
import { launch, denseTown, villageTown } from './fixtures.mjs';

const only = process.argv.slice(2);
const want = (k) => !only.length || only.includes(k);

const f = await launch({ v2: true, port: 5196 });
const { page, wait, S, view, at } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
const out = {};
const mod = () => page.evaluate(async () => { window.__s0 ??= await import('/e2e/s0-spike.ts'); return true; });
await mod();
const log = (k, v) => { out[k] = v; console.error('done', k); };

log('gl', await page.evaluate(() => { const gl = window.porchlight.renderer.getContext(), e = gl.getExtension('WEBGL_debug_renderer_info'); return { masked: gl.getParameter(gl.RENDERER), unmasked: e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : null, ua: navigator.userAgent }; }));
if (want('grid')) log('grid', await page.evaluate(() => { const { grid, config } = window.porchlight; return { config: { QUAD: config.QUAD, LATTICE_EDGE: config.LATTICE_EDGE }, ...window.__s0.gridStats(grid, config.QUAD) }; }));
if (want('build')) log('buildTimes', await page.evaluate(() => window.__s0.buildTimes()));
if (want('batch')) log('batching', await page.evaluate(() => window.__s0.batching(window.porchlight)));
await denseTown(page);
await wait(1500);
await at(12);
if (want('oldkit')) {
  log('oldKitDense', await page.evaluate(() => window.__s0.oldKitTimes(window.porchlight)));
  await villageTown(page); await wait(1500);
  log('oldKitVillage', await page.evaluate(() => window.__s0.oldKitTimes(window.porchlight)));
  await denseTown(page); await wait(1500);
}
for (const [name, pos, target] of [['far', [17 * S, 11 * S, 22 * S], [0, 0, 0]], ['street', [4 * S, 1.2, 8 * S], [0, 0.3, 0]]]) {
  await view(pos, target); await wait(600);
  if (want('shadow')) log(`shadow-${name}`, await page.evaluate(() => window.__s0.shadowWindows(window.porchlight, [0, 40, 30, 20, 12, 8, -1])));
  if (want('tier')) log(`tier-${name}`, await page.evaluate(() => [0, 0.15, 0.5].map((x) => window.__s0.tierCost(window.porchlight, x))));
}
console.log(JSON.stringify(out, null, 1));
console.error('errors', f.errors);
await f.close();
process.exit(0);
