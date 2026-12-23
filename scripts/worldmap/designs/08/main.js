function links() {
  haze('#000000', 0);
  // cloud-fall lake feeding a river down to the sea between Lantern and Hearthmoor
  reseed(19); P('M 952 548 Q 966 538 984 548 L 980 566 L 954 566 Z', '#8d86a8'); fall(968, 550, 616, 8); for (const [x, y, k] of [[950, 556, 1], [990, 558, .9], [948, 612, 1.2], [992, 610, 1]]) rock(x, y, k, '#8f8a9c'); for (const [x, y, r] of [[936, 566, 13], [1002, 570, 14], [934, 610, 15]]) blob(x, y, r, '#557f5c');
  const river = 'M 962 610 C 1000 640 930 662 940 690 C 952 724 900 738 872 768 C 848 796 880 820 850 852 L 934 852 C 956 818 918 800 936 776 C 958 748 1000 728 978 692 C 964 668 1022 644 978 608 Z';
  P(river, grad(0, 610, 0, 852, [[0, '#d8ece4'], [.5, '#72b4bc'], [1, '#3a92a8']])); S(river, '#e8d6a8', 3.4);
  reseed(14); for (let i = 0; i < 46; i++) { const t = R(), y = 618 + t * 228, x = 966 - t * 76 + Math.sin(t * 9) * 16; line([[x + R(-10, 10), y], [x + R(-2, 18), y]], '#f2fffa', 1.3, .7); }
  cloud(968, 612, 52, '#f4fbff', .7, '#cfe4ea');
  // bridges
  for (const [x, y, w] of [[954, 668, 74], [906, 772, 96]]) { P(`M ${x - w / 2} ${y + 10} Q ${x} ${y - 24} ${x + w / 2} ${y + 10} L ${x + w / 2 - 12} ${y + 12} Q ${x} ${y - 8} ${x - w / 2 + 12} ${y + 12} Z`, '#c9b4b0'); S(`M ${x - w / 2} ${y + 10} Q ${x} ${y - 24} ${x + w / 2} ${y + 10}`, '#f2e0cc', 3); for (let t = .1; t < 1; t += .16) { const px = x - w / 2 + w * t, py = y + 10 - 68 * t * (1 - t); line([[px, py], [px, py - 8]], '#8a6a70', 1.8); } }
}
function paths() {
  haze('#000000', 0); g.setLineDash([11, 6]);
  // one road through the lands
  for (const d of ['M 420 462 C 500 500 420 560 470 588 C 520 622 440 640 480 690 C 520 730 450 790 444 800', 'M 470 590 C 540 640 600 590 690 658', 'M 756 640 C 830 700 880 640 954 660 C 1020 668 1040 700 1100 708', 'M 1330 684 C 1400 680 1420 640 1500 656', 'M 906 768 C 830 790 700 760 560 830', 'M 1140 790 C 1200 830 1330 800 1420 868']) S(d, '#f6dcae', 3.6, .78);
  g.setLineDash([]);
}
function lowland() {
  // meadow that joins Lantern, the river and the harbour
  haze('#000000', 0);
  const f = ridge([[380, 850], [460, 752], [560, 716], [660, 722], [760, 700], [860, 690], [960, 724], [1060, 760], [1200, 800], [1340, 800], [1420, 830], [1480, 870]]);
  land(f, SEA + 2, '#a4bc60', '#5a8a58', 130, .4);
  reseed(15); flecks(f, 470, 1420, 6, 100, 700, '#d8d878', 5, .5); flecks(f, 470, 1420, 10, 120, 400, '#40704c', 5, .5);
  // sandy shore
  P('M 520 852 Q 600 826 700 838 Q 800 846 860 840 L 850 852 Z', '#ecd0a0'); P('M 934 852 L 926 840 Q 1040 828 1140 838 Q 1260 822 1340 832 Q 1390 838 1420 852 Z', '#ecd0a0');
  for (const [x, y, s] of [[622, 758, 1.15], [646, 766, .9], [600, 772, .85], [780, 742, 1], [806, 752, 1.25], [520, 786, .9]]) tree(x, y, s, pick(['#6d9a48', '#578a54', '#a8a444']));
  for (const [x, y] of [[700, 770], [716, 778], [560, 750]]) cypress(x, y, 36);
  for (const [x, y, s] of [[676, 812, 1], [740, 824, .8], [1090, 824, 1.1], [1256, 816, .9]]) rock(x, y, s);
  flowers(540, 730, 290, 90, 80, ['#fff4e0', '#f2a0b0', '#ffd75a', '#c8a0f0']); flowers(960, 800, 420, 30, 50, ['#fff4e0', '#f2a0b0', '#ffd75a']);
  for (let i = 0; i < 60; i++) { const x = R(540, 1380); tuft(x, R(Math.max(f(x) + 16, 750), 836), R(.8, 1.3), pick(['#4f8048', '#7aa04c'])); }
}
function harbour() {
  haze('#000000', 0);
  sailboat(580, 846, .95); sailboat(690, 842, .7, { col: '#f0b050', hull: '#8a4a60', flip: -1 }); rowboat(470, 848, 1, '#c8494f'); rowboat(640, 852, .8, '#d69a48'); sailboat(1150, 845, .6, { col: '#4f8a96', hull: '#a8505a' });
  rowboat(1016, 848, .85, '#3f6a8a'); person(1016, 846, .7, '#c8494f');
  for (const x of [1210, 1232, 1252]) { line([[x, 852], [x, 826]], '#5f8a48', 1.6); ell(x, 828, 2.2, 7, '#8a5a44'); }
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
  seaBack(); g.save(); g.translate(0, -52); palmOasis(); g.restore(); northPass(); lanternValley(); hearthmoor(); lowland(); links(); paths(); bay(); underwater(); harbour(); wildwood();
  // one light: warm wash from the low sun, gentle vignette
  g.save(); g.globalCompositeOperation = 'soft-light'; glow(575, 335, 900, '#ffd890', .55); g.restore();
  const vg = g.createRadialGradient(960, 520, 640, 960, 520, 1220); vg.addColorStop(0, 'rgba(30,18,60,0)'); vg.addColorStop(1, 'rgba(30,18,60,.28)'); g.fillStyle = vg; g.fillRect(0, 0, 1920, 1080);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .13; g.drawImage(grain(cv.width, cv.height), 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  return cv.toDataURL('image/png');
}
