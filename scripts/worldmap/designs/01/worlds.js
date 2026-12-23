// Layout: a 3 by 3 atlas, placed by hand.
const LAND = [[-60,70],[120,95],[300,70],[470,95],[600,60],[650,110],[628,175],[668,240],[640,322],[700,372],[800,384],[905,362],[1040,372],[1150,358],[1250,384],[1350,352],[1470,338],[1590,366],[1720,348],[1850,390],[1886,475],[1846,575],[1878,665],[1852,735],[1896,820],[1868,915],[1896,985],[1812,1042],[1680,1030],[1550,1052],[1420,1036],[1318,1044],[1252,985],[1262,885],[1232,800],[1150,748],[1030,722],[930,736],[830,722],[730,760],[672,838],[682,935],[636,1010],[545,1045],[462,1048],[420,1012],[448,948],[440,885],[385,856],[280,862],[200,882],[165,950],[192,1025],[125,1050],[55,1000],[24,900],[48,795],[20,715],[58,625],[22,530],[52,440],[24,385],[-60,350]];
const coast = () => rough(spline(LAND, true, 7), 5, .045);

function waves(x, y, s = 1, col = '#f2faf6') { curve([[x - 11 * s, y + 1], [x - 5 * s, y - 2.5 * s], [x, y + 1], [x + 6 * s, y - 2.5 * s], [x + 12 * s, y + .5]], 1.2, { color: col, alpha: .85 }); }
function cloud(x, y, rx, ry, a = 1) {
  g.save(); g.globalAlpha = a;
  const p = []; const n = Math.round(rx / 14) + 3;
  for (let i = 0; i <= n; i++) { const t = i / n, px = x - rx + 2 * rx * t, h = Math.sin(Math.PI * (t * .86 + .07)) * ry * (1 + (i % 2) * .45); p.push([px, y - h]); }
  const out = []; for (let i = 0; i < n; i++) { const [ax, ay] = p[i], [bx, by] = p[i + 1]; const mx = (ax + bx) / 2, my = Math.min(ay, by) - (bx - ax) * .38; for (let t = 0; t < 1; t += .12) out.push([(1 - t) * (1 - t) * ax + 2 * t * (1 - t) * mx + t * t * bx, (1 - t) * (1 - t) * ay + 2 * t * (1 - t) * my + t * t * by]); }
  out.push(p[n], [x + rx * .75, y + ry * .35], [x, y + ry * .5], [x - rx * .75, y + ry * .35]);
  const q = g.createLinearGradient(0, y - ry * 1.6, 0, y + ry * .55); q.addColorStop(0, 'rgba(255,252,244,.98)'); q.addColorStop(.6, 'rgba(253,243,232,.92)'); q.addColorStop(1, 'rgba(196,205,230,0)');
  trace(out); g.fillStyle = q; g.fill(); ink(out.slice(0, out.length - 3), 1.1, { alpha: .5, color: '#7b5a63' });
  for (let i = 1; i < n; i += 2) curve([[p[i][0] - 12, p[i][1] + 2], [p[i][0] - 2, p[i][1] - 5], [p[i][0] + 10, p[i][1]]], .9, { color: '#8c7390', alpha: .45 });
  g.restore();
}
function mountain(x, y, w, h, o = {}) {
  const rock = o.col || '#94939f';
  const k = Math.floor(rnd() * 4);
  const shapes = [
    [[-.5,0],[-.34,.36],[-.24,.42],[-.09,.82],[0,1],[.11,.74],[.19,.7],[.31,.34],[.5,0]],
    [[-.5,0],[-.36,.3],[-.24,.72],[-.16,.8],[-.07,.64],[.06,1],[.16,.8],[.34,.42],[.5,0]],
    [[-.5,0],[-.3,.5],[-.14,.92],[-.03,1],[.08,.9],[.2,.62],[.29,.66],[.38,.38],[.5,0]],
    [[-.5,0],[-.4,.26],[-.28,.34],[-.1,.66],[.02,1],[.08,.78],[.22,.54],[.36,.18],[.5,0]]];
  const pts = shapes[k].map(([a, b]) => [x + a * w, y - b * h]), top = pts.reduce((m, q) => q[1] < m[1] ? q : m);
  const p = rough(spline(pts, false, 4), 2, .14); const tx = top[0];
  paint(p, rock, { ink: 1.5, shade: .25 });
  const ridge = [[tx, y - h], [tx - w * .03, y - h * .7], [tx + w * .07, y - h * .48], [tx + w * .02, y - h * .2], [tx + w * .09, y]];
  g.save(); trace(p); g.clip(); trace([...ridge, [x + w, y], [x + w, y - h]]); g.fillStyle = rgba('#3f3a68', .28); g.fill();
  for (let i = 0; i < w * .45; i++) { const px = x + R(-w * .45, w * .45), py = y - R(2, h * .7), s = px < x ? -1 : 1; line([[px, py], [px + s * R(2, 7), py + R(6, 13)]], .7, { alpha: .45 }); }
  if (o.snow !== false) { const zig = [[x - w, y - h * 2], [x - w, y - h * .5]]; for (let i = 0; i <= 10; i++) zig.push([x - w * .3 + w * .06 * i, y - h * (i % 2 ? .46 : .66) + R(-3, 3)]); zig.push([x + w, y - h * .55], [x + w, y - h * 2]); paint(zig, '#f7f8fd', { ink: 1, shade: .22, light: .5 });
    trace([...ridge.slice(0, 3), [x + w * .5, y - h * .45], [x + w * .5, y - h * 1.1]]); g.fillStyle = rgba('#7f9fd0', .3); g.fill(); }
  g.restore(); ink(p, 1.5);
}
function hill(x, y, rx, ry, col) {
  const top = rough(spline([[x - rx * 1.15, y + 3], [x - rx * .7, y - ry * .5], [x - rx * .25, y - ry * R(.85, 1.1)], [x + rx * .12, y - ry * .72], [x + rx * .45, y - ry * R(.75, .95)], [x + rx * .82, y - ry * .35], [x + rx * 1.15, y + 2]], false, 5), 2, .09);
  const p = [...top, [x + rx * .5, y + 8], [x - rx * .2, y + 4], [x - rx * .7, y + 9]];
  const q = g.createLinearGradient(0, y - ry, 0, y + 9); q.addColorStop(0, rgba(lit(col, .15), 1)); q.addColorStop(1, rgba(col, 0));
  trace(p); g.fillStyle = q; g.fill();
  g.save(); trace(p); g.clip(); blot(x + rx * .6, y - ry * .2, rx * .8, dk(col, .35), .45); blot(x - rx * .4, y - ry * .8, rx * .6, '#f2eaa8', .5); g.restore();
  ink(top, 1.5, { alpha: .8 }); curve([[x + rx * .12, y - ry * .7], [x + rx * .25, y - ry * .35], [x + rx * .2, y - 2]], 1, { alpha: .55 });
  for (let i = 0; i < rx / 6; i++) tuft(x + R(-rx * .7, rx * .8), y - R(-3, ry * .55));
  for (let i = 0; i < 3; i++) { const px = x + R(-rx * .6, rx * .6); tree(px, y - R(0, ry * .4), R(.42, .6)); }
}

