// ---- routes, sea life, compass, folds, border
reseed(11);
// dotted travel routes linking the nine places
function route(pts) {
  g.setLineDash([2, 9]); smooth(pts, false); ink(6.5, 'rgba(255,244,214,.9)'); smooth(pts, false); ink(3.4, '#b23c2c'); g.setLineDash([]);
}
function marker(x, y) { ell(x, y, 8, 8, '#fdf0cc', 1.6); ell(x, y, 4, 4, '#c2453a', 1); }
for (const p of [
  [[344,338],[372,372],[428,404],[408,446],[376,462]],
  [[612,292],[668,330],[706,352],[752,296],[756,270]],
  [[642,590],[680,572],[722,580],[752,578]],
  [[1190,566],[1232,590],[1276,584]],
  [[356,712],[356,744],[374,772]],
  [[960,716],[968,740],[962,766],[952,780]],
  [[1180,700],[1214,736],[1252,790],[1330,800]],
  [[1250,300],[1330,330],[1380,300],[1430,262]],
  [[992,344],[986,376],[958,394],[950,404]],
]) route(p);
for (const [x, y] of [[344,338],[376,462],[642,590],[752,578],[1190,566],[1276,584],[356,712],[374,772],[960,716],[952,780],[1180,700],[1330,800],[756,270],[612,292],[1250,300],[1430,262],[950,404]]) marker(x, y);

