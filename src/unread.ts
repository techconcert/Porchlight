// Autosaves that could not be read in full. Each is kept under `porchlight.<world>.town.unread` (then `.unread2`, ...), so the next autosave cannot take it away;
// once a release can read one, it moves to My towns.
import { slot } from './saves';
import { storage } from './storage';
import { createTownSaves } from './townsaves';
import type { WorldId } from './theme/registry';

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;
const MOST = 9;
const keys = (world: WorldId) => Array.from({ length: MOST }, (_, i) => `${slot('town', world)}.unread${i ? i + 1 : ''}`);

/** Keep a copy of `code`. True when there is one; false when storage would not take it (then the original must stay). Never replaces another copy. */
export function keepUnread(world: WorldId, code: string, store: Store | null = storage()): boolean {
  try {
    for (const k of keys(world)) {
      const v = store!.getItem(k);
      if (v === code) return true;
      if (v === null) { store!.setItem(k, code); return true; }
    }
  } catch { /* (blocked or full) */ }
  return false;
}

/** Move the kept copies that `reads` accepts into My towns; a copy goes only after its save is written. */
export async function rescueUnread(world: WorldId, reads: (code: string) => Promise<boolean>, store: Store | null = storage()): Promise<void> {
  try {
    for (const k of keys(world)) {
      const code = store?.getItem(k);
      if (!code || !(await reads(code))) continue;
      if (createTownSaves(store).add({ world, code, time: Date.now(), thumb: '' })) store!.removeItem(k);
    }
  } catch { /* (blocked: they stay) */ }
}
