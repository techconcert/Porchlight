import { AdditiveBlending, CanvasTexture, type PerspectiveCamera, type Scene, Sprite, SpriteMaterial, SRGBColorSpace } from 'three';
import { theme } from '../theme';
import { MAX_STROLL } from '../town/strolls';
import { MAX_GUESTS } from '../town/gathering';
import { MAX_BUBBLES, type Bubble, type Mood } from '../town/life';

/**
 * Mood and chat bubbles over residents (#68, #69): a rounded cream bubble with a small tail and a flat icon in palette colours, billboarded sprites from a small pool.
 * Each icon is drawn once on a canvas. The bubble keeps about the same size on screen (it grows with distance, clamped) and fades out between FADE_FROM and FADE_TO world units from the camera.
 */
const SIZE = 96, FADE_FROM = 14, FADE_TO = 24, HEAD = 0.36, MIN_W = 0.18, MAX_W = 0.8, BIG_W = 1.35, PER_UNIT = 0.045;
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

type Draw = (c: CanvasRenderingContext2D, ink: string) => void;
const p = () => theme().palette;
/** Icons on a 96 px canvas, centred on (48, 42) within about 44 px. Flat, rounded, two or three palette colours. */
const icons = (): Record<Mood, Draw> => ({
  cup: (c, ink) => {
    c.fillStyle = hex(p().awning); rr(c, 29, 33, 32, 24, 9); c.fill();
    c.strokeStyle = hex(p().awning); c.lineWidth = 5; c.beginPath(); c.arc(64, 44, 7, -1.2, 1.2); c.stroke();
    c.fillStyle = hex(p().trim); rr(c, 33, 38, 24, 4, 2); c.fill();
    c.strokeStyle = ink; c.globalAlpha = 0.45; c.lineWidth = 3; c.lineCap = 'round';
    for (const x of [38, 50]) { c.beginPath(); c.moveTo(x, 28); c.quadraticCurveTo(x - 5, 22, x, 16); c.stroke(); }
    c.globalAlpha = 1;
  },
  bread: (c) => {
    c.fillStyle = hex(p().timber); rr(c, 26, 32, 44, 26, 13); c.fill();
    c.strokeStyle = hex(p().trim); c.lineWidth = 3.5; c.lineCap = 'round';
    for (const x of [38, 48, 58]) { c.beginPath(); c.moveTo(x - 3, 37); c.lineTo(x + 3, 47); c.stroke(); }
  },
  zzz: (c) => {
    c.fillStyle = hex(p().roofs[0]!); c.font = '800 30px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('z', 36, 54); c.font = '800 38px system-ui, sans-serif'; c.fillText('z', 52, 42); c.font = '800 24px system-ui, sans-serif'; c.fillText('z', 66, 30);
  },
  drop: (c) => {
    c.fillStyle = hex(p().roofs[0]!); c.beginPath(); c.moveTo(48, 18); c.bezierCurveTo(62, 36, 68, 44, 68, 51); c.arc(48, 51, 20, 0, Math.PI); c.bezierCurveTo(28, 44, 34, 36, 48, 18); c.fill();
    c.fillStyle = hex(p().trim); c.globalAlpha = 0.7; c.beginPath(); c.ellipse(41, 52, 4, 7, 0.3, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
  },
  book: (c) => {
    c.fillStyle = hex(p().awning); rr(c, 28, 28, 40, 30, 5); c.fill();
    c.fillStyle = hex(p().trim); rr(c, 33, 28, 31, 26, 3); c.fill();
    c.fillStyle = hex(p().awning); rr(c, 28, 28, 7, 30, 3); c.fill();
    c.strokeStyle = hex(p().timber); c.lineWidth = 2.5; c.lineCap = 'round'; for (const y of [37, 44]) { c.beginPath(); c.moveTo(41, y); c.lineTo(58, y); c.stroke(); }
  },
  flower: (c) => {
    c.strokeStyle = hex(p().leaf); c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(48, 62); c.lineTo(48, 42); c.stroke();
    c.fillStyle = hex(p().leaf); c.beginPath(); c.ellipse(57, 54, 9, 4.5, -0.6, 0, Math.PI * 2); c.fill();
    c.fillStyle = hex(p().coats[4]!); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; c.beginPath(); c.arc(48 + Math.cos(a) * 10, 34 + Math.sin(a) * 10, 8, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = hex(p().lamp); c.beginPath(); c.arc(48, 34, 6, 0, Math.PI * 2); c.fill();
  },
  note: (c) => {
    c.fillStyle = hex(p().ui); c.strokeStyle = hex(p().ui); c.lineWidth = 4.5; c.lineCap = 'round';
    c.beginPath(); c.ellipse(40, 56, 9, 6.5, -0.4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(48, 54); c.lineTo(48, 24); c.quadraticCurveTo(58, 28, 62, 40); c.stroke();
  },
  heart: (c) => {
    c.fillStyle = hex(p().danger); c.beginPath(); c.moveTo(48, 62); c.bezierCurveTo(22, 46, 26, 22, 40, 24); c.bezierCurveTo(46, 25, 48, 30, 48, 32); c.bezierCurveTo(48, 30, 50, 25, 56, 24); c.bezierCurveTo(70, 22, 74, 46, 48, 62); c.fill();
  },
  alarm: (c) => {
    c.fillStyle = hex(p().danger); rr(c, 42, 18, 12, 32, 6); c.fill();
    c.beginPath(); c.arc(48, 61, 7, 0, Math.PI * 2); c.fill();
  },
  question: (c) => {
    c.fillStyle = hex(p().ui); c.font = '800 50px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 48, 45);
  },
  happy: (c, ink) => {
    c.fillStyle = hex(p().lamp); c.beginPath(); c.arc(48, 42, 24, 0, Math.PI * 2); c.fill();
    c.fillStyle = c.strokeStyle = ink; for (const x of [39, 57]) { c.beginPath(); c.arc(x, 36, 3.5, 0, Math.PI * 2); c.fill(); }
    c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(48, 43, 12, 0.35, Math.PI - 0.35); c.stroke();
  },
  angry: (c) => {
    c.strokeStyle = hex(p().danger); c.lineWidth = 7; c.lineCap = 'round';
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) { c.beginPath(); c.moveTo(48 + sx * 6, 42 + sy * 20); c.quadraticCurveTo(48 + sx * 6, 42 + sy * 6, 48 + sx * 20, 42 + sy * 6); c.stroke(); }
  },
  chat: (c) => {
    c.fillStyle = hex(p().ui);
    for (const x of [33, 48, 63]) { c.beginPath(); c.arc(x, 44, 6, 0, Math.PI * 2); c.fill(); }
  },
  wave: (c) => {
    // a rounded open hand: palm and four fingers, tilted
    c.save(); c.translate(48, 46); c.rotate(0.25); c.fillStyle = hex(p().skin[2]!);
    rr(c, -12, -4, 24, 22, 9); c.fill();
    for (const [x, h] of [[-12, 20], [-5, 25], [2, 25], [9, 20]] as const) { rr(c, x, -4 - h, 6.5, h + 8, 3.2); c.fill(); }
    rr(c, -20, 2, 12, 7, 3.5); c.fill();
    c.restore();
  },
});

function bubbleTexture(draw: Draw): CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = cv.height = SIZE;
  const c = cv.getContext('2d')!, bg = hex(p().uiBg), ink = hex(p().ui);
  c.shadowColor = 'rgba(60,40,20,0.28)'; c.shadowBlur = 5; c.shadowOffsetY = 2;
  c.fillStyle = bg; c.beginPath(); c.arc(48, 42, 36, 0, Math.PI * 2); c.moveTo(40, 74); c.lineTo(48, 86); c.lineTo(56, 74); c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = ink; c.globalAlpha = 0.18; c.lineWidth = 2; c.beginPath(); c.arc(48, 42, 35, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
  draw(c, ink);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export function createBubbles(scene: Scene, camera: PerspectiveCamera) {
  const tex = new Map<Mood, CanvasTexture>();
  const pool = Array.from({ length: MAX_BUBBLES + 6 }, () => { // (six more for story scenes)
    const m = new SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false }); // (no depth test: an eave or awning over the resident must not cut the bubble)
    const s = new Sprite(m);
    s.center.set(0.5, 0.06); // the tail's tip sits on the anchor above the head
    s.visible = false; s.renderOrder = 12; scene.add(s);
    return s;
  });
  let drawn: Record<Mood, Draw> | null = null;
  /** Place the bubbles (grid x, y -> world x, z = -y). */
  function draw(list: readonly Bubble[]): void {
    const cp = camera.position;
    pool.forEach((s, i) => {
      const b = list[i];
      if (!b) { s.visible = false; return; }
      const wx = b.x, wy = 0.07 + b.z + HEAD, wz = -b.y, d = Math.hypot(cp.x - wx, cp.y - wy, cp.z - wz);
      const fade = 1 - Math.min(1, Math.max(0, (d / (b.range ?? 1) - FADE_FROM) / (FADE_TO - FADE_FROM))), pop = Math.min(1, b.t / 0.25, (b.dur - b.t) / 0.4);
      if (fade <= 0.01 || pop <= 0) { s.visible = false; return; }
      let t = tex.get(b.icon);
      if (!t) { drawn ??= icons(); t = bubbleTexture(drawn[b.icon]); tex.set(b.icon, t); }
      const m = s.material as SpriteMaterial;
      if (m.map !== t) { m.map = t; m.needsUpdate = true; }
      m.opacity = fade * Math.min(1, pop * 1.2);
      const w = Math.min(b.big ? BIG_W : MAX_W, Math.max(MIN_W, d * PER_UNIT)) * (0.7 + 0.3 * pop);
      s.scale.set(w, w, 1);
      s.position.set(wx, wy, wz);
      s.visible = true;
    });
  }
  return { draw };
}

/** Soft warm halos at the lanterns of evening strollers (#75): additive sprites that fade in with the night factor (0 day, 1 night) and out with distance. */
export function createGlows(scene: Scene, camera: PerspectiveCamera) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const c = cv.getContext('2d')!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.25, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  const map = new CanvasTexture(cv), pool = Array.from({ length: MAX_STROLL + MAX_GUESTS }, () => {
    const s = new Sprite(new SpriteMaterial({ map, color: theme().palette.lamp, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }));
    s.visible = false; s.renderOrder = 11; scene.add(s);
    return s;
  });
  /** `points`: flat world x, y, z of each lantern. */
  function set(points: readonly number[], night: number): void {
    const cp = camera.position;
    pool.forEach((s, i) => {
      const x = points[i * 3], y = points[i * 3 + 1], z = points[i * 3 + 2];
      if (x === undefined || night <= 0.02) { s.visible = false; return; }
      const d = Math.hypot(cp.x - x, cp.y - y!, cp.z - z!), far = 1 - Math.min(1, Math.max(0, (d - 20) / 20));
      if (far <= 0) { s.visible = false; return; }
      (s.material as SpriteMaterial).opacity = (0.35 + 0.5 * night) * far;
      const w = Math.max(0.2, d * 0.03);
      s.scale.set(w, w, 1); s.position.set(x, y!, z!); s.visible = true;
    });
  }
  return { set };
}
