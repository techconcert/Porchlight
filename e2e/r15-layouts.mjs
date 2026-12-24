// R15 layouts (#232): every screen at phone, tablet and desktop sizes, checked automatically, with one contact sheet per world. `node e2e/r15-layouts.mjs [outDir]`; PORT, WORLDS, SIZES, CHROME_PATH.
// One world at the six phone and tablet sizes is about ten minutes on a shared machine: PART=1 and PART=2 are halves of a few minutes each. Other worlds (WORLDS) and 1400x880 (SIZES) on request. The world picker has its own run, e2e/r15-picker.mjs.
import { chromium } from 'playwright-core';
import { createServer } from 'vite';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const port = Number(process.env.PORT ?? 5193), out = process.argv[2] ?? '/mnt/project-files/r15/layouts', tmp = '/tmp/r15-layouts';
const worlds = (process.env.WORLDS ?? 'hearthmoor').split(',');
const parts = ['360x640,390x844,844x390', '932x430,768x1024,1024x768'];
const sizes = (process.env.SIZES ?? parts[process.env.PART - 1] ?? parts.join()).split(',');
mkdirSync(out, { recursive: true }); mkdirSync(tmp, { recursive: true });
const server = await createServer({ server: { port, watch: null, hmr: false }, logLevel: 'silent' });
await server.listen();
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0;
const fail = (name, more) => { console.log(`FAIL ${name} ${more}`); failed++; };
const errors = [];

/** What is wrong with the screen as it stands. */
const inspect = (page, { touch, inset }) => page.evaluate(({ touch, inset }) => {
  const bad = [], W = innerWidth, H = innerHeight;
  const shown = (e) => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && +c.opacity > 0.1 && r.width > 0 && r.height > 0; };
  const panels = [...document.querySelectorAll('#menu.open, #skypanel, #sheet')].filter(shown);
  const bars = [...document.querySelectorAll('#tools, #colours, #levels, #proptray, #clock, #morebtn, #follow, #idea, #note, #photobar')].filter(shown);
  const name = (e) => '#' + e.id;
  const box = (e) => e.getBoundingClientRect();
  if (!panels.length) for (let i = 0; i < bars.length; i++) for (let j = i + 1; j < bars.length; j++) {
    const a = box(bars[i]), b = box(bars[j]);
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5) bad.push(`overlap ${name(bars[i])} ${name(bars[j])}`);
  }
  const scroller = (e, root) => { for (let p = e.parentElement; p; p = p.parentElement) { const c = getComputedStyle(p); if ((/auto|scroll/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 1) || (/auto|scroll/.test(c.overflowY) && p.scrollHeight > p.clientHeight + 1)) return true; if (p === root) return false; } return false; };
  for (const root of [...bars, ...panels]) {
    const r = box(root);
    if (r.left < -0.5 || r.top < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5) bad.push(`outside ${name(root)} ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`);
    for (const e of [root, ...root.querySelectorAll('*')]) {
      if (!shown(e) || e.closest('svg')) continue;
      const q = box(e), what = `${name(root)} ${e.tagName.toLowerCase()} "${(e.textContent || e.title || '').trim().slice(0, 24)}"`;
      const text = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
      for (const n of text) {
        const range = document.createRange(); range.selectNodeContents(n);
        const t = range.getBoundingClientRect(), host = box(e.closest('button') ?? e);
        if (t.left < host.left - 1 || t.right > host.right + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible') bad.push(`cut text ${what}`);
      }
      if (!e.matches('button, input')) continue;
      if (touch && (q.width < 43.5 || q.height < 43.5)) bad.push(`small ${what} ${q.width.toFixed(0)}x${q.height.toFixed(0)}`);
      if (inset && !scroller(e, root) && (q.left < inset - 0.5 || q.top < inset - 0.5 || q.right > W - inset + 0.5 || q.bottom > H - inset + 0.5)) bad.push(`under the notch ${what}`);
      // Every control can be reached: scrolled into view, nothing covers its middle.
      if (panels.length && !panels.includes(root)) continue;
      e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      const s = box(e), hit = document.elementFromPoint(s.left + s.width / 2, s.top + s.height / 2);
      if (!e.disabled && !(hit && (e.contains(hit) || e.closest('.vol')?.contains(hit)))) bad.push(`covered ${what} by ${hit?.tagName}#${hit?.id}`);
    }
    for (const s of [root, ...root.querySelectorAll('*')]) { s.scrollLeft = 0; s.scrollTop = 0; }
  }
  let town = 0, all = 0;
  for (let y = 4; y < H; y += 8) for (let x = 4; x < W; x += 8, all++) if (document.elementFromPoint(x, y)?.tagName === 'CANVAS') town++;
  return { bad: [...new Set(bad)], town: town / all };
}, { touch, inset });