// cliffed land: rock skirt below every south-facing edge
function skirt(p, d, col = '#b98d6e') {
  const low = p.map(([x, y]) => [x, y + d * (.75 + .5 * noise(x * .05, 3))]);
  soft(low.map(([x, y]) => [x, y + 9]), 6, (c) => { c.fillStyle = rgba('#24586e', .34); c.fill(); });
  for (let k = 1; k <= 8; k++) { trace(p.map(([x, y], i) => [x, y + (low[i][1] - y) * (9 - k) / 8])); g.fillStyle = mix(col, '#6b4a58', (9 - k) / 14); g.fill(); }
  const n = p.length;
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n]; const dx = b[0] - a[0];
    if (dx >= -.5) continue; // clockwise: bottom edges run right to left
    acc += -dx;
    ink([low[i], low[(i + 1) % n]], 2, { taper: false });
    if (acc > 11) { acc = R(-6, 2); const h = low[i][1] - a[1]; curve([[a[0], a[1] + 2], [a[0] + R(-4, 4), a[1] + h * .5], [a[0] + R(-3, 3), a[1] + h - 1]], 1.3, { alpha: .8 }); line([[a[0] + 3, a[1] + 4], [a[0] + 3 + R(-2, 2), a[1] + h * .65]], 2.2, { color: '#f0cfa4', alpha: .6 }); if (rnd() < .4) line([[a[0] - 2, a[1] + h * .55], [a[0] - 9, a[1] + h * .62]], .8); }
  }
  g.save(); g.lineJoin = 'round';
  for (let i = 0; i < n; i += 3) { const a = p[i], b = p[(i + 3) % n]; if (b[0] - a[0] < 0 && rnd() < .6) waves(low[i][0] + R(-4, 4), low[i][1] + R(5, 9), R(.6, 1)); }
  g.restore();
}
// water cut into land, showing the far bank as a low rock wall
function water(p, deep, shallow, bank = 11) {
  const [a, b, c, d] = bbox(p);
  g.save(); trace(p); g.clip();
  g.fillStyle = '#b28a70'; g.fillRect(a - 9, b - 9, c - a + 18, d - b + 18);
  for (let x = a; x < c; x += 7) line([[x, b], [x + R(-4, 4), d]], .7, { alpha: .22, taper: false });
  const q = p.map(([x, y]) => [x, y + bank]); trace(q); g.fillStyle = shallow; g.fill();
  soft(q, 7, (c) => { c.fillStyle = rgba(deep, .75); c.fill(); c.lineWidth = 22; c.strokeStyle = rgba('#e7f7e6', .65); c.stroke(); });
  gran(.28, [a, b, c, d]); ink(q, 1.2, { closed: true, alpha: .7 });
  g.restore(); ink(p, 2, { closed: true });
}
function ribbon(pts, w0, w1) { const s = spline(pts, false, 7), A = [], B = []; s.forEach(([x, y], i) => { const a = s[Math.max(0, i - 1)], b = s[Math.min(s.length - 1, i + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; const w = (w0 + (w1 - w0) * i / s.length) / 2 * (1 + (noise(i * .12, w0) - .5) * .45); A.push([x + nx / l * w, y + ny / l * w]); B.push([x - nx / l * w, y - ny / l * w]); }); return [...A, ...B.reverse()]; }
function river(pts, w0, w1) {
  const p = ribbon(pts, w0, w1); wash(ribbon(pts, w0 + 9, w1 + 9), '#d9c38c', { alpha: .65, spread: 2, edge: 2 });
  g.save(); trace(p); g.fillStyle = '#7fc3c4'; g.fill(); g.clip(); gran(.3, bbox(p)); trace(p); g.lineWidth = 7; g.strokeStyle = rgba('#2f7c96', .55); g.stroke(); g.restore();
  const s = spline(pts, false, 7); for (let i = 4; i < s.length - 3; i += 6) curve([[s[i - 2][0] + 2, s[i - 2][1] - 3], [s[i][0] - 2, s[i][1]], [s[i + 2][0] + 1, s[i + 2][1] + 2]], 1.1, { color: '#f2fbf8' });
  const h = p.length / 2; ink(p.slice(0, h), 1.7, { taper: false }); ink(p.slice(h), 1.7, { taper: false });
}
function road(pts, w = 11, part = 0) {
  const s = spline(pts, false, 6); g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  trace(s, false);
  if (part !== 2) { g.strokeStyle = '#bd9b62'; g.lineWidth = w + 2.5; g.stroke(); }
  if (part !== 1) { g.strokeStyle = '#ecd7a8'; g.lineWidth = w - 1; g.stroke(); }
  g.restore();
  if (part === 1) return;
  for (let i = 2; i < s.length - 2; i += 3) if (rnd() < .7) dot(s[i][0] + R(-w, w) * .3, s[i][1] + R(-w, w) * .2, R(.7, 1.5), rgba('#8a6440', .6));
}
function roads(list) { for (const part of [1, 2]) for (const [pts, w] of list) road(pts, w || 11, part); }

function background() {
  const bg = g.createLinearGradient(0, 0, 0, 1080); bg.addColorStop(0, '#cfe4da'); bg.addColorStop(.35, '#9fd0ca'); bg.addColorStop(.7, '#74b7bd'); bg.addColorStop(1, '#569cae');
  g.fillStyle = bg; g.fillRect(0, 0, 1920, 1080);
  seed(3);
  for (let i = 0; i < 150; i++) { const x = R(0, 1920), y = R(300, 1100); blot(x, y, R(40, 140), pick(['#3f8aa6', '#bfe6d6', '#5aa9ae', '#e8f2df']), R(.08, .22)); }
  for (let i = 0; i < 26; i++) wash(scallop(R(0, 1920), R(330, 1090), R(40, 120), R(16, 45), 9, .25), pick(['#4a93ad', '#8fcfc4']), { alpha: .14, spread: 10, edgeA: .22, edge: 3 });
  // Cloudrest sky: warm peach wash
  blot(960, 120, 430, '#fbe8d0', .95); blot(820, 40, 260, '#f7d5c2', .65); blot(1140, 80, 260, '#cfe3f4', .8);
  seed(5); for (let i = 0; i < 26; i++) blot(R(640, 1300), R(0, 280), R(30, 100), pick(['#f6cdb6', '#fff6e4', '#b9d9e8']), .3);
  // Red Dust: starry indigo corner
  const sky = spline([[1318,-90],[1352,50],[1336,130],[1396,210],[1415,280],[1500,322],[1590,340],[1690,318],[1790,348],[1880,326],[2000,362],[2000,-90]], true, 10);
  wash(sky, '#8a86bc', { alpha: .75, blur: 26, spread: 26 });
  const s2 = sky.map(([x, y]) => [x + (x < 1900 ? 36 : 0), y - (y > 0 ? 24 : 0)]);
  wash(s2, '#48427e', { alpha: .92, blur: 13, spread: 24 }); wash(s2.map(([x, y]) => [x + (x < 1900 ? 50 : 0), y - (y > 0 ? 34 : 0)]), '#262452', { alpha: .85, blur: 18, spread: 30 });
  g.save(); trace(rough(s2, 16, .02)); g.clip(); gran(.45, [1300, 0, 1920, 360]); g.restore();
  seed(11);
  for (let i = 0; i < 40; i++) blot(R(1420, 1900), R(10, 280), R(30, 90), pick(['#8a4f8c', '#2b3f78', '#171436', '#b06a80']), R(.1, .26));
  for (let i = 0; i < 260; i++) { const x = R(1410, 1915), y = R(5, 300); if (x < 1520 && y > 210) continue; dot(x, y, R(.5, 1.6), rgba('#fff6d8', R(.45, 1))); }
  for (const [x, y, r] of [[1440,52,10],[1868,58,8],[1470,238,7],[1836,262,11],[1545,24,6],[1790,20,5],[1395,128,6]]) { blot(x, y, r * 2, '#ffe9b0', .5); paint([[x, y - r], [x + r * .22, y - r * .22], [x + r, y], [x + r * .22, y + r * .22], [x, y + r], [x - r * .22, y + r * .22], [x - r, y], [x - r * .22, y - r * .22]], '#fff1c4', { ink: 0 }); }
  seed(13);
  for (const [x, y] of [[700,400],[1300,330],[1905,560],[1900,1060],[1230,1062],[610,1062],[300,1066],[16,1052],[12,660],[1890,760],[720,1052],[1300,300],[690,330]]) { waves(x, y); waves(x + 24, y + 11, .7); }
}

function ground() {
  const p = coast(); window.LANDP = p;
  seed(17); skirt(p, 25);
  g.save(); trace(p); g.fillStyle = '#c3cc80'; g.fill(); g.clip();
  const zone = (pts, col, a = .95, blur = 16) => wash(spline(pts, true, 14), col, { alpha: a, blur, spread: 12 });
  zone([[-40,330],[260,370],[640,360],[720,520],[640,700],[420,720],[180,730],[-40,700]], '#9fbe6c');
  zone([[-40,690],[260,700],[520,720],[700,770],[660,1100],[-40,1100]], '#b4c96f');
  zone([[660,400],[900,370],[1240,400],[1300,560],[1200,740],[860,730],[680,640]], '#c6c96a');
  zone([[1280,360],[1600,330],[1930,360],[1930,700],[1720,720],[1500,690],[1350,640],[1270,500]], '#efd08c', 1, 22);
  zone([[1240,760],[1420,690],[1640,720],[1930,690],[1930,1100],[1260,1100]], '#85a557', 1, 20);
  zone([[-60,-60],[700,-60],[690,250],[610,330],[470,372],[300,345],[140,384],[-60,355]], '#eef1f6', 1, 14);
  seed(19);
  for (let i = 0; i < 420; i++) { const x = R(-20, 1900), y = R(80, 1060); let col;
    if (x < 640 && y < 350) col = pick(['#b9cbe6', '#ffffff', '#d5e0f2']);
    else if (x > 1290 && y < 700) col = pick(['#e3b56a', '#fbe5ae', '#d99f62']);
    else if (x > 1260 && y >= 700) col = pick(['#5f8a48', '#a9bd62', '#4e7650']);
    else col = pick(['#8fae54', '#d9d98a', '#7a9c58', '#e4cd7c']);
    blot(x, y, R(16, 55), col, R(.16, .42)); }
  for (let i = 0; i < 1500; i++) { const x = R(0, 1890), y = R(380, 1040); if (x > 1300 && y < 690) { if (rnd() < .4) curve([[x - 7, y], [x, y - 2], [x + 7, y]], .8, { color: '#c08f4f', alpha: .65 }); } else if (rnd() < .65) tuft(x, y, rnd() < .5 ? '#5c7c3c' : '#7f9c48'); else dot(x, y, R(.7, 1.4), pick(['#fff3d8', '#f4d35e', '#8a9a4a'])); }
  for (let i = 0; i < 180; i++) { const x = R(0, 640), y = R(100, 340); curve([[x - 8, y], [x, y - 2.4], [x + 8, y]], .8, { color: '#8ea6cc', alpha: .6 }); }
  gran(.16, [-60, -60, 1930, 1100]);
  trace(p); g.strokeStyle = rgba('#5d6b2f', .18); g.lineWidth = 16; g.stroke(); g.lineWidth = 7; g.stroke();
  g.restore();
  ink(p, 2.6, { closed: true });
}

function sharedLandscape() {
  seed(23);
  river([[668,318],[628,400],[548,455],[522,505],[520,575],[470,610],[380,590],[300,600],[190,668],[90,668],[30,690]], 17, 32);
  river([[1290,372],[1300,470],[1262,590],[1300,690],[1420,745],[1470,792]], 12, 18);
  roads([[[[290,815],[252,755],[268,690],[345,640],[410,556],[478,540],[566,540],[640,512],[720,520],[850,575],[935,562]], 11],
    [[[935,562],[1010,610],[1130,575],[1230,540],[1340,555],[1440,610],[1530,655]], 11],
    [[[900,580],[905,660],[880,722]], 9],
    [[[268,690],[180,640],[110,585],[160,520]], 8],
    [[[1130,575],[1150,665],[1212,722],[1268,748]], 8]]);
}

function frostfjord() {
  seed(29);
  // night-blue sky behind the peaks, with aurora
  const sky = [[-60,-60],[640,-60],[610,30],[500,82],[360,70],[230,96],[100,80],[-60,100]];
  wash(sky, '#56699f', { alpha: .93, spread: 9 }); wash([[-60,-60],[600,-60],[500,25],[250,40],[-60,35]], '#33406f', { alpha: .65, blur: 14 });
  for (const [y0, col, th] of [[30, '#7ef0bc', 26], [18, '#66d8d2', 18], [50, '#b79ae8', 22]]) { const s = spline([[0, y0 + 14], [140, y0 - 12], [260, y0 + 10], [390, y0 - 16], [530, y0 + 8], [620, y0 - 4]], false, 6);
    for (let k = 0; k < 4; k++) { const band = s.map(([x, y]) => [x, y - th * (1 - k * .2) * (.5 + noise(x * .025, y0))]); soft([...band, ...s.map(([x, y]) => [x, y + 4 - k]).reverse()], 7, (c) => { c.fillStyle = rgba(col, .2); c.fill(); }); }
    curve(s.filter((_, i) => i % 3 === 0), 1.6, { color: lit(col, .4), alpha: .65 }); }
  for (let i = 0; i < 40; i++) dot(R(0, 590), R(2, 46), R(.5, 1.3), '#fff8e0');
  for (const [x, y, w, h] of [[30,118,150,92],[160,104,130,66],[268,122,170,104],[392,100,120,60],[474,118,160,90],[574,104,110,66]]) mountain(x, y, w, h, { col: '#8b90a8' });
  for (let i = 0; i < 52; i++) { const x = i * 12.6 + R(-4, 4); spruce(x, 112 + R(-2, 15) + Math.sin(i * .7) * 6, R(.38, .62), true, pick(['#46705f', '#3b624f', '#557c6c'])); }
  const fj = rough(spline([[668,208],[560,196],[470,200],[400,170],[345,136],[292,128],[268,146],[318,182],[352,222],[430,256],[520,252],[590,272],[660,292],[700,252]], true, 7), 4, .07);
  water(fj, '#2a5f86', '#77b4c8', 14);
  for (const [x, y, r] of [[330,190,8],[380,232,5],[466,218,6],[600,246,9],[305,160,5],[548,230,4]]) paint([[x - r, y], [x - r * .4, y - r * .8], [x + r * .5, y - r * .6], [x + r, y], [x, y + r * .3]], '#eef6fb', { ink: .9 });
  put(232, () => longship(462, 236, .9, 1)); put(214, () => longship(585, 224, .72, -1)); put(186, () => longship(352, 180, .56, -1));
  put(256, () => pier(424, 262, 446, 240, 9)); put(206, () => rowboat(530, 206, '#8a5a3a'));
  const houses = [[82,176,50],[152,157,38],[214,193,46],[86,292,44],[372,296,52],[455,310,40],[432,152,40],[502,172,52],[568,166,36],[540,325,46]];
  for (const [x, y, w] of houses) put(y, () => longhouseViking(x, y, { w, roof: pick(['#71503c', '#7d5a40', '#654536']) }));
  put(232, () => longhouseViking(112, 232, { w: 82, roof: '#7d5a40' }));
  const nordic = (x, y, w, o) => gableHouse(x, y, { w, h: 14, rh: w * .66, wall: '#8a5a3a', roof: o.roof, plank: true, snow: true, door: '#4a2c1e', smoke: o.smoke });
  put(268, () => nordic(188, 268, 32, { roof: '#654536' })); put(280, () => nordic(282, 280, 40, { roof: '#71503c', smoke: true })); put(254, () => nordic(362, 262, 26, { roof: '#5d4a40' }));
  // drying racks with cod
  for (const [x, y] of [[300,232],[245,312]]) put(y, () => { shadow(x, y, 26); for (const d of [-22, 0, 22]) { line([[x + d - 5, y], [x + d, y - 22]], 2, { color: '#6b452c' }); line([[x + d + 5, y], [x + d, y - 22]], 2, { color: '#6b452c' }); } line([[x - 24, y - 20], [x + 24, y - 20]], 2, { color: '#6b452c' }); for (let q = -19; q <= 19; q += 6) paint([[x + q, y - 20], [x + q + 2.6, y - 14], [x + q + 1, y - 9], [x + q + 3, y - 6], [x + q - 3, y - 6], [x + q - 1, y - 9], [x + q - 2.6, y - 14]], '#d9c6a0', { ink: .7 }); });
  // trodden paths, woodpile, bonfire, sledge
  road([[96,182],[140,230],[205,268],[286,285],[370,303],[455,317],[540,332]], 7); road([[140,230],[150,170]], 6); road([[436,160],[505,178],[566,172]], 6);
  put(246, () => { blot(248, 244, 26, '#ffb44a', .65); for (let q = 0; q < 6; q++) dot(248 + Math.cos(q) * 7, 247 + Math.sin(q) * 3, 2.2, '#77727e'); paint(spline([[243,246],[244,238],[247,241],[249,231],[252,240],[255,237],[253,246]], true, 2), '#f28a2e', { ink: .9 }); paint([[246,246],[249,239],[251,246]], '#ffe07a', { ink: 0 }); });
  put(248, () => person(233, 250, '#9a4438', 1)); put(248, () => person(264, 249, '#3f5f86', -1));
  put(300, () => person(328, 302, '#5f7a4a', 1)); put(205, () => person(468, 186, '#9a6a38', -1));
  put(322, () => { for (const [a, b] of [[0,0],[7,0],[14,0],[3.5,-6],[10.5,-6],[7,-12]]) { paint(ell(146 + a, 322 + b, 3.6, 3.4, 10), '#a87a4c', { ink: .9 }); dot(146 + a, 322 + b, 1.2, '#dcb887'); } });
  for (const [x, y, s] of [[30,160,1],[48,192,.8],[22,232,1.05],[50,256,.75],[30,300,.9],[62,335,.85],[130,340,1],[108,355,.7],[162,188,.6],[258,226,.8],[234,240,.62],[330,268,.55],[414,290,.8],[405,315,.62],[496,300,.9],[520,292,.6],[586,330,.85],[612,120,.8],[636,150,.62],[600,185,.55],[388,126,.66],[253,106,.55],[160,300,.55],[334,330,.75]]) put(y, () => spruce(x, y, s));
  flush();
}

function ranges() {
  seed(31);
  // snow-to-meadow mountains between Frostfjord and the valley
  for (const [x, y, w, h] of [[8,400,104,50],[76,424,148,82],[152,396,80,36],[204,414,112,55],[258,388,64,28],[372,394,84,40],[440,424,164,90],[524,396,88,48],[574,382,60,28]]) put(y, () => mountain(x, y, w, h, { col: '#8e9484' }));
  for (let i = 0; i < 46; i++) { const x = pick([R(0, 280), R(330, 590)]), y = R(396, 434); put(y, () => spruce(x, y, R(.45, .7), x < 200 && rnd() < .5, pick(['#4a7358', '#5b8256', '#3f6650']))); }
  for (let x = 6; x < 600; x += 15) { if (x > 292 && x < 338) continue; const y = 427 + R(-5, 8); if (x > 525) continue; put(y, () => rnd() < .7 ? spruce(x + R(-4, 4), y, R(.38, .58), x < 180 && rnd() < .5, pick(['#4a7358', '#5b8256', '#3f6650'])) : bush(x, y, R(7, 11), '#769c4c')); }
  for (const [x, y, rx, ry] of [[700,424,56,30],[780,410,62,36],[1236,416,66,40],[1340,418,54,34]]) put(y, () => hill(x, y, rx, ry, '#9fb665'));
  flush();
}

function floatIsle(x, y, rx, d) {
  const ry = rx * .27;
  const under = [[x - rx, y], [x - rx * .86, y + d * .34], [x - rx * .55, y + d * .46], [x - rx * .4, y + d * .72], [x - rx * .1, y + d], [x + rx * .14, y + d * .68], [x + rx * .42, y + d * .74], [x + rx * .62, y + d * .4], [x + rx * .9, y + d * .25], [x + rx, y]];
  const u = rough(spline(under, false, 5), 2.5, .12);
  paint(u, '#b48868', { ink: 1.6, shade: .48, tex: () => { for (let i = 0; i < rx * .45; i++) { const px = x + R(-rx, rx), py = y + R(5, d * .7); curve([[px, py], [px + R(-3, 3), py + 8], [px + R(-4, 4), py + R(12, 22)]], 1, { alpha: .65 }); if (rnd() < .4) line([[px + 3, py], [px + 4, py + 9]], 2, { color: '#eac59a', alpha: .65 }); } } });
  for (let i = 0; i < rx / 13; i++) { const px = x + R(-rx * .9, rx * .9), l = R(10, 30); curve([[px, y + ry * .7], [px - 3, y + ry * .7 + l * .5], [px + 2, y + ry + l]], 1, { color: '#557a36' }); for (let k = 0; k < 4; k++) dot(px + R(-3, 3), y + ry * .8 + R(2, l), 1.8, '#6d9540'); }
  const top = rough(ell(x, y, rx + 3, ry + 2, 60), 2, .1);
  paint(top, '#a9c568', { ink: 1.7, shade: .2 });
  for (let i = 0; i < rx * .7; i++) { const a = R(0, 6.28), r = Math.sqrt(rnd()); tuft(x + Math.cos(a) * rx * r * .93, y + Math.sin(a) * ry * r * .9, '#5f813c'); }
}
function waterfall(x, y, len, w = 10) {
  const p = [[x - w / 2, y], [x + w / 2, y], [x + w * .8, y + len], [x - w * .7, y + len]];
  g.save(); trace(p); const q = g.createLinearGradient(0, y, 0, y + len); q.addColorStop(0, 'rgba(110,185,205,.98)'); q.addColorStop(.7, 'rgba(195,232,235,.85)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fill(); g.restore();
  for (let k = -1; k <= 1; k++) curve([[x + k * w * .3, y + 2], [x + k * w * .4, y + len * .45], [x + k * w * .55, y + len * R(.7, .92)]], 1.2, { color: '#ffffff' });
  for (const k of [-1, 1]) curve([[x + k * w / 2, y], [x + k * w * .6, y + len * .5], [x + k * w * .72, y + len * .8]], 1.1, { color: '#3d7088' });
}
function ropeBridge(x1, y1, x2, y2, sag = 18) {
  const at = (t, off) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + Math.sin(Math.PI * t) * sag + off];
  const n = Math.floor(Math.hypot(x2 - x1, y2 - y1) / 7);
  for (let i = 0; i <= n; i++) { const t = i / n; line([at(t, 0), at(t, -10)], 1, { color: '#6b452c' }); if (i < n) paint([at(t, -1), at(t + .8 / n, -1), at(t + .8 / n, 3.5), at(t, 3.5)], '#c2925c', { ink: .7 }); }
  for (const off of [-10, 3]) ink(Array.from({ length: 25 }, (_, i) => at(i / 24, off)), 1.3, { taper: false });
  for (const [x, y] of [[x1, y1], [x2, y2]]) line([[x, y + 4], [x, y - 15]], 3.2, { color: '#6b452c', taper: false });
}
function windmill(x, y, s = 1) {
  shadow(x, y, 20 * s);
  paint(P(x, y, s, [[-14, 0], [-9, -36], [9, -36], [14, 0]]), '#f2e3c4', { ink: 1.4 });
  paint(spline(P(x, y, s, [[-11, -35], [-8, -45], [0, -49], [8, -45], [11, -35]]), false, 3), '#9a4f3c', { ink: 1.3 });
  door(x, y, 7 * s, 11 * s, '#6d4430'); windowAt(x, y - 23 * s, 5 * s, 6 * s, { round: true });
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .42, c = Math.cos(a), sn = Math.sin(a), q = (l, w) => [x + (c * l - sn * w) * s, y - 39 * s + (sn * l + c * w) * s];
    paint([q(8, 1), q(32, 1), q(32, 9), q(8, 7)], '#fbf1da', { ink: 1, tex: () => { for (let l = 12; l < 32; l += 5) line([q(l, 1), q(l, 9)], .7); line([q(8, 4.5), q(32, 5)], .6); } }); line([q(0, 0), q(33, 0)], 2, { color: '#6b452c' }); }
  dot(x, y - 39 * s, 2.8 * s, INK);
}
function airship(x, y) {
  for (const d of [-22, 0, 22]) line([[x + d, y + 18], [x + d * .7, y + 36]], 1);
  paint(spline([[x - 24, y + 35], [x + 25, y + 35], [x + 17, y + 47], [x - 17, y + 47]], true, 3), '#a8663c', { ink: 1.3 });
  for (const d of [-10, 2, 13]) windowAt(x + d, y + 40, 5, 5, { glow: false });
  for (const d of [-1, 1]) paint([[x - 52, y + d * 5], [x - 74, y + d * 22], [x - 60, y + d * 2]], '#c65340', { ink: 1.2 });
  const env = ell(x, y, 62, 24, 40);
  paint(env, '#f3dca6', { ink: 1.6, shade: .34, tex: () => { for (const k of [-.55, 0, .55]) curve([[x - 62, y], [x - 30, y + k * 26], [x + 30, y + k * 26], [x + 62, y]], 1); paint([[x - 16, y - 30], [x, y - 30], [x, y + 30], [x - 16, y + 30]], '#d9694c', { ink: .8 }); } });
  line([[x - 72, y + 40], [x - 26, y + 40]], 1); paint(ell(x - 28, y + 40, 2, 9, 10), '#8a7a70', { ink: .8 });
}
function balloon(x, y) {
  for (const d of [-9, 9]) line([[x + d * 1.3, y + 20], [x + d * .6, y + 44]], 1);
  paint(spline([[x - 7, y + 43], [x + 7, y + 43], [x + 6, y + 54], [x - 6, y + 54]], true, 2), '#a8743c', { ink: 1.2, tex: () => { for (let q = 46; q < 54; q += 3) line([[x - 7, y + q], [x + 7, y + q]], .7); } });
  person(x, y + 51, '#47678f');
  paint(spline([[x, y - 36], [x + 24, y - 28], [x + 30, y - 6], [x + 16, y + 17], [x + 6, y + 27], [x - 6, y + 27], [x - 16, y + 17], [x - 30, y - 6], [x - 24, y - 28]], true, 4), '#e2634a', { ink: 1.5, shade: .34, tex: () => { paint(spline([[x, y - 38], [x + 12, y - 6], [x + 4, y + 28], [x - 4, y + 28], [x - 12, y - 6]], true, 3), '#f6dc92', { ink: .9 }); curve([[x - 3, y - 36], [x - 25, y - 8], [x - 7, y + 26]], .9); curve([[x + 3, y - 36], [x + 25, y - 8], [x + 7, y + 26]], .9); } });
}
function cloudrest() {
  seed(37);
  for (const [x, y, rx, ry, a] of [[730,52,46,16,.85],[1085,34,64,18,.9],[885,42,38,12,.7],[1290,258,54,18,.85],[688,224,44,18,.9]]) cloud(x, y, rx, ry, a);
  // far misty isles
  for (const [x, y, r] of [[706,148,26],[1284,160,22]]) { g.save(); g.globalAlpha = .55; floatIsle(x, y, r, r * 1.4); tree(x - 6, y, .6); tree(x + 9, y + 2, .5); g.restore(); }
  // far isle with windmill
  floatIsle(975, 108, 78, 66); windmill(985, 112, .95); thatchHouseIsle(933, 110, '#c65a44'); tree(1030, 110, .9); tree(912, 100, .7);
  ropeBridge(886, 140, 920, 112, 14); ropeBridge(1040, 112, 1105, 176, 20);
  // left isle
  floatIsle(798, 168, 108, 92);
  tree(718, 160, .95); tree(737, 150, .75); gableHouse(763, 176, { w: 30, h: 17, roof: '#b9503c', timber: '#7a5234' }); longHouse(820, 160, { w: 40, h: 14, rh: 15, roof: '#4f7a86' }); tree(858, 152, .85); gableHouse(862, 183, { w: 28, h: 16, roof: '#d08a3c' }); tree(890, 172, .7);
  flowers(805, 186, 14, 26); person(806, 184); waterfall(742, 192, 98, 12);
  // right isle
  floatIsle(1170, 196, 98, 88);
  tree(1092, 190, .8); gableHouse(1128, 196, { w: 30, h: 17, roof: '#4f7a86' }); windmill(1186, 186, .85); gableHouse(1232, 204, { w: 32, h: 18, roof: '#b9503c', timber: '#7a5234' }); tree(1258, 190, .7); person(1157, 210, '#d49a3a', -1); fence([[1148,218],[1180,222],[1212,218]]); waterfall(1218, 222, 84, 11);
  ropeBridge(868, 190, 920, 262, 14); ropeBridge(1018, 265, 1098, 215, 22);
  // near isle
  floatIsle(966, 270, 74, 54); longHouse(950, 270, { w: 38, h: 14, rh: 16, roof: '#b9503c' }); tree(1005, 272, .85); tree(911, 272, .7); gableHouse(988, 285, { w: 24, h: 14, roof: '#d08a3c' }); person(922, 285, '#6e8a4a');
  airship(1282, 72); balloon(680, 92);
  for (const [x, y, s] of [[850,80,.8],[873,92,.6],[1125,90,.75],[1105,100,.55]]) gull(x, y, s);
  for (const [x, y, rx, ry] of [[738,298,70,22],[1234,316,62,31],[1070,336,52,30],[828,346,108,19],[960,362,66,13],[1172,358,56,14],[690,348,50,16]]) cloud(x, y, rx, ry, .96);
}
function thatchHouseIsle(x, y, roof) { gableHouse(x, y, { w: 28, h: 16, roof }); }

function redDust() {
  seed(41);
  const cx = 1648, cy = 172, r = 132;
  blot(cx, cy, r * 1.45, '#ff9a6a', .42);
  const pl = rough(ell(cx, cy, r, r, 100), 2.6, .06);
  paint(pl, '#cd6d45', { ink: 2.4, light: 0, shade: 0, tex: () => {
    for (let i = 0; i < 60; i++) blot(cx + R(-r, r), cy + R(-r, r), R(10, 44), pick(['#a4492f', '#e89a62', '#8f3b33', '#d9804c']), R(.25, .55));
    for (const [dx, dy, a, b] of [[-92,-30,17,11],[-60,78,23,11],[72,88,15,8],[92,-52,11,9],[-28,-108,20,7],[30,112,24,8],[-112,30,9,11]]) { const x = cx + dx, y = cy + dy; paint(ell(x, y, a, b, 24), '#a94f35', { ink: 1.1, shade: 0, light: 0 }); curve([[x - a * .9, y - b * .1], [x - a * .4, y - b * .75], [x + a * .4, y - b * .75], [x + a * .9, y - b * .1]], 3, { color: '#7d3129' }); curve([[x - a * .8, y + b * .5], [x, y + b * 1.05], [x + a * .8, y + b * .5]], 2.2, { color: '#f0ad76' }); }
    for (let i = 0; i < 90; i++) dot(cx + R(-r, r), cy + R(-r, r), R(.8, 2), pick(['#8a3a2c', '#efa56e']));
    for (const [dx, dy, a, b] of [[-96,8,30,26],[-70,-78,26,22],[80,44,28,30],[104,28,18,20]]) { const x = cx + dx, y = cy + dy; paint(rough(spline([[x - a, y], [x - a * .7, y - b * .8], [x - a * .2, y - b], [x + a * .5, y - b * .85], [x + a * .75, y - b * .4], [x + a, y]], false, 3), 2, .2), '#b4533a', { ink: 1.3, shade: .45, tex: () => { for (let q = -a * .6; q < a * .7; q += 7) line([[x + q, y - b * .7], [x + q + 2, y - 2]], .9); curve([[x - a, y - b * .4], [x, y - b * .5], [x + a, y - b * .35]], 2, { color: '#e89a62' }); } }); }
    road([[cx - 88, cy + 48], [cx - 44, cy + 24], [cx + 10, cy + 40], [cx + 46, cy + 16], [cx + 104, cy + 2]], 8);
    const q = g.createRadialGradient(cx - 48, cy - 56, 20, cx - 10, cy - 10, r * 1.18); q.addColorStop(0, 'rgba(255,226,180,.42)'); q.addColorStop(.55, 'rgba(255,200,150,0)'); q.addColorStop(1, 'rgba(50,16,70,.66)'); g.fillStyle = q; g.fillRect(cx - r, cy - r, r * 2, r * 2);
  } });
  const tube = (a, b) => { ink([a, b], 9, { taper: false }); ink([a, b], 6.4, { taper: false, color: '#dfe2ea', alpha: 1 }); for (let t = .2; t < 1; t += .22) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; line([[x, y - 3.4], [x, y + 3.4]], 1.1); } };
  const dome = (x, y, s) => { shadow(x, y + 2, s * 1.2); paint([[x - s - 2, y - 4], [x + s + 2, y - 4], [x + s + 2, y + 4], [x - s - 2, y + 4]], '#9c9fb0', { ink: 1.2 }); const p = spline([[x - s, y - 4], [x - s * .86, y - s * .72], [x - s * .45, y - s * 1.05], [x, y - s * 1.15], [x + s * .45, y - s * 1.05], [x + s * .86, y - s * .72], [x + s, y - 4]], false, 3); paint(p, '#dce5ee', { ink: 1.4, light: .75, shade: .38 }); for (const k of [-.55, 0, .55]) curve([[x + k * s, y - 4], [x + k * s * .8, y - s * .8], [x, y - s * 1.15]], .7, { alpha: .6 }); curve([[x - s * .92, y - s * .5], [x, y - s * .38], [x + s * .92, y - s * .5]], .7, { alpha: .6 }); for (const k of [-.45, .1, .6]) windowAt(x + k * s, y - s * .24, s * .2, s * .24, { round: true }); curve([[x - s * .65, y - s * .6], [x - s * .5, y - s * .85], [x - s * .2, y - s * .98]], 2.4, { color: '#ffffff' }); line([[x, y - s * 1.15], [x, y - s * 1.45]], 1); dot(x, y - s * 1.45, 1.8, '#ff6a4a'); };
  const module = (x, y, w) => { shadow(x, y + 2, w * .6); paint(spline([[x - w / 2, y], [x - w / 2, y - 10], [x - w * .34, y - 16], [x + w * .34, y - 16], [x + w / 2, y - 10], [x + w / 2, y]], false, 3), '#e6e4e0', { ink: 1.3 }); line([[x - w / 2, y - 4], [x + w / 2, y - 4]], 2.4, { color: '#d9703f' }); for (let q = -w * .28; q <= w * .3; q += w * .28) windowAt(x + q, y - 9.5, 5, 5, { round: true }); };
  tube([cx - 40, cy - 34], [cx + 8, cy - 46]); tube([cx + 8, cy - 46], [cx + 52, cy - 62]); tube([cx - 40, cy - 34], [cx - 70, cy - 4]); tube([cx + 8, cy - 46], [cx + 18, cy - 10]);
  dome(cx - 40, cy - 34, 25); dome(cx + 56, cy - 58, 21); dome(cx + 8, cy - 50, 16); module(cx - 70, cy + 2, 34); module(cx + 26, cy - 6, 40); dome(cx - 12, cy - 84, 14); module(cx + 82, cy - 22, 28);
  for (const [px, py] of [[36,48],[46,68]]) for (let i = 0; i < 4; i++) { const x = cx + px + i * 17 - (py - 48) * .6, y = cy + py - i * 3; line([[x + 4, y], [x + 4, y + 7]], 1.6); paint([[x - 4, y - 9], [x + 11, y - 11], [x + 14, y + 1], [x - 1, y + 3]], '#3b5a9c', { ink: 1.2, light: .6, tex: () => { line([[x + 3, y - 10], [x + 6, y + 2]], .8, { color: '#b9d0ee' }); line([[x - 3, y - 3], [x + 13, y - 5]], .8, { color: '#b9d0ee' }); } }); }
  { const x = cx - 2, y = cy + 14; shadow(x, y, 26); paint(spline([[x - 24, y], [x - 20, y - 13], [x, y - 18], [x + 20, y - 13], [x + 24, y]], false, 3), '#bfe6d8', { ink: 1.3, light: .7, tex: () => { for (let q = -16; q <= 16; q += 8) { bush(x + q, y, 5, '#5f9a48'); dot(x + q + 1, y - 5, 1.4, '#e2654c'); curve([[x + q, y], [x + q * .8, y - 12], [x + q * .4, y - 18]], .9, { color: '#f4fffc' }); } } }); line([[x - 26, y], [x + 26, y]], 2.6); }
  { const x = cx + 76, y = cy + 20; line([[x, y], [x, y - 14]], 2.4); line([[x - 5, y], [x + 5, y]], 2); paint(spline([[x - 13, y - 22], [x - 5, y - 13], [x + 8, y - 13], [x + 14, y - 26], [x + 2, y - 19]], true, 3), '#e6e4e8', { ink: 1.2 }); line([[x + 1, y - 17], [x + 8, y - 29]], 1); dot(x + 8, y - 29, 1.8, '#ff6a4a'); }
  // rover
  const rx = cx - 34, ry = cy + 58; shadow(rx, ry + 4, 28);
  paint([[rx - 22, ry - 6], [rx - 20, ry - 15], [rx + 12, ry - 15], [rx + 20, ry - 6]], '#eeece6', { ink: 1.4 });
  paint(spline([[rx - 2, ry - 15], [rx + 1, ry - 25], [rx + 10, ry - 24], [rx + 14, ry - 15]], false, 3), '#8fd0e0', { ink: 1.2 });
  line([[rx - 14, ry - 15], [rx - 17, ry - 29]], 1.2); paint(ell(rx - 17, ry - 30, 4.5, 2.4, 10, -.5), '#e9a84a', { ink: .9 });
  for (const d of [-15, 0, 15]) { paint(ell(rx + d, ry - 2, 6.4, 6.4, 14), '#4a4250', { ink: 1.2 }); dot(rx + d, ry - 2, 2.2, '#c9c4cc'); }
  const astro = (x, y) => { shadow(x, y, 7); line([[x - 2.5, y - 6], [x - 3.5, y]], 4.4); line([[x + 2.5, y - 6], [x + 3.5, y]], 4.4); line([[x - 2.5, y - 6], [x - 3.5, y - .5]], 2.6, { color: '#f4f2ee' }); line([[x + 2.5, y - 6], [x + 3.5, y - .5]], 2.6, { color: '#f4f2ee' }); paint(spline([[x - 5.5, y - 5], [x - 5, y - 14], [x + 5, y - 14], [x + 5.5, y - 5]], true, 2), '#f4f2ee', { ink: 1.1 }); line([[x + 4, y - 12], [x + 10, y - 16]], 3); paint(ell(x, y - 18.5, 5.6, 5.4, 16), '#f9f7f2', { ink: 1.1 }); paint(ell(x + 1.2, y - 18.5, 3.6, 3.2, 14), '#e8a640', { ink: .8, light: .8 }); };
  astro(cx - 72, cy + 66); astro(cx + 2, cy + 90);
  line([[cx - 86, cy + 66], [cx - 86, cy + 38]], 1.4); paint([[cx - 86, cy + 38], [cx - 70, cy + 41], [cx - 86, cy + 48]], '#e2c14a', { ink: .9 });
  // rocket heading home, small moon
  const kx = 1442, ky = 138;
  for (let i = 1; i < 7; i++) wash(scallop(kx - i * 9, ky + i * 13, 4 + i * 1.3, 4 + i, 5), '#f4e6ea', { alpha: .65 - i * .07, spread: 1, edge: 1 });
  const rp = (pts) => pts.map(([a, b]) => { const c = Math.cos(.6), s = Math.sin(.6); return [kx + a * c - b * s, ky + a * s + b * c]; });
  paint(rp([[-4, 3], [0, 17], [4, 3]]), '#ffb03a', { ink: .9 }); for (const d of [-1, 1]) paint(rp([[d * 6, -4], [d * 13, 8], [d * 6, 5]]), '#d9503c', { ink: 1 });
  paint(spline(rp([[0, -24], [7, -13], [7, 2], [4, 6], [-4, 6], [-7, 2], [-7, -13]]), true, 3), '#f4f0e8', { ink: 1.3 }); paint(ell(...rp([[0, -9]])[0], 3.6, 3.6, 12), '#7fc7da', { ink: 1.2 });
  paint(ell(1840, 108, 17, 17, 30), '#cfc4d6', { ink: 1.4, shade: .5 }); for (const [a, b, q] of [[-5,-4,4],[6,3,3],[-2,8,2.4]]) paint(ell(1840 + a, 108 + b, q, q * .8, 10), '#a99cba', { ink: .7 });
}

