// ---------- extra building shapes (origin = base centre) ----------
function planks(col) { return (a, b, c, d) => { for (let X = a + 4; X < c; X += R(3.8, 5.4)) line([[X, b], [X + R(-.6, .6), d]], .9, dk(col, .55), .85); }; }
function courses(col, sx = 11, sy = 6) { return (a, b, c, d) => { for (let Y = b + sy, r = 0; Y < d; Y += sy, r++) { line([[a, Y], [c, Y]], .6, dk(col, .45), .65); for (let X = a + (r % 2) * sx / 2; X < c; X += sx) line([[X, Y], [X, Y + sy]], .6, dk(col, .45), .55); } }; }
function smoke(x, y, k = 1) { for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(235,240,255,${.6 - i * .12})`; path(ell(x + i * 4.5 * k, y - i * 8.5 * k, 3.6 + i * 1.8, 3 + i * 1.3)); g.fill(); } }
function lamplit(x, y, w, h, arch) { windowAt(x, y, w, h, true, arch); }

// Frostfjord: long bowed hall, side on, carved prows, turf under snow
function hall(x, y, w = 96) {
  const h = 17, wood = pick(['#8d5a38', '#7a4a30', '#99663e']);
  shadow(0 + x, y, w * .58, 6, .3);
  at(x, y, 0, 1, () => {
    const wall = [...bez([-w / 2, -h + 2], [-w * .2, -h - 5], [w * .2, -h - 5], [w / 2, -h + 2]), ...bez([w / 2 - 4, 0], [w * .2, 3], [-w * .2, 3], [-w / 2 + 4, 0])];
    P(wall, wood, { tex: planks(wood) });
    line(bez([-w / 2 + 3, -5], [-w * .2, -2], [w * .2, -2], [w / 2 - 3, -5]), 2, '#4a2c1c', .9);
    door(-6, 12, 15, '#4f2f1e'); P([[-9, -13], [0, -22], [9, -13]], '#c99a5c', { w: .9 });
    for (const X of [-w * .34, -w * .2, w * .15, w * .3]) { glow(X + 2.5, -9, 9, '255,185,70', .5); Q(X, -12, 5, 7, '#ffcf5e', { w: .9, shade: 0 }); }
    const ridge = bez([-w / 2 - 6, -h - 24], [-w * .24, -h - 36], [w * .24, -h - 36], [w / 2 + 6, -h - 24]);
    const eave = bez([w / 2 + 6, -h + 1], [w * .22, -h - 10], [-w * .22, -h - 10], [-w / 2 - 6, -h + 1]);
    P([...ridge, ...eave], '#6b7a3c', { ang: 1.45, sp: 2.6 });
    const edge = []; for (let i = eave.length - 1; i >= 0; i--) { const [X, Y] = eave[i]; edge.push([X * .97, Y - 6 - (i % 3 === 0 ? 0 : 2.5) + Math.sin(i * 1.9) * 1.4]); }
    P([...ridge, ...edge.reverse()], '#eef2fb', { ang: .25, sp: 3.6 });
    line(ridge, 2.6, '#5a3522', 1);
    Q(-w * .12, -h - 45, 7, 11, '#8a7a78', { w: .9 }); smoke(-w * .12 + 4, -h - 50, .8);
    for (const s of [-1, 1]) {
      line([[s * (w / 2 + 8), -h + 3], [s * (w / 2 - 8), -h - 33]], 3, '#5a3522', 1);
      line(bez([s * (w / 2 - 6), -h - 6], [s * (w / 2 + 2), -h - 24], [s * (w / 2 + 8), -h - 34], [s * (w / 2 + 15), -h - 36]), 3.4, '#5a3522', 1);
      P([[s * (w / 2 + 13), -h - 39], [s * (w / 2 + 21), -h - 38], [s * (w / 2 + 17), -h - 34], [s * (w / 2 + 13), -h - 33]], '#8a5432', { w: .9 });
    }
  });
}
function turfHut(x, y, w = 40) {
  const h = 17, wood = '#8a5838';
  shadow(x, y, w * .65, 5, .3);
  at(x, y, 0, 1, () => {
    P([[-w / 2, 0], [-w / 2, -h], [0, -h - w * .5], [w / 2, -h], [w / 2, 0]], wood, { tex: planks(wood) });
    door(-5, 10, 14, '#4f2f1e'); lamplit(-3.5, -h - w * .26, 7, 8, true);
    for (const s of [-1, 1]) { P([[0, -h - w * .5 - 4], [s * (w / 2 + 8), -h + 3], [s * (w / 2 + 3), -h + 8], [0, -h - w * .5 + 5]], '#eef2fb', { ang: s * .8 }); line([[0, -h - w * .5 + 6], [s * (w / 2 + 3), -h + 9]], 2.2, '#5a3522', 1); line([[s * 3, -h - w * .5 + 3], [-s * 8, -h - w * .5 - 13]], 2.4, '#5a3522', 1); }
  });
}
function stabbur(x, y) {
  shadow(x, y, 24, 5, .3);
  at(x, y, 0, 1, () => {
    for (const X of [-13, 0, 13]) Q(X - 2.5, -9, 5, 9, '#8b8494', { w: .8 });
    P(rect(-17, -30, 34, 22), '#a4472f', { tex: planks('#a4472f') }); door(-4, 8, 1, '#4f2f1e'); Q(-4, -24, 8, 16, '#5a3020', { w: .9 });
    P([[-24, -28], [0, -48], [24, -28], [20, -25], [0, -41], [-20, -25]], '#eef2fb');
  });
}
// Harbour
function tallHouse(x, y, wall, roof, w = 25) {
  shadow(x, y, w * .8, 5, .3);
  at(x, y, 0, 1, () => {
    const h = 44;
    P([[-w / 2, 0], [-w / 2, -h], [-w * .28, -h], [-w * .28, -h - 6], [-w * .12, -h - 6], [-w * .12, -h - 13], [w * .12, -h - 13], [w * .12, -h - 6], [w * .28, -h - 6], [w * .28, -h], [w / 2, -h], [w / 2, 0]], wall);
    line([[-w / 2 - 1, -h], [w / 2 + 1, -h]], 3, roof, 1); line([[-w * .15, -h - 13], [w * .15, -h - 13]], 3.4, roof, 1);
    door(-w * .34, 8, 13, '#4d6f96'); windowAt(w * .08, -13, 7, 8, true);
    for (const Y of [-28, -41]) for (const X of [-w * .34, w * .08]) windowAt(X, Y, 7, 9, rnd() < .5, true);
    Q(w * .18, -h - 16, 5, 10, '#a26a55', { w: .8 });
  });
}
function lHouse(x, y, wall, roof) {
  cottage(x + 11, y - 3, { w: 38, h: 20, wall, roof, gable: false, chim: true });
  cottage(x - 13, y + 3, { w: 24, h: 18, wall: lt(wall, .3), roof, gable: true, chim: false });
}
function shop(x, y, wall, aw) {
  shadow(x, y, 27, 5, .3);
  at(x, y, 0, 1, () => {
    P(rect(-20, -30, 40, 30), wall);
    P([[-23, -28], [-16, -43], [16, -43], [23, -28]], '#566f86', { tex: tiles('#566f86'), ang: 1.4 });
    Q(-16, -15, 17, 12, '#ffd36e', { w: .9, shade: 0 }); line([[-8, -15], [-8, -3]], .8); door(5, 10, 16, '#7b4f3a');
    P([[-20, -23], [19, -23], [23, -15], [-24, -15]], '#fbeccd', { w: .9, tex: () => { for (let X = -20; X < 22; X += 8) Q(X, -24, 4, 10, aw, { w: 0 }); } });
  });
}
function boatShed(x, y) {
  shadow(x, y, 27, 5, .3);
  at(x, y, 0, 1, () => {
    P([[-22, 0], [-22, -19], [0, -36], [22, -19], [22, 0]], '#b8503e', { tex: planks('#b8503e') });
    P([...ell(0, -9, 13, 13, 10, Math.PI, TAU), [13, 0], [-13, 0]], '#3b2740', { w: 1 });
    P([[-10, -7], [10, -7], [6, 0], [-6, 0]], '#e8c06a', { w: .9 });
    line([[-26, -17], [0, -38], [26, -17]], 4, '#fbf2e2', 1);
  });
}
// Lantern Valley
function twoStorey(x, y, w = 38) {
  shadow(x, y, w * .75, 6, .3);
  at(x, y, 0, 1, () => {
    const wall = '#f2e3c6';
    P(rect(-w / 2, -18, w, 18), wall); for (const X of [-w / 2, -w / 6, w / 6, w / 2]) line([[X, -18], [X, 0]], 1.8, '#8c3b2c');
    Q(-5, -14, 10, 14, '#6d3a2a'); lamplit(-w * .42, -13, 7, 8); lamplit(w * .26, -13, 7, 8);
    curvedRoof(0, -18, w + 6, 11);
    P(rect(-w * .33, -41, w * .66, 13), '#b64a36'); for (const X of [-w * .25, -3, w * .14]) lamplit(X, -39, 6, 8);
    curvedRoof(0, -40, w * .7, 17);
    lanternBall(-w / 2 - 3, -13, 2.8); lanternBall(w / 2 + 3, -13, 2.8);
  });
}
function teaHall(x, y, w = 62) {
  shadow(x, y, w * .62, 6, .3);
  at(x, y, 0, 1, () => {
    Q(-w / 2 - 4, -5, w + 8, 6, '#9b938f', { w: .9 });
    P(rect(-w / 2, -21, w, 16), '#5a2f28', { shade: 0 });
    for (let X = -w / 2 + 4; X < w / 2 - 6; X += 14) { lamplit(X, -19, 9, 11); }
    for (let X = -w / 2; X <= w / 2 + 1; X += w / 4) line([[X, -22], [X, -4]], 2.4, '#b9402e', 1);
    line([[-w / 2, -9], [w / 2, -9]], 1.6, '#d8a35a', 1);
    curvedRoof(0, -21, w + 8, 19, '#3f5a66');
    for (let X = -w / 2 + 7; X < w / 2; X += 16) lanternBall(X, -17, 2.4);
  });
}
function pavilion(x, y) {
  shadow(x, y, 24, 5, .3);
  at(x, y, 0, 1, () => {
    Q(-18, -5, 36, 6, '#aaa19b', { w: .9 });
    for (const X of [-14, -5, 5, 14]) line([[X, -5], [X, -23]], 2.6, '#b9402e', 1);
    line([[-15, -11], [15, -11]], 1.4, '#b9402e', 1);
    curvedRoof(0, -23, 38, 19, '#4a6a5a'); E(0, -45, 2.6, 3.2, '#e6b64a', { w: .8 });
  });
}
function wallGate(x, y) {
  shadow(x, y, 34, 5, .3);
  at(x, y, 0, 1, () => {
    for (const s of [-1, 1]) { P(rect(s * 34 - 14, -16, 28, 16), '#f0e4cc'); curvedRoof(s * 34, -16, 28, 7); }
    P(rect(-19, -25, 38, 25), '#a94232'); P([...ell(0, -10, 9, 9, 10, Math.PI, TAU), [9, 0], [-9, 0]], '#3b2430');
    curvedRoof(0, -25, 42, 17); lanternBall(-13, -16, 2.6); lanternBall(13, -16, 2.6);
  });
}
// Hearthmoor
function barn(x, y, w = 66) {
  shadow(x, y, w * .62, 6, .3);
  at(x, y, 0, 1, () => {
    P(rect(-w / 2, -18, w, 18), '#8c6440', { tex: planks('#8c6440') });
    P([...ell(0, -7, 10, 10, 10, Math.PI, TAU), [10, 0], [-10, 0]], '#4a2e20'); line([[-9, -12], [9, 0]], 1.4, '#c9a06a'); line([[9, -12], [-9, 0]], 1.4, '#c9a06a');
    lamplit(-w * .38, -13, 6, 7); lamplit(w * .3, -13, 6, 7);
    const top = [[-w / 2 - 8, -15], [-w / 2 + 3, -37], [-w * .2, -43], [w * .2, -43], [w / 2 - 3, -37], [w / 2 + 8, -15]];
    const straw = '#c99b3e';
    P([...top, [w * .2, -18], [0, -23], [-w * .2, -18]], straw, { tex: (a, b, c, d) => { for (let i = 0; i < w * 3; i++) { const X = R(a, c), Y = R(b, d); line([[X, Y], [X + R(-1, 1), Y + R(4, 8)]], .8, pick([dk(straw, .45), lt(straw, .5)]), .8); } } });
    line([[-w * .22, -43], [w * .22, -43]], 4, '#8a6224', 1);
  });
}
function dovecote(x, y) {
  shadow(x, y, 17, 4, .3);
  at(x, y, 0, 1, () => {
    P([[-12, 0], [-11, -30], [11, -30], [12, 0]], '#c3b5a2', { tex: courses('#c3b5a2', 8, 5) }); door(-4, 8, 11, '#5a3826');
    for (const [X, Y] of [[-6, -23], [3, -23], [-2, -16]]) Q(X, Y, 3, 3.5, '#3b2430', { w: .6, shade: 0 });
    P([[-17, -27], [-8, -42], [0, -50], [8, -42], [17, -27], [0, -31]], '#d9a43a', { ang: 1.57, sp: 2.4 }); line([[0, -50], [0, -56]], 1.6);
  });
}
// Palm Oasis
function domeHouse(x, y, w = 34) {
  shadow(x, y, w * .75, 5, .28);
  at(x, y, 0, 1, () => {
    const c = '#f3dfbc';
    P([...ell(0, -20, w * .34, w * .32, 14, Math.PI, TAU)], '#4fa7a8', { sp: 2.6 }); line([[0, -20 - w * .32], [0, -27 - w * .32]], 1.6);
    P(rect(-w / 2, -21, w, 21), c); door(-4.5, 9, 14, '#8a4a34');
    for (const X of [-w * .38, w * .2]) lamplit(X, -15, 6, 8, true);
    for (let X = -w / 2 + 3; X < w / 2 - 2; X += 8) Q(X, -25, 4, 4.5, c, { w: .8 });
  });
}
function windTower(x, y) {
  shadow(x, y, 25, 5, .28);
  at(x, y, 0, 1, () => {
    const c = '#e6bd85';
    P(rect(-4, -52, 17, 52), c); for (const X of [-1, 4, 9]) Q(X, -48, 2.8, 13, '#5a3020', { w: .6, shade: 0 });
    line([[-7, -52], [16, -52]], 3, dk(c, .25), 1); line([[-7, -33], [16, -33]], 2, dk(c, .25), 1);
    P(rect(-22, -23, 22, 23), lt(c, .25)); door(-16, 9, 14, '#3f8a94'); lamplit(3, -18, 6, 8, true);
  });
}
function arcade(x, y, w = 60) {
  shadow(x, y, w * .65, 5, .28);
  at(x, y, 0, 1, () => {
    const c = '#f0cf9c';
    P(rect(-w / 2, -26, w, 26), c);
    for (let i = 0; i < 4; i++) { const X = -w / 2 + 5 + i * (w - 10) / 4; P([...ell(X + 5.5, -10, 5, 6, 8, Math.PI, TAU), [X + 10.5, 0], [X + .5, 0]], '#7a4432', { w: .9 }); }
    for (let X = -w / 2 + 6; X < w / 2 - 4; X += 8) line([[X, -22], [X + 1, -19]], 2.4, '#8b5a3a', 1);
    P(rect(-w / 2 - 2, -30, w + 4, 5), '#d98f5a');
  });
}
// Cloudrest
function towerHouse(x, y, roof = '#7a62a8') {
  shadow(x, y, 16, 4, .3);
  at(x, y, 0, 1, () => {
    P([[-10, 0], [-9, -36], [9, -36], [10, 0]], '#f4e8cf'); door(-4, 8, 12, '#6d4430'); lamplit(-3.5, -30, 7, 9, true);
    P([[-13, -34], [0, -58], [13, -34]], roof, { tex: tiles(roof), ang: 1.4 }); line([[0, -58], [0, -66]], 1.4); P([[0, -66], [10, -63], [0, -60]], '#f2c94c', { w: .8 });
  });
}
function tent(x, y, col = '#e8a03c') {
  shadow(x, y, 20, 4, .3);
  at(x, y, 0, 1, () => { P([[-18, 0], [0, -27], [18, 0]], col, { ang: 1.3, tex: () => { for (const X of [-12, -4, 4, 12]) line([[0, -27], [X, 0]], 2, '#fbeac2', .9); } }); P([[-5, 0], [0, -13], [5, 0]], '#4a2a30', { w: .9 }); line([[0, -27], [0, -33]], 1.4); });
}
// ---------- glass habitats under water ----------
function ledge(x, y, w) {
  const p = [[x - w / 2 - 6, y], [x - w * .2, y - 3], [x + w * .25, y - 1], [x + w / 2 + 8, y + 1], [x + w * .42, y + 12], [x + w * .2, y + 14], [x + w * .1, y + 24], [x - w * .16, y + 16], [x - w * .34, y + 19], [x - w * .44, y + 9]];
  P(p, '#5d6684', { ang: 1.3, sp: 3 }); line(p.slice(0, 4), 3, '#8fa6a0', .95);
  for (let i = 0; i < 4; i++) coral(x - w * .45 + R(0, w * .9), y + R(6, 14), R(6, 11));
}
function glass(shape, hi) {
  g.save(); path(shape); g.fillStyle = 'rgba(170,230,255,.28)'; g.fill(); g.restore();
  ink(shape, 3.2, '#c6f3fb', true, .95); ink(shape, 1, '#1d4f6a');
  for (const h of hi) { line(h, 3.2, '#ffffff', .85); }
}
function room(shape, draw) {
  const [a, b, c, d] = bbox(shape);
  glow((a + c) / 2, (b + d) / 2, (c - a) * .85, '255,215,130', .4);
  g.save(); path(shape); g.clip(); const gr = g.createLinearGradient(0, b, 0, d); gr.addColorStop(0, '#f8dc9c'); gr.addColorStop(1, '#eaa96c'); g.fillStyle = gr; g.fillRect(a, b, c - a, d - b); hatch(a, b, c, d, -.9, 3.6, '#c9804e', .35, 1.1); draw(a, b, c, d); g.restore();
}
function resident(x, y, s = .9) { person(x, y, s); }
function pot(x, y, r = 4) { Q(x - r, y - r, r * 2, r, '#b8603e', { w: .7 }); P(scallop(x, y - r * 2, r * 1.5, r * 1.3, 6, .3), '#4f9a4a', { w: .7 }); }
function bed(x, y) { Q(x, y - 6, 17, 6, '#6f86c0', { w: .7 }); E(x + 4, y - 7.5, 3.5, 2.5, '#fbf3e4', { w: .6 }); line([[x, y], [x, y - 11]], 1.8, '#7a4a30'); }
function table(x, y) { line([[x, y], [x, y - 8]], 2, '#7a4a30', 1); line([[x - 7, y - 8], [x + 7, y - 8]], 2.6, '#7a4a30', 1); E(x - 2, y - 11, 2, 2, '#f4f0e8', { w: .6 }); line([[x + 4, y - 9], [x + 4, y - 13]], 1.2); glow(x + 4, y - 14, 8, '255,200,90', .8); }
// long capsule: two rooms side by side
function capsule(x, y, w, h) {
  for (const X of [-w * .3, w * .3]) Q(x + X - 4, y + h / 2 - 3, 8, 12, '#7b86a6', { w: .9 });
  const shp = [...ell(x - w / 2 + h / 2, y, h / 2, h / 2, 12, Math.PI / 2, Math.PI * 1.5), ...ell(x + w / 2 - h / 2, y, h / 2, h / 2, 12, -Math.PI / 2, Math.PI / 2)];
  room(shp, () => { const f = y + h * .3; Q(x - w / 2, f, w, h, '#a8683f', { w: .8 }); line([[x - 4, y - h / 2], [x - 4, f]], 2.4, '#a8683f', 1); bed(x - w * .36, f); pot(x - w * .12, f); table(x + w * .17, f); resident(x + w * .05, f); resident(x + w * .3, f, .75); for (const X of [-.2, .26]) E(x + X * w, y - h * .14, 5, 5, '#8fd6ea', { w: 1.4 }); });
  glass(shp, [bez([x - w * .42, y - h * .14], [x - w * .34, y - h * .38], [x - w * .2, y - h * .4], [x - w * .06, y - h * .4])]);
  for (const X of [-w * .22, w * .22]) line([[x + X, y - h / 2], [x + X, y + h / 2]], 2, '#e0906a', .9);
}
// stacked domes: three storeys
function stack(x, y, r) {
  Q(x - r * .8, y - 3, r * 1.6, 9, '#7b86a6', { w: .9 });
  const tiers = [[y, r, r * .72], [y - r * .68, r * .72, r * .62], [y - r * 1.26, r * .46, r * .5]];
  tiers.forEach(([Y, rx, ry], i) => {
    const shp = ell(x, Y, rx, ry, 20, Math.PI, TAU);
    room(shp, () => { Q(x - rx, Y - 5, rx * 2, 8, i % 2 ? '#8a9a5a' : '#a8683f', { w: .8 }); if (i === 0) { table(x - rx * .4, Y - 5); resident(x + rx * .2, Y - 5); pot(x + rx * .62, Y - 5); } else if (i === 1) { bed(x - rx * .55, Y - 5); resident(x + rx * .4, Y - 5, .75); } else { line([[x - 2, Y - 8], [x + 9, Y - 17]], 3.4, '#5a5a8a', 1); resident(x - 5, Y - 5, .65); } });
    glass(shp, [ell(x, Y, rx * .78, ry * .78, 10, Math.PI * 1.12, Math.PI * 1.36)]);
    line([[x - rx - 2, Y], [x + rx + 2, Y]], 3.6, '#e0906a', 1);
  });
  line([[x, y - r * 1.76], [x, y - r * 2]], 2, '#e0906a', 1); E(x, y - r * 2 - 3, 3, 3, '#ffe27a', { w: .7 }); glow(x, y - r * 2 - 3, 14, '255,230,130', .8);
}
function pod(x, y, r, what = 0, stalk = 24) {
  line(bez([x, y + r], [x - 5, y + r + stalk * .4], [x + 5, y + r + stalk * .7], [x, y + r + stalk]), 4.5, '#6d7596', 1);
  const shp = ell(x, y, r, r, 28);
  room(shp, () => { const f = y + r * .45; Q(x - r, f, r * 2, r, what === 1 ? '#7a5a3a' : '#a8683f', { w: .8 }); if (what === 0) { resident(x - r * .25, f, .85); pot(x + r * .4, f, 3.5); } else if (what === 1) { for (let X = -r * .6; X <= r * .6; X += r * .4) { pot(x + X, f, 3.4); E(x + X + 2, f - 12, 1.6, 1.6, '#e8503a', { w: 0 }); } resident(x + r * .05, f - 2, .7); } else { bed(x - r * .6, f); E(x + r * .32, y - r * .15, 3, 3, '#ffe27a', { w: .6 }); } });
  glass(shp, [ell(x, y, r * .76, r * .76, 10, Math.PI * 1.1, Math.PI * 1.4)]);
  line(ell(x, y + r * .45, r * .9, 3, 12, 0, Math.PI), 2.6, '#e0906a', 1); Q(x - 4, y - r - 5, 8, 6, '#e0906a', { w: .8 });
}
function pipe(p0, p1, p2, p3) {
  const p = bez(p0, p1, p2, p3, 22); line(p, 10, '#1f5470', .95); line(p, 7.5, '#a9e2ee', .95); line(p.map(([X, Y]) => [X, Y - 2]), 1.8, '#ffffff', .9);
  for (const i of [0, 6, 11, 16, 22]) { const [X, Y] = p[i], [U, V] = p[i === 22 ? 21 : i + 1], a = Math.atan2(V - Y, U - X) + Math.PI / 2; line([[X - Math.cos(a) * 6, Y - Math.sin(a) * 6], [X + Math.cos(a) * 6, Y + Math.sin(a) * 6]], 3, '#e0906a', 1); }
}
function sub(x, y) {
  at(x, y, -.08, 1, () => {
    for (let i = 0; i < 6; i++) ink(ell(-40 - i * 8, -2 - i * 3, 2 + i % 3, 2 + i % 3, 8), 1, '#dffaff');
    P([[-22, -2], [-32, -12], [-32, 10]], '#d9603c'); P(ell(0, 0, 26, 14), '#f2c63c'); Q(-6, -23, 16, 11, '#f2c63c'); line([[3, -23], [3, -31], [9, -31]], 2.4, '#8a6a20', 1);
    for (const X of [-8, 6]) { E(X, -1, 5.2, 5.2, '#bfeaf4', { w: 1.6 }); } E(6, 0, 2.2, 2.4, '#f3c9a0', { w: .6 });
  });
}
