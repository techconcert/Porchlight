// R7 #82 evidence: node e2e/r7-82-ferry.mjs (1 to 2 minutes). Staged: a Generate town (it lays piers); the timetable is set by hand. For the crossing and islet shots the camera is placed past
// the game's pan limit (a player's camera target stays over the island); the last shot is what a player can see.
import { launch } from './fixtures.mjs';

const { page, errors, wait, view, at, close } = await launch({ port: 5323, dsf: 1, frozen: true });
await page.evaluate(() => window.porchlight.generate(11));
await at(10.5);
await wait(3000);
const r = await page.evaluate(() => { const r = window.porchlight.ferry.route, p = window.porchlight.grid.positions; return r && { islet: r.islet, jetty: r.jetty, pts: r.pts, pier: [p[r.pier * 2], -p[r.pier * 2 + 1]] }; });
if (!r) throw new Error('no ferry route');
const start = r.pts[0], out = [start[0] - r.pier[0], start[1] - r.pier[1]], ol = Math.hypot(...out), ux = out[0] / ol, uz = out[1] / ol;
const setTime = async (t) => { await page.evaluate((t) => { window.porchlight.ferry.time = t; }, t); await wait(900); };
const boat = () => page.evaluate(() => window.porchlight.ferry.boat.position.toArray());
/** Place the camera anywhere (the controls would pull the target back over the island). */
const free = (pos, target) => page.evaluate(([p, t]) => { const { view } = window.porchlight; view.follow.on = false; view.controls.update = () => false; view.camera.position.set(...p); view.controls.target.set(...t); view.camera.lookAt(...t); }, [pos, target]);
// 1. Waiting at the pier, seen from the sea side.
await setTime(3);
await view([start[0] + ux * 5 - uz * 5, 4.2, start[1] + uz * 5 + ux * 5], [(start[0] + r.pier[0]) / 2, 0.2, (start[1] + r.pier[1]) / 2]);
await wait(1500);
await page.screenshot({ path: 'docs/qa/r7-82-at-pier.png' });
// 2. On its way out.
await setTime(14 + 70 * 0.2);
let b = await boat();
// The player's own view, from the town side, before the camera is freed.
await view([r.pier[0] - ux * 14, 9, r.pier[1] - uz * 14], [r.pier[0], 0, r.pier[1]]);
await wait(1500);
await page.screenshot({ path: 'docs/qa/r7-82-from-town.png' });
b = await boat();
await free([b[0] - uz * 6 + ux * 4, 3.5, b[2] + ux * 6 + uz * 4], [b[0], 0.4, b[2]]);
await wait(1500);
await page.screenshot({ path: 'docs/qa/r7-82-crossing.png' });
// 3. At the islet's jetty.
const j = r.jetty, ax = Math.cos(j.angle), az = Math.sin(j.angle);
await setTime(14 + 70 + 3);
await free([j.ex + ax * 16 - az * 10, 12, j.ez + az * 16 + ax * 10], [j.x - ax * 3, 1.2, j.z - az * 3]);
await wait(2000);
await page.screenshot({ path: 'docs/qa/r7-82-islet.png' });
console.log({ islet: r.islet, crossing: Math.round(r.pts.length * 0.6) }, errors);
await close();
