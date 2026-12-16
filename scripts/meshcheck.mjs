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
writeFileSync('docs/qa/r14-meshcheck.md', md);
console.log('wrote docs/qa/r14-meshcheck.md');
