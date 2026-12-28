import { LONG_PRESS_MS, createTwist, dismissals, moved } from './gesture';

interface Options {
  dom: HTMLElement;
  /** Vertex under a screen point, or -1. */
  pick(clientX: number, clientY: number): number;
  onHover(vertex: number): void;
  onAdd(vertex: number): void;
  onRemove(vertex: number): void;
  /** A plain click or tap at a screen point, before it is picked: return true to consume it (no tool runs). */
  tap?(clientX: number, clientY: number, touch: boolean): boolean;
  /** May a press and hold remove right now? (No ring when not.) */
  holds?(): boolean;
  /** Let one finger turn the camera, or hold it still while the press may still be a tap. */
  orbit?(on: boolean): void;
  /** Turn the camera by a two-finger twist (radians, positive: clockwise on screen). */
  twist?(radians: number): void;
}

let touching = false;
/** A short shake for an edit made by a finger, where the device can. */
export const buzz = (): void => { if (touching) navigator.vibrate?.(15); };

/** The ring that fills round a held finger before it removes; it starts a moment late, so a tap does not flash it. */
function createRing() {
  const delay = 120, style = document.createElement('style');
  style.textContent = `#holdring { position: fixed; z-index: 4; width: 96px; height: 96px; margin: -48px 0 0 -48px; pointer-events: none; transform: rotate(-90deg); opacity: 0; filter: drop-shadow(0 0 2px rgb(60 40 20 / 60%)); }
#holdring circle { fill: none; stroke-width: 7; stroke-linecap: round; stroke: #ffb86b; stroke-dasharray: 100; stroke-dashoffset: 100; }
#holdring circle:first-child { stroke: rgb(255 247 234 / 65%); stroke-dasharray: none; }
#holdring.on { opacity: 1; transition: opacity .1s ${delay}ms; }
#holdring.on circle:last-child { stroke-dashoffset: 0; transition: stroke-dashoffset ${LONG_PRESS_MS - delay}ms linear ${delay}ms; }`;
  document.head.appendChild(style);
  const box = document.createElement('div');
  box.innerHTML = '<svg id="holdring" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="43"/><circle cx="48" cy="48" r="43" pathLength="100"/></svg>';
  const svg = box.firstElementChild as SVGElement;
  document.body.appendChild(svg);
  return {
    show(x: number, y: number) { svg.style.left = `${x}px`; svg.style.top = `${y}px`; svg.getBoundingClientRect(); svg.classList.add('on'); },
    hide() { svg.classList.remove('on'); },
  };
}

/** Pointer-event input: hover, click or tap to add, right-click / long-press to remove, two-finger twist. */
export function attachPointer(o: Options): void {
  const active = new Map<number, { x: number; y: number; touch: boolean }>();
  let down: { x: number; y: number; id: number; v: number; moved: boolean; handled: boolean } | null = null;
  let timer = 0;
  let pending: PointerEvent | null = null;
  const ring = createRing(), twist = createTwist();

  // Hover picks once per frame, not once per pointer event.
  const flushHover = () => {
    if (pending) o.onHover(o.pick(pending.clientX, pending.clientY));
    pending = null;
  };
  const stopHold = () => { window.clearTimeout(timer); ring.hide(); };

  o.dom.addEventListener('contextmenu', (e) => e.preventDefault());
  // No click after a tap: the browser aims it at what is under the finger once the tap has been handled, so a card opened by the tap was pressed at once (a phone saved and closed the name card).
  o.dom.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });

  o.dom.addEventListener('pointerdown', (ev) => {
    touching = ev.pointerType !== 'mouse';
    active.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, touch: ev.pointerType === 'touch' });
    stopHold();
    twist.reset();
    if (active.size > 1) {
      down = null; // multi-touch is a camera gesture, and stays one until every finger is up
      o.orbit?.(true);
      o.onHover(-1);
      return;
    }
    // A press that closed a panel is only that: it may still drag the camera, never edit. (It counts as a finger, so a second one makes a camera gesture.)
    if (dismissals.has(ev)) { down = null; return; }
    const d = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, v: -1, moved: false, handled: false };
    down = d;
    if (ev.pointerType === 'touch') {
      o.orbit?.(false);
      // Picked once, as the finger lands: the view may still be gliding, and a second pick on release could act on another cell than the one that glows.
      const v = (d.v = o.pick(d.x, d.y));
      o.onHover(v); // the glow shows what a tap (or a long press) will change while the finger is down
      if (v < 0 || o.holds?.() === false) return;
      ring.show(d.x, d.y);
      // (the frame after the time is up: a lift already waiting behind a slow frame is read first, so a tap never removes)
      timer = window.setTimeout(() => requestAnimationFrame(() => {
        if (down === d && !d.moved) {
          d.handled = true;
          ring.hide();
          o.onRemove(v);
        }
      }), LONG_PRESS_MS);
    }
  });

  o.dom.addEventListener('pointermove', (ev) => {
    const p = active.get(ev.pointerId);
    if (p) { p.x = ev.clientX; p.y = ev.clientY; }
    if (p?.touch && active.size === 2) {
      const [a, b] = [...active.values()];
      const turn = twist.move(a!, b!);
      if (turn) o.twist?.(turn);
    }
    if (down && ev.pointerId === down.id && !down.moved && moved(down, { x: ev.clientX, y: ev.clientY }, ev.pointerType)) {
      down.moved = true;
      stopHold();
      if (ev.pointerType === 'touch') { o.orbit?.(true); o.onHover(-1); }
    }
    if (ev.pointerType === 'mouse' && !down) {
      if (!pending) requestAnimationFrame(flushHover);
      pending = ev;
    }
  });

  const end = (ev: PointerEvent, cancelled: boolean) => {
    active.delete(ev.pointerId);
    stopHold();
    twist.reset();
    if (!active.size) o.orbit?.(true);
    if (ev.pointerType === 'touch') o.onHover(-1);
    const d = down;
    if (!d || d.id !== ev.pointerId) return;
    down = null;
    if (cancelled || d.moved || d.handled) return;
    // A finger acts where it landed (what glowed); the mouse where it was released.
    const touch = ev.pointerType === 'touch', x = touch ? d.x : ev.clientX, y = touch ? d.y : ev.clientY;
    if (ev.button === 0 && o.tap?.(x, y, touch)) return;
    const v = touch ? d.v : o.pick(x, y);
    if (v < 0) return;
    if (ev.button === 0) o.onAdd(v);
    else if (ev.button === 2) o.onRemove(v);
  };
  o.dom.addEventListener('pointerup', (ev) => end(ev, false));
  o.dom.addEventListener('pointercancel', (ev) => end(ev, true));
  o.dom.addEventListener('pointerleave', (ev) => {
    pending = null;
    if (ev.pointerType === 'mouse') o.onHover(-1);
  });
}
