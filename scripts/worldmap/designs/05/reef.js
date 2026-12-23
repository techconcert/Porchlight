// ---------- Kelp Hollow reef town ----------
function ledge(x, y, w, h, c) {
  const top = [[x - w / 2, y + 6], [x - w * .34, y - 5], [x - w * .08, y - 1], [x + w * .18, y - 7], [x + w * .4, y - 2], [x + w / 2, y + 8]];
  paint(rough(spline([...top, [x + w * .42, y + h * .55], [x + w * .2, y + h * .5], [x + w * .1, y + h], [x - w * .12, y + h * .7], [x - w * .34, y + h * .85], [x - w * .46, y + h * .35]], true, 5), 2), c, { ang: 1.3, tex: .34, edge: 2 });
  paint(spline([...top, [x + w * .24, y + 9], [x - w * .04, y + 13], [x - w * .3, y + 8]], true, 5), mix(c, '#e8b7a0', .4), { tex: .3, edge: 1.4 });
  line(spline(top, false), '#f0cfae', 3.4);
  for (let i = 0; i < w / 6; i++) { const px = x + R(-.42, .42) * w, py = y + R(-1, 9); dot(px, py, R(1.2, 3.4), pick(['#e8b7a0', '#4a3658', C.coral, C.moss]), R(1, 2.2)); }
  for (let i = 0; i < 3; i++) { const px = x + R(-.35, .35) * w; paint([[px - R(10, 20), y + h * .34], [px + R(8, 18), y + h * .3], [px + R(2, 8), y + h * .55], [px - 8, y + h * .5]], alpha(C.navy, .35), { tex: 0, edge: 2 }); }
  for (let i = 0; i < w / 14; i++) { const px = x + R(-.4, .4) * w, py = y + R(16, h * .7); line([[px, py], [px + R(-6, 9), py + R(3, 12)]], alpha(C.navy, .5), R(1.2, 2.6)); }
}
function swimmer(x, y, c) { person(x, y, c, .95); }
function habitat(pathFn, box, floors, collarY, collarW) {
  const [bx, by, bw, bh] = box, p = pathFn(), cx = bx + bw / 2;
  g.save(); g.globalCompositeOperation = 'screen'; const hl = g.createRadialGradient(cx, by + bh / 2, 4, cx, by + bh / 2, Math.max(bw, bh) * .85); hl.addColorStop(0, 'rgba(255,214,130,.55)'); hl.addColorStop(1, 'rgba(255,214,130,0)'); g.fillStyle = hl; g.fillRect(bx - bw, by - bh, bw * 3, bh * 3); g.restore();
  g.save(); g.clip(p);
  const gr = g.createLinearGradient(0, by, 0, by + bh); gr.addColorStop(0, '#d9ead0'); gr.addColorStop(.55, '#ffe2a6'); gr.addColorStop(1, '#e9ac7c'); g.fillStyle = gr; g.fillRect(bx, by, bw, bh);
  floors.forEach((fy, fi) => {
    const room = fi + 1 < floors.length ? fy - floors[fi + 1] : fy - by;
    for (let x = bx + 8, i = 0; x < bx + bw - 8; x += R(17, 25), i++) {
      const what = (i + fi * 2) % 5;
      if (what === 0) { const lw = R(11, 15); rect(x, fy - Math.min(20, room * .6), lw, Math.min(20, room * .6), C.teal2, { tex: 0 }); for (let j = 4; j < Math.min(20, room * .6) - 2; j += 5) for (let q = 2; q < lw - 2; q += 3) line([[x + q, fy - j], [x + q, fy - j - 3]], pick([C.coral, C.cream, C.gold, C.sage]), 2); }
      else if (what === 1 || what === 3) person(x + 5, fy - 1, pick([C.coral, C.teal2, C.plum]), Math.min(1.15, room / 26));
      else if (what === 2) { rect(x, fy - 9, 15, 3, C.wood, { tex: 0 }); line([[x + 3, fy - 7], [x + 3, fy]], C.wood, 1.8); line([[x + 12, fy - 7], [x + 12, fy]], C.wood, 1.8); dot(x + 6, fy - 12, 2.6, C.coral); line([[x + 11, fy - 9], [x + 11, fy - 15]], C.wood2, 1.2); dot(x + 11, fy - 17, 3.5, C.cream, 2.6); }
      else { rect(x + 2, fy - 8, 9, 8, C.coral2, { tex: 0 }); for (let q = 0; q < 5; q++) line([[x + 6, fy - 8], [x + R(-1, 14), fy - R(14, Math.max(15, room * .7))]], pick([C.green, C.moss]), 2.2); }
    }
    const px = bx + bw * (fi % 2 ? .36 : .64); rect(px, fy - room, 3, room, C.teal2, { tex: 0 }); flat([[px + 3, fy - room + 3], [px + 15, fy - room + 3], [px + 5, fy - room * .45]], alpha(pick([C.coral, C.plum, C.teal3]), .85));
    line([[bx, fy + 1], [bx + bw, fy + 1]], C.wood, 4); line([[bx, fy - 1.5], [bx + bw, fy - 1.5]], lit(C.wood, .4), 1);
    const lx = bx + bw * (.3 + .4 * (fi % 2)); line([[lx, fy - room + 2], [lx, fy - room + 9]], C.wood2, 1); dot(lx, fy - room + 11, 3.2, C.glow);
  });
  g.fillStyle = 'rgba(40,110,130,.2)'; g.fillRect(bx + bw * .72, by, bw, bh);
  g.restore();
  g.lineCap = 'round';
  g.strokeStyle = C.teal2; g.lineWidth = 6; g.stroke(p); g.strokeStyle = alpha(C.cream, .95); g.lineWidth = 2.4; g.stroke(p);
  g.save(); g.clip(p);
  for (const k of [.28, .72]) line(spline([[bx + bw * k, by + bh], [bx + bw * (k < .5 ? k - .06 : k + .06), by + bh * .45], [bx + bw * (k * .5 + .25), by]], false), alpha(C.cream, .55), 1.6);
  line(spline([[bx + bw * .1, by + bh * .6], [bx + bw * .16, by + bh * .24], [bx + bw * .38, by + bh * .09]], false), alpha('#ffffff', .85), 5);
  g.restore();
  // metal collar bolted to the rock
  paint([[cx - collarW / 2, collarY - 4], [cx + collarW / 2, collarY - 4], [cx + collarW * .44, collarY + 8], [cx - collarW * .44, collarY + 8]], '#3b6f76', { tex: .2 });
  line([[cx - collarW / 2, collarY - 4], [cx + collarW / 2, collarY - 4]], C.tealL, 2.4);
  for (let x = cx - collarW * .38; x < cx + collarW * .4; x += 11) dot(x, collarY + 2, 1.7, C.gold);
}
const domeHab = (cx, base, r, hh, floors) => habitat(() => { const p = new Path2D(); p.moveTo(cx - r, base); p.bezierCurveTo(cx - r * 1.04, base - hh * .72, cx - r * .62, base - hh, cx, base - hh); p.bezierCurveTo(cx + r * .62, base - hh, cx + r * 1.04, base - hh * .72, cx + r, base); p.closePath(); return p; }, [cx - r, base - hh, r * 2, hh], floors, base, r * 2.14);
const capsuleHab = (cx, base, w, hh, floors) => habitat(() => { const p = new Path2D(); p.roundRect(cx - w / 2, base - hh, w, hh, [hh * .5, hh * .5, hh * .3, hh * .3]); return p; }, [cx - w / 2, base - hh, w, hh], floors, base, w * .72);
const podHab = (cx, base, r) => { habitat(() => { const p = new Path2D(); p.arc(cx, base - r * .9, r, 0, TAU); return p; }, [cx - r, base - r * 1.9, r * 2, r * 2], [base - r * .45], base, r * 1.2); };
function tubeway(a, c1, c2, b) {
  const p = new Path2D(); p.moveTo(...a); p.bezierCurveTo(...c1, ...c2, ...b);
  g.lineCap = 'round'; g.strokeStyle = C.teal2; g.lineWidth = 16; g.stroke(p); g.strokeStyle = '#a5d6c6'; g.lineWidth = 11.5; g.stroke(p); g.strokeStyle = '#ffe7ae'; g.lineWidth = 4.5; g.stroke(p);
  g.save(); g.lineCap = 'butt'; g.setLineDash([3, 15]); g.strokeStyle = '#3b6f76'; g.lineWidth = 17; g.stroke(p); g.restore();
  g.save(); g.translate(0, -4); g.strokeStyle = alpha(C.cream, .85); g.lineWidth = 1.6; g.stroke(p); g.restore();
}
function sub(x, y, s, flip) {
  at(x, y, s, () => {
    g.save(); g.globalCompositeOperation = 'screen'; const gr = g.createLinearGradient(30, 0, 110, 12); gr.addColorStop(0, 'rgba(255,230,150,.7)'); gr.addColorStop(1, 'rgba(255,230,150,0)'); g.fillStyle = gr; g.fill(poly([[30, -2], [115, -12], [115, 34]])); g.restore();
    shape('M-30 -2 L-42 -13 L-42 13 L-30 6Z', C.coral2, [-44, -14, 16, 28], { n: 4 });
    shape('M-34 1 C-30 -20 22 -22 34 -3 Q37 3 32 9 C18 22 -28 20 -34 1Z', C.gold, [-36, -20, 74, 40], { n: 40 });
    shape('M-12 -14 L-9 -27 L10 -27 L14 -14Z', C.ochre, [-12, -28, 28, 16], { n: 6 }); line([[2, -27], [2, -37], [10, -37]], C.ochre2, 3);
    for (const k of [-18, -2, 14]) { dot(k, 0, 6.2, C.wood2); dot(k, 0, 4.6, C.tealL); dot(k + 1, 1, 2.4, '#e8b490'); }
    line([[-28, 10], [28, 10]], C.ochre2, 2);
  }, flip);
}
function anemone(x, y, s, c) { for (let i = -5; i <= 5; i++) { const ex = x + i * 3.2 * s + R(-2, 2), ey = y - (15 - Math.abs(i)) * s; line(spline([[x + i * s, y], [x + i * 2.6 * s, y - 8 * s], [ex, ey]], false), c, 2.4 * s); dot(ex, ey, 1.7 * s, lit(c, .45)); } }
function fanCoral(x, y, s, c) { const P = []; for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; P.push([x + Math.cos(a) * 22 * s * R(.85, 1.1), y - 4 + Math.sin(a) * 27 * s * R(.85, 1.1)]); } paint([...P, [x + 3, y], [x - 3, y]], alpha(c, .8), { tex: 0, edge: .5 }); for (const q of P) line(spline([[x, y], [(x + q[0]) / 2 + R(-4, 4), (y + q[1]) / 2], q], false), dim(c, .3), 1.3); }
function kelpHollow() {
  const zone = S([[742, 838], [812, 776], [900, 752], [1008, 744], [1096, 770], [1166, 836], [1150, 920], [1200, 1000], [1190, 1110], [960, 1130], [756, 1110], [706, 1010], [760, 928]]);
  const zp = rough(zone, 6, 10);
  // soft edged water: the shallows melt into the sea
  const p = poly(zp);
  const gr = g.createLinearGradient(0, 750, 0, 1080); gr.addColorStop(0, '#368e8c'); gr.addColorStop(.3, '#3d9995'); gr.addColorStop(.66, '#2a5e73'); gr.addColorStop(1, '#3a2c55'); g.save(); g.filter = 'blur(20px)'; g.fillStyle = gr; g.fill(p); g.restore();
  for (let i = 0; i < 520; i++) { const a = R(2.6, 6.8), q = R(.82, 1.18), x = 948 + Math.cos(a) * 222 * q, y = 930 + Math.sin(a) * 172 * q, len = R(26, 74); line(spline([[x - len / 2, y], [x, y - R(-2, 3)], [x + len / 2, y]], false), alpha(pick(y < 860 ? [C.teal, C.teal, C.teal3, C.teal2] : [C.teal, C.teal2, '#2a5e73']), R(.18, .42) * (1.2 - Math.abs(q - 1) * 2)), R(2, 6)); }
  g.save(); g.clip(p);
  for (let i = 0; i < 190; i++) { const x = R(740, 1140), y = R(800, 1085), t = (y - 750) / 330; const c = mix(t < .5 ? C.teal3 : C.teal2, C.plum2, Math.max(0, t - .45) * 1.6); line(spline([[x, y], [x + R(16, 30), y - R(-3, 5)], [x + R(40, 70), y]], false), alpha(rnd() < .5 ? lit(c, .2) : dim(c, .2), .35), R(3, 9)); }
  g.globalCompositeOperation = 'screen'; for (const [x, w] of [[790, 34], [872, 18], [952, 46], [1054, 22], [1112, 38]]) { const l = g.createLinearGradient(0, 750, 0, 1010); l.addColorStop(0, 'rgba(220,250,200,0)'); l.addColorStop(.3, 'rgba(220,250,200,.16)'); l.addColorStop(1, 'rgba(220,250,200,0)'); g.fillStyle = l; g.fill(poly([[x, 750], [x + w, 750], [x - 26 + w * .4, 1010], [x - 70, 1010]])); } g.globalCompositeOperation = 'source-over';
  // far reef in the haze
  for (const [x, y, h] of [[746, 990, 150], [770, 930, 90], [1130, 960, 130], [1160, 1000, 160], [1000, 830, 50], [880, 830, 56], [1105, 900, 80]]) kelp(x, y, h, '#2f6f6a');
  g.restore();
  ledge(832, 888, 150, 82, '#6a4d6e'); ledge(1102, 874, 118, 76, '#735070');
  for (const [x, y, h] of [[756, 1040, 150], [782, 1064, 110], [1150, 1060, 170], [1176, 1030, 120], [880, 868, 66], [1150, 880, 70], [770, 890, 70]]) kelp(x, y, h, pick([C.green, C.moss, '#8a8f3c']));
  ledge(962, 952, 206, 88, '#5e4668');
  tubeway([838, 866], [870, 880], [862, 930], [904, 934]);
  tubeway([1096, 852], [1050, 862], [1076, 930], [1012, 932]);
  domeHab(820, 884, 46, 76, [878, 845]);
  podHab(894, 868, 20);
  podHab(1110, 870, 29);
  ledge(820, 1022, 130, 66, '#4d3a62'); ledge(1066, 1008, 190, 74, '#54406a');
  tubeway([930, 940], [880, 960], [878, 1000], [826, 990]);
  tubeway([996, 940], [1050, 940], [1030, 980], [1050, 970]);
  tubeway([830, 994], [880, 1070], [960, 1000], [1010, 996]);
  domeHab(962, 946, 68, 118, [938, 904, 870]);
  domeHab(964, 838, 22, 24, [834]);
  capsuleHab(1052, 992, 138, 58, [984]);
  podHab(814, 1010, 31);
  for (const [x, y, s, c] of [[776, 894, 1, C.coral], [878, 896, .7, C.gold], [1146, 882, .9, C.coral], [888, 962, 1, C.pink], [1040, 958, .8, C.coral], [758, 1052, 1.3, C.coral], [858, 1048, 1, C.gold], [960, 1064, 1.4, C.pink], [1156, 1038, 1.2, C.coral]]) coral(x, y, s, c);
  for (const [x, y, s, c] of [[920, 1062, 1.2, C.coral2], [1096, 1056, 1.4, C.plum], [772, 1070, 1, C.ochre2]]) fanCoral(x, y, s, c);
  for (const [x, y, s, c] of [[800, 1064, 1, C.pink], [1024, 1062, 1.2, C.coral], [872, 1022, .8, C.gold], [1036, 884, .7, C.pink]]) anemone(x, y, s, c);
  for (const [x, y, r, c] of [[890, 1072, 18, C.ochre], [994, 1076, 13, C.coral], [1130, 1074, 20, C.plum], [1060, 1074, 11, C.ochre2], [880, 946, 10, C.ochre]]) brain(x, y, r, c);
  for (const [x, y, h] of [[1138, 1096, 130], [744, 1096, 120], [922, 1096, 64]]) kelp(x, y, h, pick([C.moss, '#8a8f3c']));
  sub(1062, 796, .82, true);
  turtle(866, 782, .85, false);
  for (const [x, y, s, c, f] of [[1014, 868, .75, C.gold, true], [1032, 878, .6, C.gold, true], [1040, 862, .65, C.gold, true], [760, 800, .7, C.coral, false], [778, 812, .55, C.coral, false], [920, 990, .8, C.coral, false], [940, 1030, .65, C.cream2, false], [958, 1022, .55, C.cream2, false], [1150, 946, .8, C.coral, true], [766, 962, .7, C.gold, false]]) fish(x, y, s, c, f);
  for (const [x, y] of [[896, 830], [1108, 820], [1070, 930], [806, 940], [1020, 790]]) for (let i = 0; i < 5; i++) { g.strokeStyle = alpha(C.cream, .85); g.lineWidth = 1.2; g.beginPath(); g.arc(x + R(-5, 5), y - i * 9, 1.4 + i * .45, 0, TAU); g.stroke(); }
}