// compass rose, no letters
function compass(x, y, r) {
  ell(x, y, r * 1.06, r * 1.06, 'rgba(250,236,196,.75)');
  ell(x, y, r, r, null, 1.6); ell(x, y, r * .9, r * .9, null, .8); ell(x, y, r * .5, r * .5, null, .9);
  for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; line(x + Math.cos(a) * r * .9, y + Math.sin(a) * r * .9, x + Math.cos(a) * r, y + Math.sin(a) * r, i % 4 ? .6 : 1.8); }
  const star = (n, len, wid, off, c1, c2) => { for (let i = 0; i < n; i++) { const a = off + i / n * TAU, P = (ang, d) => [x + Math.cos(ang) * d, y + Math.sin(ang) * d]; shape([[x, y], P(a - .5 * TAU / n, wid), P(a, len)], c1, 1); shape([[x, y], P(a, len), P(a + .5 * TAU / n, wid)], c2, 1); } };
  star(8, r * .78, r * .22, Math.PI / 8, '#4f8f98', '#2f5f70'); star(4, r * 1.02, r * .24, Math.PI / 4, '#e9b64c', '#a8742c'); star(4, r * 1.36, r * .24, -Math.PI / 2, '#d2584a', '#8c2f30');
  ell(x, y, r * .14, r * .14, '#fdf0cc', 1.4); ell(x, y, r * .06, r * .06, '#8c2f30');
  shape([[x, y - r * 1.62], [x - 6, y - r * 1.42], [x, y - r * 1.47], [x + 6, y - r * 1.42]], '#d2584a', 1.1);
}
compass(1354, 176, 46);
function serpent(x, y, s, col = '#5fa07c') {
  g.save(); g.translate(x, y); g.scale(s, s);
  const hump = (cx, w, h) => { g.beginPath(); g.moveTo(cx - w, 0); g.bezierCurveTo(cx - w, -h * 1.35, cx + w, -h * 1.35, cx + w, 0); g.lineTo(cx + w * .42, 0); g.bezierCurveTo(cx + w * .4, -h * .55, cx - w * .4, -h * .55, cx - w * .42, 0); g.closePath(); fill(col); ink(1.3); for (let a = 3.6; a < 5.9; a += .42) { const px = cx + Math.cos(a) * w * .72, py = Math.sin(a) * h * .74; g.beginPath(); g.arc(px, py, 3.4, 0, Math.PI); ink(.8); } for (let a = 3.7; a < 5.8; a += .5) { const px = cx + Math.cos(a) * w * .93, py = Math.sin(a) * h * 1.0; shape([[px - 3, py + 2], [px + Math.cos(a) * 7, py + Math.sin(a) * 7], [px + 3, py]], '#e9b64c', .8); } curve(cx - w - 9, 2, cx - w * .7, 6, cx - w * .2, 2, 1, 'rgba(30,80,100,.7)'); curve(cx + w * .2, 3, cx + w * .7, 7, cx + w + 9, 2, 1, 'rgba(30,80,100,.7)'); };
  hump(-44, 20, 24); hump(2, 24, 32);
  g.beginPath(); g.moveTo(34, 2); g.bezierCurveTo(32, -20, 56, -26, 48, -44); g.quadraticCurveTo(52, -56, 66, -52); g.quadraticCurveTo(80, -48, 80, -40); g.lineTo(66, -40); g.lineTo(76, -35); g.quadraticCurveTo(66, -30, 62, -34); g.bezierCurveTo(70, -18, 50, -14, 52, 2); g.closePath(); fill(col); ink(1.4);
  curve(46, -4, 46, -20, 58, -32, 2.6, '#f2dc9c'); ell(63, -46, 3, 3, '#fdf6e4', 1); ell(64, -46, 1.3, 1.3, INK); curve(54, -53, 48, -64, 40, -60, 2.4, '#e9b64c'); curve(60, -54, 58, -66, 52, -68, 2.4, '#e9b64c'); curve(78, -37, 88, -36, 90, -30, 1.4, '#c2453a');
  g.beginPath(); g.moveTo(-70, 0); g.quadraticCurveTo(-90, -4, -86, -24); g.quadraticCurveTo(-94, -20, -100, -26); g.quadraticCurveTo(-96, -12, -82, -12); g.quadraticCurveTo(-82, -2, -70, 0); fill(col); ink(1.2);
  curve(28, 5, 44, 10, 66, 4, 1, 'rgba(30,80,100,.7)');
  g.restore();
}
function whale(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-34, 0); g.bezierCurveTo(-28, -30, 26, -30, 34, -6); g.quadraticCurveTo(36, 2, 26, 2); g.lineTo(-34, 0); fill('#56809c'); ink(1.3);
  g.beginPath(); g.moveTo(34, -4); g.quadraticCurveTo(12, -5, 2, 1); g.lineTo(28, 2); g.closePath(); fill('#c6dde2'); for (const k of [10, 17, 24]) line(k, -2, k - 4, 1, .7);
  ell(20, -10, 1.8, 2, INK); curve(33, -4, 24, -2, 16, -5, 1.1);
  g.beginPath(); g.moveTo(-32, -2); g.quadraticCurveTo(-46, -6, -46, -18); g.quadraticCurveTo(-55, -20, -58, -28); g.quadraticCurveTo(-47, -28, -43, -20); g.quadraticCurveTo(-39, -30, -29, -30); g.quadraticCurveTo(-32, -20, -39, -17); g.quadraticCurveTo(-39, -10, -28, -9); fill('#56809c'); ink(1.3);
  for (const [dx, dy] of [[-16, -12], [-3, -20], [13, -12]]) curve(4, -24, 4 + dx * .2, -46, 4 + dx, -34 + dy * .4, 1.8, '#eefaf8');
  for (const k of [0, 1]) curve(-44 + k * 14, 5 + k * 4, 0, 10 + k * 4, 40 - k * 12, 4 + k * 4, 1, 'rgba(30,80,100,.7)');
  g.restore();
}
function galleon(x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  for (const [mx, h, w] of [[-18, 50, 15], [4, 66, 19], [25, 46, 13]]) {
    line(mx, -8, mx, -h - 6, 2, '#6b4028');
    for (const [top, hh] of [[-h, h * .42], [-h * .52, h * .34]]) { g.beginPath(); g.moveTo(mx - w * .8, top); g.quadraticCurveTo(mx, top - 4, mx + w * .8, top); g.quadraticCurveTo(mx + w * 1.45, top + hh * .5, mx + w, top + hh); g.quadraticCurveTo(mx, top + hh - 6, mx - w, top + hh); g.quadraticCurveTo(mx - w * .4, top + hh * .5, mx - w * .8, top); fill('#fbf0d2'); ink(1.1); curve(mx + w * .2, top, mx + w * .65, top + hh * .5, mx + w * .3, top + hh - 4, .7); }
    shape([[mx, -h - 9], [mx + 13, -h - 6], [mx, -h - 2]], '#c2453a', .8);
  }
  line(32, -10, 56, -22, 1.6, '#6b4028');
  g.beginPath(); g.moveTo(-42, -18); g.lineTo(-28, -16); g.lineTo(-24, -8); g.lineTo(30, -8); g.lineTo(44, -14); g.quadraticCurveTo(36, 10, 16, 11); g.lineTo(-22, 11); g.quadraticCurveTo(-38, 6, -42, -18); g.closePath(); fill('#94582f'); ink(1.4);
  curve(-38, -4, 0, 4, 38, -4, 1.4, '#e9b64c'); for (let k = -24; k < 26; k += 11) ell(k, 3, 2, 2, '#3e2a30'); rect(-38, -14, 7, 5, '#ffd46b', .8);
  for (const k of [0, 1, 2]) curve(-52 + k * 14, 14 + k * 4, 0, 19 + k * 4, 56 - k * 16, 12 + k * 4, 1, 'rgba(30,80,100,.65)');
  g.restore();
}
serpent(1334, 368, .9); 
whale(694, 1024, .56);
galleon(668, 344, .62);
for (const [x, y] of [[1304,82],[1322,70],[1400,330]]) gull(x, y, .8);