// stone arch bridge crossing the canal, seen front-on and tilted across the water
function archBridge(x, y, L, rot) {
  g.save(); g.translate(x, y); g.rotate(rot);
  const h = L / 2;
  paint([...spline([[-h - 6, 4], [-h * .55, -13], [0, -21], [h * .55, -13], [h + 6, 4]], false, 4), [h + 6, 16], [h * .52, 16], ...spline([[h * .46, 16], [h * .28, 1], [0, -5], [-h * .28, 1], [-h * .46, 16]], false, 4), [-h - 6, 16]], '#cbbca6', { ink: 1.6, tex: stoneTex });
  curve([[-h * .5, 15], [-h * .3, -2], [0, -9], [h * .3, -2], [h * .5, 15]], 3, { color: '#9c8b78' });
  const rail = spline([[-h - 4, -2], [-h * .55, -19], [0, -27], [h * .55, -19], [h + 4, -2]], false, 4);
  for (let i = 0; i < rail.length; i += Math.floor(rail.length / 9)) line([[rail[i][0], rail[i][1] + 10], [rail[i][0], rail[i][1] - 1]], 2.6, { color: '#8a2f26', taper: false });
  ink(rail, 4.6, { taper: false }); ink(rail, 2.6, { taper: false, color: '#c2493a', alpha: 1 });
  g.restore();
}
function lantern_() {
  seed(43);
  // a rounded hill ribbed with curving rice paddies that follow its contours
  const mound = spline([[30,568],[48,530],[70,488],[104,456],[140,446],[178,458],[204,492],[230,534],[244,566],[196,576],[140,567],[84,578]], true, 5);
  shadow(146, 570, 118, 22, .35);
  paint(mound, '#a9c566', { ink: 0, tex: () => {
    const rows = [460, 476, 494, 514, 536, 560, 590];
    const curveAt = (y) => spline([[14, y + 16], [62, y - 2], [112, y + 8], [156, y - 4], [204, y + 2], [262, y + 18]], false, 5);
    for (let i = 0; i < rows.length - 1; i++) {
      const a = curveAt(rows[i]), b = curveAt(rows[i + 1]); const band = [...a, ...b.slice().reverse()];
      trace(band); g.fillStyle = ['#b9d27a', '#8fc7bd', '#a9c862', '#9bcfc0', '#c3d373', '#8cc3b6'][i]; g.fill();
      for (let k = 2; k < a.length - 2; k += 2) { const mid = rows[i + 1] - rows[i]; const px = a[k][0], py = a[k][1] + mid * .66; if (i % 2 === 0) tuft(px, py, '#4f7d3c'); else { line([[px, py], [px + 1, py - 4]], 1, { color: '#4f8a44' }); line([[px + 5, py + 2], [px + 5.5, py - 1.5]], .9, { color: '#4f8a44' }); if (k % 6 === 0) line([[px - 4, py + 3], [px + 9, py + 3]], 1, { color: '#f6fcf8' }); } }
      trace([...b, ...b.map(([u, v]) => [u, v + 6]).reverse()]); g.fillStyle = rgba('#8a6646', .75); g.fill();
      ink(b, 1.8, { taper: false }); curve(b.filter((_, k) => k % 3 === 0).map(([u, v]) => [u, v - 2]), 2.4, { color: '#dbe58e' });
    }
    blot(214, 540, 80, '#4a3a70', .3); blot(96, 476, 66, '#fff2b0', .4);
  } });
  ink(mound, 1.8, { closed: true });
  tree(140, 457, .8, '#6f9a45'); tree(123, 462, .6, '#83a845');
  person(150, 511, '#6e8a4a'); person(92, 537, '#b8493c', -1); paint([[145,494],[150,488],[155,494]], '#e3b650', { ink: .9 }); paint([[87,520],[92,514],[97,520]], '#e3b650', { ink: .9 });
  // pond with carp
  const pond = rough(spline([[332,536],[370,524],[410,536],[398,556],[352,560]], true, 4), 2, .1); water(pond, '#3b7f86', '#8ac8bc', 6); fish(362,546,.8,1); fish(385,540,.65,-1,'#f4efe4'); for (const [x,y] of [[346,547],[396,549],[376,553]]) { paint(ell(x,y,6,3,12), '#6fa552', { ink: .8 }); dot(x+1,y-1,2,'#f2a8bb'); }
  put(455, () => blossom(245, 455, .85)); put(462, () => tree(70, 462, 1, '#7a9e4a'));
  put(496, () => pagoda(300, 500)); put(458, () => asiaHouse(193, 455, { w: 30 }));
  for (const [x, y, w, rf, o] of [[383,470,36,'#3f4a58',{}],[238,558,42,'#4a5262',{ h: 18 }],[78,612,34,'#384650',{ wall: '#e8c9a0' }],[163,618,46,'#3f4a58',{ two: true }],[436,502,34,'#49525c',{ wall: '#d9a58a' }],[600,566,36,'#384650',{ two: true }],[292,657,40,'#3f4a58',{}],[378,652,28,'#4a5262',{ wall: '#e8c9a0' }],[436,664,44,'#3f4a58',{ two: true }],[560,648,34,'#384650',{}],[218,492,28,'#49525c',{ wall: '#d9a58a' }]]) put(y, () => { if (o.two) { asiaHouse(x, y, { w, roof: rf, h: 15, rh: 11 }); asiaHouse(x, y - 24, { w: w * .68, roof: rf, h: 12 }); } else asiaHouse(x, y, { w, roof: rf, ...o }); });
  for (const [x, y, s] of [[34,570,1],[55,588,.75],[430,452,1],[465,465,.75],[268,568,.8],[128,658,.95],[232,642,.85],[523,635,.75],[598,588,1],[596,532,.8],[336,672,.7],[505,582,.65],[190,468,.65],[418,674,.7]]) put(y, () => blossom(x, y, s));
  for (const [x, y] of [[36,515],[618,620],[640,648],[50,640]]) put(y, () => { for (let i = 0; i < 9; i++) { const px = x + R(-14, 14), h = R(30, 52); line([[px, y], [px + R(-3, 3), y - h]], 2.4, { color: '#6f9438' }); for (let k = 8; k < h; k += 10) line([[px - 2, y - k], [px + 2, y - k]], .9); for (let k = 0; k < 4; k++) curve([[px, y - h + k * 5], [px + (k % 2 ? 7 : -7), y - h + k * 5 - 2], [px + (k % 2 ? 11 : -11), y - h + k * 5 + 3]], 1.6, { color: '#7fa742' }); } });
  flush();
  // arched bridge over the canal
  archBridge(521, 538, 72, 0);
  rowboat(250, 614, '#8a5a3a'); person(250, 610, '#3f6f8f'); line([[255,600],[276,620]], 1.4);
  lanternString(112, 576, 196, 572, 4); lanternString(312, 618, 364, 616, 2); lanternString(500, 610, 590, 604, 4); lanternString(244, 517, 270, 520, 1);
  for (const [x, y] of [[270,676],[340,648],[455,660],[118,618],[520,570],[330,502]]) lantern(x, y - 14);
  person(320, 668, '#8a5a8c'); person(505, 660, '#b8493c', -1); person(196, 631, '#d49a3a'); duck(150, 669, 1); duck(130, 674, 1);
}

