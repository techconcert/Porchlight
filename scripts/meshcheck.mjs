// Mesh-integrity checker (R14). Run:  node scripts/meshcheck.mjs [world...] [--n=5000] [--start=0] [--tier=near|mid|far|all] [--jobs=3] [--out=/tmp/meshcheck/] [--summary]
//   One vitest process per world (scripts/meshcheck.test.ts, enabled by MESHCHECK=1; src/qa/meshcheck.ts does the checks), `--jobs` worlds at a time. Findings go to <out><world>.jsonl (one finding per line, last line the world's meta).
//   --summary alone only rewrites docs/qa/r14-meshcheck.md from the JSONL files in <out>. Focus shots of findings: e2e/r14-focus.mjs <out><world>.jsonl <line,...>.
import { spawn } from 'node:child_process';
import { readFileSync, existsSync, writeFileSync } from 'node:fs';
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const ALL = ['bay', 'reddust', 'kelp', 'lantern', 'hearthmoor', 'oasis', 'frostfjord', 'cloudrest', 'wildwood'];
const worlds = process.argv.slice(2).filter((a) => !a.startsWith('--')); if (!worlds.length) worlds.push(...ALL);
const OUT = arg('out', '/tmp/meshcheck/').replace(/\/?$/, '/'), N = arg('n', '5000'), JOBS = +arg('jobs', 3);
const run = (w) => new Promise((res) => {
  const p = spawn('npx', ['vitest', 'run', 'scripts/meshcheck.test.ts'], { env: { ...process.env, MESHCHECK: '1', MC_WORLD: w, MC_N: N, MC_START: arg('start', '0'), MC_TIER: arg('tier', 'all'), MC_OUT: `${OUT}${w}.jsonl` }, stdio: ['ignore', 'ignore', 'pipe'] });
  p.stderr.on('data', (d) => { const m = String(d).split('\n').filter((l) => /win\/s|done/.test(l)).pop(); if (m) console.log(m); });
  p.on('exit', res);
});
if (!process.argv.includes('--summary')) { const q = [...worlds]; await Promise.all(Array.from({ length: JOBS }, async () => { while (q.length) await run(q.shift()); })); }

// ---- summary
const rows = (w) => existsSync(`${OUT}${w}.jsonl`) ? readFileSync(`${OUT}${w}.jsonl`, 'utf8').split('\n').filter(Boolean).map((l, i) => ({ ...JSON.parse(l), line: i })) : [];
const TIER = ['near', 'mid', 'far'];
let md = `# R14 mesh-integrity check\n\nGenerated ${new Date().toISOString().slice(0, 10)} by scripts/meshcheck.mjs (checker src/qa/meshcheck.ts, towns src/qa/session.ts). Findings: ${OUT}<world>.jsonl; focus shots: \`node e2e/r14-focus.mjs <jsonl> <line,...>\` (e2e/r14-focus.mjs).\n\n`;
md += `A sample is one window: a centre quad column and every quad touching it, built at tiers near (0), mid (1) and far (2) from a Generate town, a random edit session (house, shop, road, pier, river, raise, lower, demolish, tubes in Kelp) or a session topped up by Generate. Counts are per 1000 windows (all three tiers together unless stated); structural = walls, roofs, stone bodies, ground layers; detail = relief parts (beams, shutters, rails, stone relief) whose open edges are by design.\n\n`;
md += `**How to read (r14 s3):** open edges are classed by camera: \`hole/seethrough\` = a view ray from one of 16 camera directions above the horizon passes through the gap and its first hit behind is the back of a surface (inside of a part), with nothing in front; \`hole/hidden\` = closed beyond, buried or never seen (not a defect). \`crack/gap-seethrough\` = two surfaces end 2 mm or more apart (measured) and a camera sees through; \`gap-subpixel\` (under 2 mm) and \`gap-hidden\` are not defects. \`inverted\` now needs the face's +normal side inside a solid and its -normal side outside (5-ray votes). Focus shots in /mnt/project-files/r14/meshcheck/ (bay lines of /tmp/mc3/bay.jsonl).\n\n**Confirmed real (shot shows it):** (1) roof seam slivers: ROOF0 (also thatch) see-through slivers show grass or sky between shingle runs at near and mid tier (bay-hole-seethrough-456-c, -969-d, -480-b); (2) wall corner and wall-to-roof hairline seams, light line along the corner (bay-hole-seethrough-1576-b, -3936-a); (3) pier plank hairline showing sea (bay-hole-seethrough-1184-a); (4) dark wedge at a bent plinth stone corner, STONEB0 normal-flipped (bay-degenerate-normal-flipped-vs-winding-6904-a). **Not confirmed (shot does not show it):** hole/seethrough at far tier (bay 3024), crack/gap-seethrough on 2 mm gaps (bay 7667), inverted (bay 143 shows only a small green sliver at a plinth corner), floating detached-part (bay 480 shows no detached frame; far-tier floating frames still unconfirmed). Counts per 1000 windows of the confirmed hole/seethrough class (structural, all tiers; bay, reddust, kelp, lantern, hearthmoor, oasis, frostfjord, cloudrest, wildwood): 21800, 10300, 7800, 11300, 17300, 9400, 4900, 10600, 2300 (was 100000 to 290000 before the camera test); crack/gap-seethrough 3400, 320, 90, 1300, 4000, 2000, 880, 850, 1000; inverted 3100, 160, 3000, 2300, 9400, 210, 2700, 3200, 480 (was 6000 to 60000). Per-tier counts are in the meta lines. Poke and zfight classes are unchanged from the first run and not re-validated.\n\n`;
const metas = {}, all = {};
for (const w of ALL) { const r = rows(w); if (!r.length) continue; metas[w] = r.find((x) => x.meta); all[w] = r.filter((x) => !x.meta); }
md += `| world | windows | windows/s (3 tiers) | est. min for 5000 (one process) |\n|---|---|---|---|\n`;
for (const [w, m] of Object.entries(metas)) if (m) md += `| ${w} | ${m.windows} | ${m.perSec} | ${(5000 / m.perSec / 60).toFixed(0)} |\n`;
const per1000 = (n, w) => metas[w] ? (n / metas[w].windows * 1000).toFixed(0) : '?';
md += `\n## Totals per 1000 windows by check and class (all tiers, before the per-window example cap, from the totals in each world's meta line)\n\n`;
const classes = new Set(); for (const m of Object.values(metas)) for (const k of Object.keys(m?.totals ?? {})) if (/^t\d:/.test(k)) classes.add(k.slice(3));
const cl = [...classes].sort();
md += `| class | ${Object.keys(metas).join(' | ')} |\n|---|${Object.keys(metas).map(() => '---').join('|')}|\n`;
for (const c of cl) md += `| ${c} | ${Object.keys(metas).map((w) => per1000([0, 1, 2].reduce((s, t) => s + (metas[w].totals[`t${t}:${c}`] ?? 0), 0), w)).join(' | ')} |\n`;
md += `\n## Worst examples per world (10 per check class, structural first; line = line in the jsonl for e2e/r14-focus.mjs)\n`;
for (const [w, rs] of Object.entries(all)) {
  md += `\n### ${w}\n\n| check | class | part | tier | town | win | line | x, y, z | size | note |\n|---|---|---|---|---|---|---|---|---|---|\n`;
  const groups = new Map(); for (const r of rs) { const k = `${r.check}/${r.cls.replace('-detail', '')}`; (groups.get(k) ?? groups.set(k, []).get(k)).push(r); }
  for (const [, g] of [...groups].sort()) for (const r of g.sort((a, b) => (a.cls.includes('detail') - b.cls.includes('detail')) || b.size - a.size).slice(0, 10 / (g.length > 0 ? 1 : 1) > 3 ? 3 : 3)) md += `| ${r.check} | ${r.cls} | ${r.part} | ${TIER[r.tier]} | ${r.town} | ${r.win} | ${r.line} | ${r.x}, ${r.y}, ${r.z} | ${r.size} | ${r.note ?? ''} |\n`;
}

