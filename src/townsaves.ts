// The save manager's store (#241): one localStorage key per save, `porchlight.save.<id>`, so a damaged one never hides the others, and per world a note of which save the town on screen came from.
// The autosave (saves.ts, ui/share.ts) is separate and unchanged. No DOM here, so it is unit tested.
import { slot } from './saves';
import { isWorldId, type WorldId } from './theme/registry';

export const MAX_SAVE_NAME = 40;
const PREFIX = 'porchlight.save.', VERSION = 1;

export interface TownSave { id: string; world: WorldId; code: string; time: number; name: string; thumb: string }
/** A key that holds no readable save: all that can be done with it is delete it. */
export type Entry = TownSave | { id: string; broken: true };

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;
const clip = (name: string) => [...name.trim()].slice(0, MAX_SAVE_NAME).join('');

function parse(id: string, text: string | null): TownSave | null {
  try {
    const s = JSON.parse(text ?? '') as Record<string, unknown>;
    const { v, world, code, time, name, thumb } = s;
    if (v !== VERSION || typeof world !== 'string' || !isWorldId(world) || typeof code !== 'string' || !code || typeof time !== 'number' || !Number.isFinite(new Date(time).getTime()) || typeof name !== 'string' || typeof thumb !== 'string') return null;
    return { id, world, code, time, name: clip(name), thumb: thumb.startsWith('data:image/') ? thumb : '' };
  } catch {
    return null;
  }
}

export function createTownSaves(store: Store | null = (() => { try { return localStorage; } catch { return null; } })()) {
  const read = (key: string) => { try { return store?.getItem(key) ?? null; } catch { return null; } };
  /** False when storage is full or blocked: what was there before stays. */
  const write = ({ id, ...s }: TownSave) => { try { store!.setItem(PREFIX + id, JSON.stringify({ v: VERSION, ...s })); return true; } catch { return false; } };
  const drop = (key: string) => { try { store?.removeItem(key); return true; } catch { return false; } };
  const get = (id: string) => parse(id, read(PREFIX + id));

  return {
    get,
    /** Newest first; the unreadable ones last. */
    list(): Entry[] {
      const ids: string[] = [];
      try {
        for (let i = 0; store && i < store.length; i++) { const k = store.key(i); if (k?.startsWith(PREFIX)) ids.push(k.slice(PREFIX.length)); }
      } catch { /* (blocked: no saves) */ }
      const all = ids.map((id): Entry => get(id) ?? { id, broken: true });
      const time = (e: Entry) => ('broken' in e ? -Infinity : e.time);
      return all.sort((a, b) => time(b) - time(a) || b.id.localeCompare(a.id));
    },
    /** The new save's id, or null when it could not be written. */
    add(s: Omit<TownSave, 'id' | 'name'>): string | null {
      const id = `${s.time.toString(36)}-${Math.floor(Math.random() * 36 ** 6).toString(36)}`;
      return write({ ...s, id, name: '' }) ? id : null;
    },
    /** New town, picture and time under the same name. */
    update(id: string, s: Pick<TownSave, 'code' | 'time' | 'thumb'>): boolean {
      const old = get(id);
      return !!old && write({ ...old, ...s });
    },
    rename(id: string, name: string): boolean {
      const old = get(id);
      return !!old && write({ ...old, name: clip(name) });
    },
    remove: (id: string): boolean => drop(PREFIX + id),
    /** The save the town of `world` came from, if it is still there. */
    linked(world: WorldId): TownSave | null {
      const id = read(slot('savelink', world)), s = id ? get(id) : null;
      return s && s.world === world ? s : null;
    },
    link(world: WorldId, id: string | null): void {
      if (id === null) drop(slot('savelink', world));
      else try { store?.setItem(slot('savelink', world), id); } catch { /* (full: no Update is offered) */ }
    },
  };
}
