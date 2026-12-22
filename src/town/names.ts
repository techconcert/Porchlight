// House names and chosen shop signs (R7 #74, docs/engine-notes.md). Both are kept per vertex, so they survive edits that change a building's id; pure functions.
import type { Occupancy } from '../grid/occupancy';
import { theme } from '../theme';
import type { Building } from './buildings';
import { placeAt } from './jobs';
import { doingText, residentName } from './life';
import type { Pedestrians } from './walkers';

export const NAME_MAX = 24;

/** A name as it is kept and shown: control and direction-override characters dropped, spaces collapsed, at most NAME_MAX characters. Applied to typed and loaded names alike; names are only ever set as text, never as HTML. */
export function cleanName(s: string): string {
  return [...s.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, NAME_MAX).join('').trim();
}

/** The vertex of `b` that holds an entry in `map` (the lowest, when two named buildings merged), or -1. */
export function entryOf(b: Building, map: ReadonlyMap<number, unknown>): number {
  let best = -1;
  for (const v of b.vertices) if (map.has(v) && (best < 0 || v < best)) best = v;
  return best;
}

/** Give building `b` the value (or none, with `undefined`): one entry, on its lowest vertex. */
export function setEntry<T>(b: Building, map: Map<number, T>, value: T | undefined): void {
  for (const v of b.vertices) map.delete(v);
  if (value !== undefined) map.set(Math.min(...b.vertices), value);
}

/** Forget entries on vertices that no longer hold a floor. */
export function pruneEntries(occ: Pick<Occupancy, 'floors'>, map: Map<number, unknown>): void {
  for (const v of map.keys()) if (occ.floors(v) === 0) map.delete(v);
}

const clockText = (h: number) => { const m = Math.round(h * 4) * 15; return `${Math.floor(m / 60) % 24}:${String(m % 60).padStart(2, '0')}`; };

/** One line about someone living in `home` at `hour`: whoever is out and about first, otherwise the household in turn by the hour. */
export function storyOf(peds: Pick<Pedestrians, 'walkers' | 'act'>, home: Building, hour: number): string {
  const t = theme().keeps.tags;
  const all = [...peds.walkers.values()].filter((w) => w.home === home.id).sort((a, b) => a.key - b.key);
  if (!all.length) return t.nobody;
  const busy = all.find((w) => { const a = peds.act(w); return a !== 'at-home' && a !== 'at-work'; });
  const w = busy ?? all[Math.floor(hour) % all.length]!, act = peds.act(w);
  const out = w.schedule.find((s) => s.place === 'work')?.hour ?? 8, back = w.schedule.find((s) => s.place === 'home')?.hour ?? 17;
  const key = act !== 'at-home' ? act : w.work < 0 ? 'idle' : placeAt(w.schedule, hour) === 'home' && hour < out && hour > 4 ? 'early' : 'at-home';
  return (t.story[key] ?? `{who}: ${doingText(key)}`).replace('{who}', residentName(w.key, w.home).split(' ')[0]!).replace('{out}', clockText(out)).replace('{back}', clockText(back));
}
