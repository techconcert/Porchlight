// The memory book (#78, docs/engine-notes.md): one page per in-game week, made by comparing the town with how the week began. Pure; the UI is ui/book.ts.
import type { Built } from '../theme/keeps';
import type { Tally } from './tally';

export const WEEK_HOURS = 7 * 24, MAX_PAGES = 12, MOVED_SHOWN = 4, NAMED_SHOWN = 4;
const MAX_IMAGE = 150_000;
const BUILT: readonly Built[] = ['homes', 'shops', 'roads', 'rivers', 'piers', 'trees', 'hills'];

/** The town at one moment. */
export interface Moment { tally: Tally; residents: number[]; names: string[] }
export interface Page { week: number; island: string; image: string; movedIn: string[]; more: number; named: string[]; built: [Built, number][] }

/** What changed from `a` to `b`. `who` names a resident by key. */
export function pageOf(a: Moment, b: Moment, week: number, island: string, who: (key: number) => string): Page {
  const had = new Set(a.residents), count = Math.max(0, b.residents.length - a.residents.length);
  const fresh = b.residents.filter((k) => !had.has(k)).slice(0, Math.min(count, MOVED_SHOWN));
  const before = new Set(a.names);
  return {
    week, island, image: '', movedIn: fresh.map(who), more: count - fresh.length,
    named: b.names.filter((n) => !before.has(n)).slice(0, NAMED_SHOWN),
    built: BUILT.map((k): [Built, number] => [k, b.tally[k] - a.tally[k]]).filter(([, n]) => n > 0),
  };
}

const str = (s: unknown, max: number): s is string => typeof s === 'string' && s.length <= max;
const int = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 1e7;
const list = <T>(a: unknown, max: number, ok: (x: unknown) => x is T): a is T[] => Array.isArray(a) && a.length <= max && a.every(ok);

/** The pages in stored text; anything that is not exactly a page is dropped. */
export function parsePages(stored: string | null): Page[] {
  let raw: unknown;
  try { raw = JSON.parse(stored ?? '[]'); } catch { return []; }
  if (!Array.isArray(raw)) return [];
  return raw.filter((p): p is Page => !!p && int(p.week) && str(p.island, 60) && str(p.image, MAX_IMAGE) && (p.image === '' || /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.image))
    && list(p.movedIn, MOVED_SHOWN, (x): x is string => str(x, 60)) && int(p.more) && list(p.named, NAMED_SHOWN, (x): x is string => str(x, 60))
    && list(p.built, BUILT.length, (x): x is [Built, number] => Array.isArray(x) && BUILT.includes(x[0]) && int(x[1]))).slice(-MAX_PAGES);
}