function strips(x, y, w, h, skew, cols) {
  cols.forEach((c, i) => {
    const x0 = x + i * w, p = [[x0, y], [x0 + w - 3, y], [x0 + w - 3 + skew, y + h], [x0 + skew, y + h]];
    paint(p, c, { ink: 1.1, tex: () => { for (let k = 3; k < w - 3; k += 4.4) { line([[x0 + k, y + 2], [x0 + k + skew, y + h - 2]], .7, { color: dk(c, .4) }); for (let t = .08; t < 1; t += .14) dot(x0 + k + skew * t + 1.6, y + h * t + R(-1, 1), 1, lit(c, .5)); } } });
  });
}
function haystack(x, y, s = 1) { shadow(x, y, 13 * s); paint(spline(P(x, y, s, [[-13, 0], [-11, -13], [-4, -21], [0, -23], [5, -20], [11, -12], [13, 0], [0, 2]]), true, 3), '#e3b650', { ink: 1.2, tex: thatch('#e3b650') }); line([[x, y - 22 * s], [x, y - 28 * s]], 1.4); }
function hearthmoor() {
  seed(47);
  strips(1066, 632, 19, 60, -15, ['#e6c25a', '#a9bd58', '#d79c48', '#eccb66', '#9c7a4c']);
  strips(652, 556, 17, 52, 12, ['#dcae4e', '#9fb655', '#eac764']);
  strips(728, 648, 18, 46, -10, ['#eccb66', '#a57f50', '#c9c05a', '#e0ac4c']);
  // sheepfold
  put(440, () => fence([[1085,455],[1120,434],[1175,432],[1225,450]], { wattle: true }));
  for (const [x, y, d, gz] of [[1115,462,1,false],[1148,450,-1,true],[1182,468,1,true],[1205,458,-1,false],[1140,480,1,false],[1178,492,-1,true]]) put(y, () => sheep(x, y, 1.05, d, gz));
  put(505, () => fence([[1085,455],[1090,485],[1105,500],[1150,508],[1215,498],[1228,472],[1225,450]].slice(0, 6), { wattle: true }));
  put(548, () => keep(912, 546));
  for (const [x, y, w, gb] of [[760,478,46,0],[830,452,42,1],[1004,462,44,0],[1062,510,42,1],[762,540,42,1],[834,532,44,0],[1030,566,48,0],[800,612,46,0],[968,628,42,1],[1040,650,44,0],[738,590,38,0],[985,512,36,0]]) put(y, () => thatchCottage(x, y, { w, gable: gb }));
  put(504, () => longHouse(690, 530, { w: 56, h: 17, rh: 25, thatch: true, roof: '#c99a3c', timber: '#6b452c', wall: '#efdcb4', bow: 4, sag: 6 }));
  // well, bread oven, cart
  put(596, () => { const x = 896, y = 598; shadow(x, y, 14); paint([[x - 11, y - 11], [x + 11, y - 11], [x + 10, y], [x - 10, y]], '#b9b0a4', { ink: 1.2, tex: stoneTex }); paint(ell(x, y - 11, 11, 3.5, 16), '#4f5a70', { ink: 1.2 }); for (const d of [-9, 9]) line([[x + d, y - 11], [x + d, y - 28]], 2, { color: '#6b452c' }); paint([[x - 15, y - 26], [x, y - 36], [x + 15, y - 26]], '#cf9838', { ink: 1.2, tex: thatch('#cf9838') }); });
  put(606, () => person(916, 606, '#8a5a8c', -1)); put(575, () => person(884, 572, '#b8493c'));
  put(670, () => { const x = 930, y = 672; shadow(x, y, 18); paint([[x - 16, y - 12], [x + 14, y - 12], [x + 11, y - 3], [x - 13, y - 3]], '#a8743c', { ink: 1.2 }); paint(spline([[x - 14, y - 12], [x - 6, y - 22], [x + 5, y - 20], [x + 13, y - 12]], true, 3), '#e6bd55', { ink: 1.1, tex: thatch('#e6bd55') }); paint(ell(x - 2, y - 2, 6, 6, 14), '#7a5230', { ink: 1.3 }); line([[x - 8, y - 2], [x + 4, y - 2]], .8); line([[x - 2, y - 8], [x - 2, y + 4]], .8); line([[x + 14, y - 10], [x + 30, y - 4]], 1.6); person(x + 36, y + 2, '#6e8a4a'); });
  for (const [x, y, s] of [[680,460,1.15],[702,488,.9],[668,512,1],[884,438,.95],[956,436,1.1],[978,450,.8],[1242,540,1],[1218,572,.85],[1200,628,1.1],[872,688,.9],[840,702,1],[1010,690,.85],[776,438,.8],[690,628,.9],[1056,434,.75],[1110,560,.9]]) put(y, () => tree(x, y, s));
  for (const [x, y] of [[786,658],[1180,620],[1196,650]]) put(y, () => haystack(x, y, .95));
  put(495, () => fence([[702,500],[722,520],[716,548]], { wattle: true })); put(690, () => fence([[1055,702],[1100,706],[1150,698]], { wattle: true }));
  put(522, () => person(1096, 530, '#3f6f8f', -1)); put(640, () => person(1098, 640, '#d49a3a'));
  flush();
  for (let i = 0; i < 16; i++) flowers(R(680, 1200), R(440, 700), 5, 9);
}

