// #39 shots: distant islets, lighthouse beam and boats. Run: node e2e/v3-opensea.mjs  -> docs/qa/v3-opensea-*.png (DSF 1) and a JSON line with the cost of the feature (calls, triangles).
// The animation loop is stopped and each frame rendered by hand (time, camera, light), so shots are deterministic. About 2 to 4 minutes in software GL.
import { launch } from './fixtures.mjs';
const f = await launch({ port: 5233, dsf: 1, frozen: true });
const { page, errors } = f;
const T = 40; // seconds of animation time for every shot
/** Render one frame: hour, camera position and target (world), optional field of view. */
const shot = async (name, hour, pos, target, fov = 46) => {
  await page.evaluate(([hour, pos, target, fov, T]) => {
    const { view, openSea, renderer, clock } = window.porchlight;
    renderer.setAnimationLoop(null);
    clock.speed = 0; clock.hour = hour;
    const light = view.setTime(hour);
    openSea.setLight(light); openSea.update(T); view.sea.update(light.water, T);
    view.setHover(-1, 0);
    view.camera.fov = fov; view.camera.position.set(...pos); view.camera.lookAt(...target); view.camera.updateProjectionMatrix(); view.camera.updateMatrixWorld();
    view.followCamera();
    renderer.render(view.scene, view.camera);
  }, [hour, pos, target, fov, T]);
  await page.screenshot({ path: `docs/qa/v3-opensea-${name}.png` });
};
const info = await page.evaluate(() => { const { openSea, view } = window.porchlight; return { plan: openSea.plan, stats: openSea.stats(), far: view.camera.far, play: openSea.plan.playRadius }; });
const { plan } = info, I = plan.islets, L = plan.lamp;
console.log(JSON.stringify({ stats: info.stats, play: info.play, islets: I.map((i) => [Math.round(i.x), Math.round(i.z), Math.round(i.r)]), boats: plan.boats.map((b) => [b.kind, Math.round(b.r0)]), lamp: L }));
// Default three-quarter camera (scene.ts), and the same pulled back to the farthest zoom, both from the default azimuth.
const az = 0.62, dirx = Math.sin(az), dirz = Math.cos(az);
await shot('far', 12, [dirx * 84, 56, dirz * 84], [0, 0, 0]);
await shot('far-out', 12, [dirx * 150, 40, dirz * 150], [0, 4, 0], 52);
// Horizon low, at the island's edge looking at the lighthouse islet.
const edge = (a, d, y) => [Math.cos(a) * d, y, Math.sin(a) * d];
const la = Math.atan2(L.z, L.x), at = (x, y, z) => [x, y, z];
const edgePos = edge(la + 0.25, 60, 0.7);
for (const [n, h] of [['day', 12], ['dusk', 19.4], ['night', 23]]) await shot(`horizon-${n}`, h, edgePos, at(L.x, L.y - 1, L.z), 40);
// Lighthouse and its islet at night from the sea at a middle distance (beam seen from the side), and dusk.
const near = (x, z, d, a, y) => [x + Math.cos(a) * d, y, z + Math.sin(a) * d];
await shot('lighthouse-night', 23, near(L.x, L.z, 70, la - 2.6, 4), at(L.x, L.y - 1, L.z), 50);
await shot('lighthouse-dusk', 19.6, near(L.x, L.z, 55, la - 2.8, 3), at(L.x, L.y - 1, L.z), 50);
await shot('lighthouse-day', 12, near(L.x, L.z, 45, la - 2.8, 6), at(L.x, L.y - 3, L.z), 50);
// Far view at night with the beam sweeping, from the default camera.
await shot('far-night', 23, [dirx * 84, 40, dirz * 84], [-dirx * 40, 8, -dirz * 40], 56);
// An islet with cottages up close, and each boat up close.
const cot = I.findIndex((i, k) => k > 0 && i.cottages > 0);
const ci = I[cot];
await shot('islet-day', 12, near(ci.x, ci.z, 46, Math.atan2(ci.z, ci.x) + 3.0, 7), at(ci.x, 1, ci.z), 46);
await shot('islet-night', 22.5, near(ci.x, ci.z, 46, Math.atan2(ci.z, ci.x) + 3.0, 7), at(ci.x, 1, ci.z), 46);
for (let b = 0; b < plan.boats.length; b++) {
  const p = await page.evaluate(([b, T]) => { const o = window.porchlight.openSea; return o.boatPose(b, T); }, [b, T]);
  await shot(`boat-${b}`, 12, [p.x + 4.5, 2.6, p.z + 5], [p.x, 0.3, p.z], 40);
}
await shot('boats-far', 12, [dirx * 70, 14, dirz * 70], [-dirx * 30, 0, -dirz * 30], 50);
// Cost: the feature hidden against shown (software GL, same frame).
const cost = await page.evaluate(() => {
  const { view, openSea, renderer } = window.porchlight, run = (on) => { openSea.group.visible = on; renderer.render(view.scene, view.camera); const i = renderer.info.render; return { calls: i.calls, triangles: i.triangles }; };
  const a = run(false), b = run(true);
  return { without: a, with: b, added: { calls: b.calls - a.calls, triangles: b.triangles - a.triangles } };
});
console.log(JSON.stringify(cost));
console.log('errors', JSON.stringify(errors));
await f.close();
