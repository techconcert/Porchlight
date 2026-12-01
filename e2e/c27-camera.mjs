// #27 camera: the orbit target follows the surface height when zoomed in. Run: node e2e/c27-camera.mjs -> docs/screenshots/c27-camera-{near,far}.png, prints target heights.
import { launch, denseTown } from './fixtures.mjs';
const f = await launch({ port: 5215 });
const { page, wait, at } = f;
await page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
await denseTown(page, 'tall');
await at(14); await wait(2500);
const state = () => page.evaluate(() => { const { view } = window.porchlight; return { ty: +view.controls.target.y.toFixed(2), cy: +view.camera.position.y.toFixed(2), d: +view.camera.position.distanceTo(view.controls.target).toFixed(1) }; });
// Far: the target stays on the ground.
await page.evaluate(() => { const { view } = window.porchlight; view.follow.on = true; view.controls.target.set(-0.39, 0, -4.3); view.camera.position.set(25, 28, 25); view.controls.update(); });
await wait(1500); console.log('far', JSON.stringify(await state()));
await page.screenshot({ path: 'docs/screenshots/c27-camera-far.png' });
// Near: zoom in over a terrace with the normal controls (the target is set on the ground only; the camera does the rest).
await page.evaluate(() => { const { view } = window.porchlight; view.controls.target.set(-0.39, 0, -4.3); view.camera.position.set(5, 6, 4.5); view.controls.update(); });
await wait(3500); console.log('near', JSON.stringify(await state()));
await page.screenshot({ path: 'docs/screenshots/c27-camera-near.png' });
// Zoom out again: back to the ground.
await page.evaluate(() => { const { view } = window.porchlight; view.camera.position.set(40, 40, 40); view.controls.update(); });
await wait(4500); console.log('out again', JSON.stringify(await state()));
console.log('errors', f.errors);
await f.close(); process.exit(0);
