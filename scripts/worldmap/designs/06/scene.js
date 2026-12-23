// Order: sky and sea, then places back to front, links between them, last light and grain.
const HZ = 132;
function stars(x, y, s, a = 1) { g.save(); g.globalAlpha = a; line([[x - 3 * s, y], [x + 3 * s, y]], '#fff', .9); line([[x, y - 3 * s], [x, y + 3 * s]], '#fff', .9); ell(x, y, 1.1 * s, 1.1 * s, '#fff'); g.restore(); }
function backdrop() {
  rrect(0, 0, 1920, HZ + 2, 0, lg(0, 0, 0, HZ, '#161848', '#343a7e', '#7a86c4', '#e6dcd8'));
  for (let i = 0; i < 260; i++) { const x = R(0, 1920), y = R(0, HZ - 30); ell(x, y, R(.4, 1.3), R(.4, 1.3), rgba('#ffffff', R(.3, .95) * (1 - y / HZ))); }
  for (let i = 0; i < 22; i++) stars(R(40, 1890), R(8, 66), R(.7, 1.5));
  // aurora over the fjord
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const [y0, col, ph] of [[30, '#3ce0a8', 0], [50, '#4aa8ff', 1.7], [20, '#a070e8', 3.1]]) for (let x = 0; x < 640; x += 3) { const y = y0 + Math.sin(x / 70 + ph) * 16 + Math.sin(x / 23 + ph) * 5, fade = Math.max(0, 1 - Math.abs(x - 270) / 370), h = 36 + Math.sin(x / 11 + ph) * 12; line([[x, y - h * .5], [x + 7, y + h * .5]], lg(x, y - h * .5, x, y + h * .5, rgba(col, 0), rgba(col, .42 * fade), rgba(col, 0)), 3.4); }
  g.restore();
  // the far shore on the horizon
  for (const [c, amp, base, ph] of [['#9aa6d4', 24, HZ, 0], ['#7f9fc4', 13, HZ + 1, 2.3]]) { g.beginPath(); g.moveTo(0, base); for (let x = 0; x <= 1920; x += 12) g.lineTo(x, base - Math.max(0, Math.sin(x / 93 + ph) * .6 + Math.sin(x / 37 + ph * 2) * .3 + .35) * amp); g.lineTo(1920, base); g.closePath(); fill(c); }
  rrect(0, HZ, 1920, 1080 - HZ, 0, lg(0, HZ, 0, 1080, '#a9d9e4', '#4fb8d4', '#2f93c2', '#2471ad', '#1d558f'));
  g.save(); g.beginPath(); g.rect(0, HZ, 1920, 1080 - HZ); g.clip();
  ell(955, 560, 860, 520, rg(955, 560, 700, 'rgba(178,255,230,0.85)', 'rgba(112,226,222,0.45)', 'rgba(80,190,215,0)'));
  g.restore();
  for (const [x, y, rx] of [[60, 1060, 420], [1900, 300, 380], [1270, 760, 160], [640, 720, 150]]) ell(x, y, rx, rx * .6, rg(x, y, rx, 'rgba(22,70,140,0.35)', 'rgba(22,70,140,0)'));
  // waves, smaller toward the horizon
  for (let i = 0; i < 1500; i++) { const y = HZ + 6 + Math.pow(rnd(), 1.25) * 940, x = R(0, 1920), k = .35 + (y - HZ) / 900; curve(x - 9 * k, y, x, y - 4 * k, x + 9 * k, y, rgba('#ffffff', R(.12, .4)), 1.3 * k + .3); if (rnd() < .3) curve(x - 6 * k, y + 4 * k, x, y + 2 * k, x + 6 * k, y + 4 * k, 'rgba(16,74,130,0.22)', 1.2 * k); }
  for (let i = 0; i < 160; i++) { const y = HZ + 3 + Math.pow(rnd(), 2) * 90, x = R(0, 1920); line([[x, y], [x + R(6, 30), y]], 'rgba(255,250,225,0.55)', 1); }
}
function sandbar(pts, w, grass) {
  const s = spline(pts, 16, false);
  line(s, 'rgba(170,250,226,0.35)', w + 36); line(s.map(([x, y]) => [x, y + 7]), 'rgba(20,70,120,0.25)', w + 4); line(s, 'rgba(255,255,255,0.85)', w + 9); line(s, '#f4d596', w + 2); line(s, '#ffe9b2', w - 6);
  s.forEach(([x, y], i) => { if (i % 3 === 0) ell(x + R(-w, w) * .3, y + R(-w, w) * .3, R(1, 2.2), R(.8, 1.4), rgba('#c99a64', .7)); if (grass && i % 5 === 0) tuft('#6ba85a')(x + R(-6, 6), y + R(-3, 6)); });
}
function ferry(pts, at, c) {
  const s = spline(pts, 20, false); g.setLineDash([2, 11]); line(s, 'rgba(255,255,255,0.95)', 3.4); g.setLineDash([]);
  const [x, y] = s[Math.floor(s.length * at)]; sailboat(x, y, .8, '#fff6e4', c);
}
function gull(x, y, s = 1) { g.beginPath(); g.moveTo(x - 9 * s, y - 2); g.quadraticCurveTo(x - 4 * s, y - 7 * s, x, y); g.quadraticCurveTo(x + 4 * s, y - 7 * s, x + 9 * s, y - 2); stroke('#3d4470', 2.6 * s); stroke('#fff', 1.4 * s); }
function whale(x, y) {
  ell(x, y + 6, 46, 9, 'rgba(16,60,120,0.3)');
  g.beginPath(); g.moveTo(x - 36, y + 4); g.bezierCurveTo(x - 30, y - 26, x + 22, y - 26, x + 34, y + 4); g.closePath(); fill(lg(x, y - 20, x, y + 4, '#6f8fd0', '#3d5796')); stroke(INK, 1);
  curve(x + 26, y - 2, x + 44, y - 6, x + 46, y - 18, '#48639f', 6); poly([[x + 46, y - 17], [x + 36, y - 27], [x + 46, y - 23], [x + 57, y - 28]], '#48639f', INK, .9);
  ell(x - 22, y - 6, 1.8, 2, '#1c1830'); curve(x - 34, y, x - 24, y + 1, x - 14, y - 2, '#c9dcff', 1.2); for (const d of [-7, 0, 7]) curve(x - 8, y - 20, x - 8 + d * .4, y - 40, x - 8 + d * 1.8, y - 34, 'rgba(255,255,255,0.9)', 2);
  line([[x - 46, y + 6], [x + 44, y + 6]], 'rgba(255,255,255,0.75)', 2);
}
function floe(x, y, r) { const p = coast([[x - r, y], [x - r * .3, y - r * .45], [x + r * .8, y - r * .3], [x + r, y + r * .15], [x, y + r * .45]], 1.5); path(shift(p, 0, 5)); fill('#9cc4e4'); poly(p, '#f4faff', '#c4ddf4', 1.4); }
function islet(x, y, s, kind) {
  const p = coast([[x - 34 * s, y], [x - 8 * s, y - 14 * s], [x + 30 * s, y - 6 * s], [x + 28 * s, y + 10 * s], [x - 18 * s, y + 13 * s]], 2);
  island(p, { top: '#cfe58a', base: '#8fca66', low: '#69b162', depth: 9, mottle: 8 });
  if (kind === 'palm') palm(x, y + 2, .7 * s, 9); else if (kind === 'pine') { spruce(x - 9, y, .7 * s, false); spruce(x + 8, y + 5, .55 * s, false); } else tree(x, y + 3, .8 * s);
  pebble(x + 18 * s, y + 6, '#b0a9b8', s);
}

