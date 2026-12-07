import { Vector3 } from 'three';
import { PhotoPass } from '../render/photopass';
import type { createScene } from '../render/scene';
import type { Clock } from '../sim/clock';
import { theme } from '../theme';
import type { GradeName } from '../theme/types';
import { gradeParams, islandName, postcardLayout } from './photo-logic';

const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
const GRADES: GradeName[] = ['none', 'golden', 'soft', 'dusk'];
/** Blur radius at full circle of confusion, as a fraction of the image height. */
const BLUR = 0.010;
/** Longest side of a saved picture (px). */
const MAX_SIDE = 4096;
const TAP_PX = 6;
const RING_MS = 1600;
const CAPTION_MAX = 60;

const css = `
body.photo #tools, body.photo #colours, body.photo #topright, body.photo #debug { display: none !important; }
#photobtn { display: flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 14px; border: 0; border-radius: 999px; background: color-mix(in srgb, var(--paper) 82%, transparent); backdrop-filter: blur(6px); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); font: 600 13px/1 system-ui, sans-serif; cursor: pointer; touch-action: manipulation; user-select: none; -webkit-user-select: none; }
#photobtn svg { display: block; width: 20px; height: 20px; }
#photobar { position: fixed; left: 50%; bottom: max(16px, env(safe-area-inset-bottom)); transform: translateX(-50%); display: none; flex-direction: column; align-items: stretch; gap: 2px; width: max-content; max-width: calc(100vw - 16px); padding: 4px; border-radius: 28px; background: color-mix(in srgb, var(--paper) 82%, transparent); backdrop-filter: blur(6px); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); font: 600 13px/1 system-ui, sans-serif; user-select: none; -webkit-user-select: none; }
body.photo #photobar { display: flex; }
#photobar .row { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 2px; }
#photobar button { min-width: 56px; min-height: 44px; padding: 0 12px; border: 0; border-radius: 22px; background: transparent; color: var(--ink); font: inherit; cursor: pointer; touch-action: manipulation; }
#photobar button[aria-pressed="true"] { background: var(--ember); }
#photobar button.go { background: var(--ink); color: var(--paper); }
#photobar i { align-self: stretch; width: 1px; margin: 8px 4px; background: color-mix(in srgb, var(--ink) 25%, transparent); }
#photobar label { display: flex; align-items: center; gap: 8px; padding: 0 10px; min-height: 44px; }
#photobar output { min-width: 42px; font-variant-numeric: tabular-nums; }
#photobar input[type=range] { width: 160px; accent-color: var(--ink); touch-action: manipulation; }
#photobar input[type=text] { width: 220px; max-width: 60vw; min-height: 36px; box-sizing: border-box; padding: 0 14px; border: 1px solid color-mix(in srgb, var(--ink) 25%, transparent); border-radius: 18px; background: color-mix(in srgb, var(--paper) 70%, white); color: var(--ink); font: 14px/1 Georgia, serif; font-style: italic; }
#photobar input[type=text][hidden] { display: none; }
#photobar button:focus-visible, #photobar input:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
#photoring { position: fixed; left: 0; top: 0; width: 56px; height: 56px; margin: -28px 0 0 -28px; border-radius: 999px; border: 2px solid var(--paper); box-shadow: 0 0 0 1px rgb(60 40 20 / 25%), inset 0 0 0 1px rgb(60 40 20 / 25%); pointer-events: none; opacity: 0; transition: opacity .4s; }
@media (max-width: 520px) { #photobar input[type=range] { width: 120px; } }
`;

type View = ReturnType<typeof createScene>;
interface Options { view: View; clock: Clock; parent: HTMLElement; seed: () => number }

/**
 * Photo mode (docs/specs/r6-79.md): hides the controls, renders through a tilt-shift and grade pass, saves a PNG (optionally on a postcard).
 * Nothing exists until the first entry, and `render()` is a single boolean check outside photo mode.
 */
