// Boot-time world choice (R9-TS-02). The theme is fixed for a page's lifetime: the id comes from `?world=` or the saved choice, `bootWorld` awaits the world's loader and calls `setTheme` before anything
// reads `theme()`. Switching worlds stores the id and reloads the page.
import { readStore, writeStore } from '../storage';
import { backStack } from '../ui/back';
import { setTheme } from './index';
import { worldAccess } from './access';
import { isWorldId, setActiveWorld, world, type WorldId } from './registry';

const KEY = 'porchlight.world';
const read = (): string | null => readStore(KEY);
/** The world the player chose last (saved by the picker and by `switchWorld`), or null. */
export const savedWorld = read;
/** Remember the chosen world (the picker calls it when a card is played). */
export const saveWorld = (id: WorldId): void => { writeStore(KEY, id); };

/** The world asked for: the `?world=` parameter, else the saved choice, else null. */
export function requestedWorld(search: string = location.search): string | null {
  return new URLSearchParams(search).get('world') ?? read();
}

/**
 * What to do when the asked-for world is unknown or not playable. The picker has already run by now (entry.ts shows it before `bootWorld` whenever `?world=` is missing or not playable, see
 * ui/worlds-flow.ts `introFor`) and stored the player's choice, so this is only the last-resort net for a failed boot: the Bay.
 */
export function fallbackWorld(_asked: string | null): WorldId { return 'bay'; }

/** Pick the world to run: the asked-for one when it is known and playable, else the fallback. Never throws. */
export function chooseWorld(asked: string | null = requestedWorld()): WorldId {
  return asked && isWorldId(asked) && worldAccess(asked) === 'playable' ? asked : fallbackWorld(asked);
}

/** Load the chosen world's theme and make it the theme of this page. A failing load (offline chunk) falls back to the Bay. */
export async function bootWorld(): Promise<WorldId> {
  let id = chooseWorld();
  let t;
  try { t = await world(id).load!(); } catch (e) { if (id === 'bay') throw e; id = 'bay'; t = await world(id).load!(); }
  setActiveWorld(id);
  setTheme(t);
  return id;
}

/** Choose another world: store the id (saved choice and `?world=` in the address) and reload; `hash` (`#i=<code>`) is kept in the address so the new page opens that island. */
export function switchWorld(id: WorldId, hash = ''): void {
  writeStore(KEY, id); // (not written: the URL still carries it)
  const u = new URL(location.href);
  u.searchParams.set('world', id);
  u.hash = hash;
  backStack().leave(() => location.assign(u.toString())); // (the Load sheet closes right after: its history.back() would abort the navigation)
}

/**
 * The world detail sheet of the picker (R9 phase C), called for a world the player cannot enter yet (coming soon or locked), e.g. from an island code of that world.
 * main.ts assigns `worldDetail.show` (ui/picker.ts `showDetail`); the default does nothing.
 */
export const worldDetail: { show: (id: WorldId) => void } = { show: () => {} };

/** What an island code for world `id` does when the active world is another one: `switch` (reload into the world with the code in the address) or `detail` (the world is not playable, or this page is already on `?world=id` and fell back). */
export const routeCode = (id: WorldId, search: string = location.search): 'switch' | 'detail' => (worldAccess(id) === 'playable' && new URLSearchParams(search).get('world') !== id ? 'switch' : 'detail');

/** Open a code of another world (R9-TS-13): reload into the world, or show its detail sheet. */
export function openCodeInWorld(id: WorldId, code: string): void {
  if (routeCode(id) === 'switch') switchWorld(id, `#i=${code}`); else worldDetail.show(id);
}
