import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { writeFileSync } from 'node:fs';
const world = process.env.WORLD ?? 'cloudrest';
const server = await createServer({ server: { port: 5182, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 880 } });
page.on('console', (m) => m.type() === 'error' && console.log('ERR', m.text()));
page.on('pageerror', (e) => console.log('PAGEERR', String(e)));
const cdp = await page.context().newCDPSession(page);
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 2000 }); await cdp.send('Profiler.start');
let t = Date.now(); const lap = (m) => { console.log(m, ((Date.now() - t) / 1000).toFixed(1), 's'); t = Date.now(); };
await page.goto(`http://localhost:5182/?world=${world}&worlds=all`);
await page.waitForFunction(() => window.porchlight, null, { timeout: 500000 }); lap('boot');
await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); lap('2 frames');
if (process.env.GEN) { await page.evaluate(() => window.porchlight.generate(7)); lap('generate'); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); lap('2 frames'); }
const { profile } = await cdp.send('Profiler.stop');
writeFileSync('/tmp/cloud/prof.json', JSON.stringify(profile));
const self = new Map(), total = new Map(), byId = new Map(profile.nodes.map((n) => [n.id, n])), parent = new Map();
for (const n of profile.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
profile.samples.forEach((id, i) => {
  const dt = profile.timeDeltas[i] / 1000; let n = byId.get(id); const key = (n) => `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.replace(/.*5182/, '').replace(/\?.*/, '')}:${n.callFrame.lineNumber}`;
  self.set(key(n), (self.get(key(n)) ?? 0) + dt);
  const seen = new Set();
  while (n) { const k = key(n); if (!seen.has(k)) { seen.add(k); total.set(k, (total.get(k) ?? 0) + dt); } n = byId.get(parent.get(n.id)); }
});
const top = (m, k) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([a, b]) => `${(b / 1000).toFixed(1)}s ${a}`).join('\n');
console.log('SELF\n' + top(self, 25)); console.log('TOTAL\n' + top(total, 40));
await browser.close(); await server.close();
