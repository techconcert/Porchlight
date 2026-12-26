// The "My towns" sheet (#241): save this town, and load, rename or delete the saves of every world. The store is townsaves.ts.
import { theme } from '../theme';
import { activeWorld, world as worldById } from '../theme/registry';
import { extractCode, unpack } from '../town/islandcode';
import { createTownSaves, MAX_SAVE_NAME, type Entry, type TownSave } from '../townsaves';
import { slot } from '../saves';
import type { createShare } from './share';
import { addCss, button, closeSheet, el, openSheet } from './sheet';

const THUMB_W = 240, THUMB_H = 160, THUMB_CHARS = 20_000; // (about 15 KB of JPEG)
/** Set while a save of another world is on its way there (session storage: it lives through that one reload). */
const ARRIVING = 'porchlight.arriving';
const DELETE_MS = 3000, LOAD_MS = 6000; // (the loading warning is a sentence to read)

const css = `
#sheet .towns { list-style: none; margin: 8px 0 0; padding: 0; }
#sheet .towns li { padding: 10px 0; border-top: 1px solid color-mix(in srgb, var(--ink) 14%, transparent); }
#sheet .towns .head { display: flex; gap: 10px; align-items: center; }
#sheet .towns img, #sheet .towns .nopic { flex: none; width: 96px; height: 64px; border-radius: 12px; background: color-mix(in srgb, var(--ink) 8%, transparent); }
#sheet .towns .what { min-width: 0; overflow-wrap: anywhere; }
#sheet .towns .what b { display: block; font-size: 14px; }
#sheet .towns .what span { display: block; font-weight: 500; }
#sheet .towns input { margin-top: 8px; min-height: 44px; }
#sheet .towns p { margin-top: 8px; }
#sheet .towns button, #sheet .acts button { min-height: 44px; }
#sheet .towns button[aria-pressed="true"] { background: var(--danger); color: var(--paper); }
#sheet .acts button { flex: 1; }
`;

interface Options {
  share: Pick<ReturnType<typeof createShare>, 'code' | 'load' | 'flush'>;
  /** Draw the plain view now (no hover glow) and hand back its canvas, readable until this task ends. */
  draw: () => HTMLCanvasElement;
  /** Has the town on screen any building? */
  built: () => boolean;
}

/** The middle of the view at 3:2, as a small JPEG. */
function thumbnail(from: HTMLCanvasElement): string {
  try {
    const w = Math.min(from.width, (from.height * THUMB_W) / THUMB_H), h = (w * THUMB_H) / THUMB_W;
    const small = el('canvas', { width: THUMB_W, height: THUMB_H });
    small.getContext('2d')!.drawImage(from, (from.width - w) / 2, (from.height - h) / 2, w, h, 0, 0, THUMB_W, THUMB_H);
    let q = 0.78, url = small.toDataURL('image/jpeg', q);
    while (url.length > THUMB_CHARS && q > 0.3) url = small.toDataURL('image/jpeg', (q -= 0.12));
    return url;
  } catch {
    return ''; // (no picture is better than no save)
  }
}

/** Is there anything in this code that its seed alone would not give back? */
async function worthKeeping(code: string): Promise<boolean> {
  try {
    const u = await unpack(code);
    return u.v === 1 || u.edits || u.gen >= 0 || !!u.arch?.flip.length || !!u.arch?.step.length;
  } catch {
    return false; // (nothing that could be loaded is lost)
  }
}

