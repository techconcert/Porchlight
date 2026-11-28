import { Raycaster, Vector2, type Camera, type Mesh, type Object3D } from 'three';
import { locateQuad, type Grid } from '../grid/grid';

const CLICK_MOVE_PX = 6;
const LONG_PRESS_MS = 500;

interface Options {
  dom: HTMLElement;
  camera: Camera;
  grid: Grid;
  ground: Mesh;
  blocks: Object3D;
  onHover(quad: number): void;
  onAdd(quad: number): void;
  onRemove(quad: number): void;
}

/** Pointer-event input: hover, click to add, right-click / long-press to remove. */
export function attachPointer(o: Options): void {
  const ray = new Raycaster();
  const ndc = new Vector2();

  function pick(ev: PointerEvent): number {
    const r = o.dom.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, o.camera);
    const hit = ray.intersectObjects([o.ground, o.blocks], true)[0];
    if (!hit) return -1;
    if (hit.object.userData.quad !== undefined) return hit.object.userData.quad as number;
    return locateQuad(o.grid, hit.point.x, -hit.point.z);
  }

  const active = new Set<number>();
  let down: { x: number; y: number; id: number; moved: boolean; handled: boolean } | null = null;
  let timer = 0;

  o.dom.addEventListener('contextmenu', (e) => e.preventDefault());

  o.dom.addEventListener('pointerdown', (ev) => {
    active.add(ev.pointerId);
    window.clearTimeout(timer);
    if (active.size > 1) {
      down = null; // multi-touch is a camera gesture
      return;
    }
    const d = { x: ev.clientX, y: ev.clientY, id: ev.pointerId, moved: false, handled: false };
    down = d;
    if (ev.pointerType === 'touch') {
      timer = window.setTimeout(() => {
        if (down === d && !d.moved) {
          d.handled = true;
          const q = pick(ev);
          if (q >= 0) o.onRemove(q);
        }
      }, LONG_PRESS_MS);
    }
  });

  o.dom.addEventListener('pointermove', (ev) => {
    if (down && ev.pointerId === down.id && Math.hypot(ev.clientX - down.x, ev.clientY - down.y) > CLICK_MOVE_PX) {
      down.moved = true;
      window.clearTimeout(timer);
    }
    if (ev.pointerType === 'mouse' && !down) o.onHover(pick(ev));
  });

  const end = (ev: PointerEvent, cancelled: boolean) => {
    active.delete(ev.pointerId);
    window.clearTimeout(timer);
    const d = down;
    if (!d || d.id !== ev.pointerId) return;
    down = null;
    if (cancelled || d.moved || d.handled) return;
    const q = pick(ev);
    if (q < 0) return;
    if (ev.button === 0) o.onAdd(q);
    else if (ev.button === 2) o.onRemove(q);
  };
  o.dom.addEventListener('pointerup', (ev) => end(ev, false));
  o.dom.addEventListener('pointercancel', (ev) => end(ev, true));
  o.dom.addEventListener('pointerleave', (ev) => {
    if (ev.pointerType === 'mouse') o.onHover(-1);
  });
}
