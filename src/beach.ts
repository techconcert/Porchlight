// Wires the beach finds (R7 #81) to the world: main.ts only creates it, resets it with the map, and calls it each frame and on a tap.
import type { PerspectiveCamera, Scene } from 'three';
import { SEA_Y } from './config';
import { theme } from './theme';
import { hasWater } from './theme/surround';
import type { KeepKind } from './theme/finds';
import { BeachFinds, loadCollection, saveCollection, type Collection } from './town/finds';
import { createFindsView, inView } from './render/finds';
import { WHALE_PERIOD, type SeaLife } from './render/sealife';
import { openFinds, showNote } from './ui/finds';
import type { World } from './world';

/** How close (world units) the heron and the whale must be to count as seen. */
const HERON_SEEN = 60, WHALE_SEEN = 260;

export function createBeach(o: { scene: Scene; camera: PerspectiveCamera; dom: HTMLElement; world: () => World; seaLife: SeaLife; found?: () => void }) {
  const view = createFindsView(o.scene);
  const store = (() => { try { return window.localStorage; } catch { return null; } })();
  let finds!: BeachFinds, kept!: Collection;
  const reset = () => { const w = o.world(); finds = new BeachFinds(w.grid, w.occ, w.seed); kept = loadCollection(w.seed, store); };
  const keep = (k: KeepKind) => { kept[k]++; saveCollection(o.world().seed, kept, store); showNote(theme().finds.text.found[k]); o.found?.(); };
  reset();
    return {
    reset,
    /** The collection panel (island menu). */
    open: () => openFinds(kept),
    /** After an edit: drop what was built over. */
    prune: () => { if (hasWater()) finds.prune(); },
    /** `dt` real seconds this frame, `t` the sea life's clock (seconds). */
    update(dt: number, t: number) {
      if (!hasWater()) return; // (no beach, no finds: a plain surround)
      finds.update(dt);
      view.update(finds, t);
      const h = finds.heron();
      view.setHeron(h, t);
      if (h && !kept.heron && inView(o.camera, h.x, 0.2, -h.y, HERON_SEEN)) keep('heron');
      const w = kept.whale ? null : o.seaLife.plan?.whale(Math.floor(t / WHALE_PERIOD));
      if (w && t > w.t0 + 2.5 && t < w.t0 + 7 && inView(o.camera, w.x, SEA_Y + 0.5, w.z, WHALE_SEEN)) keep('whale');
    },
    /** A tap on a find keeps it; true when it did (the tool then does nothing). */
    tap(x: number, y: number): boolean {
      if (!hasWater()) return false;
      const id = view.pick(finds, o.camera, o.dom.getBoundingClientRect(), x, y);
      const k = id < 0 ? null : finds.take(id);
      if (k) keep(k);
      return !!k;
    },
    get finds() { return finds; },
    get collection() { return kept; },
    view,
  };
}
