// #40 shots: dolphins, whale spout, gulls, fish in the shallows -> docs/qa/v3-sealife-*.png (DSF 1). Frames are rendered by hand at chosen times (loop stopped), so shots are deterministic.
// Run: node e2e/v3-sealife.mjs. About 1 to 2 minutes in software GL.
import { launch } from './fixtures.mjs';
const f = await launch({ port: 5235, dsf: 1, frozen: true });
const { page, errors } = f;
const shot = async (name, hour, T, pos, target, fov = 42) => {
  await page.evaluate(([hour, T, pos, target, fov]) => {
    const { view, openSea, seaLife, renderer, clock } = window.porchlight;
    renderer.setAnimationLoop(null);
    clock.speed = 0; clock.hour = hour;
    const light = view.setTime(hour);
    openSea.setLight(light); openSea.update(T); seaLife.update(T, light.sunI > 1.8 ? 1 : 0, { x: pos[0], y: pos[1], z: pos[2] }); view.sea.update(light.water, T);
    view.setHover(-1, 0);
    view.camera.fov = fov; view.camera.position.set(...pos); view.camera.lookAt(...target); view.camera.updateProjectionMatrix(); view.camera.updateMatrixWorld();
    view.followCamera();
    renderer.render(view.scene, view.camera);
  }, [hour, T, pos, target, fov]);
  await page.screenshot({ path: `docs/qa/v3-sealife-${name}.png` });
};
/** First event of a kind (searching slots in order) and its start. */
const first = (kind, from = 0) => page.evaluate(([kind, from]) => { const p = window.porchlight.seaLife.plan; for (let n = from; n < 400; n++) { const e = p[kind](n); if (e) return { n, ...e }; } return null; }, [kind, from]);
const d = await first('dolphin'), w = await first('whale'), j = await first('jump');
const info = await page.evaluate(() => { const { openSea, seaLife } = window.porchlight; return { lamp: openSea.plan.lamp, gulls: seaLife.plan.gulls.length, schools: seaLife.plan.schools.map((s) => [s.x, s.z]), calls: seaLife.stats() }; });
console.log(JSON.stringify({ d, w, j, ...info }));
// Dolphin pod mid-leap (the second dolphin at the top of its arc), from the sea at a middle distance, and the same from the default camera side.
const at = (e, dist, a, y) => [e.x + Math.cos(a) * dist, y, e.z + Math.sin(a) * dist];
await shot('dolphins', 12, d.t0 + 0.4 + 0.8, at(d, 11, d.yaw + 1.9, 2.4), [d.x, 0.8, d.z], 40);
await shot('dolphins-close', 12, d.t0 + 0.4 + 0.5, at(d, 6.5, d.yaw + 2.1, 1.6), [d.x, 0.7, d.z], 42);
await shot('dolphins-far', 12, d.t0 + 1.2, [Math.sin(0.62) * 84, 40, Math.cos(0.62) * 84], [d.x * 0.6, 0, d.z * 0.6], 46);
// Whale with its spout (4.5 s into the event), and just as it rises (a ring where the back breaks).
await shot('whale-spout', 12, w.t0 + 4.8, at(w, 24, w.yaw + 1.7, 3.5), [w.x, 1.2, w.z], 42);
await shot('whale-dive', 12, w.t0 + 8.2, at(w, 20, w.yaw + 1.7, 3.0), [w.x, 1.0, w.z], 42);
await shot('whale-rise', 17.5, w.t0 + 2.2, at(w, 24, w.yaw + 1.7, 3.0), [w.x, 0.3, w.z], 42);
// Gulls round the lighthouse and round the first boat.
const L = info.lamp;
await shot('gulls-lighthouse', 12, 6, [L.x - 24, L.y - 2, L.z + 24], [L.x, L.y - 0.5, L.z], 46);
const bp = await page.evaluate((T) => window.porchlight.openSea.boatPose(0, T), 8);
await shot('gulls-boat', 12, 8, [bp.x + 7, 3.4, bp.z + 7], [bp.x, 2.4, bp.z], 44);
// Shallows: a fish leaping, and fish shadows over a school.
await shot('shallows-jump', 12, j.t0 + 0.45, at(j, 5, j.yaw + 1.6, 1.4), [j.x, 0.2, j.z], 42);
const sc = info.schools[0];
await shot('shallows-school', 12, 30, [sc[0] + 4, 4.5, sc[1] + 4], [sc[0], 0, sc[1]], 46);
await shot('dolphins-night', 23, d.t0 + 1.2, at(d, 11, d.yaw + 1.9, 2.4), [d.x, 0.8, d.z], 40);
console.log('errors', JSON.stringify(errors));
await f.close();
