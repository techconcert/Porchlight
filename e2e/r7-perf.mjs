// R7 #92 #85 #84: frame time of the dense town (overview and street camera, noon and night). Port 5320. Run: node e2e/r7-perf.mjs [label]
import { launch, denseTown, frameTime } from './fixtures.mjs';

const f = await launch({ port: 5320, dsf: 1, frozen: true });
const { page, wait, view, at } = f;
await page.evaluate(() => window.porchlight.resetMap(5));
await wait(1500);
await denseTown(page);
await wait(6000);
const cams = { far: [[38, 34, 44], [0, 0, 0]], street: [[7, 3.2, 9], [0, 0.6, 0]] };
for (const hour of [12, 22]) for (const [name, [p, t]] of Object.entries(cams)) {
  await at(hour); await view(p, t); await wait(2500);
  const r = [];
  for (let i = 0; i < 3; i++) r.push(await frameTime(page, 40));
  const ms = r.map((x) => x.frameMs).sort((a, b) => a - b)[1];
  console.log(process.argv[2] ?? '', hour, name, 'ms', ms, 'calls', r[2].calls, 'tris', r[2].triangles, r[2].gl);
}
console.log('errors', JSON.stringify(f.errors));
await f.close();