/** Screen width of a cell at the middle of the view: the mean and least distance to the neighbours of the vertex under the camera's target. */
const cellPx = (page) => page.evaluate(() => {
  const { grid, occ, view } = window.porchlight, t = view.controls.target, P = grid.positions;
  const near = [];
  for (let v = 0; v < grid.vertexCount; v++) if (Math.hypot(P[v * 2] - t.x, P[v * 2 + 1] + t.z) < 4) near.push(v);
  const at = (v) => { const p = view.camera.position.clone().set(P[v * 2], occ.groundY(v), -P[v * 2 + 1]).project(view.camera); return [((p.x + 1) / 2) * innerWidth, ((1 - p.y) / 2) * innerHeight]; };
  const set = new Set(near), across = [], deep = [];
  for (let q = 0; q < grid.quadCount; q++) for (let k = 0; k < 4; k++) {
    const a = grid.quads[q * 4 + k], b = grid.quads[q * 4 + ((k + 1) % 4)];
    if (!set.has(a) || !set.has(b)) continue;
    const [ax, ay] = at(a), [bx, by] = at(b), d = Math.hypot(ax - bx, ay - by);
    (Math.abs(ax - bx) > Math.abs(ay - by) ? across : deep).push(d);
  }
  const med = (l) => l.sort((a, b) => a - b)[l.length >> 1];
  return { across: Math.round(med(across)), deep: Math.round(med(deep)) };
});

const cam = (page) => page.evaluate(() => { const { view } = window.porchlight, t = view.controls.target, p = view.camera.position.clone().sub(t); return { d: p.length(), az: Math.atan2(p.x, p.z), pitch: Math.asin(p.y / p.length()), x: t.x, z: t.z }; });

