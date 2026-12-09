// R9-WP-06 (#126): the picker's placeholder art for the eight coming soon worlds, painted on a canvas in each world's palette (docs/specs/r9-requirements.md) and saved as webp at 1x (480x270) and 2x
// (960x540) under public/art/worlds/. Original art, rounded shapes only. Run: CHROME_PATH=/path/to/chromium node scripts/world-art.mjs [outDir]   (also writes /tmp/world-art-sheet.png for review)
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const out = process.argv[2] ?? 'public/art/worlds';
fs.mkdirSync(out, { recursive: true });

/** Runs in the page: paints world `id` and returns { w2x, w1x } as base64 webp. */
function paint(id, label) {
  const W = 960, H = 540;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  let s = 1234567;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const grad = (y0, y1, stops, x0 = 0, x1 = 0) => { const l = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, col]) => l.addColorStop(t, col)); return l; };
  const fillAll = (f) => { g.fillStyle = f; g.fillRect(0, 0, W, H); };
  const circ = (x, y, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const ell = (x, y, rx, ry, f, rot = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
  const rr = (x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const glow = (x, y, r, col, a = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col); q.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1; };
  /** A rolling ridge: smooth sum of sines, filled down to the bottom. */
  const ridge = (base, amp, f, ph, fill, k = 2) => { g.fillStyle = fill; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 6) g.lineTo(x, base - amp * (Math.sin(x * f + ph) * 0.6 + Math.sin(x * f * 2.1 + ph * 1.7) * 0.28 * k / 2 + 0.5)); g.lineTo(W, H); g.fill(); };
  const lineW = (w, col) => { g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; };
  const stars = (n, ymax, a = 0.8) => { for (let i = 0; i < n; i++) { g.globalAlpha = a * (0.3 + rnd() * 0.7); circ(rnd() * W, rnd() * ymax, 0.8 + rnd() * 1.6, '#fff'); } g.globalAlpha = 1; };
  const cloud = (x, y, sc, col, a = 1) => { g.globalAlpha = a; for (const [dx, dy, r] of [[0, 0, 34], [32, -10, 40], [70, 0, 32], [34, 14, 34], [-14, 10, 22], [92, 12, 22]]) circ(x + dx * sc, y + dy * sc, r * sc, col); g.globalAlpha = 1; };
  const tree = (x, y, h, trunk, leaf) => { rr(x - h * 0.05, y - h * 0.4, h * 0.1, h * 0.4, h * 0.05, trunk); circ(x, y - h * 0.62, h * 0.3, leaf); circ(x - h * 0.2, y - h * 0.5, h * 0.2, leaf); circ(x + h * 0.2, y - h * 0.5, h * 0.2, leaf); };
  const fir = (x, y, h, leaf, snow) => { for (let i = 0; i < 3; i++) { const w = h * (0.34 - i * 0.07), yy = y - h * (0.1 + i * 0.3); g.fillStyle = leaf; g.beginPath(); g.roundRect(x - w, yy - h * 0.34, 2 * w, h * 0.4, w * 0.7); g.fill(); if (snow) { g.fillStyle = snow; g.beginPath(); g.ellipse(x, yy - h * 0.3, w * 0.7, h * 0.07, 0, 0, 7); g.fill(); } } };
  const dome = (x, y, r, body, band, win) => { g.fillStyle = body; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.closePath(); g.fill(); rr(x - r * 1.12, y - 3, r * 2.24, r * 0.34, r * 0.17, band); for (const dx of [-0.45, 0, 0.45]) circ(x + dx * r, y - r * 0.4, r * 0.11, win); };
  const window_ = (x, y, w, h, col, glowCol) => { glow(x + w / 2, y + h / 2, Math.max(w, h) * 2.2, glowCol, 0.55); rr(x, y, w, h, Math.min(w, h) * 0.38, col); };
  const vignette = () => { const q = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.72); q.addColorStop(0, 'rgba(40,24,30,0)'); q.addColorStop(1, 'rgba(40,24,30,0.22)'); g.fillStyle = q; g.fillRect(0, 0, W, H); };
  const title = (t) => { g.fillStyle = grad(H - 130, H, [[0, 'rgba(40,24,30,0)'], [1, 'rgba(40,24,30,0.42)']]); g.fillRect(0, H - 130, W, 130); g.font = '700 26px ui-rounded, "SF Pro Rounded", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '5px'; g.fillStyle = 'rgba(40,24,30,0.28)'; g.fillText(t.toUpperCase(), W / 2 + 1, H - 40 + 2); g.fillStyle = 'rgba(255,248,236,0.9)'; g.fillText(t.toUpperCase(), W / 2, H - 40); g.letterSpacing = '0px'; };

  const worlds = {
    reddust() {
      fillAll(grad(0, H, [[0, '#14122a'], [0.45, '#3a2748'], [0.78, '#a4573f'], [1, '#e08a58']]));
      stars(90, 250);
      glow(700, 150, 230, 'rgba(242,184,160,0.45)');
      g.save(); g.translate(700, 150); g.rotate(-0.28); lineW(14, 'rgba(242,184,160,0.55)'); g.beginPath(); g.ellipse(0, 0, 150, 30, 0, 0, 7); g.stroke(); g.restore();
      const pl = g.createRadialGradient(670, 120, 10, 700, 150, 92); pl.addColorStop(0, '#fbd9c6'); pl.addColorStop(1, '#d58b78'); circ(700, 150, 88, pl);
      g.save(); g.translate(700, 150); g.rotate(-0.28); lineW(14, 'rgba(250,206,184,0.95)'); g.beginPath(); g.ellipse(0, 0, 150, 30, 0, 0.05, Math.PI - 0.05); g.stroke(); g.restore();
      ridge(400, 70, 0.006, 1, '#9b5440'); ridge(440, 60, 0.008, 3, '#b8644a'); ridge(480, 40, 0.01, 5, '#c9714a');
      rr(300, 372, 300, 18, 9, '#8E4B3A'); // tube
      dome(250, 390, 74, '#EDE6DA', '#3E8C8A', '#FFC86B'); dome(430, 400, 48, '#EDE6DA', '#3E8C8A', '#FFC86B'); dome(610, 392, 60, '#EDE6DA', '#3E8C8A', '#FFC86B');
      rr(520, 330, 8, 60, 4, '#EDE6DA'); circ(524, 326, 10, '#FFC86B');
      ridge(520, 26, 0.012, 2, '#8E4B3A');
      rr(660, 440, 110, 34, 15, '#EDE6DA'); rr(676, 428, 50, 22, 11, '#3E8C8A'); for (const x of [684, 715, 746]) { circ(x, 478, 14, '#4b3030'); circ(x, 478, 6, '#c9a79a'); }
      lineW(4, '#EDE6DA'); g.beginPath(); g.moveTo(752, 440); g.lineTo(770, 414); g.stroke(); circ(772, 411, 7, '#FFC86B');
    },
    kelp() {
      fillAll(grad(0, H, [[0, '#3f9bb0'], [0.35, '#1F6F8B'], [1, '#0E3A5B']]));
      g.globalCompositeOperation = 'screen'; for (let i = 0; i < 6; i++) { const x = 90 + i * 150 + rnd() * 40; g.fillStyle = grad(0, 360, [[0, 'rgba(200,255,245,0.26)'], [1, 'rgba(200,255,245,0)']]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 60, 0); g.lineTo(x + 130, 380); g.lineTo(x - 70, 380); g.fill(); } g.globalCompositeOperation = 'source-over';
      ridge(430, 50, 0.007, 2, '#16506e'); ridge(470, 36, 0.009, 4, '#c9bc9f'); ridge(498, 24, 0.012, 1, '#E8DCC0');
      for (const [x, h, col] of [[120, 250, '#4a7a3b'], [165, 200, '#5E8C4A'], [820, 260, '#4a7a3b'], [860, 190, '#5E8C4A'], [780, 160, '#6e9c58']]) { lineW(14, col); g.beginPath(); g.moveTo(x, 500); for (let t = 1; t <= 6; t++) g.lineTo(x + Math.sin(t * 1.2 + x) * 18, 500 - (h / 6) * t); g.stroke(); }
      // shell house + glass tubes
      rr(300, 420, 360, 22, 11, 'rgba(159,242,224,0.35)'); lineW(3, 'rgba(255,255,255,0.45)'); g.beginPath(); g.roundRect(300, 420, 360, 22, 11); g.stroke();
      const shell = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.quadraticCurveTo(x + r, y + r * 0.4, x, y + r * 0.45); g.quadraticCurveTo(x - r, y + r * 0.4, x - r, y); g.fill(); lineW(3, 'rgba(240,138,108,0.55)'); for (const a of [-0.6, 0, 0.6]) { g.beginPath(); g.moveTo(x, y + r * 0.4); g.lineTo(x + Math.sin(a) * r * 0.92, y - Math.cos(a) * r * 0.92); g.stroke(); } };
      shell(300, 440, 78, '#F5C6C0'); shell(660, 440, 62, '#F08A6C'); window_(285, 420, 26, 32, '#9FF2E0', '#9FF2E0'); window_(650, 424, 22, 28, '#9FF2E0', '#9FF2E0');
      ell(480, 380, 46, 20, '#F5C6C0'); circ(480, 372, 14, '#9FF2E0'); // pod sub
      // jellyfish
      for (const [x, y, r] of [[640, 170, 36], [300, 130, 26], [770, 290, 20]]) { glow(x, y, r * 2.8, '#9FF2E0', 0.45); g.fillStyle = 'rgba(159,242,224,0.85)'; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.quadraticCurveTo(x, y + r * 0.35, x - r, y); g.fill(); lineW(3, 'rgba(159,242,224,0.7)'); for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * r * 0.35, y + 4); g.quadraticCurveTo(x + k * r * 0.35 + 8, y + r * 0.9, x + k * r * 0.35 - 4, y + r * 1.6); g.stroke(); } }
      for (let i = 0; i < 30; i++) { g.globalAlpha = 0.25 + rnd() * 0.4; g.strokeStyle = '#d8fff6'; g.lineWidth = 1.6; g.beginPath(); g.arc(rnd() * W, rnd() * 380, 3 + rnd() * 9, 0, 7); g.stroke(); } g.globalAlpha = 1;
      ell(190, 470, 40, 16, '#F08A6C'); ell(210, 458, 26, 20, '#F08A6C'); ell(740, 478, 34, 14, '#F5C6C0');
    },
    lantern() {
      fillAll(grad(0, H, [[0, '#f0a98a'], [0.5, '#f8d3a4'], [0.85, '#fbe9c8'], [1, '#f6dcb8']]));
      glow(300, 250, 300, 'rgba(255,238,190,0.8)'); circ(300, 230, 46, '#fff3d0');
      ridge(330, 130, 0.006, 2.4, '#b9b7c4'); ridge(370, 110, 0.007, 4.4, '#9aa0b2'); ridge(420, 80, 0.009, 1, '#6e8a78');
      g.fillStyle = 'rgba(251,233,200,0.55)'; g.fillRect(0, 330, W, 70);
      ridge(480, 50, 0.011, 3.3, '#3F6B4A');
      // pagoda
      const px = 640, base = 470; rr(px - 56, base - 40, 112, 40, 8, '#F1E8D6'); rr(px - 56, base - 14, 112, 14, 6, '#4A3528');
      const tier = (y, w, h) => { rr(px - w / 2 + 8, y - h, w - 16, h, 6, '#F1E8D6'); for (const dx of [-0.34, 0, 0.34]) rr(px + dx * w - 4, y - h, 8, h, 3, '#C2412D'); g.fillStyle = '#3F4B5A'; g.beginPath(); g.moveTo(px - w * 0.78, y - h + 4); g.quadraticCurveTo(px - w * 0.3, y - h + 8, px - w * 0.22, y - h - 18); g.quadraticCurveTo(px, y - h - 30, px + w * 0.22, y - h - 18); g.quadraticCurveTo(px + w * 0.3, y - h + 8, px + w * 0.78, y - h + 4); g.quadraticCurveTo(px, y - h + 22, px - w * 0.78, y - h + 4); g.fill(); };
      tier(base - 40, 150, 56); tier(base - 108, 118, 50); tier(base - 168, 88, 44);
      rr(px - 3, base - 262, 6, 40, 3, '#C9A45C'); circ(px, base - 266, 7, '#C2412D');
      for (const dx of [-0.34, 0, 0.34]) window_(px + dx * 150 - 7, base - 78, 14, 24, '#FFB547', '#FFB547');
      // blossom + pines
      rr(188, 400, 12, 80, 6, '#4A3528'); for (const [dx, dy, r] of [[0, -90, 56], [-44, -60, 40], [46, -64, 42], [8, -120, 36]]) circ(194 + dx, 400 + dy, r, '#F4C3CF'); for (let i = 0; i < 14; i++) circ(120 + rnd() * 150, 330 + rnd() * 150, 3, '#fbe3e8');
      for (const [x, y, h] of [[420, 480, 110], [470, 485, 84], [850, 485, 120], [900, 490, 90]]) tree(x, y, h, '#4A3528', '#3F6B4A');
      // floating lanterns
      for (const [x, y, r] of [[470, 150, 20], [540, 100, 16], [760, 120, 22], [840, 200, 15], [400, 90, 13], [610, 200, 12]]) { glow(x, y, r * 3.4, '#FFB547', 0.55); rr(x - r * 0.8, y - r, r * 1.6, r * 2, r * 0.7, '#C2412D'); rr(x - r * 0.5, y - r * 0.6, r, r * 1.2, r * 0.4, '#FFB547'); }
      ridge(520, 22, 0.014, 0.6, '#2f5238');
    },
    hearthmoor() {
      fillAll(grad(0, H, [[0, '#b9c9c4'], [0.5, '#e6e0c6'], [1, '#f3e4bd']]));
      glow(700, 180, 260, 'rgba(255,240,200,0.9)'); circ(700, 180, 44, '#fff6dc');
      ridge(350, 110, 0.006, 1, '#a9b8a4'); ridge(390, 90, 0.008, 3, '#8fa684');
      g.fillStyle = 'rgba(240,235,215,0.6)'; g.fillRect(0, 360, W, 60);
      ridge(450, 70, 0.007, 5, '#7c9a58');
      // castle on the hill
      const cx = 260; ridge(300, 0, 0, 0, 'rgba(0,0,0,0)');
      g.fillStyle = '#6E8A4E'; g.beginPath(); g.ellipse(cx, 470, 260, 130, 0, Math.PI, 0); g.fill();
      rr(cx - 60, 270, 120, 150, 14, '#9C9486'); rr(cx - 100, 330, 56, 100, 12, '#b0a899'); rr(cx + 44, 320, 62, 110, 12, '#b0a899');
      for (const x of [cx - 66, cx - 38, cx - 10, cx + 18, cx + 46]) rr(x, 252, 24, 28, 8, '#9C9486');
      rr(cx - 12, 360, 24, 60, 12, '#4a3528'); window_(cx - 8, 300, 16, 28, '#FFAA4A', '#FFAA4A');
      rr(cx - 3, 190, 6, 66, 3, '#5A3E2B'); g.fillStyle = '#A8322D'; g.beginPath(); g.moveTo(cx + 3, 194); g.quadraticCurveTo(cx + 34, 190, cx + 52, 206); g.quadraticCurveTo(cx + 34, 214, cx + 3, 222); g.fill();
      // cottages
      const house = (x, y, w, h, thatch) => { rr(x, y - h, w, h, 8, '#EADBB8'); lineW(5, '#5A3E2B'); g.beginPath(); g.moveTo(x + w / 2, y - h); g.lineTo(x + w / 2, y); g.moveTo(x, y - h * 0.5); g.lineTo(x + w, y - h * 0.5); g.stroke(); g.fillStyle = thatch; g.beginPath(); g.moveTo(x - 14, y - h + 6); g.quadraticCurveTo(x + w * 0.2, y - h - 42, x + w / 2, y - h - 52); g.quadraticCurveTo(x + w * 0.8, y - h - 42, x + w + 14, y - h + 6); g.quadraticCurveTo(x + w / 2, y - h + 20, x - 14, y - h + 6); g.fill(); window_(x + w * 0.14, y - h * 0.8, w * 0.2, h * 0.28, '#FFAA4A', '#FFAA4A'); rr(x + w * 0.56, y - h * 0.46, w * 0.2, h * 0.46, w * 0.1, '#5A3E2B'); };
      house(520, 470, 110, 76, '#C9A45C'); house(660, 478, 90, 64, '#b99244'); house(780, 470, 100, 70, '#C9A45C');
      ridge(530, 28, 0.013, 2, '#5e7a40');
      for (const [x, y, h] of [[470, 500, 90], [900, 505, 100]]) tree(x, y, h, '#5A3E2B', '#6E8A4E');
    },
    oasis() {
      fillAll(grad(0, H, [[0, '#e9a15f'], [0.45, '#f4c98d'], [0.8, '#f9e2b6'], [1, '#f1d29a']]));
      glow(560, 300, 340, 'rgba(255,240,200,0.9)'); circ(560, 290, 74, '#fff2cf');
      ridge(380, 70, 0.006, 1, '#e4b97e'); ridge(420, 70, 0.007, 3.2, '#EBCF98'); ridge(470, 50, 0.008, 5, '#d9b27a');
      g.save(); g.translate(110, 0);
      // adobe houses
      const adobe = (x, y, w, h, tone) => { rr(x, y - h, w, h, 14, tone); g.fillStyle = 'rgba(183,121,74,0.5)'; g.beginPath(); g.roundRect(x + w * 0.6, y - h, w * 0.4, h, [0, 14, 14, 0]); g.fill(); };
      adobe(180, 470, 130, 96, '#D9A36A'); adobe(300, 470, 100, 130, '#D9A36A'); adobe(120, 470, 80, 66, '#e0ae78');
      rr(330, 332, 40, 50, 12, '#b7794a'); rr(318, 322, 64, 18, 9, '#D9A36A'); // wind tower
      rr(212, 420, 34, 50, 17, '#2F6E9E'); rr(340, 424, 30, 46, 15, '#2F6E9E'); rr(150, 440, 24, 30, 12, '#2F6E9E');
      g.fillStyle = '#E8A33D'; g.beginPath(); g.moveTo(190, 390); g.lineTo(290, 390); g.lineTo(300, 412); g.quadraticCurveTo(245, 424, 180, 412); g.fill();
      g.restore();
      // canal
      g.fillStyle = grad(440, 540, [[0, '#4d8fba'], [1, '#2F6E9E']]); g.beginPath(); g.moveTo(0, 500); g.quadraticCurveTo(360, 450, 960, 506); g.lineTo(960, 540); g.lineTo(0, 540); g.fill();
      lineW(3, 'rgba(255,255,255,0.35)'); for (const [x, y] of [[200, 500], [420, 490], [700, 505]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 22, y - 6, x + 44, y); g.stroke(); }
      // palms
      const palm = (x, y, h, lean) => { lineW(14, '#8a6a44'); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.2, y - h * 0.6, x + lean, y - h); g.stroke(); const tx = x + lean, ty = y - h; lineW(9, '#4F7A3E'); for (const a of [-2.6, -2.0, -1.4, -0.8, -0.2, 0.4]) { g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * 44, ty + Math.sin(a) * 44 - 24, tx + Math.cos(a) * 80, ty + Math.sin(a) * 60 + 10); g.stroke(); } circ(tx, ty + 4, 7, '#7c5a30'); };
      palm(660, 490, 190, -30); palm(730, 495, 150, 36); palm(820, 500, 210, 24);
      for (const x of [560, 600]) ridge(0, 0, 0, 0, 'rgba(0,0,0,0)');
      ridge(535, 18, 0.014, 4, '#EBCF98');
    },
    frostfjord() {
      fillAll(grad(0, H, [[0, '#17314f'], [0.4, '#4a76a0'], [0.72, '#c8d4d8'], [0.82, '#f3dcae'], [1, '#bfd9e6']]));
      stars(50, 200, 0.7);
      g.globalCompositeOperation = 'screen'; for (const [y0, a] of [[90, 0.5], [140, 0.32]]) { g.fillStyle = grad(y0 - 70, y0 + 120, [[0, 'rgba(110,231,183,0)'], [0.5, `rgba(110,231,183,${a})`], [1, 'rgba(110,231,183,0)']]); g.beginPath(); g.moveTo(0, y0 + 40); g.bezierCurveTo(250, y0 - 90, 520, y0 + 120, 960, y0 - 30); g.lineTo(960, y0 + 90); g.bezierCurveTo(520, y0 + 220, 250, y0 + 20, 0, y0 + 130); g.fill(); } g.globalCompositeOperation = 'source-over';
      // peaks (rounded)
      const peak = (x, y, w, h, col, snow) => { g.fillStyle = col; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.3, y - h * 0.9, x, y - h); g.quadraticCurveTo(x + w * 0.3, y - h * 0.9, x + w, y); g.fill(); g.fillStyle = snow; g.beginPath(); g.moveTo(x - w * 0.34, y - h * 0.72); g.quadraticCurveTo(x - w * 0.12, y - h * 0.98, x, y - h); g.quadraticCurveTo(x + w * 0.12, y - h * 0.98, x + w * 0.34, y - h * 0.72); g.quadraticCurveTo(x + w * 0.1, y - h * 0.66, x, y - h * 0.74); g.quadraticCurveTo(x - w * 0.1, y - h * 0.62, x - w * 0.34, y - h * 0.72); g.fill(); };
      peak(150, 360, 230, 210, '#6a8fb0', '#F4F7FA'); peak(800, 360, 250, 230, '#6a8fb0', '#F4F7FA'); peak(480, 370, 180, 130, '#8aa9c2', '#F4F7FA');
      peak(40, 400, 200, 150, '#486c8c', '#F4F7FA'); peak(930, 400, 200, 140, '#486c8c', '#F4F7FA');
      // fjord ice water
      g.fillStyle = grad(380, 540, [[0, '#d7e9f0'], [1, '#BFD9E6']]); g.beginPath(); g.moveTo(0, 410); g.quadraticCurveTo(480, 380, 960, 410); g.lineTo(960, 540); g.lineTo(0, 540); g.fill();
      g.globalAlpha = 0.4; ell(480, 470, 260, 12, '#fff'); g.globalAlpha = 1;
      // snowy bank + houses
      g.fillStyle = '#F4F7FA'; g.beginPath(); g.moveTo(0, 450); g.quadraticCurveTo(220, 400, 480, 440); g.quadraticCurveTo(740, 480, 960, 430); g.lineTo(960, 540); g.lineTo(0, 540); g.fill();
      const house = (x, y, w, h, col) => { rr(x, y - h, w, h, 8, col); g.fillStyle = '#F4F7FA'; g.beginPath(); g.moveTo(x - 10, y - h + 6); g.quadraticCurveTo(x + w / 2, y - h - w * 0.62, x + w + 10, y - h + 6); g.quadraticCurveTo(x + w / 2, y - h + 16, x - 10, y - h + 6); g.fill(); g.fillStyle = '#3a2a30'; g.beginPath(); g.moveTo(x - 10, y - h + 14); g.quadraticCurveTo(x + w / 2, y - h - w * 0.5, x + w + 10, y - h + 14); g.quadraticCurveTo(x + w / 2, y - h + 24, x - 10, y - h + 14); g.globalAlpha = 0.0; g.fill(); g.globalAlpha = 1; window_(x + w * 0.18, y - h * 0.7, w * 0.22, h * 0.26, '#FFC86B', '#FFC86B'); window_(x + w * 0.6, y - h * 0.7, w * 0.22, h * 0.26, '#FFC86B', '#FFC86B'); };
      house(300, 462, 74, 78, '#A63A2E'); house(390, 470, 62, 98, '#D29A3A'); house(468, 472, 80, 70, '#EFEAE0'); house(570, 466, 66, 84, '#A63A2E');
      for (const [x, y, h] of [[240, 478, 96], [270, 488, 70], [690, 480, 100], [730, 490, 74], [160, 490, 80]]) fir(x, y, h, '#2E5240', '#F4F7FA');
    },
    cloudrest() {
      fillAll(grad(0, H, [[0, '#7fb6dc'], [0.5, '#bfdcef'], [0.8, '#f6dfe0'], [1, '#e7cfe3']]));
      glow(780, 170, 220, 'rgba(255,250,235,0.9)'); circ(780, 160, 38, '#fffaf0');
      cloud(120, 130, 0.9, '#fff', 0.85); cloud(560, 80, 0.7, '#fff', 0.8);
      // floating islands
      const isle = (x, y, w, h) => { g.fillStyle = '#9a7a62'; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.7, y + h * 0.9, x, y + h * 1.25); g.quadraticCurveTo(x + w * 0.7, y + h * 0.9, x + w, y); g.fill(); g.fillStyle = '#7da35a'; g.beginPath(); g.ellipse(x, y, w, h * 0.3, 0, 0, 7); g.fill(); g.fillStyle = '#8fb768'; g.beginPath(); g.ellipse(x, y - 4, w * 0.95, h * 0.24, 0, 0, 7); g.fill(); };
      isle(620, 330, 170, 120); isle(270, 250, 110, 80); isle(860, 260, 70, 54);
      // waterfall
      g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.roundRect(486, 330, 20, 120, 10); g.fill(); ell(496, 454, 26, 10, 'rgba(255,255,255,0.7)');
      // house with sail roof
      const hx = 640, hy = 322; rr(hx - 46, hy - 56, 92, 56, 10, '#F3EBDD'); lineW(5, '#8A5A3B'); g.beginPath(); g.moveTo(hx, hy - 56); g.lineTo(hx, hy); g.stroke(); circ(hx - 22, hy - 30, 9, '#9CC9E8'); circ(hx + 22, hy - 30, 9, '#9CC9E8');
      g.fillStyle = '#D9533F'; g.beginPath(); g.moveTo(hx - 62, hy - 50); g.quadraticCurveTo(hx - 20, hy - 124, hx, hy - 118); g.quadraticCurveTo(hx + 20, hy - 124, hx + 62, hy - 50); g.quadraticCurveTo(hx, hy - 42, hx - 62, hy - 50); g.fill();
      lineW(4, '#C99A45'); g.beginPath(); g.moveTo(hx, hy - 118); g.lineTo(hx, hy - 140); g.stroke(); circ(hx, hy - 142, 6, '#C99A45');
      rr(280, 228, 52, 28, 8, '#F3EBDD'); g.fillStyle = '#7C6BA8'; g.beginPath(); g.moveTo(272, 232); g.quadraticCurveTo(306, 190, 340, 232); g.quadraticCurveTo(306, 236, 272, 232); g.fill();
      // rope bridge
      lineW(3, '#8A5A3B'); g.beginPath(); g.moveTo(724, 338); g.quadraticCurveTo(800, 372, 840, 262 + 20); g.stroke();
      // airship
      const ax = 380, ay = 150; ell(ax, ay, 100, 44, '#F3EBDD'); g.save(); g.beginPath(); g.ellipse(ax, ay, 100, 44, 0, 0, 7); g.clip(); g.fillStyle = '#D9533F'; g.fillRect(ax - 100, ay - 10, 200, 20); g.fillStyle = 'rgba(124,107,168,0.28)'; g.fillRect(ax - 100, ay + 20, 200, 30); g.restore();
      g.fillStyle = '#D9533F'; g.beginPath(); g.moveTo(ax - 92, ay - 6); g.quadraticCurveTo(ax - 134, ay - 40, ax - 124, ay - 52); g.quadraticCurveTo(ax - 100, ay - 40, ax - 80, ay - 28); g.fill(); g.beginPath(); g.moveTo(ax - 92, ay + 8); g.quadraticCurveTo(ax - 134, ay + 44, ax - 124, ay + 54); g.quadraticCurveTo(ax - 100, ay + 40, ax - 80, ay + 26); g.fill();
      rr(ax - 30, ay + 50, 60, 24, 10, '#8A5A3B'); lineW(3, '#8A5A3B'); g.beginPath(); g.moveTo(ax - 20, ay + 40); g.lineTo(ax - 20, ay + 52); g.moveTo(ax + 20, ay + 40); g.lineTo(ax + 20, ay + 52); g.stroke(); window_(ax - 20, ay + 56, 12, 12, '#fff2c4', '#fff2c4');
      // cloud sea
      for (let i = 0; i < 18; i++) { const x = i * 58 - 20 + rnd() * 20; circ(x, 478 + Math.sin(i) * 14, 56 + rnd() * 26, i % 2 ? '#f7eaf0' : '#ffffff'); }
      g.fillStyle = grad(470, 540, [[0, 'rgba(231,207,227,0)'], [1, '#d9c3dd']]); g.fillRect(0, 470, W, 70);
    },
    wildwood() {
      fillAll(grad(0, H, [[0, '#cfe0b4'], [0.5, '#eef0c8'], [1, '#c6d6a0']]));
      glow(480, 60, 360, 'rgba(255,252,210,0.9)');
      g.globalCompositeOperation = 'screen'; for (let i = 0; i < 5; i++) { const x = 160 + i * 150; g.fillStyle = grad(0, 420, [[0, 'rgba(255,255,220,0.35)'], [1, 'rgba(255,255,220,0)']]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 50, 0); g.lineTo(x + 20, 430); g.lineTo(x - 90, 430); g.fill(); } g.globalCompositeOperation = 'source-over';
      const trunk = (x, w, col, top = 0) => { g.fillStyle = col; g.beginPath(); g.roundRect(x - w / 2, top, w, H, w / 2); g.fill(); };
      for (const x of [60, 200, 330, 640, 760, 900]) trunk(x, 34, 'rgba(110,138,92,0.55)');
      ridge(420, 60, 0.008, 2, '#9db97a'); ridge(450, 50, 0.01, 4, '#6F8F4E');
      // giant hollow tree
      const tx = 480; g.fillStyle = '#5C4632'; g.beginPath(); g.moveTo(tx - 150, 500); g.quadraticCurveTo(tx - 60, 470, tx - 62, 330); g.quadraticCurveTo(tx - 64, 150, tx - 80, 60); g.lineTo(tx + 80, 60); g.quadraticCurveTo(tx + 64, 150, tx + 62, 330); g.quadraticCurveTo(tx + 60, 470, tx + 150, 500); g.fill();
      g.fillStyle = '#4a3828'; g.beginPath(); g.moveTo(tx - 24, 500); g.lineTo(tx - 24, 420); g.quadraticCurveTo(tx, 340, tx + 24, 420); g.lineTo(tx + 24, 500); g.closePath(); g.fillStyle = grad(340, 500, [[0, '#2c2118'], [1, '#6b4a2c']]); g.fill();
      glow(tx, 450, 70, 'rgba(255,200,110,0.6)');
      for (const [dx, dy, r, col] of [[-130, 0, 110, '#4E7A3C'], [0, -30, 130, '#5f8a48'], [140, 10, 110, '#4E7A3C'], [-60, -80, 90, '#6F8F4E'], [80, -90, 90, '#6F8F4E'], [0, 40, 100, '#4E7A3C']]) circ(tx + dx, 70 + dy, r, col);
      // den + rocks
      g.fillStyle = '#8A6A4A'; g.beginPath(); g.ellipse(200, 500, 130, 74, 0, Math.PI, 0); g.fill(); g.fillStyle = grad(430, 500, [[0, '#2c2118'], [1, '#4a3320']]); g.beginPath(); g.ellipse(200, 500, 38, 44, 0, Math.PI, 0); g.fill(); ell(200, 500, 38, 6, 'rgba(0,0,0,0.2)');
      for (const [x, y, rx, ry] of [[100, 498, 52, 34], [320, 506, 62, 38], [760, 504, 78, 46]]) { ell(x, y, rx, ry, '#9A9488'); ell(x - rx * 0.2, y - ry * 0.3, rx * 0.6, ry * 0.4, 'rgba(255,255,255,0.18)'); }
      // ferns, berries, fireflies
      for (const x of [380, 600, 860, 40]) { lineW(7, '#4E7A3C'); for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x, 520); g.quadraticCurveTo(x + k * 16, 480, x + k * 28, 462 + Math.abs(k) * 8); g.stroke(); } }
      for (const [x, y] of [[640, 506], [660, 512], [650, 496]]) circ(x, y, 8, '#B8405A');
      ridge(540, 16, 0.02, 1, '#4E7A3C');
      for (let i = 0; i < 16; i++) { const x = 100 + rnd() * 760, y = 200 + rnd() * 260; glow(x, y, 20, '#E8F27A', 0.7); circ(x, y, 2.6, '#fbffc0'); }
    },
  };
  worlds[id]();
  vignette();
  title(label);
  const small = document.createElement('canvas'); small.width = 480; small.height = 270;
  const sg = small.getContext('2d'); sg.imageSmoothingQuality = 'high'; sg.drawImage(c, 0, 0, 480, 270);
  return { w2x: c.toDataURL('image/webp', 0.8), w1x: small.toDataURL('image/webp', 0.8) };
}

