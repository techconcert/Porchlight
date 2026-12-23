function links() {
  haze('#000000', 0);
  // cloud-fall lake feeding a river down to the sea between Lantern and Hearthmoor
  reseed(19); P('M 952 548 Q 966 538 984 548 L 980 566 L 954 566 Z', '#8d86a8'); fall(968, 550, 616, 8); for (const [x, y, k] of [[950, 556, 1], [990, 558, .9], [948, 612, 1.2], [992, 610, 1]]) rock(x, y, k, '#8f8a9c'); for (const [x, y, r] of [[936, 566, 13], [1002, 570, 14], [934, 610, 15]]) blob(x, y, r, '#557f5c');
  reseed(14); river([[966, 606], [982, 630], [944, 652], [958, 676], [918, 700], [868, 716], [884, 744], [912, 764], [890, 792]], 10, 86);
  cloud(968, 612, 52, '#f4fbff', .7, '#cfe4ea');
  // bridges
  for (const [x, y, w] of [[952, 668, 66], [896, 736, 108]]) { P(`M ${x - w / 2} ${y + 10} Q ${x} ${y - 24} ${x + w / 2} ${y + 10} L ${x + w / 2 - 12} ${y + 12} Q ${x} ${y - 8} ${x - w / 2 + 12} ${y + 12} Z`, '#c9b4b0'); S(`M ${x - w / 2} ${y + 10} Q ${x} ${y - 24} ${x + w / 2} ${y + 10}`, '#f2e0cc', 3); for (let t = .1; t < 1; t += .16) { const px = x - w / 2 + w * t, py = y + 10 - 68 * t * (1 - t); line([[px, py], [px, py - 8]], '#8a6a70', 1.8); } }
}
function lowland() {
  // meadow that joins Lantern, the river and the harbour
  haze('#000000', 0);
  const f = ridge([[380, 850], [460, 738], [560, 690], [660, 684], [760, 672], [860, 668], [960, 696], [1060, 726], [1200, 752], [1340, 756], [1420, 810], [1480, 870]]);
  land(f, SEA + 2, '#a4bc60', '#5a8a58', 130, .4);
  reseed(15); flecks(f, 470, 1420, 6, 90, 700, '#d8d878', 5, .5); flecks(f, 470, 1420, 10, 120, 400, '#40704c', 5, .5);
  // sandy shore
  const shore = []; for (let x = 516; x <= 1420; x += 8) shore.push([x, surf(x) - 12 - 5 * Math.sin(x / 57) - 3 * Math.sin(x / 19)]); for (let x = 1420; x >= 516; x -= 8) shore.push([x, surf(x) + 4]); poly(shore, '#f2d8a4');
  for (const [x, y, s] of [[622, 726, 1.15], [646, 736, .9], [600, 742, .85], [780, 718, 1], [806, 730, 1.25], [520, 778, .9], [1066, 746, .8], [1300, 754, .9]]) tree(x, y, s, pick(['#6d9a48', '#578a54', '#a8a444']));
  for (const [x, y] of [[700, 742], [716, 750], [560, 736]]) cypress(x, y, 36);
  for (const [x, y, s] of [[676, 762, 1], [740, 766, .8], [1090, 762, 1.1], [1256, 764, .9]]) rock(x, y, s);
  flowers(540, 712, 290, 54, 70, ['#fff4e0', '#f2a0b0', '#ffd75a', '#c8a0f0']); flowers(960, 758, 420, 14, 30, ['#fff4e0', '#f2a0b0', '#ffd75a']);
  for (let i = 0; i < 60; i++) { const x = R(540, 1380); tuft(x, R(f(x) + 14, surf(x) - 16), R(.8, 1.3), pick(['#4f8048', '#7aa04c'])); }
}
function harbour() {
  haze('#000000', 0);
  sailboat(590, surf(590) + 2, .95); sailboat(694, surf(694) - 2, .7, { col: '#f0b050', hull: '#8a4a60', flip: -1 }); rowboat(470, 848, 1, '#c8494f'); rowboat(650, surf(650) + 6, .8, '#d69a48'); sailboat(1150, surf(1150), .6, { col: '#4f8a96', hull: '#a8505a' });
  rowboat(1016, surf(1016) + 4, .85, '#3f6a8a'); person(1016, surf(1016) + 2, .7, '#c8494f');
  for (const x of [1210, 1232, 1252]) { const y = surf(x) + 4; line([[x, y], [x, y - 26]], '#5f8a48', 1.6); ell(x, y - 24, 2.2, 7, '#8a5a44'); }
}
function grain(W, H) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W, H);
  let s = 12345; for (let i = 0; i < d.data.length; i += 4) { s = (s * 48271) % 2147483647; const v = 128 + ((s % 100) - 50) * 1.5; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); return c;
}
function paint(vx, vy, vw, vh, z) {
  const cv = document.getElementById('c'); cv.width = vw * z; cv.height = vh * z; g = cv.getContext('2d');
  g.scale(z, z); g.translate(-vx, -vy);
  sky(); farRanges(); redDust(); frostfjord(); cloudrest();
  seaBack(); g.save(); g.translate(0, -52); palmOasis(); g.restore(); northPass(); lanternValley(); g.save(); g.translate(0, -34); hearthmoor(); g.restore(); lowland(); links(); bay(); underwater(); harbour(); wildwood();
  // one light: warm wash from the low sun, gentle vignette
  g.save(); g.globalCompositeOperation = 'soft-light'; glow(575, 335, 1500, '#ffb048', .62); glow(420, 700, 700, '#fff0b0', .35); g.restore();
  g.save(); g.globalCompositeOperation = 'screen'; glow(640, 340, 340, '#ffcc66', .08); g.restore();
  const vg = g.createRadialGradient(960, 520, 640, 960, 520, 1220); vg.addColorStop(0, 'rgba(60,44,30,0)'); vg.addColorStop(1, 'rgba(40,44,60,.2)'); g.fillStyle = vg; g.fillRect(0, 0, 1920, 1080);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .13; g.drawImage(grain(cv.width, cv.height), 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  // clear morning air: a little more colour and depth
  const out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height; const o = out.getContext('2d'); o.filter = 'saturate(1.1) contrast(1.08) brightness(.985)'; o.drawImage(cv, 0, 0);
  return out.toDataURL('image/png');
}
