const CLICK_MOVE_PX = 6;
const LONG_PRESS_MS = 500;

interface Options {
  dom: HTMLElement;
  /** Vertex under a screen point, or -1. */
  pick(clientX: number, clientY: number): number;
  onHover(vertex: number): void;
  onAdd(vertex: number): void;
  onRemove(vertex: number): void;
  /** A plain click or tap at a screen point, before it is picked: return true to consume it (no tool runs). */
  tap?(clientX: number, clientY: number): boolean;
}

/** Pointer-event input: hover, click to add, right-click / long-press to remove. */
export function attachPointer(o: Options): void {
  const active = new Set<number>();
  let down: { x: number; y: number; id: number; moved: boolean; handled: boolean } | null = null;
  let timer = 0;
  let pending: PointerEvent | null = null;

  // Hover picks once per frame, not once per pointer event.
  const flushHover = () => {
    if (pending) o.onHover(o.pick(pending.clientX, pending.clientY));
    pending = null;
  };

  o.dom.addEventListener('contextmenu', (e) => e.preventDefault());
  // No click after a tap: the browser aims it at what is under the finger once the tap has been handled, so a card opened by the tap was pressed at once (a phone saved and closed the name card).
  o.dom.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });

  o.dom.addEventListener('pointerdown', (ev) => {
    active.add(ev.pointerId);
    window.clearTimeout(timer);
    if (active.size > 1) {
      down = null; // multi-touch is a camera gesture
      o.onHover(-1);
      return;
    }
    const d = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, moved: false, handled: false };
    down = d;
    if (ev.pointerType === 'touch') {
      o.onHover(o.pick(ev.clientX, ev.clientY)); // the glow shows what a tap (or a long press) will change while the finger is down
      timer = window.setTimeout(() => {
        if (down === d && !d.moved) {
          d.handled = true;
          const v = o.pick(d.x, d.y);
          if (v >= 0) o.onRemove(v);
        }
      }, LONG_PRESS_MS);
    }
  });

  o.dom.addEventListener('pointermove', (ev) => {
    if (down && ev.pointerId === down.id && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > CLICK_MOVE_PX) {
      down.moved = true;
      window.clearTimeout(timer);
      if (ev.pointerType === 'touch') o.onHover(-1);
    }
    if (ev.pointerType === 'mouse' && !down) {
      if (!pending) requestAnimationFrame(flushHover);
      pending = ev;
    }
  });

  const end = (ev: PointerEvent, cancelled: boolean) => {
    active.delete(ev.pointerId);
    window.clearTimeout(timer);
    if (ev.pointerType === 'touch') o.onHover(-1);
    const d = down;
    if (!d || d.id !== ev.pointerId) return;
    down = null;
    if (cancelled || d.moved || d.handled) return;
    if (ev.button === 0 && o.tap?.(ev.clientX, ev.clientY)) return;
    const v = o.pick(ev.clientX, ev.clientY);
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
