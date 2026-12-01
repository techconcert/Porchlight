// QA2 street-level shots of the village (shadow speckle check). Run: node e2e/qa2-street.mjs <prefix> [hour]
import { launch, villageTown } from './fixtures.mjs';
const prefix = process.argv[2] ?? 'street', hour = +(process.argv[3] ?? 18), f = await launch({ port: 5213 });
await f.page.evaluate(() => { for (const el of document.body.children) if (el.tagName !== 'CANVAS') el.style.display = 'none'; });
await villageTown(f.page);
await f.wait(2500); await f.at(hour);
await f.page.evaluate(() => window.porchlight.town.flush?.());
const cams = JSON.parse(process.env.CAMS ?? '{"a":[[1.4,0.45,3.2],[0,0.2,0.4]],"b":[[-2.5,0.5,2.5],[0,0.2,0]]}');
for (const [name, [p, t]] of Object.entries(cams)) {
  await f.view(p, t); await f.wait(1500);
  await f.page.evaluate(() => window.porchlight.town.flush?.());
  await f.page.screenshot({ path: `${process.env.OUT ?? 'docs/screenshots'}/${prefix}-${name}.png` });
}
console.log(f.errors);
await f.close(); process.exit(0);