const names = { reddust: 'Red Dust Outpost', kelp: 'Kelp Hollow', lantern: 'Lantern Valley', hearthmoor: 'Hearthmoor', oasis: 'Palm Oasis', frostfjord: 'Frostfjord', cloudrest: 'Cloudrest', wildwood: 'Wildwood' };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/opt/pw-browsers/chromium' });
const page = await browser.newPage();
await page.goto('about:blank');
let total = 0;
const shots = [];
for (const [id, label] of Object.entries(names)) {
  const r = await page.evaluate(`(${paint.toString()})(${JSON.stringify(id)}, ${JSON.stringify(label)})`);
  for (const [k, suffix] of [['w1x', ''], ['w2x', '@2x']]) { const buf = Buffer.from(r[k].split(',')[1], 'base64'); fs.writeFileSync(`${out}/${id}${suffix}.webp`, buf); total += buf.length; }
  shots.push(r.w1x);
  console.log(id, 'ok');
}
console.log('placeholders total kB', (total / 1024).toFixed(1));
await page.setContent(`<body style="margin:0;background:#f3e6d3;display:grid;grid-template-columns:repeat(4,480px);gap:8px">${shots.map((s) => `<img src="${s}" width=480 height=270>`).join('')}</body>`);
await page.setViewportSize({ width: 1960, height: 560 });
await page.screenshot({ path: '/tmp/world-art-sheet.png' });
await browser.close();