backdrop();
// thin night band haze behind the far sea
g.fillStyle = lg(0, HZ - 6, 0, HZ + 50, 'rgba(255,240,226,0)', 'rgba(255,240,226,0.55)', 'rgba(255,240,226,0)'); g.fillRect(0, HZ - 6, 1920, 56);
for (let i = 0; i < 90; i++) { const t = rnd(), y = 312 + t * 66, x = 1668 + R(-1, 1) * 90 * (1 - t * .6), w = R(5, 24) * (1 - t * .4); line([[x - w, y], [x + w, y]], rgba(pick(['#ffb08a', '#ffd9a8', '#ff9472']), .8 * (1 - t)), 2); }
red_dust();
// the lands: one horseshoe of coast round the central sea, joined by necks
defineLand();
const NECKS = [
  { spine: [[250, 384], [232, 436], [262, 488]], w: 34, from: '#dde8fa', to: '#b4da80', rock: '#9b96a8', road: true },
  { spine: [[246, 632], [262, 696], [292, 752]], w: 36, from: '#8cc866', to: '#9ad676', rock: '#b08a6e', road: true },
  { spine: [[1712, 610], [1724, 680], [1704, 756]], w: 40, from: '#f4cd86', to: '#72b86a', rock: '#b88f66', road: true },
];
const lands = Object.values(LAND);
NECKS.forEach((n) => { n.pts = neckPts(n.spine, n.w); landBase(n.pts, { rock: n.rock, depth: 16 }); });
lands.forEach((l) => landBase(l.pts, l.o));
lands.forEach((l) => landTop(l.pts, l.o));
NECKS.forEach(neckTop);
for (const n of NECKS) spline(n.spine, 4, false).forEach(([x, y], i) => { if (i > 1 && i % 2) { const side = i % 4 === 1 ? -1 : 1, px = x + side * n.w * .62; if (n.from === '#dde8fa') spruce(px, y + 4, .55, i < 5); else if (n.from === '#f4cd86') { if (i < 5) palm(px, y + 4, .55); else tree(px, y + 4, .65); } else if (Math.abs(n.spine[0][0] - n.spine[2][0]) < 80) tree(px, y + 4, .6); else tuft('#4f9a55')(x + R(-8, 8), y + side * 14); } });
ferry([[548, 548], [610, 520], [660, 556]], .5, '#d9534a');
ferry([[560, 842], [640, 780], [720, 740], [780, 748]], .45, '#3f79a4');
ferry([[1168, 790], [1180, 750], [1140, 728]], .5, '#e8a33c');
ferry([[1328, 596], [1284, 620], [1250, 610]], .5, '#35a58c');
ferry([[590, 282], [650, 340], [700, 420], [720, 470]], .72, '#d9534a');
frostfjord();
longship(548, 388, .95, true, -1); longship(76, 424, .65, false);
for (const [x, y, r] of [[40, 200, 22], [58, 300, 13], [622, 196, 18], [612, 392, 24], [566, 418, 10], [30, 392, 15], [642, 262, 9]]) floe(x, y, r);
cloudrest();
// cloud trails tie the sky islands to their neighbours
for (const [x, y, s] of [[650, 236, .34], [610, 214, .24], [1300, 292, .42], [1356, 326, .34], [1400, 354, .28], [1262, 262, .3]]) cloud(x, y, s, .9);
// supply line from the red planet
g.setLineDash([3, 12]); curve(1600, 322, 1540, 372, 1566, 408, 'rgba(255,255,255,0.95)', 3.4); g.setLineDash([]);
hearthmoor(); palm_oasis();
kelp_hollow();
lantern_valley(); porchlight_bay(); wildwood();
jetty(893, 736, 82, 2);
{ const x = 886, y = 722; ell(x, y + 14, 26, 6, 'rgba(10,50,90,0.35)'); line([[x, y - 46], [x, y - 20]], '#6b4640', 2.4); line([[x, y - 46], [x + 22, y - 40], [x + 22, y - 22]], '#6b4640', 1.6); g.beginPath(); g.arc(x, y - 4, 17, Math.PI, 0); g.lineTo(x + 19, y + 10); g.lineTo(x - 19, y + 10); g.closePath(); fill(rg(x - 7, y - 12, 34, '#ffe9a8', '#e7a43e', '#96603c')); stroke(INK, 1); ell(x, y - 2, 7, 7, '#9fe4ee', 0, '#7a4a35', 2.4); rrect(x - 21, y + 8, 42, 5, 2, '#8a5a43', INK, .8); person(x - 30, y + 12, '#e2604f'); }
// plank bridges over the narrows