export function createTowns({ share, draw, built }: Options) {
  addCss(css);
  const saves = createTownSaves();
  const t = () => theme().keeps.towns;
  const date = (time: number) => new Date(time).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  const what = (s: TownSave) => s.name || `${worldById(s.world).name}, ${date(s.time)}`;
  const label = (action: string, s: TownSave) => t().label.replace('{action}', action).replace('{what}', what(s));
  const here = () => activeWorld().id;

  /** A button that asks before it acts: `warn` may return null (nothing to ask) or a sentence to show while it waits. */
  function twoStep(text: string, ms: number, warn: () => Promise<string | null>, run: () => void, note: HTMLElement): HTMLButtonElement {
    let timer = 0, busy = false, name = '';
    const disarm = () => {
      window.clearTimeout(timer);
      timer = 0;
      b.textContent = text;
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', name);
      note.textContent = '';
      note.hidden = true;
    };
    const b = button(text, async () => {
      if (busy) return;
      if (timer) { disarm(); return run(); }
      name = b.getAttribute('aria-label') ?? text;
      busy = true;
      const ask = await warn();
      busy = false;
      if (ask === null) return run();
      b.textContent = theme().text.confirm;
      b.setAttribute('aria-pressed', 'true');
      b.setAttribute('aria-label', `${theme().text.confirm} ${name}`);
      note.textContent = ask;
      note.hidden = !ask;
      if (ask) note.scrollIntoView({ block: 'nearest' });
      timer = window.setTimeout(disarm, ms);
    });
    return b;
  }

  function open(message = ''): void {
    /** The name field being typed in; it is kept when the sheet closes under it. */
    let pending: (() => void) | null = null;
    const body = openSheet(t().item, theme().keeps.menu.close, () => pending?.());
    const top = el('div', { className: 'row acts' }), say = el('p', { textContent: message }), list = el('ul', { className: 'towns' });
    say.setAttribute('role', 'status');
    body.append(top, say, list);
    const tell = (text: string) => { say.textContent = text; if (text) say.scrollIntoView({ block: 'nearest' }); };

    /** Save the town on screen: over `id`, or as a new save. */
    async function keep(id: string | null): Promise<void> {
      for (const b of top.querySelectorAll('button')) b.disabled = true;
      const thumb = thumbnail(draw()); // (first: the canvas is readable only right after the draw)
      let done: string | null = null;
      try {
        const code = await share.code(), time = Date.now();
        done = id === null ? saves.add({ world: here(), code, time, thumb }) : saves.update(id, { code, time, thumb }) ? id : null;
      } catch { /* (told below) */ }
      if (done) saves.link(here(), done);
      render(done && id === null ? done : null);
      tell(done ? (id === null ? t().saved : t().updated) : t().full);
      top.querySelector('button')!.focus({ preventScroll: true });
    }

    async function load(s: TownSave): Promise<void> {
      let ok = false;
      if (s.world === here()) {
        ok = await share.load(s.code);
        if (ok) { saves.link(s.world, s.id); closeSheet(); }
      } else {
        closeSheet();
        await new Promise((r) => setTimeout(r, 150)); // (after the sheet's history entry is gone: the load leaves the page)
        await share.flush();
        try { sessionStorage.setItem(ARRIVING, s.id); } catch { /* (no Update over there) */ }
        ok = (await unpack(s.code).then((u) => u.world === s.world, () => false)) && (await share.load(s.code));
        if (!ok) open(t().failed);
        return;
      }
      if (!ok) tell(t().failed);
    }

    /** What loading `s` would lose, or null. */
    async function atRisk(s: TownSave): Promise<string | null> {
      let code: string | null = null;
      if (s.world === here()) code = await share.code();
      else try { code = localStorage.getItem(slot('town', s.world)); } catch { /* (blocked) */ } // (that world's autosave)
      if (!code || !(await worthKeeping(code))) return null;
      return saves.list().some((e) => !('broken' in e) && e.world === s.world && e.code === code) ? null : t().lost.replace('{world}', worldById(s.world).name);
    }

    function row(e: Entry, naming: boolean): HTMLElement {
      const note = el('p', { hidden: true });
      note.setAttribute('role', 'alert');
      const gone = () => {
        const i = [...list.children].indexOf(li);
        if (!saves.remove(e.id)) return tell(t().full);
        render(null);
        ((list.children[Math.min(i, list.children.length - 1)]?.querySelector('button') ?? top.querySelector('button')) as HTMLElement).focus();
      };
      const del = twoStep(t().del, DELETE_MS, async () => '', gone, note);
      const li = el('li');
      if ('broken' in e) {
        del.setAttribute('aria-label', t().label.replace('{action}', t().del).replace('{what}', t().unreadable));
        li.append(el('div', { className: 'what' }, el('b', { textContent: t().unreadable })), note, el('div', { className: 'row' }, del));
        return li;
      }
      let s = e;
      const title = el('b'), worldLine = el('span', { textContent: worldById(s.world).name }), when = el('span', { textContent: date(s.time) });
      const go = twoStep(t().load, LOAD_MS, () => atRisk(s), () => void load(s), note);
      const field = el('input', { type: 'text', maxLength: MAX_SAVE_NAME, placeholder: t().placeholder, hidden: !naming, value: s.name, enterKeyHint: 'done' });
      const ren = button(t().rename, () => {
        field.hidden = !field.hidden;
        ren.setAttribute('aria-expanded', String(!field.hidden));
        if (!field.hidden) field.focus(); else commit();
      });
      ren.setAttribute('aria-expanded', String(naming));
      const paint = () => {
        title.textContent = s.name;
        title.hidden = !s.name;
        go.setAttribute('aria-label', label(t().load, s));
        ren.setAttribute('aria-label', label(t().rename, s));
        del.setAttribute('aria-label', label(t().del, s));
        field.setAttribute('aria-label', t().nameLabel.replace('{what}', `${worldById(s.world).name}, ${date(s.time)}`));
      };
      const commit = () => {
        if (field.value.trim() === s.name) return;
        if (!saves.rename(s.id, field.value)) return tell(t().full);
        s = saves.get(s.id) ?? s;
        paint();
        renderTop(); // (the Update button says the name)
      };
      field.addEventListener('input', () => { pending = commit; });
      field.addEventListener('change', commit);
      field.addEventListener('keydown', (k) => { if (k.key === 'Enter') { commit(); field.hidden = true; ren.setAttribute('aria-expanded', 'false'); ren.focus(); } });
      paint();
      const pic = s.thumb ? el('img', { alt: '', src: s.thumb }) : el('div', { className: 'nopic' });
      li.append(el('div', { className: 'head' }, pic, el('div', { className: 'what' }, title, worldLine, when)), field, note, el('div', { className: 'row' }, go, ren, del));
      return li;
    }

    function renderTop(): void {
      const from = saves.linked(here());
      if (!from) return top.replaceChildren(button(t().save, () => void keep(null), { className: 'go' }));
      const up = button(t().update, () => void keep(from.id), { className: 'go' });
      up.setAttribute('aria-label', label(t().update, from));
      top.replaceChildren(up, button(t().saveNew, () => void keep(null)));
    }

    function render(naming: string | null): void {
      pending?.();
      pending = null;
      renderTop();
      const all = saves.list();
      list.replaceChildren(...all.map((e) => row(e, e.id === naming)));
      if (!all.length) list.append(el('li', {}, el('p', { textContent: t().empty })));
      if (naming) list.querySelector('input:not([hidden])')?.closest('li')!.scrollIntoView({ block: 'nearest' });
    }
    render(null);
  }

  return {
    open: () => open(),
    /** The town on screen is no longer the one that was saved (Reset map). */
    unlink: () => saves.link(here(), null),
    /** Generate on a cleared map makes another town. */
    generating: () => { if (!built()) saves.link(here(), null); },
    /** A code the player brought in was loaded or failed (ui/share.ts). True: the failure is told here. */
    taken(code: string, ok: boolean): boolean {
      let id: string | null = null;
      try { id = sessionStorage.getItem(ARRIVING); sessionStorage.removeItem(ARRIVING); } catch { /* (blocked) */ }
      const s = id ? saves.get(id) : null, ours = !!s && extractCode(code) === extractCode(s.code);
      if (ok) {
        // (a code of another world leaves this page: that world's link is dealt with over there)
        void unpack(code).then((u) => { if (u.world === here()) saves.link(u.world, ours && s!.world === u.world ? s!.id : null); }, () => {});
        return false;
      }
      if (!ours) return false;
      open(t().failed);
      return true;
    },
  };
}
