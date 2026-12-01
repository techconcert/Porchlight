// #22: colour picker and Paint tool. Run: node e2e/b22-shots.mjs -> docs/screenshots/b22-{picker,painted}.png (+ b22-phone.png)
import { launch, villageTown } from './fixtures.mjs';
const f = await launch({ port: 5202 });
const { page, wait, view, at } = f;
await villageTown(page); await wait(2500);
await at(15);
await view([-9, 8.5, 13], [-3.5, 0, 3]); await wait(1500);
// Paint a few buildings by clicking them with the Paint tool and real swatch buttons.
const targets = await page.evaluate(() => {
  const { grid, occ, project } = window.porchlight, out = [];
  for (let v = 0; v < grid.vertexCount && out.length < 7; v++) if (occ.floors(v) > 0 && !out.some((o) => Math.hypot(o.x - grid.positions[v * 2], o.y - grid.positions[v * 2 + 1]) < 3.6)) { const [sx, sy] = project(v, occ.floors(v) * 0.325); if (sx > 120 && sx < 1280 && sy > 90 && sy < 640) out.push({ v, x: grid.positions[v * 2], y: grid.positions[v * 2 + 1], sx, sy }); }
  return out;
});
const names = ['Sky wash', 'Blush', 'Seafoam', 'Butter', 'Sage plaster', 'Peach', 'Clay'];
await page.keyboard.press('6');
for (let i = 0; i < targets.length; i++) {
  await page.click(`#colours button[title="${names[i]}"]`);
  await page.mouse.click(targets[i].sx, targets[i].sy);
  await wait(250);
}
await page.mouse.move(700, 120);
await page.click('#colours button[title="Peach"]');
await wait(1500);
await page.screenshot({ path: 'docs/screenshots/b22-painted.png' });
await page.screenshot({ path: 'docs/screenshots/b22-picker.png', clip: { x: 200, y: 700, width: 1000, height: 180 } });
// Phone width.
await page.setViewportSize({ width: 375, height: 760 }); await wait(1500);
await page.screenshot({ path: 'docs/screenshots/b22-phone.png' });
console.log(JSON.stringify(await page.evaluate(() => ({ tools: document.querySelector('#tools').getBoundingClientRect().toJSON(), colours: document.querySelector('#colours').getBoundingClientRect().toJSON(), overflow: document.documentElement.scrollWidth > innerWidth }))));
console.log('errors', f.errors);
await f.close(); process.exit(0);