// small stories on the open water
islet(92, 694, .85, 'pine'); islet(1872, 344, .9, 'palm'); islet(1246, 716, .7, 'tree'); islet(650, 752, .65, 'pine'); islet(1886, 690, .7, 'tree'); islet(46, 1030, 1, 'tree');
whale(1262, 396); sailboat(648, 620, .6); sailboat(1288, 520, .65, '#fff6e4', '#8a5bb8', -1); longship(636, 456, .55, true);
for (const [x, y, s] of [[636, 176, 1], [662, 190, .7], [1262, 190, .9], [1288, 172, .7], [640, 966, 1], [662, 952, .8], [1262, 680, .8], [110, 746, .9], [1190, 764, .8], [1210, 752, .6]]) gull(x, y, s);
// two stone bridges carry the coast road over the straits to the harbour
for (const [x0, y0, x1, y1] of [[566, 912, 660, 930], [1244, 936, 1334, 946]]) {
  road([[x0 - 46, y0 - 2], [x0 + 6, y0]], 9); road([[x1 - 6, y1], [x1 + 24, y1 - 3]], 9);
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2 + 1, w = x1 - x0 + 8;
  g.save(); g.translate(x, y); g.rotate(Math.atan2(y1 - y0, x1 - x0)); archBridge(0, 0, w, '#a8583f', 1.15); g.restore();
  lantern(x0 - 2, y0 - 18, .8); lantern(x1 + 2, y1 - 18, .8);
}
// a few small stories
const fire = (x, y) => { glow(x, y - 4, 22, '#ffb24a', .75); for (const d of [-1, 1]) line([[x - 7, y + d], [x + 7, y - d]], '#70493c', 3); poly([[x - 5, y - 1], [x - 2, y - 10], [x, y - 6], [x + 2, y - 14], [x + 5, y - 1]], '#ff8a2a'); poly([[x - 2.5, y - 1], [x + .5, y - 8], [x + 2.5, y - 1]], '#ffe066'); };
fire(228, 374); person(212, 378); person(246, 376);
person(912, 894, '#f2b03a'); curve(915, 884, 928, 868, 938, 872, '#6b4640', 1.2); line([[938, 872], [938, 896]], 'rgba(255,255,255,0.8)', .7);
// warm light from the upper left, soft vignette, paper grain
g.save(); g.globalCompositeOperation = 'soft-light'; rrect(0, 0, 1920, 1080, 0, lg(0, 0, 1920, 1080, 'rgba(255,214,140,0.55)', 'rgba(255,240,210,0)', 'rgba(60,50,150,0.4)')); g.restore();
rrect(0, 0, 1920, 1080, 0, rg(960, 540, 1150, 'rgba(12,20,60,0)', 'rgba(12,20,60,0)', 'rgba(12,20,60,0)', 'rgba(12,20,60,0.36)'));
{
  const im = g.getImageData(0, 0, 1920, 1080), a = im.data;
  for (let y = 0, i = 0; y < 1080; y++) for (let x = 0; x < 1920; x++, i += 4) { const n = (rnd() - .5) * 11 + Math.sin(x * .9 + Math.sin(y * .31) * 2) * Math.sin(y * .8) * 1.6; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
  g.putImageData(im, 0, 0);
}