function dune(x, y, w, h) {
  const k = rnd() < .5 ? 1 : -1, peak = R(-.08, .12) * w * k;
  const crest = spline([[x - w * .5, y + R(2, 7)], [x - w * .36, y - h * R(.2, .35)], [x - w * .18, y - h * R(.55, .7)], [x + peak, y - h], [x + peak + w * .12, y - h * .74], [x + w * .34, y - h * R(.22, .4)], [x + w * .5, y + R(0, 6)]], false, 4);
  const fade = (col, y0, y1) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, rgba(col, .95)); q.addColorStop(1, rgba(col, 0)); return q; };
  trace([...crest, [x + w * .4, y + 16], [x - w * .4, y + 18]]); g.fillStyle = fade('#f8dc9a', y - h, y + 18); g.fill();
  const i0 = crest.findIndex((p) => p[1] <= y - h + 1.5); const side = k > 0 ? crest.slice(i0) : crest.slice(0, i0 + 1).reverse();
  const e = side[side.length - 1];
  trace([...side, ...spline([[e[0], e[1] + 4], [x + peak + k * w * .12, y - h * .3], [x + peak - k * w * .02, y - h * .55], [x + peak, y - h]], false, 4)]); g.fillStyle = fade('#d5975a', y - h, y + 14); g.fill();
  ink(crest, 1.5, { alpha: .75 }); curve([[x + peak, y - h], [x + peak + k * w * .04, y - h * .66], [x + peak - k * w * .05, y - h * .3], [x + peak + k * w * .02, y]], 1, { alpha: .55 });
  for (let i = 1; i < 4; i++) { const ox = -k * w * R(.1, .3); curve([[x + ox - 16, y - h * .5 + i * 8], [x + ox, y - h * .62 + i * 9], [x + ox + 18, y - h * .46 + i * 9]], .8, { color: '#b77b43', alpha: .6 }); }
}
function oasis() {
  seed(53);
  for (const [x, y, w, h] of [[1400,420,150,34],[1545,408,200,30],[1770,440,190,66],[1650,418,150,24],[1810,548,80,30],[1380,510,100,26],[1780,716,160,30],[1356,672,100,20]]) dune(x, y, w, h);
  wash(spline([[1452,562],[1520,500],[1650,505],[1735,562],[1680,628],[1548,632]], true, 8), '#9cb45a', { alpha: .75, spread: 8 });
  const pool = rough(spline([[1492,558],[1530,528],[1590,540],[1650,526],[1696,556],[1668,594],[1600,602],[1532,596]], true, 6), 3, .09);
  water(pool, '#198a98', '#6fd0c4', 10);
  for (let i = 0; i < 9; i++) waves(R(1525, 1665), R(554, 586), .55);
  duck(1622, 574, -1);
  for (let i = 0; i < 70; i++) { const a = R(0, 6.28); tuft(1594 + Math.cos(a) * R(112, 130), 566 + Math.sin(a) * R(46, 62), '#4f7a34'); }
  const wallRun = (x1, x2, y) => { paint([[x1, y], [x1, y - 11], [x2, y - 11], [x2, y]], '#e6c492', { ink: 1.2 }); for (let q = x1 + 3; q < x2 - 2; q += 8) paint([[q, y - 11], [q + 2.5, y - 15], [q + 5, y - 11]], '#eed3a4', { ink: .8 }); };
  road([[1446,556],[1456,610],[1520,656],[1590,648],[1668,658]], 8); road([[1484,498],[1540,488],[1606,500],[1664,486],[1724,512],[1746,560]], 7);
  put(474, () => wallRun(1482, 1520, 470)); put(470, () => wallRun(1672, 1706, 474)); put(656, () => wallRun(1486, 1520, 658));
  for (const [x, y, w, o] of [[1462,482,38,{ upper: true, col: '#efd4a6' }],[1502,470,30,{ dome: true }],[1538,482,28,{ h: 20 }],[1646,478,42,{ upper: true, awning: '#3f7f86' }],[1688,488,30,{ h: 34 }],[1726,498,34,{ dome: true }],[1746,546,30,{ h: 22 }],[1430,546,34,{ awning: '#b4473c' }],[1420,590,26,{ h: 20 }],[1462,640,42,{ upper: true }],[1500,668,30,{ dome: true }],[1726,626,44,{ upper: true, awning: '#d49a3a' }],[1688,652,30,{ h: 34 }],[1572,682,38,{}],[1788,596,28,{ dome: true }]]) put(y, () => adobe(x, y, { w, ...o }));
  for (const [x, y, s] of [[1502,520,1],[1482,528,.8],[1566,512,1.1],[1622,505,.85],[1688,540,1.15],[1708,566,.8],[1500,610,.95],[1656,628,1.05],[1570,636,.75],[1412,500,.85],[1814,624,.95],[1418,612,.9]]) put(y, () => palm(x, y, s));
  // market stall, well and jars
  put(652, () => { const x = 1668, y = 678; shadow(x, y, 22); for (const d of [-18, 18]) line([[x + d, y], [x + d, y - 24]], 2, { color: '#7a5230' }); paint([[x - 17, y - 10], [x + 17, y - 10], [x + 17, y - 2], [x - 17, y - 2]], '#b98552', { ink: 1.1 }); for (let i = 0; i < 9; i++) dot(x - 13 + i * 3.3, y - 12 - (i % 2), 2.6, pick(['#e8842e', '#c6483a', '#8aa83e'])); paint(spline([[x - 23, y - 22], [x - 18, y - 30], [x + 18, y - 30], [x + 23, y - 22], [x + 12, y - 20], [x, y - 23], [x - 12, y - 20]], true, 3), '#d9684a', { ink: 1.2, tex: (a, b, c, d) => { for (let q = a; q < c; q += 10) { g.fillStyle = rgba('#fff0d0', .7); g.fillRect(q, b, 5, d - b); } } }); });
  for (const [x, y] of [[1492,648],[1501,652],[1750,626],[1452,478]]) put(y + 4, () => { paint(spline([[x - 3, y], [x - 5, y - 6], [x - 2, y - 10], [x - 3, y - 12], [x + 3, y - 12], [x + 2, y - 10], [x + 5, y - 6], [x + 3, y]], true, 2), '#b9693a', { ink: 1 }); });
  put(596, () => person(1480, 596, '#47678f')); put(660, () => person(1640, 678, '#f4efe0', 1)); put(615, () => person(1693, 606, '#b8493c', -1));
  flush();
  camel(1775, 700, 1, -1); camel(1826, 692, .9, -1); camel(1733, 694, .75, -1); person(1698, 692, '#f4efe0', -1); curve([[1701,682],[1708,668],[1714,676]], .8);
  camel(1362, 612, .85, 1);
  for (let i = 0; i < 12; i++) dot(1845 + i * 3 - (i > 6 ? 0 : 0), 700 + (i % 2) * 4, 1.3, rgba('#8a5a30', .7));
  for (const [x, y] of [[1400,440],[1610,420],[1330,452],[1832,570]]) { rock(x, y, 7, '#c29a78'); tuft(x + 12, y + 2, '#8a8a42'); tuft(x + 18, y - 1, '#8a8a42'); }
}

