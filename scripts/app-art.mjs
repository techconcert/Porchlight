// The app's icon and launch pictures: the porch lamp of the start screen (src/ui/splash.ts) in its colours. `CHROME_PATH=... node scripts/app-art.mjs`
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const PAPER = '#fff7ea', INK = '#6b5b73';
const lamp = /export const LAMP = `(.*?)`;/s.exec(readFileSync(new URL('../src/ui/splash.ts', import.meta.url), 'utf8'))[1];

/** A square of `size` px: warm glow and lamp, the lamp `tall` of the height. */
const art = (size, tall, { paper = true, round = 0 } = {}) => `<style>html,body{margin:0;background:transparent;color:${INK}}
#a{width:${size}px;height:${size}px;display:grid;place-items:center;border-radius:${round * 100}%;background:radial-gradient(circle at 50% 50%, rgb(255 184 107/62%), rgb(255 184 107/24%) ${tall * 34}%, rgb(255 184 107/0%) ${tall * 58}%)${paper ? `, ${PAPER}` : ''}}
svg{height:${tall * 100}%;margin-bottom:${tall * 3}%}.flame{fill:#fff4cc}</style><div id="a">${lamp}</div>`;

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const page = await browser.newPage();
async function png(path, size, tall, o = {}) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(art(size, tall, o));
  await page.screenshot({ path, omitBackground: !o.paper && o.paper !== undefined ? true : !!o.round });
}
await png('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', 1024, 0.72);
await png('ios/App/App/Assets.xcassets/Splash.imageset/splash.png', 2732, 0.2);
for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
  const dir = `android/app/src/main/res/mipmap-${d}`;
  await png(`${dir}/ic_launcher.png`, 48 * k, 0.74, { round: 0.2 });
  await png(`${dir}/ic_launcher_round.png`, 48 * k, 0.68, { round: 0.5 });
  await png(`${dir}/ic_launcher_foreground.png`, 108 * k, 0.5, { paper: false }); // (inside the adaptive icon's safe circle)
}
await browser.close();
