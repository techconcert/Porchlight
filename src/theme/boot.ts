// Boot-time world choice (R9-TS-02). The theme is fixed for a page's lifetime: the id comes from `?world=` or the saved choice, `bootWorld` awaits the world's loader and calls `setTheme` before anything
// reads `theme()`. Switching worlds stores the id and reloads the page.
import { setTheme } from './index';
import { worldAccess } from './access';
import { isWorldId, setActiveWorld, world, type WorldId } from './registry';

const KEY = 'porchlight.world';
const read = (): string | null => { try { return localStorage.getItem(KEY); } catch { return null; } };

/** The world asked for: the `?world=` parameter, else the saved choice, else null. */
export function requestedWorld(search: string = location.search): string | null {
  return new URLSearchParams(search).get('world') ?? read();
}

/**
 * What to do when the asked-for world is unknown or not playable. Today it is the Bay; the world picker (R9 phase C) replaces this one function to show itself instead.
 * TODO(R9-WP-02): return the picker's choice.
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

/** Choose another world: store the id (saved choice and `?world=` in the address) and reload. */
export function switchWorld(id: WorldId): void {
  try { localStorage.setItem(KEY, id); } catch { /* (private mode: the URL still carries it) */ }
  const u = new URL(location.href);
  u.searchParams.set('world', id);
  location.assign(u.toString());
}