function bay() {
  seed(59);
  for (const [x, y, rx, ry] of [[56,740,54,34],[180,718,70,36],[560,752,74,44],[622,790,48,28]]) put(y, () => hill(x, y, rx, ry, '#94b25c'));
  flush();
  // cove beach and quay
  const cove = spline([[165,950],[200,882],[280,862],[385,856],[440,885],[448,948]], false, 6);
  ink(cove, 14, { color: '#ecd69c', taper: false, alpha: 1 }); ink(cove.map(([x, y]) => [x, y - 7]), 1.2, { alpha: .6 }); ink(cove.map(([x, y]) => [x, y + 7]), 2, { taper: false });
  road([[80,862],[165,842],[270,830],[390,828],[470,872],[505,950]], 10); road([[270,830],[250,755]], 9);
  const cols = [['#f2b8a0','#8c4a44'],['#f6d98a','#b5533c'],['#a9cfd8','#4a5f80'],['#f7f0de','#c4603f'],['#c8d9a0','#77605a'],['#e9a07c','#5f6f8a'],['#d8c0e0','#a3473e'],['#f4e2b4','#c96a3a']];
  [[82,790,32],[143,766,30],[197,797,34],[313,772,32],[374,796,46],[436,814,30],[118,842,34],[505,838,32],[552,888,34],[88,920,32],[238,826,30],[345,830,28],[576,958,30],[470,790,28]].forEach(([x, y, w], i) => put(y, () => [1, 4, 7, 10].includes(i) ? longHouse(x, y, { w: w * 1.45, h: i % 2 ? 18 : 24, rh: 17, wall: cols[(i + 4) % 8][0], roof: cols[i % 8][1], door: cols[(i + 5) % 8][1], shutter: cols[(i + 2) % 8][1], timber: i === 4 ? '#7a5234' : null }) : gableHouse(x, y, { w, h: [17, 28, 19, 17, 25][i % 5], wall: cols[i % 8][0], roof: cols[(i + 3) % 8][1], shutter: cols[(i + 2) % 8][1], door: cols[(i + 5) % 8][1], round: i % 4 === 0 })));
  for (const [x, y, s] of [[45,812,.9],[55,856,.75],[168,792,.75],[280,768,.85],[410,772,.9],[530,806,1],[598,852,.9],[622,900,1],[610,935,.75],[50,955,.8],[530,940,.65],[70,745,.7],[345,740,.8],[388,750,.65],[600,715,.9],[520,720,.8],[140,715,.7],[622,752,.8]]) put(y, () => tree(x, y, s));
  put(876, () => { for (const [a, b] of [[0,0],[10,0],[5,-9]]) paint([[132 + a, 884 + b], [141 + a, 884 + b], [141 + a, 875 + b], [132 + a, 875 + b]], '#b98552', { ink: 1 }); line([[132,875],[141,884]], .7); paint(ell(158, 882, 5, 6, 12), '#8a5a3a', { ink: 1 }); line([[153,880],[163,880]], 1); });
  put(876, () => { const x = 462, y = 878; line([[x - 18, y], [x - 18, y - 20]], 2); line([[x + 18, y + 4], [x + 18, y - 16]], 2); for (let q = 0; q <= 36; q += 6) { curve([[x - 18 + q, y - 20 + q / 9], [x - 16 + q, y - 10 + q / 9], [x - 20 + q, y - 2 + q / 9]], .7); } for (let q = 0; q < 16; q += 5) curve([[x - 18, y - 18 + q], [x, y - 12 + q], [x + 18, y - 14 + q]], .7); dot(x - 8, y - 6, 2.4, '#d9684a'); dot(x + 7, y - 4, 2.4, '#e8c15a'); });
  put(850, () => person(292, 848, '#47678f')); put(866, () => person(206, 872, '#b8493c', -1)); put(848, () => person(404, 846, '#d49a3a'));
  put(1000, () => person(105, 1000, '#6e8a4a'));
  flush();
  pier(236, 866, 250, 928, 12); pier(352, 858, 342, 912, 11); pier(250, 928, 282, 932, 10);
  sailboat(206, 958, .9, '#fbf3e0', '#3f6f8f'); sailboat(372, 978, 1.1, '#f9e3a8', '#b5533c'); sailboat(308, 912, .62, '#fbf3e0', '#4f7a55'); rowboat(400, 915); rowboat(196, 906, '#4f7f96'); sailboat(312, 1036, 1, '#fbf3e0', '#77566e');
  person(262, 928, '#c9573f'); line([[267,918],[287,906]], 1.2); line([[287,906],[290,934]], .6);
  lighthouse(522, 1016);
  for (const [x, y] of [[176,916],[212,872],[296,852],[372,850],[436,872],[456,930]]) { line([[x, y], [x, y - 17]], 2, { color: '#4a3a3a', taper: false }); blot(x, y - 20, 14, '#ffd36a', .65); paint([[x - 3.2, y - 17], [x - 4, y - 23], [x + 4, y - 23], [x + 3.2, y - 17]], '#ffe389', { ink: 1 }); paint([[x - 5, y - 23], [x, y - 27], [x + 5, y - 23]], '#4a4550', { ink: .8 }); }
  for (const [x, y, s] of [[250,990,.8],[282,972,.6],[432,1052,.7],[138,985,.65]]) gull(x, y, s);
  rock(462,1052,9); rock(150,1062,8); rock(120,1052,5); waves(330,965,.8); waves(250,1055); waves(400,1045);
}