// ---- paper: grain, mottling, folds, worn edges
reseed(12);
(function grain() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), d = x.createImageData(512, 512);
  for (let i = 0; i < d.data.length; i += 4) { const v = rnd() < .5 ? 80 : 255; d.data[i] = v; d.data[i + 1] = v * .92; d.data[i + 2] = v * .78; d.data[i + 3] = rnd(0, 22); }
  x.putImageData(d, 0, 0);
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = g.createPattern(c, 'repeat'); g.fillRect(0, 0, W * S, H * S); g.restore();
})();
for (let i = 0; i < 900; i++) { const x = rnd(W), y = rnd(H); curve(x, y, x + rnd(-6, 6), y + rnd(-6, 6), x + rnd(-10, 10), y + rnd(-4, 4), .5, rnd() < .5 ? 'rgba(120,80,40,.16)' : 'rgba(255,248,220,.3)'); }
g.save(); g.globalCompositeOperation = 'multiply';
for (let i = 0; i < 26; i++) wash(rnd(W), rnd(H), rnd(40, 170), rnd(30, 110), '232,196,140', rnd(.05, .13), 30);
g.restore();
function fold(x1, y1, x2, y2) {
  const v = x1 === x2, gr = v ? g.createLinearGradient(x1 - 18, 0, x1 + 18, 0) : g.createLinearGradient(0, y1 - 18, 0, y1 + 18);
  gr.addColorStop(0, 'rgba(120,80,40,0)'); gr.addColorStop(.47, 'rgba(120,80,40,.09)'); gr.addColorStop(.53, 'rgba(255,250,225,.16)'); gr.addColorStop(1, 'rgba(255,250,225,0)');
  g.fillStyle = gr; v ? g.fillRect(x1 - 18, y1, 36, y2 - y1) : g.fillRect(x1, y1 - 18, x2 - x1, 36);
}
fold(706, 0, 706, H); fold(1214, 0, 1214, H); fold(0, 734, W, 734);
// warm edge toning
(function () { const gr = g.createRadialGradient(960, 540, 560, 960, 540, 1150); gr.addColorStop(0, 'rgba(150,90,30,0)'); gr.addColorStop(1, 'rgba(120,64,24,.28)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); })();

// ---- decorated border
reseed(13);
const B0 = 38;
g.beginPath(); g.rect(0, 0, W, H); g.rect(B0, B0, W - 2 * B0, H - 2 * B0); g.fillStyle = '#f2dcae'; g.fill('evenodd');
for (const [o, w, c] of [[9, 2.2, INK], [13, 1, INK], [B0 - 5, 1, INK], [B0, 3, INK], [B0 + 6, 1, 'rgba(75,46,37,.7)']]) { g.beginPath(); g.rect(o, o, W - 2 * o, H - 2 * o); ink(w, c); }
// vine between the rules: colours change with the land beside it
function vine(len, place, cols) {
  for (let d = 70, i = 0; d < len - 66; d += 30, i++) {
    const t = d / len, c = cols[Math.min(cols.length - 1, Math.floor(t * cols.length))];
    place(d, () => {
      curve(-15, 0, -7, i % 2 ? -9 : 9, 0, 0, 1.3, '#57702f'); curve(0, 0, 7, i % 2 ? 9 : -9, 15, 0, 1.3, '#57702f');
      ell(-6, i % 2 ? -4 : 4, 5.4, 2.4, '#8aa34a', .8, i % 2 ? -.7 : .7);
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; ell(7 + Math.cos(a) * 3, Math.sin(a) * 3, 2.3, 2.3, c, .6); } ell(7, 0, 1.8, 1.8, '#ffe28a', .6);
    });
  }
}
const at = (x, y, a) => (d, fn) => { g.save(); g.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); g.rotate(a); fn(); g.restore(); };
vine(W, at(0, 23.5, 0), ['#f8fbff', '#9fc4e8', '#e7936a', '#7a78c0']);
vine(W, at(0, H - 23.5, 0), ['#e8705a', '#e8705a', '#3fb0b0', '#d8605a', '#a8c060']);
vine(H, at(23.5, 0, Math.PI / 2), ['#cfe4fa', '#f2a0b8', '#e8705a']);
vine(H, at(W - 23.5, 0, Math.PI / 2), ['#7a78c0', '#f0a850', '#5c9a58']);
// vignettes: corners and mid-edges
function medal(x, y, r, bg, fn) {
  g.save(); g.shadowColor = 'rgba(60,30,20,.4)'; g.shadowBlur = 8; g.shadowOffsetY = 3; ell(x, y, r + 6, r + 6, '#d8a94c'); g.restore();
  ell(x, y, r + 6, r + 6, null, 2); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; ell(x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3), 1.3, 1.3, '#fdf0cc', .5); }
  ell(x, y, r, r, bg, 1.8); clipped(() => { g.beginPath(); g.arc(x, y, r, 0, TAU); }, fn);
}
medal(44, 44, 28, '#bcd8f0', () => { mountain(36, 66, 48, 34, .6, '#aab4c6'); spruce(58, 68, 30, true); });
medal(W - 44, 44, 28, '#3a3668', () => { ell(W - 40, 46, 13, 13, '#d9764a', 1.2); ell(W - 40, 46, 24, 7, null, 1.4, -.4, '#f0d188'); for (const [a, b] of [[-18,-12],[-8,-20],[12,16],[16,-14]]) ell(W - 44 + a, 44 + b, 1.6, 1.6, '#ffe6a4'); });
medal(44, H - 44, 28, '#8fc6c8', () => { rect(8, H - 34, 80, 40, '#4f9ca8', 1.2); sailboat(44, H - 34, .8, '#c2553f'); gull(56, H - 62, .6); });
medal(W - 44, H - 44, 28, '#cfe0a0', () => { rect(W - 80, H - 26, 80, 30, '#7ca452', 1.2); fox(W - 44, H - 24, .72); });
// downsample to 1920x1080
const out = document.getElementById('c').getContext('2d');
out.imageSmoothingQuality = 'high'; out.drawImage(g.canvas, 0, 0, W, H);
