// The idea card (#77): one at a time, at most three a session, skippable, and off for good with one tap.
import { slot } from '../saves';
import { theme } from '../theme';
import type { Idea } from '../theme/keeps';
import { IDEAS, pickIdeas, type Now } from '../town/ideas';
import { tally } from '../town/tally';
import type { World } from '../world';
import { addCss, button, el, uiVars } from './sheet';

/** Seconds of play before the first idea, between ideas, and that "done" stays; how near the camera target must be to a pier. */
const FIRST = 40, GAP = 90, DONE = 4, PIER_NEAR = 6;

const css = `
#idea { position: fixed; z-index: 1; left: 12px; top: 12px; box-sizing: border-box; width: min(264px, calc(100vw - 24px)); padding: 10px 14px; border-radius: 22px; background: color-mix(in srgb, var(--paper) 88%, transparent); backdrop-filter: blur(6px); box-shadow: 0 2px 10px rgb(60 40 20 / 18%); color: var(--ink); font: 600 13px/1.35 system-ui, sans-serif; user-select: none; -webkit-user-select: none; }
#idea small { display: block; margin-bottom: 2px; font-weight: 600; opacity: 0.65; }
#idea div { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
#idea button { min-height: 40px; padding: 0 12px; border: 0; border-radius: 999px; background: color-mix(in srgb, var(--ink) 9%, transparent); color: var(--ink); font: inherit; font-size: 12px; cursor: pointer; touch-action: manipulation; }
#idea button:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
#idea[hidden], #idea div[hidden], body.photo #idea { display: none; }
`;

interface Options { world: () => World; below: HTMLElement; target: { x: number; z: number }; hour: () => number; following: () => boolean; photo: () => boolean }

export function createIdeas({ world, below, target, hour, following, photo }: Options) {
  addCss(css);
  const t = () => theme().keeps.ideas;
  let off = false;
  try { off = localStorage.getItem(slot('ideas')) === 'off'; } catch { /* (storage blocked) */ }
  const queue = pickIdeas(Math.random);
  let current: { id: Idea; then: Now; done: number } | null = null, wait = FIRST, tick = 0;

  const text = el('span'), row = el('div');
  const card = el('aside', { id: 'idea', hidden: true }, el('small', { textContent: t().heading }), text, row);
  const close = () => { current = null; wait = GAP; card.hidden = true; };
  const setOff = (v: boolean) => {
    off = v;
    try { if (v) localStorage.setItem(slot('ideas'), 'off'); else localStorage.removeItem(slot('ideas')); } catch { /* (storage blocked) */ }
    if (v) close();
  };
  row.append(button(t().skip, close), button(t().never, () => setOff(true)));
  uiVars(card);
  document.body.appendChild(card);

  const atPier = () => {
    const { grid, occ } = world(), P = grid.positions;
    for (let v = 0; v < grid.vertexCount; v++) if (occ.hasPier(v) && Math.hypot(P[v * 2]! - target.x, P[v * 2 + 1]! + target.z) < PIER_NEAR) return true;
    return false;
  };
  const now = (): Now => { const w = world(); return { tally: tally(w.occ, w.grid.vertexCount, w.planted), named: w.names.size, hour: hour(), atPier: atPier(), following: following(), photo: photo() }; };

  /** The card sits top left, or under the top-right row where a narrow window makes them meet. */
  const place = () => { const r = below.getBoundingClientRect(); card.style.top = r.left < card.offsetWidth + 20 ? `${r.bottom + 8}px` : '12px'; };

  function show(id: Idea): void {
    current = { id, then: now(), done: 0 };
    text.textContent = t().text[id];
    row.hidden = false;
  }

  return {
    get off() { return off; },
    get current() { return current?.id ?? null; },
    toggle() { setOff(!off); if (!off) wait = 2; },
    /** A new map: counts start over, so the idea on screen is judged afresh. */
    restart() { if (current) current.then = now(); },
    show,
    /** Once per frame with real seconds; looks at the town once a second. */
    update(dt: number): void {
      if (off) return;
      if ((tick += dt) < 1) return;
      const step = tick;
      tick = 0;
      const busy = following() || photo() || !!document.getElementById('sheet');
      if (!current) {
        if (!busy && (wait -= step) <= 0 && queue.length) show(queue.shift()!);
        if (!current) return;
      }
      const c = current as NonNullable<typeof current>;
      if (!c.done) {
        if (IDEAS[c.id](c.then, now())) { c.done = DONE; text.textContent = t().done; row.hidden = true; }
      } else if (!busy && (c.done -= step) <= 0) return close();
      card.hidden = busy;
      if (!busy) place();
    },
  };
}