function coral(x, y, s, col) {
  const kind = Math.floor(rnd() * 3);
  if (kind === 0) { const br = (px, py, a, l, w) => { const ex = px + Math.cos(a) * l, ey = py + Math.sin(a) * l; line([[px, py], [ex, ey]], w + 1.6, { taper: false }); line([[px, py], [ex, ey]], w, { color: col, taper: false, alpha: 1 }); if (l > 6 * s) { br(ex, ey, a - R(.35, .7), l * .72, w * .75); br(ex, ey, a + R(.35, .7), l * .72, w * .75); } else dot(ex, ey, w * .6, lit(col, .4)); }; br(x, y, -1.57, 11 * s, 4.2 * s); }
  else if (kind === 1) for (const [d, h, w] of [[-7, 15, 4], [0, 23, 5], [8, 17, 4.4]]) { paint([[x + d * s - w * s * .7, y], [x + d * s - w * s, y - h * s], [x + d * s + w * s, y - h * s], [x + d * s + w * s * .7, y]], col, { ink: 1 }); paint(ell(x + d * s, y - h * s, w * s, 2.2 * s, 12), dk(col, .45), { ink: .9 }); }
  else paint(scallop(x, y - 8 * s, 13 * s, 10 * s, 9, .1), col, { ink: 1.1, tex: () => { for (let k = -2; k <= 2; k++) curve([[x + k * 4 * s, y + 2], [x + k * 7 * s, y - 8 * s], [x + k * 3 * s, y - 19 * s]], .9, { color: dk(col, .4) }); } });
}
function kelp(x, y, h, col = '#4d7f4a') { const sw = R(-9, 9); const s = spline([[x, y], [x + sw, y - h * .33], [x - sw * .6, y - h * .68], [x + sw * .5, y - h]], false, 5); ink(s, 3, { color: dk(col, .3), alpha: 1 }); for (let i = 3; i < s.length; i += 2) { const [px, py] = s[i], d = i % 4 < 2 ? 1 : -1; paint(spline([[px, py], [px + d * 6, py - 7], [px + d * 12, py - 9], [px + d * 8, py - 2], [px + d * 3, py + 2]], true, 2), i % 6 < 3 ? col : lit(col, .2), { ink: .7 }); } }
function glassDome(x, y, r, i) {
  // base ring
  paint(ell(x, y + r * .56, r * 1.05, r * .34, 30), '#d78a62', { ink: 1.6 }); paint(ell(x, y + r * .48, r * .9, r * .27, 30), '#e9d0a0', { ink: 1.1 });
  blot(x, y + r * .1, r * 1.1, '#ffe29a', .7);
  const k = r / 46, fl = y + r * .52;
  const pod = (px, py, s, col, roof) => { paint(spline([[px - 12 * s, py], [px - 12 * s, py - 13 * s], [px, py - 18 * s], [px + 12 * s, py - 13 * s], [px + 12 * s, py]], false, 3), col, { ink: 1.2 }); paint(spline([[px - 15 * s, py - 11 * s], [px - 8 * s, py - 21 * s], [px, py - 25 * s], [px + 8 * s, py - 21 * s], [px + 15 * s, py - 11 * s], [px, py - 15 * s]], true, 3), roof, { ink: 1.2, tex: shingles(roof, 3.6, 4.5) }); door(px - 4 * s, py, 5.5 * s, 9 * s, '#7a4a2e'); windowAt(px + 5 * s, py - 7 * s, 5 * s, 5 * s, { round: true }); };
  if (i === 2) { pod(x - 22 * k, fl - 2, 1.05 * k, '#f4e6c8', '#c4604a'); gableHouse(x + 8 * k, fl - 4, { w: 24 * k, h: 22 * k, roof: '#4f7a86', chim: false }); pod(x + 30 * k, fl + 3, .7 * k, '#f6d5c0', '#d49a3a'); person(x - 6 * k, fl + 9, '#d49a3a'); person(x + 16 * k, fl + 11, '#b8493c', -1); }
  else if (i === 0) { pod(x - 8 * k, fl, 1.15 * k, '#f4e6c8', '#8a5a8c'); tree(x + 22 * k, fl - 2, .6 * k, '#6da85a'); person(x + 13 * k, fl + 8, '#47678f'); }
  else if (i === 1) { gableHouse(x - 6 * k, fl, { w: 30 * k, h: 17 * k, roof: '#d49a3a', wall: '#f6d5c0', chim: false }); bush(x + 25 * k, fl, 9 * k, '#5f9a52'); flowers(x + 20 * k, fl + 6, 8, 12); }
  else if (i === 3) { for (let q = 0; q < 4; q++) { paint([[x - 30 * k + q * 11 * k, fl - 6], [x - 22 * k + q * 11 * k, fl - 6], [x - 26 * k + q * 11 * k, fl + 8], [x - 34 * k + q * 11 * k, fl + 8]], '#8a6240', { ink: .9 }); for (let z = 0; z < 3; z++) tuft(x - 25 * k + q * 11 * k - z * 2, fl - 2 + z * 4, '#4f8a3a'); } pod(x + 20 * k, fl + 2, .8 * k, '#f4e6c8', '#4f7a86'); person(x - 4 * k, fl + 12, '#6e8a4a'); }
  else { pod(x + 8 * k, fl, 1.1 * k, '#f6d5c0', '#c4604a'); pod(x - 22 * k, fl + 3, .72 * k, '#f4e6c8', '#4f7a86'); lantern(x + 28 * k, fl - 14, .9); person(x - 4 * k, fl + 10, '#c9973f'); }
  const p = spline([[x - r, y + r * .5], [x - r * .98, y - r * .2], [x - r * .68, y - r * .73], [x, y - r * .98], [x + r * .68, y - r * .73], [x + r * .98, y - r * .2], [x + r, y + r * .5]], false, 4);
  g.save(); trace([...p, [x + r * .6, y + r * .8], [x, y + r * .87], [x - r * .6, y + r * .8]]); const q = g.createRadialGradient(x - r * .3, y - r * .4, r * .2, x, y, r * 1.15); q.addColorStop(0, 'rgba(255,255,255,.04)'); q.addColorStop(.7, 'rgba(190,240,240,.14)'); q.addColorStop(1, 'rgba(220,255,252,.55)'); g.fillStyle = q; g.fill(); g.restore();
  ink(p, 2.2); curve([[x - r, y + r * .5], [x - r * .5, y + r * .8], [x, y + r * .88], [x + r * .5, y + r * .8], [x + r, y + r * .5]], 2.2);
  for (const m of [-.5, .5]) curve([[x + m * r, y + r * .76], [x + m * r * .98, y - r * .35], [x, y - r * .98]], 1, { color: '#e8fffa', alpha: .7 });
  curve([[x - r * .82, y - r * .05], [x - r * .68, y - r * .53], [x - r * .28, y - r * .82]], 4, { color: '#ffffff' }); dot(x - r * .77, y + r * .16, 2.2, '#fff');
  paint(ell(x, y - r * .98, r * .13, r * .08, 12), '#d78a62', { ink: 1.1 });
}
function tube(a, b) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 8]; const p = spline([a, m, b], false, 4); ink(p, 17, { taper: false }); ink(p, 13.5, { taper: false, color: '#a8e0dc', alpha: 1 }); ink(p.map(([x, y]) => [x, y - 3.5]), 2.4, { taper: false, color: '#ffffff' }); for (let i = 4; i < p.length - 3; i += 5) curve([[p[i][0] - 2, p[i][1] - 8], [p[i][0] + 2, p[i][1]], [p[i][0] - 2, p[i][1] + 8]], 2.2, { color: '#b9704e' }); }
function kelpHollow() {
  seed(61);
  const lag = rough(spline([[718,858],[740,792],[830,752],[930,766],[1030,752],[1140,780],[1205,835],[1228,940],[1190,1040],[1070,1068],[960,1052],[840,1070],[745,1035],[704,950]], true, 8), 6, .05);
  wash(spline([[690,850],[720,770],[830,732],[930,745],[1040,732],[1160,765],[1232,825],[1255,940],[1210,1064],[1080,1095],[840,1095],[720,1052],[680,950]], true, 10), '#9fdcc8', { alpha: .8, spread: 14, edge: 9 });
  water(lag, '#155f86', '#58bcbe', 15);
  g.save(); trace(lag); g.clip();
  blot(965, 900, 230, '#0f4f7c', .6);
  for (let i = 0; i < 6; i++) { const x = 780 + i * 80 + R(-20, 20); g.fillStyle = 'rgba(210,255,240,.09)'; trace([[x, 750], [x + 22, 750], [x - 40, 1070], [x - 95, 1070]]); g.fill(); }
  for (const [x, y, rx] of [[765,1010,62],[960,1045,110],[1170,1000,56],[740,870,30],[1185,860,36]]) paint(rough(ell(x, y, rx, rx * .3, 30), 4), '#d9c48e', { ink: 1, inkAlpha: .6 });
  g.restore();
  for (const [x, y, h] of [[738,900,70],[752,930,56],[725,965,62],[798,810,42],[1192,930,100],[1208,955,78],[1175,905,58],[1000,800,30],[916,1052,66],[934,1058,46],[1130,800,40],[768,1000,88],[1150,1030,62]]) kelp(x, y, h, pick(['#4f8a4c', '#6c9a40', '#3f7a62']));
  const D = [[824,826,42],[1100,824,44],[962,884,62],[822,972,45],[1106,972,47]];
  for (const [a, b] of [[0,2],[1,2],[3,2],[4,2],[0,3],[1,4]]) tube([D[a][0], D[a][1] + D[a][2] * .35], [D[b][0], D[b][1] + D[b][2] * .35]);
  D.forEach(([x, y, r], i) => glassDome(x, y, r, i));
  for (const [x, y, s, c] of [[765,1014,1.2,'#e8708a'],[790,1028,.9,'#f2a144'],[742,1022,.8,'#b183c8'],[935,1040,1,'#f2c14a'],[975,1042,1.25,'#e2654c'],[1005,1046,.9,'#e88aa8'],[1165,1010,1.2,'#b183c8'],[1192,990,.95,'#f2a144'],[1140,1018,.8,'#e8708a'],[738,875,.8,'#e2654c'],[1190,865,.9,'#e88aa8'],[880,1038,.7,'#c9688a'],[825,788,.7,'#f2a144'],[1050,790,.65,'#e8708a']]) coral(x, y, s, c);
  turtle(775, 930, 1.25, 1);
  for (const [x, y, d, c] of [[905,792,1,'#f2913d'],[924,803,1,'#f2913d'],[893,808,1,'#f6b04a'],[1152,912,-1,'#f4d35e'],[1170,898,-1,'#f4d35e'],[1165,926,-1,'#f4d35e'],[1018,918,-1,'#e8708a'],[758,842,1,'#e8708a'],[964,996,1,'#f2913d'],[986,985,1,'#f6b04a'],[1005,1000,1,'#f2913d']]) fish(x, y, 1.05, d, c);
  for (let i = 0; i < 45; i++) { const x = R(730, 1200), y = R(780, 1045), r = R(1, 3); g.strokeStyle = 'rgba(235,255,250,.8)'; g.lineWidth = .9; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); }
  for (const [x, y] of [[780,790],[830,768],[1020,772],[1110,790],[1180,858],[1200,1020],[745,985],[905,765]]) waves(x, y + 12, .85);
  for (const [x, y, r] of [[700,830,9],[716,812,6],[1238,830,8],[696,990,11],[1232,1000,7]]) rock(x, y, r);
  rowboat(1015, 766, '#c9573f'); person(1012, 762, '#3f6f8f'); line([[1017,752],[1034,770]], 1.2);
  palm(694, 815, .6); palm(720, 790, .48);
}