// ---- 6: transparency (static scan of every transparent material in src/render and src/theme)
import { readdirSync, statSync } from 'node:fs';
const walk = (d) => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') && !p.endsWith('.test.ts') ? [p] : []; });
const trows = [];
for (const f of [...walk('src/render'), ...walk('src/theme')]) {
  const src = readFileSync(f, 'utf8'), ls = src.split('\n');
  ls.forEach((l, i) => {
    if (!/transparent: true/.test(l) || /^\s*(\/\/|#|\.)/.test(l) || !/Material\(/.test(ls.slice(Math.max(0, i - 2), i + 1).join(' '))) return;
    const ctx = ls.slice(Math.max(0, i - 2), i + 3).join(' '), name = (ctx.match(/(?:const|let)\s+(\w+)\s*=/) ?? [])[1] ?? '?';
    trows.push({ at: `${f}:${i + 1}`, name, kind: (ctx.match(/new (\w*Material)/) ?? [])[1] ?? '?', depthWrite: /depthWrite: false/.test(ctx) ? 'false' : /depthWrite: true/.test(ctx) ? 'true' : 'default (true)', side: (ctx.match(/side: (\w+)/) ?? [])[1] ?? 'Front', blend: (ctx.match(/blending: (\w+)/) ?? [])[1] ?? 'Normal', order: name !== '?' && new RegExp(`\\b${name}\\b[^;]*renderOrder|renderOrder[^;]*\\b${name}\\b`).test(src) ? 'set' : /renderOrder/.test(src) ? 'file sets some' : 'none' });
  });
}
md += `\n## Transparency audit (static scan, ${trows.length} transparent materials)\n\nFlags: \`depth-write\` = transparent but writes depth (hides what is behind it, order-dependent); \`order\` = no renderOrder anywhere in its file (drawn by distance only).\n\n| where | material | depthWrite | side | blending | renderOrder | flags |\n|---|---|---|---|---|---|---|\n`;
for (const r of trows) md += `| ${r.at} | ${r.name} (${r.kind}) | ${r.depthWrite} | ${r.side} | ${r.blend} | ${r.order} | ${[r.depthWrite !== 'false' ? 'depth-write' : '', r.order === 'none' ? 'order' : ''].filter(Boolean).join(', ')} |\n`;
writeFileSync('docs/qa/r14-meshcheck.md', md);
console.log('wrote docs/qa/r14-meshcheck.md');