async function open(world, w, h) {
  const touch = w !== 1400;
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${port}/?world=${world}${world === 'proof' ? '&worlds=all' : ''}`);
  await page.waitForFunction(() => window.porchlight, null, { timeout: 120000 });
  await page.waitForTimeout(2500);
  await page.evaluate(() => { // (software GL: draw only for the pictures)
    const { view, clock } = window.porchlight, r = view.renderer, draw = r.render.bind(r);
    view.controls.enableDamping = false; clock.speed = 0; clock.hour = 11;
    window.drawing = false;
    r.render = (s, c) => (window.drawing ? draw(s, c) : void (s.updateMatrixWorld(), c.updateMatrixWorld()));
  });
  return { context, page, touch };
}
const click = async (page, s) => { await page.evaluate((s) => document.querySelector(s).click(), s); await page.waitForTimeout(350); };
const close = async (page) => { await page.keyboard.press('Escape'); await page.waitForTimeout(350); };

const STATES = [
  ['default', async (p) => click(p, '#tools [data-tool="house"]'), true],
  ['props', async (p) => click(p, '#tools [data-tool="props"]'), true],
  ['colours', async (p) => click(p, '#tools [data-tool="paint"]'), true],
  ['menu', async (p) => click(p, '#morebtn')],
  ['share', async (p) => { await click(p, '#morebtn'); await click(p, '#menu-share'); await p.waitForTimeout(400); }],
  ['weather', async (p) => { await click(p, '#morebtn'); await click(p, '#menu-sky'); }],
  ['photo', async (p) => { await click(p, '#morebtn'); await click(p, '#menu-photo'); }],
  ['follow', async (p) => {
    await click(p, '#tools [data-tool="house"]');
    await p.evaluate(() => { const { peds, follow, clock } = window.porchlight; clock.hour = 12; peds.reset?.(12); follow.start([...peds.walkers.keys()][0]); });
    await p.waitForTimeout(600);
    if (!(await p.evaluate(() => !document.querySelector('#follow').hidden))) fail('follow card', 'did not open');
  }, true],
];

for (const world of worlds) {
  const pictures = [];
  for (const size of sizes) {
    const [w, h] = size.split('x').map(Number), phone = Math.min(w, h) <= 500, tag = `${world} ${size}`;
    const { context, page, touch } = await open(world, w, h);
    if (phone) await page.evaluate(() => { const { generate } = window.porchlight; generate(1234); });
    else await page.evaluate(() => window.porchlight.generate(1234));
    await page.waitForTimeout(1500);
    if (phone) { const c = await cellPx(page); console.log(`     ${tag} cell ${c.across} x ${c.deep} px`); if (c.across < 32 || c.deep < 32) fail(`${tag} cell`, JSON.stringify(c)); }
    const props = await page.evaluate(() => !!document.querySelector('#tools [data-tool="props"]'));
    const tool = props ? 'props' : 'house';
    // (only worlds with stories have the Props tool; the proof world stands in until the others get theirs, and needs no more than that)
    for (const [state, enter, building] of STATES.filter(([s]) => (s !== 'props' || props) && (world !== 'proof' || s === 'default' || s === 'props'))) {
      await enter(page);
      const r = await inspect(page, { touch, inset: 0 });
      if (state === 'props') { const n = await page.locator('#proptray button:visible').count(); if (n !== 5) fail(`${tag} props`, `${n} buttons in the tray`); }
      if (r.bad.length && w !== 1400) fail(`${tag} ${state}`, r.bad.slice(0, 6).join(' | '));
      if (phone && building) { console.log(`     ${tag} ${state} town ${Math.round(r.town * 100)}%`); if (r.town < 0.6) fail(`${tag} ${state}`, `town ${r.town.toFixed(2)}`); }
      await page.evaluate(() => { window.drawing = true; });
      await page.waitForTimeout(state === 'default' ? 2500 : 700);
      const file = `${tmp}/${world}-${size}-${state}.png`;
      await page.screenshot({ path: file, timeout: 120000 });
      pictures.push(file);
      await page.evaluate(() => { window.drawing = false; });
      if (state === 'follow') await page.evaluate(() => window.porchlight.follow.stop());
      else if (state === 'menu') await click(page, '#morebtn');
      else if (['share', 'weather', 'photo'].includes(state)) await close(page);
    }
    // Notches and the home bar: 40 px on every side.
    if (phone) {
      await page.evaluate(() => { for (const s of ['--sat', '--sar', '--sab', '--sal']) document.documentElement.style.setProperty(s, '40px'); dispatchEvent(new Event('resize')); });
      for (const [state, enter] of STATES.filter(([s]) => ['default', 'share', ...(props ? ['props'] : [])].includes(s))) {
        await enter(page);
        const r = await inspect(page, { touch, inset: 8 });
        if (r.bad.length) fail(`${tag} insets ${state}`, r.bad.slice(0, 6).join(' | '));
        if (state === 'share') await close(page);
      }
      await page.evaluate(() => { for (const s of ['--sat', '--sar', '--sab', '--sal']) document.documentElement.style.removeProperty(s); dispatchEvent(new Event('resize')); });
    }
    // Ten turns: the same spot, tool and open sheet, and the same distance at the end.
    if (touch) {
      await click(page, `#tools [data-tool="${tool}"]`);
      await click(page, '#morebtn'); await click(page, '#menu-share');
      const a = await cam(page);
      let turned;
      for (let i = 1; i <= 10; i++) {
        await page.setViewportSize(i % 2 ? { width: h, height: w } : { width: w, height: h });
        await page.waitForTimeout(250);
        if (i === 9) { turned = await cam(page); const r = await inspect(page, { touch, inset: 0 }); if (r.bad.length) fail(`${tag} turned`, r.bad.slice(0, 6).join(' | ')); }
      }
      const b = await cam(page);
      const still = await page.evaluate((tool) => !!document.querySelector('#sheet') && document.querySelector(`#tools [data-tool="${tool}"]`).getAttribute('aria-pressed') === 'true', tool);
      const same = (k) => Math.abs(a[k] - b[k]) < 0.01;
      if (!still || !['d', 'az', 'pitch', 'x', 'z'].every(same) || Math.abs(a.x - turned.x) > 0.01) fail(`${tag} rotation`, JSON.stringify({ a, turned, b, still }));
      console.log(`     ${tag} turns: distance ${a.d.toFixed(1)} / ${turned.d.toFixed(1)} / ${b.d.toFixed(1)}`);
    }
    await context.close();
    console.log(`done ${tag}`);
  }
  // One contact sheet per world: a row per size.
  execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image, ImageDraw
out, files = sys.argv[1], sys.argv[2:]
rows = {}
for f in files:
    world, size, state = f.rsplit('/', 1)[1][:-4].split('-')
    rows.setdefault(size, []).append((state, Image.open(f).convert('RGB')))
H = 360
lines = []
for size, items in rows.items():
    tiles = [(s, im.resize((round(im.width * H / im.height), H), Image.LANCZOS)) for s, im in items]
    line = Image.new('RGB', (sum(t.width + 8 for _, t in tiles) + 8, H + 30), (40, 34, 40))
    x = 8
    for s, t in tiles:
        line.paste(t, (x, 24)); ImageDraw.Draw(line).text((x, 8), size + '  ' + s, fill=(255, 240, 220)); x += t.width + 8
    lines.append(line)
sheet = Image.new('RGB', (max(l.width for l in lines), sum(l.height for l in lines)), (40, 34, 40))
y = 0
for l in lines:
    sheet.paste(l, (0, y)); y += l.height
sheet.save(out, quality=85)
`, `${out}/${world}.jpg`, ...pictures]);
}
if (errors.length) fail('page errors', errors.slice(0, 3).join(' | '));
await browser.close();
await server.close();
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