function giantTree(x, y, s = 1, col = '#57803f') {
  shadow(x + 8, y + 3, 62 * s, 15 * s, .42);
  const trunk = spline(P(x, y, s, [[-40, 5], [-21, -4], [-14, -19], [-12, -45], [-17, -70], [-30, -88], [-9, -76], [-2, -92], [8, -76], [27, -90], [17, -68], [13, -44], [15, -19], [22, -5], [41, 4], [20, 2], [12, 9], [3, 2], [-9, 9], [-19, 2]]), true, 3);
  paint(trunk, '#8a5f43', { ink: 1.7, shade: .45, tex: () => { for (let i = -10; i <= 10; i += 4) curve(P(x, y, s, [[i * 1.3, -68], [i + R(-3, 3), -45], [i + R(-3, 3), -20], [i * 2.4, 2]]), 1.1, { alpha: .7 }); paint(ell(x + 2 * s, y - 34 * s, 4 * s, 7 * s, 14), '#3c2618', { ink: 1.1 }); } });
  const clumps = [[-46,-92,28],[47,-96,29],[-26,-122,32],[28,-126,31],[2,-105,34],[0,-144,27],[-60,-112,19],[62,-116,18]];
  for (const [dx, dy, r] of clumps.slice(0, 2)) leafClump(x + dx * s, y + dy * s, r * s, r * .8 * s, dk(col, .14), { ink: 1.4 });
  for (const [dx, dy, r] of clumps.slice(2)) leafClump(x + (dx + R(-4, 4)) * s, y + (dy + R(-3, 3)) * s, r * s, r * .8 * s, mix(col, dy < -115 ? '#b9c95a' : '#3c6648', R(.08, .3)), { ink: 1.4 });
}
function fern(x, y, s = 1) { for (const a of [-2.7, -2.2, -1.6, -1, -.45]) { const l = R(13, 20) * s, e = [x + Math.cos(a) * l, y + Math.sin(a) * l * .8]; const sp = spline([[x, y], [(x + e[0]) / 2, Math.min(y, e[1]) - 4 * s], e], false, 3); ink(sp, 1, { color: '#3f6b36' }); sp.forEach(([px, py], i) => { if (i % 2 === 0) for (const d of [-1, 1]) line([[px, py], [px + d * 3.5 * s, py + 2 * s]], 1.3, { color: '#57884a' }); }); } }
function mushroom(x, y, s = 1) { paint([[x - 2 * s, y], [x - 1.4 * s, y - 6 * s], [x + 1.4 * s, y - 6 * s], [x + 2 * s, y]], '#f4ead2', { ink: .8 }); paint(spline([[x - 6 * s, y - 5 * s], [x - 4 * s, y - 10 * s], [x, y - 12 * s], [x + 4 * s, y - 10 * s], [x + 6 * s, y - 5 * s]], true, 3), '#c9483a', { ink: .9 }); dot(x - 2 * s, y - 8.5 * s, 1.1 * s, '#fff5e4'); dot(x + 2.4 * s, y - 7.5 * s, .9 * s, '#fff5e4'); }
function wildwood() {
  seed(67);
  for (let i = 0; i < 46; i++) { const x = R(1330, 1880), y = R(748, 800); if (x > 1420 && x < 1530 && y > 752) continue; put(y, () => (rnd() < .5 ? spruce(x, y, R(.8, 1.15), false, pick(['#3f6b4c', '#4f7a48'])) : tree(x, y, R(1, 1.5), pick(['#4f7a44', '#668c42', '#3f6b4a'])))); }
  for (const [x, y] of [[1286,800],[1300,840],[1282,880],[1310,772],[1872,830],[1878,880],[1860,780],[1284,1012],[1318,1032],[1868,1012],[1852,745]]) put(y, () => tree(x, y, R(.95, 1.35), pick(['#4f7a44', '#668c42'])));
  flush();
  blot(1600, 930, 190, '#d9dc7c', .75); blot(1620, 910, 90, '#fff0a8', .4);
  // stream again, over the back row
  river([[1420,745],[1470,790],[1545,832],[1600,915],[1520,985],[1385,968],[1280,945],[1250,940]], 17, 30);
  for (const [x, y, r] of [[1560,852,7],[1590,952,9],[1452,990,8],[1345,954,6],[1575,895,5]]) rock(x, y, r, '#9ea09a');
  giantTree(1382, 884, .95, '#568040'); giantTree(1772, 874, 1.12, '#5f8840'); giantTree(1640, 815, .72, '#6d9446');
  // fallen log
  paint([[1668,1012],[1760,998],[1766,1016],[1674,1032]], '#8a5f43', { ink: 1.6, tex: () => { for (let q = 0; q < 16; q += 4) curve([[1670,1014 + q],[1715,1008 + q],[1764,999 + q]], .9); } });
  paint(ell(1671, 1022, 7, 11, 18, -.15), '#dcb482', { ink: 1.5 }); ink(ell(1671, 1022, 3.5, 6, 14, -.15), .8, { closed: true });
  mushroom(1696, 1036, 1.1); mushroom(1708, 1040, .75); mushroom(1456,886,1); mushroom(1446,890,.7); mushroom(1830,960,.9);
  deer(1678, 926, 1.3, -1, { antlers: true }); deer(1730, 955, .85, -1, { spots: true });
  bear(1478, 1015, 1.15, 1); fish(1536, 988, 1, 1, '#d9b0a0'); waves(1538, 1000, .7);
  fox(1620, 1012, 1.2, -1);
  rabbit(1754, 1040, 1.05, -1); rabbit(1776, 1032, .8, -1);
  // owl on a mossy branch of the left giant
  curve([[1392,838],[1424,845],[1456,838],[1474,828]], 8, { color: '#6b4530' }); leafClump(1479, 823, 11, 8, '#668c42'); owl(1438, 842, 1.15);
  for (const [x, y, s] of [[1312,918,1.2],[1350,1008,1],[1400,1030,1.25],[1555,1045,.9],[1650,1046,.8],[1810,985,1.2],[1845,1022,1],[1430,905,.9],[1595,860,.8],[1720,880,.7],[1328,880,.9],[1795,925,1]]) fern(x, y, s);
  for (const [x, y] of [[1345,1035],[1376,1046],[1300,995],[1833,1040],[1865,960],[1594,1050]]) bush(x, y, R(13, 19), pick(['#568040', '#6d9446']));
  for (let i = 0; i < 24; i++) flowers(R(1360, 1840), R(880, 1035), 3, 8, ['#fff3e0', '#f4d35e', '#b79ad8']);
  for (let i = 0; i < 40; i++) { const x = R(1490, 1720), y = R(845, 965); blot(x, y, 4, '#fff2a0', .8); dot(x, y, .9, '#fffbe0'); }
}

function seaLife() {
  seed(71);
  sailboat(668, 285, .55); rowboat(30, 438, '#8a5a3a');
  for (const [x, y, r] of [[678,100,6],[690,196,13],[678,330,7],[16,372,9]]) paint([[x - r, y], [x - r * .5, y - r * .7], [x + r * .4, y - r], [x + r, y - r * .1], [x + r * .5, y + r * .3]], '#f2f8fb', { ink: 1.1 });
  // a friendly whale off the north-east shore
  const wx = 1345, wy = 322;
  paint(spline([[wx - 26, wy + 4], [wx - 18, wy - 10], [wx, wy - 14], [wx + 18, wy - 7], [wx + 26, wy - 12], [wx + 35, wy - 20], [wx + 34, wy - 11], [wx + 41, wy - 6], [wx + 31, wy - 5], [wx + 22, wy + 4]], true, 3), '#5f7fa8', { ink: 1.4 });
  dot(wx - 16, wy - 3, 1.4, INK); curve([[wx - 25, wy + 1], [wx - 17, wy + 3], [wx - 10, wy + 1]], .9);
  for (const d of [-1, 1]) curve([[wx - 6, wy - 16], [wx - 6 + d * 3, wy - 28], [wx - 6 + d * 11, wy - 24]], 1.6, { color: '#f4fbff' });
  wake(wx + 6, wy + 4, 56);
  for (const [x, y, r] of [[1906,512,13],[1904,948,10],[630,1064,11],[8,760,12]]) rock(x, y, r);
  for (const [x, y, s] of [[1890,420,.8],[1866,436,.6],[20,605,.7],[1270,1066,.8],[725,385,.7]]) gull(x, y, s);
}

window.renderMap = function () {
  for (const f of [background, ground, sharedLandscape, frostfjord, ranges, hearthmoor, lantern_, oasis, bay, kelpHollow, wildwood, cloudrest, redDust, seaLife]) f();
  // paper: grain, fibres, warm light from the upper left, soft deckle vignette
  seed(73);
  { const copy = document.createElement('canvas'); copy.width = 1920; copy.height = 1080; copy.getContext('2d').drawImage(C, 0, 0); g.filter = 'contrast(1.07) saturate(1.08)'; g.drawImage(copy, 0, 0); g.filter = 'none'; }
  // Cloudrest pennants and a kite
  for (const [x, y, c] of [[716,140,'#c65340'],[1106,168,'#4f7a86'],[1014,92,'#d49a3a']]) { line([[x, y + 14], [x, y - 16]], 1.6); paint([[x, y - 16], [x + 16, y - 12], [x, y - 7]], c, { ink: .9 }); }
  curve([[1026,268],[1060,250],[1082,268],[1100,250]], .8); paint([[1100,236],[1110,248],[1100,264],[1091,248]], '#e2634a', { ink: 1.1 }); line([[1100,236],[1100,264]], .7); line([[1091,248],[1110,248]], .7); for (let i = 1; i < 4; i++) paint([[1100 - i * 6, 262 + i * 6],[1104 - i * 6, 266 + i * 6],[1096 - i * 6, 267 + i * 6]], '#f0c85a', { ink: .7 });
  g.save(); g.globalCompositeOperation = 'multiply';
  const paper = texCanvas(512, (i, j) => { const n = tnoise(i, j, 2, 512) * .3 + tnoise(i, j, 4, 512) * .4 + tnoise(i, j, 128, 512) * .3; const v = 255 - Math.max(0, n - .44) * 30; return [v, v - 2, v - 7, 255]; });
  g.fillStyle = g.createPattern(paper, 'repeat'); g.fillRect(0, 0, 1920, 1080); g.restore();
  for (let i = 0; i < 2600; i++) { const x = R(0, 1920), y = R(0, 1080), a = R(0, 6.28), l = R(3, 9); g.strokeStyle = rnd() < .5 ? 'rgba(255,250,232,.22)' : 'rgba(90,60,40,.11)'; g.lineWidth = .7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l / 2 + 2, y + Math.sin(a) * l / 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  g.save(); g.globalCompositeOperation = 'soft-light'; const lg = g.createLinearGradient(0, 0, 1920, 1080); lg.addColorStop(0, 'rgba(255,224,160,.55)'); lg.addColorStop(.5, 'rgba(255,224,160,.12)'); lg.addColorStop(1, 'rgba(70,50,120,.28)'); g.fillStyle = lg; g.globalAlpha = .7; g.fillRect(0, 0, 1920, 1080); g.restore();
  const v = g.createRadialGradient(960, 540, 640, 960, 540, 1180); v.addColorStop(0, 'rgba(80,45,30,0)'); v.addColorStop(1, 'rgba(80,45,30,.34)'); g.fillStyle = v; g.fillRect(0, 0, 1920, 1080);
};
