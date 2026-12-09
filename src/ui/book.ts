// The memory book panel and its week clock (#78). A page's picture is the player's own view, taken from the canvas right after a frame is drawn.
import { DAY_SECONDS } from '../config';
import { slot } from '../saves';
import { theme } from '../theme';
import { MAX_PAGES, WEEK_HOURS, pageOf, parsePages, type Moment, type Page } from '../town/book';
import { residentName } from '../town/life';
import { tally } from '../town/tally';
import type { World } from '../world';
import { islandName } from './photo-logic';
import { addCss, button, el, openSheet } from './sheet';

const SNAP_W = 360;

const css = `
#sheet .page img { display: block; width: 100%; border-radius: 16px; background: color-mix(in srgb, var(--ink) 8%, transparent); }
#sheet .page h3 { margin: 0 0 8px; font: italic 600 15px/1.3 Georgia, serif; }
#sheet .page ul { margin: 4px 0 0; padding-left: 18px; font-weight: 500; }
#sheet .nav { justify-content: space-between; }
`;

export function createBook({ world, canvas }: { world: () => World; canvas: HTMLCanvasElement }) {
  addCss(css);
  const t = () => theme().keeps.book;
  let pages: Page[] = [];
  try { pages = parsePages(localStorage.getItem(slot('book'))); } catch { /* (storage blocked: the book lasts as long as the page) */ }
  /** How the week began; null until the next frame after a new map. */
  let start: Moment | null = null, hours = 0, week = 1;
  /** Waiting for the next drawn frame. */
  let shots: ((image: string) => void)[] = [];

  const moment = (): Moment => {
    const w = world();
    return { tally: tally(w.occ, w.grid.vertexCount, w.planted), residents: [...w.peds.walkers.values()].filter((r) => r.home >= 0).map((r) => r.key), names: [...w.names.values()] };
  };
  const compare = (a: Moment, b: Moment) => pageOf(a, b, week, islandName(world().seed, theme().text.photo.islandNames), (k) => residentName(k, world().peds.walkers.get(k)!.home));
  const store = () => { try { localStorage.setItem(slot('book'), JSON.stringify(pages)); } catch { /* (full or blocked) */ } };

  function turnWeek(): void {
    const now = moment(), page = compare(start!, now);
    start = now;
    week++;
    if (!now.residents.length && !page.built.length) return; // (an empty island makes no page)
    shots.push((image) => { pages = [...pages, { ...page, image }].slice(-MAX_PAGES); store(); });
  }

  function view(p: Page, soFar: boolean): HTMLElement {
    const b = t(), img = el('img', { alt: '', src: p.image });
    const items = (list: string[]) => el('ul', {}, ...list.map((x) => el('li', { textContent: x })));
    const title = b.title.replace('{n}', String(p.week)).replace('{island}', p.island);
    const moved = p.movedIn.length ? items([...p.movedIn, ...(p.more ? [b.more.replace('{n}', String(p.more))] : [])]) : el('p', { textContent: b.nobody });
    const built = p.built.length ? items(p.built.map(([k, n]) => b.counts[k][n === 1 ? 0 : 1].replace('{n}', String(n)))) : el('p', { textContent: b.quiet });
    return el('div', { className: 'page' }, el('h3', { textContent: soFar ? `${b.soFar}: ${title}` : title }), img, el('h4', { textContent: b.movedIn }), moved, el('h4', { textContent: b.built }), built, ...(p.named.length ? [el('h4', { textContent: b.named }), items(p.named)] : []));
  }

  /** The book opens on this week so far; Older and Newer leaf through the kept pages. */
  function open(): void {
    const body = openSheet(t().item, theme().keeps.menu.close), holder = el('div');
    const now = start ? compare(start, moment()) : null;
    const all = now ? [...pages, now] : [...pages];
    let at = all.length - 1;
    const older = button(t().older, () => { at--; draw(); }), newer = button(t().newer, () => { at++; draw(); });
    const draw = () => {
      older.disabled = at <= 0;
      newer.disabled = at >= all.length - 1;
      holder.replaceChildren(all[at] ? view(all[at]!, all[at] === now) : el('p', { textContent: t().empty }));
    };
    body.append(holder, el('div', { className: 'row nav' }, older, newer));
    if (now) shots.push((image) => { now.image = image; draw(); });
    draw();
  }

  return {
    open,
    /** A new or loaded map: the week starts again from what is there at the next frame. */
    restart() { start = null; hours = 0; week = 1; shots = []; },
    /** Once per frame, after the town data is current. `dt`: game seconds (real time times the clock speed). */
    update(dt: number): void {
      start ??= moment();
      hours += (dt / DAY_SECONDS) * 24;
      if (hours >= WEEK_HOURS) { hours -= WEEK_HOURS; turnWeek(); }
    },
    /** Right after the frame is drawn (the canvas is readable only then). */
    afterRender(): void {
      if (!shots.length) return;
      const small = el('canvas', { width: SNAP_W, height: Math.round((SNAP_W * canvas.height) / canvas.width) });
      small.getContext('2d')!.drawImage(canvas, 0, 0, small.width, small.height);
      const image = small.toDataURL('image/jpeg', 0.78);
      for (const f of shots.splice(0)) f(image);
    },
    get pages() { return pages; },
  };
}