export function createPhoto({ view, clock, parent, seed }: Options) {
  const { palette, text } = theme(), words = text.photo;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
  const vars = (el: HTMLElement) => { el.style.setProperty('--ink', hex(palette.ui)); el.style.setProperty('--paper', hex(palette.uiBg)); el.style.setProperty('--ember', hex(palette.hover)); };

  let active = false, pass: PhotoPass | null = null, grade: GradeName = 'golden', framed = false, orbit = false, savedSpeed = 1, savedHour = 0;
  let focusPoint: Vector3 | null = null, ringUntil = 0;
  const canvas = view.renderer.domElement;

  const btn = (label: string, title: string, onClick: () => void, cls = '') => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.title = title; if (cls) b.className = cls;
    b.addEventListener('click', onClick);
    return b;
  };
  const sep = () => { const i = document.createElement('i'); i.setAttribute('role', 'separator'); return i; };

  // The top-right camera pill.
  const open = document.createElement('button');
  open.id = 'photobtn'; open.type = 'button'; open.title = words.button.hint; open.setAttribute('aria-keyshortcuts', 'P');
  open.innerHTML = `${words.button.icon}<span>${words.button.label}</span>`;
  vars(open);
  open.addEventListener('click', () => enter());
  parent.appendChild(open);

  // The photo bar.
  const bar = document.createElement('div');
  bar.id = 'photobar'; bar.setAttribute('role', 'toolbar'); vars(bar);
  const row1 = document.createElement('div'), row2 = document.createElement('div');
  row1.className = row2.className = 'row';
  const gradeBtns = GRADES.map((g) => { const b = btn(words.grades[g], words.grades[g], () => { grade = g; sync(); }); row1.appendChild(b); return b; });
  const orbitBtn = btn(words.orbit, words.orbit, () => { orbit = !orbit; view.controls.autoRotate = orbit; sync(); });
  const frameBtn = btn(words.frame, words.frame, () => { framed = !framed; sync(); });
  row1.append(sep(), orbitBtn, frameBtn, sep(), btn(words.save, words.save, () => void save()), btn(words.done, 'Esc', () => exit(), 'go'));
  const label = document.createElement('label');
  const out = document.createElement('output');
  const slider = document.createElement('input');
  slider.type = 'range'; slider.min = '0'; slider.max = '24'; slider.step = '0.25'; slider.setAttribute('aria-label', words.time);
  slider.addEventListener('input', () => { clock.hour = Math.min(23.99, Number(slider.value)); out.textContent = clock.text; });
  label.append(slider, out);
  const caption = document.createElement('input');
  caption.type = 'text'; caption.maxLength = CAPTION_MAX; caption.placeholder = words.captionPlaceholder; caption.setAttribute('aria-label', words.captionLabel); caption.autocomplete = 'off';
  caption.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); }); // typing never reaches the tool keys
  row2.append(label, caption);
  bar.append(row1, row2);
  document.body.appendChild(bar);
  const ring = document.createElement('div');
  ring.id = 'photoring'; vars(ring);
  document.body.appendChild(ring);

  function sync() {
    gradeBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(GRADES[i] === grade)));
    orbitBtn.setAttribute('aria-pressed', String(orbit));
    frameBtn.setAttribute('aria-pressed', String(framed));
    caption.hidden = !framed;
  }

  function enter() {
    if (active) return;
    active = true;
    pass ??= new PhotoPass(view.renderer);
    savedSpeed = clock.speed; savedHour = clock.hour; clock.speed = 0;
    focusPoint = null; ringUntil = 0;
    view.setHover(-1, 0);
    view.controls.autoRotate = orbit; view.controls.autoRotateSpeed = 0.5;
    slider.value = String(clock.hour); out.textContent = clock.text;
    sync();
    document.body.classList.add('photo');
  }
  function exit() {
    if (!active) return;
    active = false;
    document.body.classList.remove('photo');
    pass?.release();
    view.controls.autoRotate = false;
    clock.speed = savedSpeed; clock.hour = savedHour;
    ring.style.opacity = '0';
    document.activeElement instanceof HTMLElement && document.activeElement.blur();
  }

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape') exit();
    else if (e.key.toLowerCase() === 'p') (active ? exit : enter)();
  });

  // A tap (not a drag) on the picture sets the focus.
  let down: { x: number; y: number; id: number } | null = null;
  canvas.addEventListener('pointerdown', (e) => { down = active && e.isPrimary ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null; });
  canvas.addEventListener('pointerup', (e) => {
    const d = down; down = null;
    if (!active || !d || d.id !== e.pointerId || Math.hypot(e.clientX - d.x, e.clientY - d.y) > TAP_PX) return;
    const r = canvas.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, v = 1 - (e.clientY - r.top) / r.height;
    const dist = pass?.distanceAt(u, v) ?? -1, cam = view.camera;
    if (!(dist > 0) || dist > cam.far * 0.6) return; // (the sky is not a subject)
    const dir = new Vector3(u * 2 - 1, v * 2 - 1, 0.5).unproject(cam).sub(cam.position).normalize();
    focusPoint = cam.position.clone().addScaledVector(dir, dist / dir.dot(cam.getWorldDirection(new Vector3())));
    ringUntil = performance.now() + RING_MS;
  });

  const fwd = new Vector3(), tmp = new Vector3();
  const focusDistance = () => (focusPoint ? tmp.copy(focusPoint).sub(view.camera.position).dot(view.camera.getWorldDirection(fwd)) : view.camera.position.distanceTo(view.controls.target));
  const draw = (samples: number) => pass!.render(view.scene, view.camera, { focus: Math.max(0.5, focusDistance()), radius: BLUR, grade: gradeParams(palette.grades[grade]) }, samples);

  /** Called every frame by the game loop: true when photo mode drew the frame. */
  function render(): boolean {
    if (!active) return false;
    draw(4);
    const left = ringUntil - performance.now();
    if (focusPoint && left > 0) {
      const p = tmp.copy(focusPoint).project(view.camera), r = canvas.getBoundingClientRect();
      ring.style.transform = `translate(${((p.x + 1) / 2) * r.width + r.left}px, ${((1 - p.y) / 2) * r.height + r.top}px)`;
      ring.style.opacity = left > RING_MS - 100 ? '1' : '0.0';
    } else ring.style.opacity = '0';
    return true;
  }

  /** The picture as a PNG at 2x the window (long side capped), on a postcard when Frame is on. */
  async function capture(): Promise<Blob> {
    if (!active) throw new Error('photo mode is off');
    const r = view.renderer, pr0 = r.getPixelRatio(), cw = canvas.clientWidth, ch = canvas.clientHeight;
    r.setPixelRatio(Math.min(2, MAX_SIDE / Math.max(cw, ch)));
    draw(0); // (no MSAA at 2x: the extra pixels do the smoothing)
    const w = canvas.width, h = canvas.height;
    const sheet = document.createElement('canvas'), ctx = sheet.getContext('2d')!;
    if (framed) {
      const serif = (size: number) => `italic ${size}px Georgia, "Iowan Old Style", "Palatino Linotype", serif`;
      const measure = (t: string, size: number) => { ctx.font = serif(size); return ctx.measureText(t).width; };
      const card = postcardLayout(w, h, caption.value, islandName(seed(), words.islandNames), measure), ph = card.photo;
      sheet.width = card.width; sheet.height = card.height;
      ctx.fillStyle = hex(palette.uiBg);
      ctx.beginPath(); ctx.roundRect(0, 0, card.width, card.height, card.outerR); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.roundRect(ph.x, ph.y, ph.w, ph.h, card.innerR); ctx.clip();
      ctx.drawImage(canvas, ph.x, ph.y, ph.w, ph.h);
      ctx.restore();
      ctx.strokeStyle = hex(palette.ui) + '33'; ctx.lineWidth = Math.max(1, card.photo.x / 24);
      ctx.beginPath(); ctx.roundRect(ph.x, ph.y, ph.w, ph.h, card.innerR); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      if (card.caption) { ctx.fillStyle = hex(palette.ui); ctx.font = serif(card.caption.size); ctx.fillText(card.caption.text, card.caption.x, card.caption.y); }
      const il = card.island;
      ctx.fillStyle = hex(palette.ui) + 'aa'; ctx.font = `600 ${il.size}px system-ui, sans-serif`; ctx.letterSpacing = `${il.size * 0.22}px`;
      ctx.fillText(il.text.toUpperCase(), il.x + il.size * 0.11, il.y);
    } else {
      sheet.width = w; sheet.height = h;
      ctx.drawImage(canvas, 0, 0);
    }
    r.setPixelRatio(pr0);
    return new Promise((res, rej) => sheet.toBlob((b) => (b ? res(b) : rej(new Error('PNG encode failed'))), 'image/png'));
  }

  async function save() {
    const blob = await capture(), a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${islandName(seed(), words.islandNames).toLowerCase().replace(/\s+/g, '-')}${framed ? '-postcard' : ''}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  return { get active() { return active; }, render, enter, exit, capture };
}
